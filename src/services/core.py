import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest, ChatUpdateRequest,
    FavoriteCreateRequest, UserPreferencesUpdateRequest,
)

# Default user ID for the mock current user
DEFAULT_USER_ID = "11111111-1111-1111-1111-111111111111"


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


# ============ CLIENTS ============

def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("client_name", "").lower()]
    
    items.sort(key=lambda i: i.get("client_name", ""))
    return _paginate(items, page, page_size)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def create_client(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


# ============ PROJECTS ============

def get_projects(
    store: dict[str, Any], search: str = None, client_id: str = None,
    status: str = None, sort_by: str = "created_at", order: str = "desc",
    page: int = 1, page_size: int = 10
) -> dict:
    items = list(store["projects"].values())
    
    # Add client_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("client_name") if client else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("project_name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "client_name":
        items.sort(key=lambda i: i.get("client_name") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("client_name") if client else None
    return project


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("client_name") if client else None
    
    # Get steps for this project
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("sequence_order", 0))
    project["steps"] = steps
    
    # Count tasks
    tasks = [t for t in store["tasks"].values() if t.get("project_id") == project_id]
    project["task_count"] = len(tasks)
    project["completed_task_count"] = len([t for t in tasks if t.get("status") == "Completed"])
    
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "Active",
        "last_accessed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    client = store["clients"].get(data.client_id)
    record["client_name"] = client.get("client_name") if client else None
    
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client.get("client_name") if client else None
    
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Soft delete - set status to Archived
    store["projects"][project_id]["status"] = "Archived"
    store["projects"][project_id]["updated_at"] = datetime.utcnow()
    
    # Archive related chats
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["is_archived"] = True
            chat["updated_at"] = datetime.utcnow()
    
    return True


def get_recent_projects(store: dict[str, Any], limit: int = 5) -> list:
    items = [p for p in store["projects"].values() if p.get("status") != "Archived"]
    
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("client_name") if client else None
    
    items.sort(key=lambda i: i.get("last_accessed_at") or i.get("created_at"), reverse=True)
    return items[:limit]


# ============ STEPS ============

def get_steps(store: dict[str, Any], project_id: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["steps"].values())
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items.sort(key=lambda i: (i.get("project_id", ""), i.get("sequence_order", 0)))
    return _paginate(items, page, page_size)


def create_step(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


# ============ TASKS ============

def get_tasks(
    store: dict[str, Any], search: str = None, client_id: str = None,
    project_id: str = None, step_id: str = None, status: str = None,
    sort_by: str = "created_at", order: str = "desc",
    page: int = 1, page_size: int = 10
) -> dict:
    items = list(store["tasks"].values())
    
    # Enrich with related data
    for item in items:
        project = store["projects"].get(item.get("project_id"))
        if project:
            item["project_name"] = project.get("project_name")
            item["client_id"] = project.get("client_id")
            client = store["clients"].get(project.get("client_id"))
            item["client_name"] = client.get("client_name") if client else None
        
        step = store["steps"].get(item.get("step_id"))
        if step:
            item["step_name"] = step.get("step_name")
            item["phase_name"] = step.get("phase_name")
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("project_name", "")).lower() or
            search_lower in str(i.get("step_name", "")).lower()
        )]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if step_id:
        items = [i for i in items if i.get("step_id") == step_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    project = store["projects"].get(task.get("project_id"))
    if project:
        task["project_name"] = project.get("project_name")
        task["client_id"] = project.get("client_id")
        client = store["clients"].get(project.get("client_id"))
        task["client_name"] = client.get("client_name") if client else None
    
    step = store["steps"].get(task.get("step_id"))
    if step:
        task["step_name"] = step.get("step_name")
        task["phase_name"] = step.get("phase_name")
    
    return task


def update_task_status(store: dict[str, Any], task_id: str, status: str):
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    # Check for invalid transition from Completed
    if task.get("status") == "Completed" and status != "Completed":
        return "invalid_transition"
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    if status == "Completed":
        task["completed_at"] = datetime.utcnow()
    
    # Enrich with related data
    project = store["projects"].get(task.get("project_id"))
    if project:
        task["project_name"] = project.get("project_name")
        task["client_id"] = project.get("client_id")
        client = store["clients"].get(project.get("client_id"))
        task["client_name"] = client.get("client_name") if client else None
    
    step = store["steps"].get(task.get("step_id"))
    if step:
        task["step_name"] = step.get("step_name")
        task["phase_name"] = step.get("phase_name")
    
    return task


def export_tasks(store: dict[str, Any], search: str = None, status: str = None) -> list:
    items = list(store["tasks"].values())
    
    # Enrich with related data
    for item in items:
        project = store["projects"].get(item.get("project_id"))
        if project:
            item["project_name"] = project.get("project_name")
            item["client_id"] = project.get("client_id")
            client = store["clients"].get(project.get("client_id"))
            item["client_name"] = client.get("client_name") if client else None
        
        step = store["steps"].get(item.get("step_id"))
        if step:
            item["step_name"] = step.get("step_name")
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("project_name", "")).lower() or
            search_lower in str(i.get("step_name", "")).lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    return items


