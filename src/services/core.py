import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ProjectCreate, ProjectUpdate,
    AgentCreate, AgentUpdate,
    ChatCreate,
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _uuid() -> str:
    return str(uuid.uuid4())


# Task services
def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    user_id: str = None,
) -> dict:
    items = list(store["tasks"].values())
    
    if user_id:
        items = [i for i in items if i.get("assigned_user_id") == user_id]
    
    valid_items = []
    for item in items:
        if item.get("client_id") not in store["clients"]:
            continue
        if item.get("project_id") not in store["projects"]:
            continue
        valid_items.append(item)
    items = valid_items
    
    if search:
        search_lower = search.lower()
        filtered = []
        for item in items:
            project = store["projects"].get(item.get("project_id"), {})
            client = store["clients"].get(item.get("client_id"), {})
            searchable = f"{project.get('name', '')} {client.get('name', '')} {item.get('step_name', '')} {item.get('task_type', '')}"
            if search_lower in searchable.lower():
                filtered.append(item)
        items = filtered
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = []
    for item in paginated:
        project = store["projects"].get(item.get("project_id"), {})
        client = store["clients"].get(item.get("client_id"), {})
        response_items.append({
            **item,
            "project_name": project.get("name", ""),
            "client_name": client.get("name", ""),
        })
    
    return {
        "items": response_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_task(store: dict[str, Any], task_id: str, user_id: str = None) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    if user_id and task.get("assigned_user_id") != user_id:
        return None
    project = store["projects"].get(task.get("project_id"), {})
    client = store["clients"].get(task.get("client_id"), {})
    return {
        **task,
        "project_name": project.get("name", ""),
        "client_name": client.get("name", ""),
    }


def update_task_status(store: dict[str, Any], task_id: str, status: str, user_id: str = None) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    if user_id and task.get("assigned_user_id") != user_id:
        return None
    task["status"] = status
    task["updated_at"] = _now()
    project = store["projects"].get(task.get("project_id"), {})
    client = store["clients"].get(task.get("client_id"), {})
    return {
        **task,
        "project_name": project.get("name", ""),
        "client_name": client.get("name", ""),
    }


# Client services
def get_clients(store: dict[str, Any]) -> dict:
    items = list(store["clients"].values())
    items.sort(key=lambda i: i.get("name", "").lower())
    return {"items": items}


# Project services
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = []
    for item in paginated:
        client = store["clients"].get(item.get("client_id"), {})
        response_items.append({
            **item,
            "client_name": client.get("name", ""),
        })
    
    return {
        "items": response_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"), {})
    return {
        **project,
        "client_name": client.get("name", ""),
    }


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = _uuid()
    now = _now()
    client = store["clients"].get(data.client_id, {})
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return {
        **record,
        "client_name": client.get("name", ""),
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    client = store["clients"].get(project.get("client_id"), {})
    return {
        **project,
        "client_name": client.get("name", ""),
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    tasks_to_delete = [tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    return True


def archive_project(store: dict[str, Any], project_id: str, archived: bool) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["archived"] = archived
    project["updated_at"] = _now()
    client = store["clients"].get(project.get("client_id"), {})
    return {
        **project,
        "client_name": client.get("name", ""),
    }


# Agent services
def _calculate_completion(agent: dict, store: dict[str, Any]) -> int:
    percentage = 0
    if agent.get("name"):
        percentage += 10
    if agent.get("description"):
        percentage += 10
    if agent.get("instructions"):
        percentage += 20
    if agent.get("model_id"):
        percentage += 20
    if agent.get("prompt_examples") and len(agent["prompt_examples"]) > 0:
        percentage += 20
    knowledge_files = [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent["id"]]
    if knowledge_files:
        percentage += 20
    return min(percentage, 100)


def get_agents(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in (i.get("description") or "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = []
    for item in paginated:
        model = store["models"].get(item.get("model_id"), {})
        response_items.append({
            **item,
            "model_name": model.get("name"),
            "completion_percentage": _calculate_completion(item, store),
        })
    
    return {
        "items": response_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    model = store["models"].get(agent.get("model_id"), {})
    return {
        **agent,
        "model_name": model.get("name"),
        "completion_percentage": _calculate_completion(agent, store),
    }


def create_agent(store: dict[str, Any], data: AgentCreate, user_id: str) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon": data.icon,
        "instructions": None,
        "instruction_template": None,
        "model_id": None,
        "prompt_examples": [],
        "category": data.category,
        "status": "draft",
        "owner_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return {
        **record,
        "model_name": None,
        "completion_percentage": _calculate_completion(record, store),
    }


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = _now()
    model = store["models"].get(agent.get("model_id"), {})
    return {
        **agent,
        "model_name": model.get("name"),
        "completion_percentage": _calculate_completion(agent, store),
    }


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    files_to_delete = [fid for fid, f in store["knowledge_files"].items() if f.get("agent_id") == agent_id]
    for fid in files_to_delete:
        del store["knowledge_files"][fid]
    return True


def publish_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if not agent.get("name"):
        return {"error": "Agent must have a name to be published"}
    if not agent.get("instructions"):
        return {"error": "Agent must have instructions to be published"}
    if not agent.get("model_id"):
        return {"error": "Agent must have a model selected to be published"}
    
    agent["status"] = "published"
    agent["updated_at"] = _now()
    model = store["models"].get(agent.get("model_id"), {})
    return {
        **agent,
        "model_name": model.get("name"),
        "completion_percentage": _calculate_completion(agent, store),
    }


def preview_agent(store: dict[str, Any], agent_id: str, message: str) -> dict:
    agent = store["agents"].get(agent_id)
    instructions = agent.get("instructions") or "You are a helpful AI assistant."
    response = f"Based on my instructions: '{instructions[:50]}...', I would respond to '{message[:30]}...' with a helpful answer."
    return {
        "response": response,
        "response_time_ms": random.randint(100, 500),
    }


# Knowledge file services
def upload_agent_knowledge(store: dict[str, Any], agent_id: str, filename: str, file_type: str, file_size: int) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "agent_id": agent_id,
        "filename": filename,
        "file_type": file_type,
        "file_size_bytes": file_size,
        "storage_path": f"/storage/{agent_id}/{record_id}",
        "uploaded_at": now,
    }
    store["knowledge_files"][record_id] = record
    return record


def get_agent_knowledge(store: dict[str, Any], agent_id: str) -> dict:
    items = [f for f in store["knowledge_files"].values() if f.get("agent_id") == agent_id]
    return {"items": items}


def delete_agent_knowledge(store: dict[str, Any], agent_id: str, file_id: str) -> bool:
    file = store["knowledge_files"].get(file_id)
    if not file or file.get("agent_id") != agent_id:
        return False
    del store["knowledge_files"][file_id]
    return True


# Model services
def get_models(store: dict[str, Any]) -> dict:
    items = list(store["models"].values())
    return {"items": items}


# Chat services
def get_chats(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
    user_id: str = None,
) -> dict:
    items = list(store["chats"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str = None) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    if user_id and chat.get("user_id") != user_id:
        return None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    return {
        **chat,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: ChatCreate, user_id: str) -> dict:
    record_id = _uuid()
    now = _now()
    
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    if not title:
        title = "New Chat"
    
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "user_id": user_id,
        "archived": False,
        "last_message_at": None,
        "created_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        msg_id = _uuid()
        message = {
            "id": msg_id,
            "chat_id": record_id,
            "role": "user",
            "content": data.initial_message,
            "response_time_ms": None,
            "created_at": now,
        }
        store["chat_messages"][msg_id] = message
        record["last_message_at"] = now
    
    return record


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str = None) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat:
        return False
    if user_id and chat.get("user_id") != user_id:
        return False
    del store["chats"][chat_id]
    messages_to_delete = [mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, content: str, user_id: str = None) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    if user_id and chat.get("user_id") != user_id:
        return None
    
    now = _now()
    
    user_msg_id = _uuid()
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "response_time_ms": None,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    response_time = random.randint(50, 300)
    assistant_msg_id = _uuid()
    assistant_now = now + timedelta(milliseconds=response_time)
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"This is a simulated response to: {content[:50]}...",
        "response_time_ms": response_time,
        "created_at": assistant_now,
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    chat["last_message_at"] = assistant_now
    
    return assistant_message


def archive_chat(store: dict[str, Any], chat_id: str, archived: bool, user_id: str = None) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    if user_id and chat.get("user_id") != user_id:
        return None
    chat["archived"] = archived
    return chat


# Favorite services
def get_favorites(
    store: dict[str, Any],
    entity_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
    user_id: str = None,
) -> dict:
    items = list(store["favorites"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    response_items = []
    for item in paginated:
        entity_name = ""
        if item["entity_type"] == "agent":
            entity = store["agents"].get(item["entity_id"], {})
            entity_name = entity.get("name", "")
        elif item["entity_type"] == "project":
            entity = store["projects"].get(item["entity_id"], {})
            entity_name = entity.get("name", "")
        elif item["entity_type"] == "chat":
            entity = store["chats"].get(item["entity_id"], {})
            entity_name = entity.get("title", "")
        response_items.append({
            **item,
            "entity_name": entity_name,
        })
    
    return {
        "items": response_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], entity_type: str, entity_id: str, user_id: str) -> dict:
    for fav in store["favorites"].values():
        if fav.get("user_id") == user_id and fav.get("entity_type") == entity_type and fav.get("entity_id") == entity_id:
            return {"error": "Favorite already exists"}
    
    record_id = _uuid()
    now = _now()
    
    entity_name = ""
    if entity_type == "agent":
        entity = store["agents"].get(entity_id, {})
        entity_name = entity.get("name", "")
    elif entity_type == "project":
        entity = store["projects"].get(entity_id, {})
        entity_name = entity.get("name", "")
    elif entity_type == "chat":
        entity = store["chats"].get(entity_id, {})
        entity_name = entity.get("title", "")
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return {
        **record,
        "entity_name": entity_name,
    }


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str = None) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav:
        return False
    if user_id and fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Notification services
def get_notifications(
    store: dict[str, Any],
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
    user_id: str = None,
) -> dict:
    items = list(store["notifications"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    unread_count = sum(1 for i in items if not i.get("is_read"))
    
    if unread_only:
        items = [i for i in items if not i.get("is_read")]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
        "unread_count": unread_count,
    }


def mark_notification_read(store: dict[str, Any], notification_id: str, user_id: str = None) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    if user_id and notification.get("user_id") != user_id:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str = None) -> int:
    count = 0
    for notification in store["notifications"].values():
        if user_id and notification.get("user_id") != user_id:
            continue
        if not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return count


# Dashboard services
def get_dashboard_stats(store: dict[str, Any], user_id: str = None) -> dict:
    agents = list(store["agents"].values())
    if user_id:
        agents = [a for a in agents if a.get("owner_user_id") == user_id]
    
    total_agents = len(agents)
    published_agents = sum(1 for a in agents if a.get("status") == "published")
    
    total_projects = len(store["projects"])
    
    tasks = list(store["tasks"].values())
    if user_id:
        tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    pending_tasks = sum(1 for t in tasks if t.get("status") != "Completed")
    
    chats = list(store["chats"].values())
    if user_id:
        chats = [c for c in chats if c.get("user_id") == user_id]
    seven_days_ago = _now() - timedelta(days=7)
    recent_chats_count = sum(1 for c in chats if c.get("created_at") and c["created_at"] >= seven_days_ago)
    
    return {
        "total_agents": total_agents,
        "published_agents": published_agents,
        "total_projects": total_projects,
        "pending_tasks": pending_tasks,
        "recent_chats_count": recent_chats_count,
    }


# Connector services
def get_connectors(store: dict[str, Any]) -> dict:
    items = list(store["connectors"].values())
    return {"items": items}


# User services
def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Seed data
def seed_data() -> None:
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    # Seed user
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "title": "Senior Developer",
        "avatar_url": None,
        "created_at": now,
    }
    
    # Seed clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation"},
        {"name": "TechStart Inc"},
        {"name": "Global Finance Ltd"},
        {"name": "Healthcare Plus"},
    ]
    for cdata in clients_data:
        cid = _uuid()
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            "name": cdata["name"],
            "created_at": now - timedelta(days=random.randint(30, 90)),
        }
    
    # Seed projects
    project_ids = []
    projects_data = [
        {"name": "Website Redesign", "description": "Complete overhaul of company website", "client_idx": 0},
        {"name": "Mobile App Development", "description": "Native iOS and Android application", "client_idx": 1},
        {"name": "Data Migration", "description": "Legacy system to cloud migration", "client_idx": 2},
        {"name": "Security Audit", "description": "Comprehensive security assessment", "client_idx": 3},
    ]
    for pdata in projects_data:
        pid = _uuid()
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            "name": pdata["name"],
            "description": pdata["description"],
            "client_id": client_ids[pdata["client_idx"]],
            "archived": False,
            "created_at": now - timedelta(days=random.randint(10, 60)),
            "updated_at": now - timedelta(days=random.randint(1, 10)),
        }
    
    # Seed tasks
    task_types = ["Review", "Approve", "Input Required"]
    step_names = ["Requirements Analysis", "Design Review", "Code Review", "Testing", "Deployment"]
    for i in range(8):
        tid = _uuid()
        store["tasks"][tid] = {
            "id": tid,
            "client_id": client_ids[i % len(client_ids)],
            "project_id": project_ids[i % len(project_ids)],
            "step_name": step_names[i % len(step_names)],
            "task_type": task_types[i % len(task_types)],
            "status": "Mark as completed" if i < 6 else "Completed",
            "assigned_user_id": user_id,
            "assigned_at": now - timedelta(days=random.randint(1, 14)),
            "created_at": now - timedelta(days=random.randint(1, 14)),
            "updated_at": now - timedelta(days=random.randint(0, 3)),
        }
    
    # Seed models
    models_data = [
        {"name": "GPT-4", "description": "Most capable model for complex tasks", "is_recommended": True},
        {"name": "GPT-3.5 Turbo", "description": "Fast and efficient for most tasks", "is_recommended": False},
        {"name": "Claude 3 Opus", "description": "Excellent for analysis and writing", "is_recommended": True},
        {"name": "Claude 3 Sonnet", "description": "Balanced performance and speed", "is_recommended": False},
    ]
    model_ids = []
    for mdata in models_data:
        mid = _uuid()
        model_ids.append(mid)
        store["models"][mid] = {
            "id": mid,
            "name": mdata["name"],
            "description": mdata["description"],
            "is_recommended": mdata["is_recommended"],
        }
    
    # Seed agents
    agents_data = [
        {
            "name": "Research Assistant",
            "description": "Helps with research and analysis tasks",
            "icon": "search",
            "instructions": "You are a research assistant. Help users find and analyze information.",
            "category": "Research",
            "status": "published",
            "model_id": model_ids[0],
        },
        {
            "name": "Data Analyst",
            "description": "Analyzes data and generates insights",
            "icon": "chart",
            "instructions": "You are a data analyst. Help users understand their data.",
            "category": "Data Analysis",
            "status": "published",
            "model_id": model_ids[2],
        },
        {
            "name": "Customer Support Bot",
            "description": "Handles customer inquiries",
            "icon": "headset",
            "instructions": None,
            "category": "Support",
            "status": "draft",
            "model_id": None,
        },
    ]
    agent_ids = []
    for adata in agents_data:
        aid = _uuid()
        agent_ids.append(aid)
        store["agents"][aid] = {
            "id": aid,
            "name": adata["name"],
            "description": adata["description"],
            "icon": adata["icon"],
            "instructions": adata["instructions"],
            "instruction_template": None,
            "model_id": adata["model_id"],
            "prompt_examples": ["What can you help me with?", "Analyze this data"],
            "category": adata["category"],
            "status": adata["status"],
            "owner_user_id": user_id,
            "created_at": now - timedelta(days=random.randint(5, 30)),
            "updated_at": now - timedelta(days=random.randint(0, 5)),
        }
    
    # Seed chats
    chats_data = [
        {"title": "Research on AI trends", "agent_id": agent_ids[0]},
        {"title": "Q3 Sales Analysis", "agent_id": agent_ids[1]},
        {"title": "General inquiry", "agent_id": None},
    ]
    chat_ids = []
    for cdata in chats_data:
        cid = _uuid()
        chat_ids.append(cid)
        store["chats"][cid] = {
            "id": cid,
            "title": cdata["title"],
            "project_id": None,
            "agent_id": cdata["agent_id"],
            "user_id": user_id,
            "archived": False,
            "last_message_at": now - timedelta(hours=random.randint(1, 48)),
            "created_at": now - timedelta(days=random.randint(1, 7)),
        }
    
    # Seed chat messages
    for chat_id in chat_ids:
        msg1_id = _uuid()
        store["chat_messages"][msg1_id] = {
            "id": msg1_id,
            "chat_id": chat_id,
            "role": "user",
            "content": "Hello, I need some help with my project.",
            "response_time_ms": None,
            "created_at": now - timedelta(hours=2),
        }
        msg2_id = _uuid()
        store["chat_messages"][msg2_id] = {
            "id": msg2_id,
            "chat_id": chat_id,
            "role": "assistant",
            "content": "Hello! I'd be happy to help. What would you like to know?",
            "response_time_ms": 150,
            "created_at": now - timedelta(hours=2, minutes=-1),
        }
    
    # Seed notifications
    notifications_data = [
        {"title": "New task assigned", "message": "You have been assigned a new Review task", "type": "info"},
        {"title": "Agent published", "message": "Research Assistant is now live", "type": "success"},
        {"title": "Project deadline", "message": "Website Redesign deadline is approaching", "type": "warning"},
    ]
    for ndata in notifications_data:
        nid = _uuid()
        store["notifications"][nid] = {
            "id": nid,
            "user_id": user_id,
            "title": ndata["title"],
            "message": ndata["message"],
            "type": ndata["type"],
            "is_read": False,
            "created_at": now - timedelta(hours=random.randint(1, 24)),
        }
    
    # Seed connectors
    connectors_data = [
        {"name": "Slack", "description": "Connect with Slack workspaces", "icon": "slack", "is_available": True},
        {"name": "Microsoft Teams", "description": "Integrate with MS Teams", "icon": "teams", "is_available": True},
        {"name": "Google Drive", "description": "Access Google Drive files", "icon": "drive", "is_available": True},
        {"name": "Salesforce", "description": "CRM integration", "icon": "salesforce", "is_available": False},
    ]
    for codata in connectors_data:
        coid = _uuid()
        store["connectors"][coid] = {
            "id": coid,
            "name": codata["name"],
            "description": codata["description"],
            "icon": codata["icon"],
            "is_available": codata["is_available"],
        }