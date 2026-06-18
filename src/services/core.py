"""Core business logic using in-memory store."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate, ChatCreate, MessageCreate,
    AgentCreate, AgentUpdate, AgentInstructionsRequest, AgentIntelligenceRequest,
    AgentKnowledgeRequest, AgentPreviewRequest, AgentPublishRequest, FavoriteCreate
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


# ============== Tasks ==============
def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: str = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter out tasks where project is deleted
    valid_project_ids = set(store["projects"].keys())
    items = [t for t in items if t.get("project_id") in valid_project_ids]
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]
    
    if client_id:
        items = [t for t in items if t.get("client_id") == client_id]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    if task_type:
        items = [t for t in items if t.get("task_type") == task_type]
    if status:
        items = [t for t in items if t.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    task["status"] = status
    task["updated_at"] = _now()
    if status == "Completed":
        task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    return task


# ============== Clients ==============
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("name", "")).lower()]
    
    items.sort(key=lambda c: c.get("name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


# ============== Projects ==============
def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in str(p.get("name", "")).lower()]
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    if status:
        items = [p for p in items if p.get("status") == status]
    
    # Compute task_count
    for p in items:
        p["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == p["id"])
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    client = store["clients"].get(data.client_id)
    client_name = client["name"] if client else "Unknown"
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client_name,
        "status": "Active",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "client_id":
            project[field] = value
    project["updated_at"] = _now()
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["status"] = "Archived"
    project["updated_at"] = _now()
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


# ============== Chats ==============
def get_chats(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["chats"].values())
    
    items = [c for c in items if c.get("is_archived", False) == is_archived]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("title", "")).lower()]
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    # Compute message_count and last_message_at
    for c in items:
        messages = [m for m in store["messages"].values() if m.get("chat_id") == c["id"]]
        c["message_count"] = len(messages)
        if messages:
            c["last_message_at"] = max(m.get("created_at", datetime.min) for m in messages)
        else:
            c["last_message_at"] = None
    
    items.sort(key=lambda c: c.get("updated_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at", datetime.min))
    
    # Attach attachments to messages
    for msg in messages:
        attachments = []
        msg_attachments = [ma for ma in store["message_attachments"].values() if ma.get("message_id") == msg["id"]]
        for ma in msg_attachments:
            file = store["files"].get(ma.get("file_id"))
            if file:
                attachments.append(file)
        msg["attachments"] = attachments
    
    chat_copy = dict(chat)
    chat_copy["messages"] = messages
    return chat_copy


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    title = data.title if data.title else f"New Chat - {now.strftime('%Y-%m-%d %H:%M')}"
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None
    
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        _create_message(store, record_id, "user", data.initial_message)
        _create_message(store, record_id, "assistant", f"Thank you for your message. I'm here to help you with your request.")
        record["message_count"] = 2
        record["last_message_at"] = _now()
    
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    # Delete associated messages
    msg_ids = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["messages"][mid]
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    chat["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
    return chat


def _create_message(store: dict[str, Any], chat_id: str, role: str, content: str, attachment_ids: list = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["messages"][record_id] = record
    
    if attachment_ids:
        for file_id in attachment_ids:
            ma_id = str(uuid.uuid4())
            store["message_attachments"][ma_id] = {
                "id": ma_id,
                "message_id": record_id,
                "file_id": file_id,
                "created_at": now,
            }
    
    return record


def send_message(store: dict[str, Any], chat_id: str, data: MessageCreate) -> dict:
    # Create user message
    user_msg = _create_message(store, chat_id, "user", data.content, data.attachment_ids)
    
    # Create AI response
    ai_response = f"I've received your message: \"{data.content[:50]}{'...' if len(data.content) > 50 else ''}\". How can I help you further?"
    ai_msg = _create_message(store, chat_id, "assistant", ai_response)
    
    # Update chat
    chat = store["chats"].get(chat_id)
    if chat:
        chat["updated_at"] = _now()
        chat["message_count"] = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat_id)
        chat["last_message_at"] = _now()
    
    # Attach attachments to response
    attachments = []
    if data.attachment_ids:
        for file_id in data.attachment_ids:
            file = store["files"].get(file_id)
            if file:
                attachments.append(file)
    ai_msg["attachments"] = attachments
    
    return ai_msg


# ============== Agents ==============
def get_agents(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    status: str = None,
    created_by_me: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["agents"].values())
    
    if search:
        search_lower = search.lower()
        items = [a for a in items if (
            search_lower in str(a.get("name", "")).lower() or
            search_lower in str(a.get("description", "")).lower()
        )]
    if category:
        items = [a for a in items if a.get("category") == category]
    if status:
        items = [a for a in items if a.get("status") == status]
    if created_by_me is not None:
        default_user_id = list(store["users"].values())[0]["id"] if store["users"] else None
        if created_by_me and default_user_id:
            items = [a for a in items if a.get("created_by_id") == default_user_id]
    
    reverse = (order == "desc")
    if sort_by == "usage_count":
        items.sort(key=lambda i: i.get("usage_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_agent_detail(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    agent_copy = dict(agent)
    
    # Get connectors
    connector_links = [ac for ac in store["agent_connectors"].values() if ac.get("agent_id") == agent_id]
    connectors = []
    for link in connector_links:
        connector = store["connectors"].get(link.get("connector_id"))
        if connector:
            connectors.append(connector)
    agent_copy["connectors"] = connectors
    
    # Get knowledge files
    file_links = [af for af in store["agent_knowledge_files"].values() if af.get("agent_id") == agent_id]
    files = []
    for link in file_links:
        file = store["files"].get(link.get("file_id"))
        if file:
            files.append(file)
    agent_copy["knowledge_files"] = files
    
    # Get model name
    if agent_copy.get("model_id"):
        model = store["models"].get(agent_copy["model_id"])
        agent_copy["model_name"] = model["name"] if model else None
    else:
        agent_copy["model_name"] = None
    
    return agent_copy


def create_agent(store: dict[str, Any], data: AgentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    default_user = list(store["users"].values())[0] if store["users"] else None
    created_by_id = default_user["id"] if default_user else str(uuid.uuid4())
    created_by_name = default_user["name"] if default_user else "System"
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "icon_url": data.icon_url,
        "category": data.category,
        "status": "Draft",
        "instructions": None,
        "system_prompt": None,
        "model_id": None,
        "temperature": None,
        "max_tokens": None,
        "tools": [],
        "visibility": "Private",
        "usage_count": 0,
        "created_by_id": created_by_id,
        "created_by_name": created_by_name,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    return record


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdate) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        agent[field] = value
    agent["updated_at"] = _now()
    return get_agent_detail(store, agent_id)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    # Delete connector links
    link_ids = [ac["id"] for ac in store["agent_connectors"].values() if ac.get("agent_id") == agent_id]
    for lid in link_ids:
        del store["agent_connectors"][lid]
    # Delete knowledge file links
    file_link_ids = [af["id"] for af in store["agent_knowledge_files"].values() if af.get("agent_id") == agent_id]
    for flid in file_link_ids:
        del store["agent_knowledge_files"][flid]
    del store["agents"][agent_id]
    return True


def update_agent_instructions(store: dict[str, Any], agent_id: str, data: AgentInstructionsRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    if data.instructions is not None:
        agent["instructions"] = data.instructions
    if data.system_prompt is not None:
        agent["system_prompt"] = data.system_prompt
    agent["updated_at"] = _now()
    return get_agent_detail(store, agent_id)


def update_agent_intelligence(store: dict[str, Any], agent_id: str, data: AgentIntelligenceRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if data.model_id is not None:
        agent["model_id"] = data.model_id
    if data.temperature is not None:
        agent["temperature"] = data.temperature
    if data.max_tokens is not None:
        agent["max_tokens"] = data.max_tokens
    if data.tools is not None:
        agent["tools"] = data.tools
    
    # Replace connector associations
    if data.connector_ids is not None:
        # Remove old links
        old_link_ids = [ac["id"] for ac in store["agent_connectors"].values() if ac.get("agent_id") == agent_id]
        for lid in old_link_ids:
            del store["agent_connectors"][lid]
        # Add new links
        now = _now()
        for cid in data.connector_ids:
            link_id = str(uuid.uuid4())
            store["agent_connectors"][link_id] = {
                "id": link_id,
                "agent_id": agent_id,
                "connector_id": cid,
                "created_at": now,
            }
    
    agent["updated_at"] = _now()
    return get_agent_detail(store, agent_id)


def update_agent_knowledge(store: dict[str, Any], agent_id: str, data: AgentKnowledgeRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    if data.knowledge_file_ids is not None:
        # Remove old links
        old_link_ids = [af["id"] for af in store["agent_knowledge_files"].values() if af.get("agent_id") == agent_id]
        for lid in old_link_ids:
            del store["agent_knowledge_files"][lid]
        # Add new links
        now = _now()
        for fid in data.knowledge_file_ids:
            link_id = str(uuid.uuid4())
            store["agent_knowledge_files"][link_id] = {
                "id": link_id,
                "agent_id": agent_id,
                "file_id": fid,
                "created_at": now,
            }
    
    agent["updated_at"] = _now()
    return get_agent_detail(store, agent_id)


def preview_agent(store: dict[str, Any], agent_id: str, data: AgentPreviewRequest) -> dict:
    agent = store["agents"].get(agent_id)
    agent["usage_count"] = agent.get("usage_count", 0) + 1
    
    response_text = f"Preview response for agent '{agent.get('name', 'Unknown')}': Based on your prompt \"{data.prompt[:100]}{'...' if len(data.prompt) > 100 else ''}\", I would recommend..."
    
    return {
        "response": response_text,
        "tokens_used": len(data.prompt.split()) * 2 + 50,
        "latency_ms": 150,
    }


def publish_agent(store: dict[str, Any], agent_id: str, data: AgentPublishRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    agent["status"] = "Published"
    agent["visibility"] = data.visibility
    agent["published_at"] = _now()
    agent["updated_at"] = _now()
    return get_agent_detail(store, agent_id)


def clone_agent(store: dict[str, Any], agent_id: str) -> dict:
    original = store["agents"].get(agent_id)
    record_id = str(uuid.uuid4())
    now = _now()
    
    default_user = list(store["users"].values())[0] if store["users"] else None
    created_by_id = default_user["id"] if default_user else str(uuid.uuid4())
    created_by_name = default_user["name"] if default_user else "System"
    
    record = {
        "id": record_id,
        "name": f"{original.get('name', 'Agent')} (Copy)",
        "description": original.get("description"),
        "icon_url": original.get("icon_url"),
        "category": original.get("category"),
        "status": "Draft",
        "instructions": original.get("instructions"),
        "system_prompt": original.get("system_prompt"),
        "model_id": original.get("model_id"),
        "temperature": original.get("temperature"),
        "max_tokens": original.get("max_tokens"),
        "tools": original.get("tools", []).copy(),
        "visibility": "Private",
        "usage_count": 0,
        "created_by_id": created_by_id,
        "created_by_name": created_by_name,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    
    # Copy connector associations
    for ac in store["agent_connectors"].values():
        if ac.get("agent_id") == agent_id:
            link_id = str(uuid.uuid4())
            store["agent_connectors"][link_id] = {
                "id": link_id,
                "agent_id": record_id,
                "connector_id": ac.get("connector_id"),
                "created_at": now,
            }
    
    # Copy knowledge file associations
    for af in store["agent_knowledge_files"].values():
        if af.get("agent_id") == agent_id:
            link_id = str(uuid.uuid4())
            store["agent_knowledge_files"][link_id] = {
                "id": link_id,
                "agent_id": record_id,
                "file_id": af.get("file_id"),
                "created_at": now,
            }
    
    return record


# ============== Favorites ==============
def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Resolve item_name
    for fav in items:
        item_type_val = fav.get("item_type")
        item_id = fav.get("item_id")
        if item_type_val == "agent":
            item = store["agents"].get(item_id)
            fav["item_name"] = item.get("name") if item else "Unknown"
        elif item_type_val == "project":
            item = store["projects"].get(item_id)
            fav["item_name"] = item.get("name") if item else "Unknown"
        elif item_type_val == "chat":
            item = store["chats"].get(item_id)
            fav["item_name"] = item.get("title") if item else "Unknown"
    
    items.sort(key=lambda f: f.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    # Get item name
    item_name = None
    if data.item_type == "agent":
        item = store["agents"].get(data.item_id)
        item_name = item.get("name") if item else None
    elif data.item_type == "project":
        item = store["projects"].get(data.item_id)
        item_name = item.get("name") if item else None
    elif data.item_type == "chat":
        item = store["chats"].get(data.item_id)
        item_name = item.get("title") if item else None
    
    record = {
        "id": record_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============== Notifications ==============
def get_notifications(
    store: dict[str, Any],
    is_read: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["notifications"].values())
    
    if is_read is not None:
        items = [n for n in items if n.get("is_read") == is_read]
    
    items.sort(key=lambda n: n.get("created_at", datetime.min), reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() if not n.get("is_read", False))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        },
        "unread_count": unread_count
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> int:
    count = 0
    for notification in store["notifications"].values():
        if not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return count


# ============== Dashboard ==============
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    agents = list(store["agents"].values())
    chats = list(store["chats"].values())
    
    pending_tasks = sum(1 for t in tasks if t.get("status") != "Completed")
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    published_agents = sum(1 for a in agents if a.get("status") == "Published")
    
    now = _now()
    week_ago = now - timedelta(days=7)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    recent_chats = sum(1 for c in chats if c.get("created_at") and c["created_at"] >= week_ago)
    
    tasks_completed_today = sum(
        1 for t in tasks 
        if t.get("status") == "Completed" and t.get("completed_at") and t["completed_at"] >= today_start
    )
    tasks_completed_week = sum(
        1 for t in tasks 
        if t.get("status") == "Completed" and t.get("completed_at") and t["completed_at"] >= week_ago
    )
    
    return {
        "pending_tasks": pending_tasks,
        "active_projects": active_projects,
        "published_agents": published_agents,
        "recent_chats": recent_chats,
        "tasks_completed_today": tasks_completed_today,
        "tasks_completed_week": tasks_completed_week,
    }


# ============== Connectors ==============
def get_connectors(store: dict[str, Any], category: str = None) -> dict:
    items = list(store["connectors"].values())
    
    if category:
        items = [c for c in items if c.get("category") == category]
    
    return {"items": items}


# ============== Models ==============
def get_models(store: dict[str, Any]) -> dict:
    items = list(store["models"].values())
    return {"items": items}


# ============== Files ==============
def upload_file(store: dict[str, Any], filename: str, mime_type: str, size_bytes: int, purpose: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    record = {
        "id": record_id,
        "filename": filename,
        "mime_type": mime_type,
        "size_bytes": size_bytes,
        "purpose": purpose,
        "storage_path": f"/storage/{record_id}/{filename}",
        "url": f"/api/v1/files/{record_id}",
        "created_at": now,
    }
    store["files"][record_id] = record
    return record


# ============== User ==============
def get_user_profile(store: dict[str, Any]) -> dict:
    users = list(store["users"].values())
    if users:
        return users[0]
    return {
        "id": str(uuid.uuid4()),
        "name": "Default User",
        "email": "user@example.com",
        "title": None,
        "avatar_url": None,
        "created_at": _now(),
    }


# ============== Seed Data ==============
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return
    
    now = _now()
    
    # Create users
    user1_id = str(uuid.uuid4())
    store["users"][user1_id] = {
        "id": user1_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "title": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    user2_id = str(uuid.uuid4())
    store["users"][user2_id] = {
        "id": user2_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "title": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "created_at": now,
        "updated_at": now,
    }
    
    client2_id = str(uuid.uuid4())
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Tech Industries",
        "created_at": now,
        "updated_at": now,
    }
    
    client3_id = str(uuid.uuid4())
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Pinnacle Financial Services",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation program to modernize core business processes",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "Active",
        "task_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }
    
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Cloud Migration Strategy",
        "description": "Strategic assessment and planning for cloud infrastructure migration",
        "client_id": client2_id,
        "client_name": "Global Tech Industries",
        "status": "Active",
        "task_count": 0,
        "created_at": now - timedelta(days=15),
        "updated_at": now,
    }
    
    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Risk Assessment Framework",
        "description": "Development of comprehensive risk assessment and mitigation framework",
        "client_id": client3_id,
        "client_name": "Pinnacle Financial Services",
        "status": "Completed",
        "task_count": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    step1_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id,
        "project_id": project1_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_name": "Digital Transformation Initiative",
        "step_id": step1_id,
        "step_name": "Requirements Analysis",
        "task_type": "Review",
        "status": "Mark as completed",
        "assigned_to_id": user1_id,
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now,
    }
    
    task2_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    store["tasks"][task2_id] = {
        "id": task2_id,
        "project_id": project1_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_name": "Digital Transformation Initiative",
        "step_id": step2_id,
        "step_name": "Stakeholder Alignment",
        "task_type": "Approve",
        "status": "Mark as completed",
        "assigned_to_id": user1_id,
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now,
    }
    
    task3_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    store["tasks"][task3_id] = {
        "id": task3_id,
        "project_id": project2_id,
        "client_id": client2_id,
        "client_name": "Global Tech Industries",
        "project_name": "Cloud Migration Strategy",
        "step_id": step3_id,
        "step_name": "Infrastructure Assessment",
        "task_type": "Input Required",
        "status": "Mark as completed",
        "assigned_to_id": user1_id,
        "assigned_at": now - timedelta(hours=12),
        "completed_at": None,
        "created_at": now - timedelta(hours=12),
        "updated_at": now,
    }
    
    task4_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    store["tasks"][task4_id] = {
        "id": task4_id,
        "project_id": project2_id,
        "client_id": client2_id,
        "client_name": "Global Tech Industries",
        "project_name": "Cloud Migration Strategy",
        "step_id": step4_id,
        "step_name": "Cost Analysis Review",
        "task_type": "Review",
        "status": "Completed",
        "assigned_to_id": user1_id,
        "assigned_at": now - timedelta(days=3),
        "completed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create AI models
    model1_id = str(uuid.uuid4())
    store["models"][model1_id] = {
        "id": model1_id,
        "name": "GPT-4 Turbo",
        "provider": "OpenAI",
        "description": "Most capable GPT-4 model with improved instruction following",
        "max_tokens": 128000,
        "supports_vision": True,
        "supports_function_calling": True,
        "created_at": now,
    }
    
    model2_id = str(uuid.uuid4())
    store["models"][model2_id] = {
        "id": model2_id,
        "name": "Claude 3 Opus",
        "provider": "Anthropic",
        "description": "Most intelligent Claude model for highly complex tasks",
        "max_tokens": 200000,
        "supports_vision": True,
        "supports_function_calling": True,
        "created_at": now,
    }
    
    model3_id = str(uuid.uuid4())
    store["models"][model3_id] = {
        "id": model3_id,
        "name": "Gemini Pro",
        "provider": "Google",
        "description": "Advanced multimodal AI model",
        "max_tokens": 32000,
        "supports_vision": True,
        "supports_function_calling": True,
        "created_at": now,
    }
    
    # Create connectors
    connector1_id = str(uuid.uuid4())
    store["connectors"][connector1_id] = {
        "id": connector1_id,
        "name": "PostgreSQL",
        "description": "Connect to PostgreSQL databases for data retrieval",
        "category": "Database",
        "icon_url": None,
        "is_configured": True,
        "created_at": now,
    }
    
    connector2_id = str(uuid.uuid4())
    store["connectors"][connector2_id] = {
        "id": connector2_id,
        "name": "Salesforce",
        "description": "Integrate with Salesforce CRM data",
        "category": "API",
        "icon_url": None,
        "is_configured": False,
        "created_at": now,
    }
    
    connector3_id = str(uuid.uuid4())
    store["connectors"][connector3_id] = {
        "id": connector3_id,
        "name": "AWS S3",
        "description": "Access files stored in Amazon S3 buckets",
        "category": "Cloud",
        "icon_url": None,
        "is_configured": True,
        "created_at": now,
    }
    
    connector4_id = str(uuid.uuid4())
    store["connectors"][connector4_id] = {
        "id": connector4_id,
        "name": "SharePoint",
        "description": "Connect to Microsoft SharePoint document libraries",
        "category": "File",
        "icon_url": None,
        "is_configured": False,
        "created_at": now,
    }
    
    # Create agents
    agent1_id = str(uuid.uuid4())
    store["agents"][agent1_id] = {
        "id": agent1_id,
        "name": "Strategic Planning Assistant",
        "description": "AI assistant specialized in strategic planning and business analysis",
        "icon_url": None,
        "category": "Strategy",
        "status": "Published",
        "instructions": "Help users develop comprehensive strategic plans by analyzing market conditions, competitive landscape, and organizational capabilities.",
        "system_prompt": "You are a strategic planning expert with deep knowledge of business strategy frameworks including Porter's Five Forces, SWOT analysis, and Blue Ocean Strategy.",
        "model_id": model1_id,
        "temperature": 0.7,
        "max_tokens": 4000,
        "tools": ["web_search", "document_analysis"],
        "visibility": "Organization",
        "usage_count": 127,
        "created_by_id": user1_id,
        "created_by_name": "John Smith",
        "published_at": now - timedelta(days=20),
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=20),
    }
    
    agent2_id = str(uuid.uuid4())
    store["agents"][agent2_id] = {
        "id": agent2_id,
        "name": "Financial Analyst Pro",
        "description": "Advanced financial analysis and reporting assistant",
        "icon_url": None,
        "category": "Finance",
        "status": "Published",
        "instructions": "Perform detailed financial analysis including ratio analysis, trend analysis, and financial forecasting.",
        "system_prompt": "You are a senior financial analyst with expertise in corporate finance, valuation, and financial modeling.",
        "model_id": model2_id,
        "temperature": 0.5,
        "max_tokens": 8000,
        "tools": ["calculator", "chart_generation"],
        "visibility": "Public",
        "usage_count": 89,
        "created_by_id": user2_id,
        "created_by_name": "Sarah Johnson",
        "published_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=10),
    }
    
    agent3_id = str(uuid.uuid4())
    store["agents"][agent3_id] = {
        "id": agent3_id,
        "name": "Tech Architecture Advisor",
        "description": "Expert guidance on technology architecture and infrastructure decisions",
        "icon_url": None,
        "category": "Technology",
        "status": "Draft",
        "instructions": None,
        "system_prompt": None,
        "model_id": None,
        "temperature": None,
        "max_tokens": None,
        "tools": [],
        "visibility": "Private",
        "usage_count": 0,
        "created_by_id": user1_id,
        "created_by_name": "John Smith",
        "published_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Strategic Planning Discussion",
        "user_id": user1_id,
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=6),
    }
    
    chat2_id = str(uuid.uuid4())
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Cloud Migration Analysis",
        "user_id": user1_id,
        "project_id": project2_id,
        "project_name": "Cloud Migration Strategy",
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=2),
    }
    
    chat3_id = str(uuid.uuid4())
    store["chats"][chat3_id] = {
        "id": chat3_id,
        "title": "General Q&A Session",
        "user_id": user1_id,
        "project_id": None,
        "project_name": None,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=1),
    }
    
    # Create messages for chat1
    msg1_id = str(uuid.uuid4())
    store["messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key considerations for digital transformation in a traditional manufacturing company?",
        "created_at": now - timedelta(hours=6, minutes=30),
    }
    
    msg2_id = str(uuid.uuid4())
    store["messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "For a traditional manufacturing company embarking on digital transformation, there are several key considerations:\n\n1. **Legacy System Integration**: Assess existing systems and plan for integration or replacement\n2. **Workforce Readiness**: Evaluate skills gaps and develop training programs\n3. **Data Strategy**: Establish data governance and analytics capabilities\n4. **Change Management**: Build organizational buy-in and manage resistance\n5. **ROI Measurement**: Define clear metrics for measuring transformation success",
        "created_at": now - timedelta(hours=6, minutes=28),
    }
    
    store["chats"][chat1_id]["message_count"] = 2
    store["chats"][chat1_id]["last_message_at"] = now - timedelta(hours=6, minutes=28)
    
    # Create notifications
    notif1_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user1_id,
        "title": "New Task Assigned",
        "message": "You have been assigned to review the Requirements Analysis for Digital Transformation Initiative",
        "notification_type": "task_assigned",
        "is_read": False,
        "action_url": f"/tasks/{task1_id}",
        "created_at": now - timedelta(days=2),
    }
    
    notif2_id = str(uuid.uuid4())
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user1_id,
        "title": "Agent Published",
        "message": "Strategic Planning Assistant has been published to the marketplace",
        "notification_type": "agent_published",
        "is_read": True,
        "action_url": f"/agents/{agent1_id}",
        "created_at": now - timedelta(days=20),
    }
    
    notif3_id = str(uuid.uuid4())
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user1_id,
        "title": "Project Update",
        "message": "Risk Assessment Framework project has been marked as completed",
        "notification_type": "project_update",
        "is_read": False,
        "action_url": f"/projects/{project3_id}",
        "created_at": now - timedelta(days=5),
    }
    
    # Create files
    file1_id = str(uuid.uuid4())
    store["files"][file1_id] = {
        "id": file1_id,
        "filename": "strategy_framework.pdf",
        "mime_type": "application/pdf",
        "size_bytes": 2456789,
        "purpose": "knowledge",
        "storage_path": f"/storage/{file1_id}/strategy_framework.pdf",
        "url": f"/api/v1/files/{file1_id}",
        "user_id": user1_id,
        "created_at": now - timedelta(days=25),
    }
    
    file2_id = str(uuid.uuid4())
    store["files"][file2_id] = {
        "id": file2_id,
        "filename": "financial_models.xlsx",
        "mime_type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "size_bytes": 1234567,
        "purpose": "knowledge",
        "storage_path": f"/storage/{file2_id}/financial_models.xlsx",
        "url": f"/api/v1/files/{file2_id}",
        "user_id": user2_id,
        "created_at": now - timedelta(days=15),
    }
    
    # Link knowledge files to agents
    link1_id = str(uuid.uuid4())
    store["agent_knowledge_files"][link1_id] = {
        "id": link1_id,
        "agent_id": agent1_id,
        "file_id": file1_id,
        "created_at": now - timedelta(days=25),
    }
    
    link2_id = str(uuid.uuid4())
    store["agent_knowledge_files"][link2_id] = {
        "id": link2_id,
        "agent_id": agent2_id,
        "file_id": file2_id,
        "created_at": now - timedelta(days=15),
    }
    
    # Link connectors to agents
    ac_link1_id = str(uuid.uuid4())
    store["agent_connectors"][ac_link1_id] = {
        "id": ac_link1_id,
        "agent_id": agent2_id,
        "connector_id": connector1_id,
        "created_at": now - timedelta(days=15),
    }
    
    # Create favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user1_id,
        "item_type": "agent",
        "item_id": agent1_id,
        "item_name": "Strategic Planning Assistant",
        "created_at": now - timedelta(days=18),
    }
    
    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": user1_id,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "Digital Transformation Initiative",
        "created_at": now - timedelta(days=28),
    }