def create_task(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return record


# ============ CHATS ============

def get_chats(
    store: dict[str, Any], search: str = None, is_archived: bool = None,
    project_id: str = None, sort_by: str = "last_activity_at", order: str = "desc",
    page: int = 1, page_size: int = 10
) -> dict:
    items = list(store["chats"].values())
    
    # Enrich with related data
    for item in items:
        if item.get("project_id"):
            project = store["projects"].get(item.get("project_id"))
            item["project_name"] = project.get("project_name") if project else None
        
        # Count messages
        messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == item["id"]]
        item["message_count"] = len(messages)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or i.get("created_at") or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    if chat.get("project_id"):
        project = store["projects"].get(chat.get("project_id"))
        chat["project_name"] = project.get("project_name") if project else None
    
    # Get messages
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at"))
    chat["messages"] = messages
    
    return chat


def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_activity_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    if data.project_id:
        project = store["projects"].get(data.project_id)
        record["project_name"] = project.get("project_name") if project else None
    
    record["message_count"] = 0
    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    
    if chat.get("project_id"):
        project = store["projects"].get(chat.get("project_id"))
        chat["project_name"] = project.get("project_name") if project else None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    chat["message_count"] = len(messages)
    
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def get_recent_chats(store: dict[str, Any], limit: int = 5) -> list:
    items = [c for c in store["chats"].values() if not c.get("is_archived")]
    
    for item in items:
        if item.get("project_id"):
            project = store["projects"].get(item.get("project_id"))
            item["project_name"] = project.get("project_name") if project else None
        
        messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == item["id"]]
        item["message_count"] = len(messages)
    
    items.sort(key=lambda i: i.get("last_activity_at") or i.get("created_at"), reverse=True)
    return items[:limit]


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> dict:
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    # Update chat last activity
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_activity_at"] = now
        chat["updated_at"] = now
    
    # Generate mock assistant response
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I received: '{content[:50]}...' I'm here to help with your AI workflow tasks.",
        "created_at": now + timedelta(seconds=1),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    return user_message


# ============ USERS ============

def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(DEFAULT_USER_ID)
    if not user:
        # Create default user if not exists
        now = datetime.utcnow()
        user = {
            "id": DEFAULT_USER_ID,
            "user_name": "John Smith",
            "role": "AI Engineer",
            "email": "john.smith@example.com",
            "profile_image_url": None,
            "preferences": {},
            "created_at": now,
            "updated_at": now,
        }
        store["users"][DEFAULT_USER_ID] = user
    return user


def update_current_user_preferences(store: dict[str, Any], data: UserPreferencesUpdateRequest) -> dict:
    user = get_current_user(store)
    if data.preferences:
        existing = user.get("preferences") or {}
        existing.update(data.preferences)
        user["preferences"] = existing
    user["updated_at"] = datetime.utcnow()
    return user


def create_user(store: dict[str, Any], data: dict) -> dict:
    record_id = data.get("id") or str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


# ============ FAVORITES ============

def get_favorites(store: dict[str, Any], item_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["favorites"].values())
    
    # Enrich with item name
    for item in items:
        if item.get("item_type") == "project":
            project = store["projects"].get(item.get("item_id"))
            item["item_name"] = project.get("project_name") if project else "Unknown"
        elif item.get("item_type") == "chat":
            chat = store["chats"].get(item.get("item_id"))
            item["item_name"] = chat.get("title") if chat else "Unknown"
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    return _paginate(items, page, page_size)


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get item name
    item_name = "Unknown"
    if data.item_type == "project":
        project = store["projects"].get(data.item_id)
        item_name = project.get("project_name") if project else "Unknown"
    elif data.item_type == "chat":
        chat = store["chats"].get(data.item_id)
        item_name = chat.get("title") if chat else "Unknown"
    
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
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


