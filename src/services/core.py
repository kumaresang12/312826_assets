import uuid
from datetime import datetime
from typing import Any, Optional, List
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    AgentCreateRequest, AgentUpdateRequest,
    ChatCreateRequest, ChatUpdateRequest,
)


def _now() -> datetime:
    return datetime.utcnow()


def _paginate(items: list, page: int, page_size: int) -> dict:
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


# Task Services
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
    user_id: str = None,
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by user
    if user_id:
        items = [t for t in items if t.get("assigned_to_id") == user_id]
    
    # Exclude tasks where project/client doesn't exist
    items = [t for t in items if t.get("client_id") in store["clients"] and t.get("project_id") in store["projects"]]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    # Filters
    if client_id:
        items = [t for t in items if t.get("client_id") == client_id]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    if task_type:
        items = [t for t in items if t.get("task_type") == task_type]
    if status:
        items = [t for t in items if t.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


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


# Client Services
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    items.sort(key=lambda c: c.get("name", ""))
    return _paginate(items, page, page_size)


# Project Services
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
    
    # Enrich with client name
    for p in items:
        client = store["clients"].get(p.get("client_id"))
        p["client_name"] = client["name"] if client else "Unknown"
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    if status:
        items = [p for p in items if p.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else "Unknown"
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "Active",
        "client_name": client["name"] if client else "Unknown",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "client_id":  # client_id is immutable
            project[field] = value
    project["updated_at"] = _now()
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else "Unknown"
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project:
        return False
    project["status"] = "Archived"
    project["updated_at"] = _now()
    return True


# Agent Services
def _enrich_agent(store: dict[str, Any], agent: dict) -> dict:
    model = store["models"].get(agent.get("model_id"))
    agent["model_name"] = model["name"] if model else None
    user = store["users"].get(agent.get("created_by_id"))
    agent["created_by_name"] = user["name"] if user else "Unknown"
    
    # Get knowledge files
    knowledge_files = []
    for akf in store["agent_knowledge_files"].values():
        if akf.get("agent_id") == agent["id"]:
            file = store["files"].get(akf.get("file_id"))
            if file:
                knowledge_files.append(file)
    agent["knowledge_files"] = knowledge_files
    
    # Get connectors
    connectors = []
    for ac in store["agent_connectors"].values():
        if ac.get("agent_id") == agent["id"]:
            connector = store["connectors"].get(ac.get("connector_id"))
            if connector:
                connectors.append(connector)
    agent["connectors"] = connectors
    
    return agent


def get_agents(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["agents"].values())
    
    for agent in items:
        _enrich_agent(store, agent)
    
    if search:
        search_lower = search.lower()
        items = [a for a in items if (
            search_lower in a.get("name", "").lower() or
            search_lower in (a.get("description") or "").lower()
        )]
    if category:
        items = [a for a in items if a.get("category") == category]
    if status:
        items = [a for a in items if a.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "rating":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    elif sort_by == "usage_count":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_agent(store: dict[str, Any], agent_id: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    return _enrich_agent(store, agent)


def create_agent(store: dict[str, Any], data: AgentCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    agent_data = data.model_dump(exclude={"knowledge_file_ids", "connector_ids"})
    record = {
        "id": record_id,
        **agent_data,
        "status": "Draft",
        "visibility": None,
        "rating": None,
        "usage_count": 0,
        "created_by_id": user_id,
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["agents"][record_id] = record
    
    # Link knowledge files
    if data.knowledge_file_ids:
        for file_id in data.knowledge_file_ids:
            if file_id in store["files"]:
                link_id = str(uuid.uuid4())
                store["agent_knowledge_files"][link_id] = {
                    "id": link_id,
                    "agent_id": record_id,
                    "file_id": file_id,
                }
    
    # Link connectors
    if data.connector_ids:
        for connector_id in data.connector_ids:
            if connector_id in store["connectors"]:
                link_id = str(uuid.uuid4())
                store["agent_connectors"][link_id] = {
                    "id": link_id,
                    "agent_id": record_id,
                    "connector_id": connector_id,
                }
    
    return _enrich_agent(store, record)


def update_agent(store: dict[str, Any], agent_id: str, data: AgentUpdateRequest) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    update_data = data.model_dump(exclude_unset=True, exclude={"knowledge_file_ids", "connector_ids"})
    for field, value in update_data.items():
        agent[field] = value
    agent["updated_at"] = _now()
    
    # Update knowledge file links
    if data.knowledge_file_ids is not None:
        # Remove existing links
        to_remove = [k for k, v in store["agent_knowledge_files"].items() if v.get("agent_id") == agent_id]
        for k in to_remove:
            del store["agent_knowledge_files"][k]
        # Add new links
        for file_id in data.knowledge_file_ids:
            if file_id in store["files"]:
                link_id = str(uuid.uuid4())
                store["agent_knowledge_files"][link_id] = {
                    "id": link_id,
                    "agent_id": agent_id,
                    "file_id": file_id,
                }
    
    # Update connector links
    if data.connector_ids is not None:
        # Remove existing links
        to_remove = [k for k, v in store["agent_connectors"].items() if v.get("agent_id") == agent_id]
        for k in to_remove:
            del store["agent_connectors"][k]
        # Add new links
        for connector_id in data.connector_ids:
            if connector_id in store["connectors"]:
                link_id = str(uuid.uuid4())
                store["agent_connectors"][link_id] = {
                    "id": link_id,
                    "agent_id": agent_id,
                    "connector_id": connector_id,
                }
    
    return _enrich_agent(store, agent)


def delete_agent(store: dict[str, Any], agent_id: str) -> bool:
    if agent_id not in store["agents"]:
        return False
    del store["agents"][agent_id]
    
    # Delete knowledge file links
    to_remove = [k for k, v in store["agent_knowledge_files"].items() if v.get("agent_id") == agent_id]
    for k in to_remove:
        del store["agent_knowledge_files"][k]
    
    # Delete connector links
    to_remove = [k for k, v in store["agent_connectors"].items() if v.get("agent_id") == agent_id]
    for k in to_remove:
        del store["agent_connectors"][k]
    
    return True


def publish_agent(store: dict[str, Any], agent_id: str, visibility: str) -> Optional[Any]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Validate required fields
    if not agent.get("name") or not agent.get("instructions") or not agent.get("model_id"):
        return "validation_error"
    
    agent["status"] = "Published"
    agent["visibility"] = visibility
    agent["published_at"] = _now()
    agent["updated_at"] = _now()
    
    return _enrich_agent(store, agent)


def preview_agent(store: dict[str, Any], agent_id: str, message: str) -> Optional[dict]:
    agent = store["agents"].get(agent_id)
    if not agent:
        return None
    
    # Simulate agent response
    instructions = agent.get("instructions") or "I am an AI assistant."
    response = f"Based on my instructions: '{instructions[:100]}...', here's my response to '{message}': This is a simulated preview response."
    
    return {
        "response": response,
        "tokens_used": len(message.split()) + len(response.split()),
    }


# Chat Services
def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None
    
    if chat.get("agent_id"):
        agent = store["agents"].get(chat["agent_id"])
        chat["agent_name"] = agent["name"] if agent else None
    else:
        chat["agent_name"] = None
    
    return chat


def get_chats(
    store: dict[str, Any],
    user_id: str,
    project_id: str = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["chats"].values())
    items = [c for c in items if c.get("user_id") == user_id]
    
    if not archived:
        items = [c for c in items if not c.get("is_archived")]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    for chat in items:
        _enrich_chat(store, chat)
    
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    
    return _paginate(items, page, page_size)


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    _enrich_chat(store, chat)
    
    # Get messages
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    
    # Enrich messages with attachments
    for msg in messages:
        attachments = []
        for ma in store["message_attachments"].values():
            if ma.get("message_id") == msg["id"]:
                file = store["files"].get(ma.get("file_id"))
                if file:
                    attachments.append(file)
        msg["attachments"] = attachments
    
    chat["messages"] = messages
    return chat


def create_chat(store: dict[str, Any], data: ChatCreateRequest, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    if not title:
        title = "New Chat"
    
    record = {
        "id": record_id,
        "title": title,
        "user_id": user_id,
        "project_id": data.project_id,
        "agent_id": data.agent_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Create initial message if provided
    if data.initial_message:
        send_chat_message(store, record_id, data.initial_message, None)
    
    return _enrich_chat(store, record)


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()
    
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete messages and their attachments
    messages_to_delete = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in messages_to_delete:
        # Delete attachments
        attachments_to_delete = [k for k, v in store["message_attachments"].items() if v.get("message_id") == msg_id]
        for k in attachments_to_delete:
            del store["message_attachments"][k]
        del store["messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(
    store: dict[str, Any],
    chat_id: str,
    content: str,
    attachment_ids: Optional[List[str]],
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = _now()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["messages"][user_msg_id] = user_message
    
    # Link attachments
    if attachment_ids:
        for file_id in attachment_ids:
            if file_id in store["files"]:
                link_id = str(uuid.uuid4())
                store["message_attachments"][link_id] = {
                    "id": link_id,
                    "message_id": user_msg_id,
                    "file_id": file_id,
                }
    
    # Get user message attachments
    user_attachments = []
    for ma in store["message_attachments"].values():
        if ma.get("message_id") == user_msg_id:
            file = store["files"].get(ma.get("file_id"))
            if file:
                user_attachments.append(file)
    user_message["attachments"] = user_attachments
    
    # Generate AI response
    assistant_msg_id = str(uuid.uuid4())
    
    # Get agent instructions if available
    agent = store["agents"].get(chat.get("agent_id"))
    if agent:
        instructions = agent.get("instructions", "")
        response_content = f"As an AI assistant, I'll help you with: '{content}'. Based on my configuration, here's my response."
    else:
        response_content = f"Thank you for your message: '{content}'. How can I assist you further?"
    
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": response_content,
        "created_at": _now(),
        "attachments": [],
    }
    store["messages"][assistant_msg_id] = assistant_message
    
    # Update chat last_message_at
    chat["last_message_at"] = _now()
    chat["updated_at"] = _now()
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# Favorite Services
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())
    items = [f for f in items if f.get("user_id") == user_id]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Enrich with item names
    for fav in items:
        item_store = store.get(f"{fav['item_type']}s", {})
        item = item_store.get(fav.get("item_id"))
        fav["item_name"] = item.get("name") or item.get("title") if item else "Unknown"
    
    items.sort(key=lambda f: f.get("created_at") or "", reverse=True)
    
    return _paginate(items, page, page_size)


def add_favorite(store: dict[str, Any], user_id: str, item_type: str, item_id: str) -> Any:
    # Validate item exists
    item_store = store.get(f"{item_type}s", {})
    if item_id not in item_store:
        return "not_found"
    
    # Check for duplicate
    for f in store["favorites"].values():
        if f.get("user_id") == user_id and f.get("item_type") == item_type and f.get("item_id") == item_id:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    item = item_store.get(item_id)
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": item_type,
        "item_id": item_id,
        "item_name": item.get("name") or item.get("title") if item else "Unknown",
        "created_at": _now(),
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Notification Services
def get_notifications(
    store: dict[str, Any],
    user_id: str,
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["notifications"].values())
    items = [n for n in items if n.get("user_id") == user_id]
    
    unread_count = sum(1 for n in items if not n.get("is_read"))
    
    if unread_only:
        items = [n for n in items if not n.get("is_read")]
    
    items.sort(key=lambda n: n.get("created_at") or "", reverse=True)
    
    result = _paginate(items, page, page_size)
    result["unread_count"] = unread_count
    return result


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return count


# Dashboard Services
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["tasks"].values())
    pending_tasks = sum(1 for t in tasks if t.get("assigned_to_id") == user_id and t.get("status") == "Mark as completed")
    
    projects = list(store["projects"].values())
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    
    agents = list(store["agents"].values())
    published_agents = sum(1 for a in agents if a.get("status") == "Published")
    
    chats = list(store["chats"].values())
    total_chats = sum(1 for c in chats if c.get("user_id") == user_id)
    
    # Recent activity
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("created_at") or "", reverse=True)
    recent_activity = activities[:10]
    
    return {
        "pending_tasks": pending_tasks,
        "active_projects": active_projects,
        "published_agents": published_agents,
        "total_chats": total_chats,
        "recent_activity": recent_activity,
    }


# Connector Services
def get_connectors(store: dict[str, Any], category: str = None) -> dict:
    items = list(store["connectors"].values())
    if category:
        items = [c for c in items if c.get("category") == category]
    return {"items": items}


# Model Services
def get_models(store: dict[str, Any]) -> dict:
    items = list(store["models"].values())
    return {"items": items}


# File Services
def upload_file(
    store: dict[str, Any],
    filename: str,
    content: bytes,
    mime_type: str,
    purpose: str,
    user_id: str,
) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "filename": filename,
        "size": len(content),
        "mime_type": mime_type,
        "url": f"/files/{record_id}/{filename}",
        "purpose": purpose,
        "uploaded_by_id": user_id,
        "created_at": _now(),
    }
    store["files"][record_id] = record
    return record


# User Services
def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if not user:
        # Return default user
        return {
            "id": user_id,
            "name": "Demo User",
            "email": "demo@example.com",
            "role": "User",
            "avatar_url": None,
            "created_at": _now(),
        }
    return user


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    # Create default user
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
    }
    
    # Create clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation"},
        {"name": "Global Industries"},
        {"name": "Tech Innovations Ltd"},
        {"name": "Future Dynamics"},
    ]
    for client_data in clients_data:
        client_id = str(uuid.uuid4())
        store["clients"][client_id] = {
            "id": client_id,
            "name": client_data["name"],
            "created_at": now,
        }
        client_ids.append(client_id)
    
    # Create projects
    project_ids = []
    projects_data = [
        {"name": "Digital Transformation Initiative", "client_idx": 0, "status": "Active"},
        {"name": "AI Strategy Development", "client_idx": 1, "status": "Active"},
        {"name": "Process Automation", "client_idx": 2, "status": "On Hold"},
        {"name": "Data Analytics Platform", "client_idx": 0, "status": "Active"},
        {"name": "Customer Experience Redesign", "client_idx": 3, "status": "Completed"},
    ]
    for proj_data in projects_data:
        project_id = str(uuid.uuid4())
        client_id = client_ids[proj_data["client_idx"]]
        client = store["clients"][client_id]
        store["projects"][project_id] = {
            "id": project_id,
            "name": proj_data["name"],
            "description": f"Project for {client['name']}",
            "client_id": client_id,
            "client_name": client["name"],
            "status": proj_data["status"],
            "created_at": now,
            "updated_at": now,
        }
        project_ids.append(project_id)
    
    # Create AI models
    model_ids = []
    models_data = [
        {"name": "GPT-4", "provider": "OpenAI", "max_tokens": 8192, "supports_vision": True, "supports_function_calling": True},
        {"name": "GPT-3.5-turbo", "provider": "OpenAI", "max_tokens": 4096, "supports_vision": False, "supports_function_calling": True},
        {"name": "Claude 3 Opus", "provider": "Anthropic", "max_tokens": 32000, "supports_vision": True, "supports_function_calling": True},
        {"name": "Claude 3 Sonnet", "provider": "Anthropic", "max_tokens": 16000, "supports_vision": True, "supports_function_calling": True},
    ]
    for model_data in models_data:
        model_id = str(uuid.uuid4())
        store["models"][model_id] = {
            "id": model_id,
            "name": model_data["name"],
            "provider": model_data["provider"],
            "description": f"{model_data['name']} by {model_data['provider']}",
            "max_tokens": model_data["max_tokens"],
            "supports_vision": model_data["supports_vision"],
            "supports_function_calling": model_data["supports_function_calling"],
        }
        model_ids.append(model_id)
    
    # Create connectors
    connector_ids = []
    connectors_data = [
        {"name": "PostgreSQL", "category": "Database", "is_enabled": True},
        {"name": "MongoDB", "category": "Database", "is_enabled": True},
        {"name": "REST API", "category": "API", "is_enabled": True},
        {"name": "AWS S3", "category": "File Storage", "is_enabled": True},
        {"name": "Google Analytics", "category": "Analytics", "is_enabled": True},
        {"name": "Slack", "category": "Communication", "is_enabled": True},
    ]
    for conn_data in connectors_data:
        connector_id = str(uuid.uuid4())
        store["connectors"][connector_id] = {
            "id": connector_id,
            "name": conn_data["name"],
            "description": f"{conn_data['name']} connector for data integration",
            "category": conn_data["category"],
            "icon_url": None,
            "is_enabled": conn_data["is_enabled"],
        }
        connector_ids.append(connector_id)
    
    # Create tasks
    tasks_data = [
        {"project_idx": 0, "client_idx": 0, "step": "Requirements Review", "task_type": "Review", "status": "Mark as completed"},
        {"project_idx": 0, "client_idx": 0, "step": "Architecture Approval", "task_type": "Approve", "status": "Mark as completed"},
        {"project_idx": 1, "client_idx": 1, "step": "Data Collection", "task_type": "Input Required", "status": "Mark as completed"},
        {"project_idx": 3, "client_idx": 0, "step": "Dashboard Review", "task_type": "Review", "status": "Completed"},
        {"project_idx": 2, "client_idx": 2, "step": "Process Mapping", "task_type": "Input Required", "status": "Mark as completed"},
    ]
    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        project_id = project_ids[task_data["project_idx"]]
        client_id = client_ids[task_data["client_idx"]]
        project = store["projects"][project_id]
        client = store["clients"][client_id]
        store["tasks"][task_id] = {
            "id": task_id,
            "client_id": client_id,
            "client_name": client["name"],
            "project_id": project_id,
            "project_name": project["name"],
            "step_name": task_data["step"],
            "task_type": task_data["task_type"],
            "status": task_data["status"],
            "assigned_to_id": user_id,
            "assigned_at": now,
            "completed_at": now if task_data["status"] == "Completed" else None,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create agents
    agents_data = [
        {"name": "Research Assistant", "category": "Research", "status": "Published", "instructions": "Help users with research tasks and information gathering."},
        {"name": "Data Analyzer", "category": "Analytics", "status": "Published", "instructions": "Analyze data and provide insights."},
        {"name": "Process Optimizer", "category": "Automation", "status": "Draft", "instructions": "Identify and suggest process improvements."},
        {"name": "Strategy Advisor", "category": "Reinvention", "status": "Published", "instructions": "Provide strategic advice and recommendations."},
    ]
    for idx, agent_data in enumerate(agents_data):
        agent_id = str(uuid.uuid4())
        store["agents"][agent_id] = {
            "id": agent_id,
            "name": agent_data["name"],
            "description": f"{agent_data['name']} - AI assistant for {agent_data['category'].lower()} tasks",
            "avatar_url": None,
            "category": agent_data["category"],
            "status": agent_data["status"],
            "instructions": agent_data["instructions"],
            "model_id": model_ids[idx % len(model_ids)],
            "temperature": 0.7,
            "max_tokens": 2000,
            "visibility": "Team" if agent_data["status"] == "Published" else None,
            "rating": 4.5 if agent_data["status"] == "Published" else None,
            "usage_count": 50 if agent_data["status"] == "Published" else 0,
            "created_by_id": user_id,
            "published_at": now if agent_data["status"] == "Published" else None,
            "created_at": now,
            "updated_at": now,
        }
    
    # Create chats
    chats_data = [
        {"title": "Project Planning Discussion", "project_idx": 0},
        {"title": "Data Analysis Help", "project_idx": 1},
        {"title": "General Questions", "project_idx": None},
    ]
    for chat_data in chats_data:
        chat_id = str(uuid.uuid4())
        project_id = project_ids[chat_data["project_idx"]] if chat_data["project_idx"] is not None else None
        project_name = store["projects"][project_id]["name"] if project_id else None
        store["chats"][chat_id] = {
            "id": chat_id,
            "title": chat_data["title"],
            "user_id": user_id,
            "project_id": project_id,
            "project_name": project_name,
            "agent_id": None,
            "agent_name": None,
            "is_archived": False,
            "last_message_at": now,
            "created_at": now,
            "updated_at": now,
        }
        
        # Add sample messages
        msg1_id = str(uuid.uuid4())
        store["messages"][msg1_id] = {
            "id": msg1_id,
            "chat_id": chat_id,
            "role": "user",
            "content": f"Hello, I need help with {chat_data['title'].lower()}.",
            "created_at": now,
        }
        msg2_id = str(uuid.uuid4())
        store["messages"][msg2_id] = {
            "id": msg2_id,
            "chat_id": chat_id,
            "role": "assistant",
            "content": "Of course! I'd be happy to help you. What specific aspects would you like to discuss?",
            "created_at": now,
        }
    
    # Create notifications
    notifications_data = [
        {"type": "task_assigned", "title": "New task assigned", "message": "You have been assigned to review Requirements for Digital Transformation Initiative"},
        {"type": "project_update", "title": "Project updated", "message": "AI Strategy Development project status has been updated"},
        {"type": "agent_published", "title": "Agent published", "message": "Research Assistant agent is now available in the marketplace"},
        {"type": "system", "title": "Welcome to AI Marketplace", "message": "Get started by exploring agents or creating your own"},
    ]
    for notif_data in notifications_data:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": user_id,
            "type": notif_data["type"],
            "title": notif_data["title"],
            "message": notif_data["message"],
            "is_read": False,
            "action_url": None,
            "created_at": now,
        }
    
    # Create activities
    activities_data = [
        {"type": "task", "description": "Task assigned: Requirements Review"},
        {"type": "project", "description": "Project created: Digital Transformation Initiative"},
        {"type": "agent", "description": "Agent published: Research Assistant"},
        {"type": "chat", "description": "New chat started: Project Planning Discussion"},
    ]
    for activity_data in activities_data:
        activity_id = str(uuid.uuid4())
        store["activities"][activity_id] = {
            "id": activity_id,
            "type": activity_data["type"],
            "description": activity_data["description"],
            "item_id": None,
            "created_at": now,
        }