# ============ DASHBOARD ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    # Task counts by status
    tasks_by_status = {
        "review": len([t for t in tasks if t.get("status") == "Review"]),
        "approval": len([t for t in tasks if t.get("status") == "Approval"]),
        "completed": len([t for t in tasks if t.get("status") == "Completed"]),
        "input_required": len([t for t in tasks if t.get("status") == "Input Required"]),
    }
    
    # Active projects count
    active_projects = len([p for p in projects if p.get("status") == "Active"])
    
    # Recent activity (last 5 tasks created/updated)
    recent_tasks = sorted(tasks, key=lambda t: t.get("updated_at") or t.get("created_at"), reverse=True)[:5]
    recent_activity = []
    for task in recent_tasks:
        recent_activity.append({
            "activity_type": "task_update",
            "description": f"Task '{task.get('task_name')}' was updated to {task.get('status')}",
            "timestamp": task.get("updated_at") or task.get("created_at"),
        })
    
    return {
        "total_tasks": len(tasks),
        "tasks_by_status": tasks_by_status,
        "active_projects": active_projects,
        "total_clients": len(clients),
        "recent_activity": recent_activity,
    }


# ============ MARKETPLACE ============

def get_marketplace_items(
    store: dict[str, Any], search: str = None, category: str = None,
    sort_by: str = "popularity", order: str = "desc",
    page: int = 1, page_size: int = 12
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
    elif sort_by == "rating":
        items.sort(key=lambda i: i.get("rating") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(items, page, page_size)


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def create_marketplace_item(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


# ============ ARCHIVES ============

def get_archives(
    store: dict[str, Any], search: str = None, item_type: str = None,
    page: int = 1, page_size: int = 20
) -> dict:
    items = []
    
    # Get archived chats
    for chat in store["chats"].values():
        if chat.get("is_archived"):
            items.append({
                "id": chat["id"],
                "item_type": "chat",
                "item_id": chat["id"],
                "item_name": chat.get("title", "Unknown"),
                "archived_at": chat.get("updated_at") or chat.get("created_at"),
            })
    
    # Get archived projects
    for project in store["projects"].values():
        if project.get("status") == "Archived":
            items.append({
                "id": project["id"],
                "item_type": "project",
                "item_id": project["id"],
                "item_name": project.get("project_name", "Unknown"),
                "archived_at": project.get("updated_at") or project.get("created_at"),
            })
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("item_name", "").lower()]
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    items.sort(key=lambda i: i.get("archived_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def restore_archive(store: dict[str, Any], archive_id: str) -> Optional[dict]:
    # Check if it's a chat
    chat = store["chats"].get(archive_id)
    if chat and chat.get("is_archived"):
        chat["is_archived"] = False
        chat["updated_at"] = datetime.utcnow()
        return {"item_type": "chat", "item_id": archive_id, "restored": True}
    
    # Check if it's a project
    project = store["projects"].get(archive_id)
    if project and project.get("status") == "Archived":
        project["status"] = "Active"
        project["updated_at"] = datetime.utcnow()
        return {"item_type": "project", "item_id": archive_id, "restored": True}
    
    return None


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create default user
    create_user(store, {
        "id": DEFAULT_USER_ID,
        "user_name": "John Smith",
        "role": "AI Engineer",
        "email": "john.smith@example.com",
        "profile_image_url": None,
        "preferences": {"theme": "dark", "notifications": True},
    })
    
    # Create more users
    user2_id = str(uuid.uuid4())
    create_user(store, {
        "id": user2_id,
        "user_name": "Sarah Johnson",
        "role": "Data Scientist",
        "email": "sarah.johnson@example.com",
    })
    
    user3_id = str(uuid.uuid4())
    create_user(store, {
        "id": user3_id,
        "user_name": "Mike Chen",
        "role": "Solution Architect",
        "email": "mike.chen@example.com",
    })
    
    # Create clients
    client1 = create_client(store, {
        "client_name": "Acme Corporation",
        "industry": "Technology",
        "contact_email": "contact@acme.com",
        "contact_phone": "+1-555-0100",
        "status": "Active",
    })
    
    client2 = create_client(store, {
        "client_name": "Global Finance Inc",
        "industry": "Finance",
        "contact_email": "info@globalfinance.com",
        "contact_phone": "+1-555-0200",
        "status": "Active",
    })
    
    client3 = create_client(store, {
        "client_name": "HealthTech Solutions",
        "industry": "Healthcare",
        "contact_email": "hello@healthtech.com",
        "contact_phone": "+1-555-0300",
        "status": "Active",
    })
    
    # Create projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "project_name": "AI Customer Service Bot",
        "client_id": client1["id"],
        "description": "Developing an intelligent customer service chatbot using NLP",
        "phase": "Development",
        "status": "Active",
        "last_accessed_at": now,
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }
    
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "project_name": "Fraud Detection System",
        "client_id": client2["id"],
        "description": "ML-based fraud detection for financial transactions",
        "phase": "Testing",
        "status": "Active",
        "last_accessed_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=1),
    }
    
    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id,
        "project_name": "Medical Image Analysis",
        "client_id": client3["id"],
        "description": "Deep learning for medical imaging diagnostics",
        "phase": "Research",
        "status": "Active",
        "last_accessed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create steps for project 1
    step1_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "step_name": "Requirements Gathering",
        "project_id": project1_id,
        "sequence_order": 1,
        "phase_name": "Planning",
        "status": "Completed",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=20),
    }
    
    step2_id = str(uuid.uuid4())
    store["steps"][step2_id] = {
        "id": step2_id,
        "step_name": "Model Training",
        "project_id": project1_id,
        "sequence_order": 2,
        "phase_name": "Development",
        "status": "In Progress",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=5),
    }
    
    step3_id = str(uuid.uuid4())
    store["steps"][step3_id] = {
        "id": step3_id,
        "step_name": "Integration Testing",
        "project_id": project1_id,
        "sequence_order": 3,
        "phase_name": "Testing",
        "status": "Not Started",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    
    # Create steps for project 2
    step4_id = str(uuid.uuid4())
    store["steps"][step4_id] = {
        "id": step4_id,
        "step_name": "Data Pipeline Setup",
        "project_id": project2_id,
        "sequence_order": 1,
        "phase_name": "Infrastructure",
        "status": "Completed",
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=40),
    }
    
    step5_id = str(uuid.uuid4())
    store["steps"][step5_id] = {
        "id": step5_id,
        "step_name": "Model Validation",
        "project_id": project2_id,
        "sequence_order": 2,
        "phase_name": "Testing",
        "status": "In Progress",
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create tasks
    create_task(store, {
        "task_name": "Review NLP Model Architecture",
        "status": "Review",
        "assigned_user_id": DEFAULT_USER_ID,
        "project_id": project1_id,
        "step_id": step2_id,
        "due_date": now + timedelta(days=5),
    })
    
    create_task(store, {
        "task_name": "Approve Training Dataset",
        "status": "Approval",
        "assigned_user_id": DEFAULT_USER_ID,
        "project_id": project1_id,
        "step_id": step2_id,
        "due_date": now + timedelta(days=3),
    })
    
    create_task(store, {
        "task_name": "Configure Test Environment",
        "status": "Input Required",
        "assigned_user_id": DEFAULT_USER_ID,
        "project_id": project1_id,
        "step_id": step3_id,
        "due_date": now + timedelta(days=10),
    })
    
    create_task(store, {
        "task_name": "Validate Fraud Detection Accuracy",
        "status": "Review",
        "assigned_user_id": DEFAULT_USER_ID,
        "project_id": project2_id,
        "step_id": step5_id,
        "due_date": now + timedelta(days=7),
    })
    
    completed_task = create_task(store, {
        "task_name": "Setup Data Pipeline",
        "status": "Completed",
        "assigned_user_id": DEFAULT_USER_ID,
        "project_id": project2_id,
        "step_id": step4_id,
        "due_date": now - timedelta(days=10),
    })
    completed_task["completed_at"] = now - timedelta(days=12)
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": DEFAULT_USER_ID,
        "title": "NLP Model Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_activity_at": now - timedelta(hours=1),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=1),
    }
    
    chat2_id = str(uuid.uuid4())
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": DEFAULT_USER_ID,
        "title": "Fraud Detection Queries",
        "project_id": project2_id,
        "is_archived": False,
        "last_activity_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    
    chat3_id = str(uuid.uuid4())
    store["chats"][chat3_id] = {
        "id": chat3_id,
        "user_id": DEFAULT_USER_ID,
        "title": "General AI Questions",
        "project_id": None,
        "is_archived": False,
        "last_activity_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=5),
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What's the best approach for training the NLP model?",
        "created_at": now - timedelta(days=5),
    }
    
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "For your customer service bot, I recommend using a transformer-based architecture like BERT or GPT fine-tuned on your domain-specific data.",
        "created_at": now - timedelta(days=5) + timedelta(seconds=30),
    }
    
    msg3_id = str(uuid.uuid4())
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How can we reduce false positives in fraud detection?",
        "created_at": now - timedelta(days=1),
    }
    
    msg4_id = str(uuid.uuid4())
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "Consider implementing an ensemble approach combining rule-based systems with ML models, and adjust your classification threshold based on cost-sensitive analysis.",
        "created_at": now - timedelta(days=1) + timedelta(seconds=45),
    }
    
    # Create favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": DEFAULT_USER_ID,
        "item_type": "project",
        "item_id": project1_id,
        "created_at": now - timedelta(days=3),
    }
    
    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": DEFAULT_USER_ID,
        "item_type": "chat",
        "item_id": chat1_id,
        "created_at": now - timedelta(days=2),
    }
    
    # Create marketplace items
    create_marketplace_item(store, {
        "name": "GPT-4 Integration Kit",
        "description": "Ready-to-use integration kit for OpenAI GPT-4 API",
        "full_description": "Complete integration kit including API wrappers, rate limiting, caching, and best practices for production deployment.",
        "category": "AI Models",
        "icon_url": "/icons/gpt4.png",
        "popularity_score": 950,
        "rating": 4.8,
        "documentation_url": "https://docs.example.com/gpt4-kit",
        "version": "2.1.0",
        "tags": ["NLP", "LLM", "OpenAI", "ChatBot"],
    })
    
    create_marketplace_item(store, {
        "name": "Data Pipeline Template",
        "description": "ETL pipeline template for ML workflows",
        "full_description": "Production-ready ETL pipeline template with support for batch and streaming data processing.",
        "category": "Templates",
        "icon_url": "/icons/pipeline.png",
        "popularity_score": 720,
        "rating": 4.5,
        "documentation_url": "https://docs.example.com/pipeline-template",
        "version": "1.5.0",
        "tags": ["ETL", "Data", "Pipeline", "ML"],
    })
    
    create_marketplace_item(store, {
        "name": "Model Monitoring Dashboard",
        "description": "Real-time monitoring for ML models in production",
        "full_description": "Comprehensive monitoring solution with drift detection, performance metrics, and alerting capabilities.",
        "category": "Tools",
        "icon_url": "/icons/monitor.png",
        "popularity_score": 850,
        "rating": 4.7,
        "documentation_url": "https://docs.example.com/monitoring",
        "version": "3.0.0",
        "tags": ["Monitoring", "MLOps", "Dashboard"],
    })
    
    create_marketplace_item(store, {
        "name": "AutoML Accelerator",
        "description": "Automated machine learning pipeline accelerator",
        "full_description": "Speed up your ML experiments with automated feature engineering, model selection, and hyperparameter tuning.",
        "category": "Accelerators",
        "icon_url": "/icons/automl.png",
        "popularity_score": 680,
        "rating": 4.3,
        "documentation_url": "https://docs.example.com/automl",
        "version": "1.2.0",
        "tags": ["AutoML", "Automation", "Optimization"],
    })
    
    create_marketplace_item(store, {
        "name": "Computer Vision Toolkit",
        "description": "Pre-trained models and utilities for computer vision",
        "full_description": "Collection of pre-trained models for image classification, object detection, and segmentation with easy-to-use APIs.",
        "category": "AI Models",
        "icon_url": "/icons/vision.png",
        "popularity_score": 890,
        "rating": 4.6,
        "documentation_url": "https://docs.example.com/cv-toolkit",
        "version": "2.0.0",
        "tags": ["Computer Vision", "Deep Learning", "Image Processing"],
    })