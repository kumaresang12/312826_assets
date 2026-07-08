"""Core business logic and data operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreateRequest,
    ProjectUpdateRequest,
    ChatCreateRequest,
    ChatUpdateRequest,
    FavoriteCreateRequest,
)
from src.database import get_store

# Current user ID (mocked)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def get_current_user(store: dict[str, Any]) -> dict:
    """Get current authenticated user profile."""
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    # Return default user if not found
    return {
        "id": CURRENT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Project Manager",
        "department": "Operations",
        "avatar_url": None,
    }


# Worklist functions
def get_worklist(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    step_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get worklist items for current user."""
    tasks = list(store["tasks"].values())
    
    # Filter by assigned user
    tasks = [t for t in tasks if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    # Build worklist items with joined data
    items = []
    for task in tasks:
        client = store["clients"].get(task.get("client_id"), {})
        project = store["projects"].get(task.get("project_id"), {})
        step = store["steps"].get(task.get("step_id"), {})
        
        item = {
            "id": task["id"],
            "task_name": task["task_name"],
            "status": task["status"],
            "client_id": task.get("client_id", ""),
            "client_name": client.get("name", ""),
            "project_id": task.get("project_id", ""),
            "project_name": project.get("name", ""),
            "step_id": task.get("step_id", ""),
            "step_name": step.get("name", ""),
            "phase_name": step.get("phase_name"),
            "due_date": task.get("due_date"),
            "created_at": task["created_at"],
            "can_complete": task["status"] in ("review", "approval", "input_required"),
        }
        items.append(item)
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i["client_name"].lower()
            or search_lower in i["project_name"].lower()
            or search_lower in i["step_name"].lower()
        ]
    
    # Apply filters
    if client_id:
        items = [i for i in items if i["client_id"] == client_id]
    if project_id:
        items = [i for i in items if i["project_id"] == project_id]
    if step_id:
        items = [i for i in items if i["step_id"] == step_id]
    if status:
        items = [i for i in items if i["status"] == status]
    
    # Sort
    sort_key_map = {
        "client_name": "client_name",
        "project_name": "project_name",
        "step_name": "step_name",
        "task_name": "task_name",
        "status": "status",
        "created_at": "created_at",
        "due_date": "due_date",
    }
    sort_field = sort_key_map.get(sort_by, "created_at")
    reverse = order == "desc"
    items.sort(key=lambda i: (i.get(sort_field) is None, i.get(sort_field) or ""), reverse=reverse)
    
    # Paginate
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


def export_worklist(
    store: dict[str, Any],
    format: str = "csv",
    search: str = None,
    status: str = None,
) -> list:
    """Export worklist items."""
    result = get_worklist(
        store,
        search=search,
        status=status,
        page=1,
        page_size=10000,
    )
    return result["items"]


# Task functions
def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get single task."""
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    """Update task status."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    if status == "completed":
        task["completed_date"] = datetime.utcnow()
    
    return task


def mark_task_completed(store: dict[str, Any], task_id: str):
    """Mark task as completed."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    if task["status"] == "completed":
        return "already_completed"
    
    if task["status"] not in ("review", "approval", "input_required"):
        return "already_completed"
    
    task["status"] = "completed"
    task["completed_date"] = datetime.utcnow()
    task["updated_at"] = datetime.utcnow()
    
    return task


# Client functions
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Get clients list."""
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    """Get single client."""
    return store["clients"].get(client_id)


# Project functions
def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get projects list."""
    items = list(store["projects"].values())
    
    # Join client name
    for item in items:
        client = store["clients"].get(item.get("client_id"), {})
        item["client_name"] = client.get("name", "")
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    sort_key_map = {
        "name": "name",
        "created_at": "created_at",
        "client_name": "client_name",
        "status": "status",
    }
    sort_field = sort_key_map.get(sort_by, "created_at")
    reverse = order == "desc"
    items.sort(key=lambda i: (i.get(sort_field) is None, i.get(sort_field) or ""), reverse=reverse)
    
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


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get project with steps and tasks."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"), {})
    
    # Get steps for this project
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("sequence_order", 0))
    
    # Get tasks for each step
    all_tasks = list(store["tasks"].values())
    task_count = 0
    completed_task_count = 0
    
    steps_with_tasks = []
    for step in steps:
        step_tasks = [t for t in all_tasks if t.get("step_id") == step["id"]]
        task_count += len(step_tasks)
        completed_task_count += sum(1 for t in step_tasks if t.get("status") == "completed")
        
        steps_with_tasks.append({
            **step,
            "tasks": step_tasks,
        })
    
    return {
        **project,
        "client_name": client.get("name", ""),
        "steps": steps_with_tasks,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    """Create new project."""
    # Verify client exists
    if not store["clients"].get(data.client_id):
        return None
    
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    client = store["clients"].get(data.client_id, {})
    
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client.get("name", ""),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store["projects"][project_id] = project
    return project


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    """Update project."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        project[field] = value
    
    project["updated_at"] = datetime.utcnow()
    
    # Ensure client_name is included
    client = store["clients"].get(project.get("client_id"), {})
    project["client_name"] = client.get("name", "")
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Soft delete project by archiving."""
    project = store["projects"].get(project_id)
    if not project:
        return False
    
    project["status"] = "archived"
    project["updated_at"] = datetime.utcnow()
    return True


# Step functions
def get_steps(
    store: dict[str, Any],
    project_id: str = None,
    search: str = None,
) -> dict:
    """Get steps list."""
    items = list(store["steps"].values())
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("sequence_order", 0))
    
    return {"items": items}


# Chat functions
def get_chats(
    store: dict[str, Any],
    search: str = None,
    is_archived: bool = None,
    sort_by: str = "last_activity_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get user's chats."""
    items = [c for c in store["chats"].values() if c.get("user_id") == CURRENT_USER_ID]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    # Sort
    sort_key_map = {
        "title": "title",
        "created_at": "created_at",
        "last_activity_at": "last_activity_at",
    }
    sort_field = sort_key_map.get(sort_by, "last_activity_at")
    reverse = order == "desc"
    items.sort(key=lambda i: (i.get(sort_field) is None, i.get(sort_field) or ""), reverse=reverse)
    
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


def get_recent_chats(store: dict[str, Any], limit: int = 5) -> list:
    """Get recent non-archived chats."""
    items = [
        c for c in store["chats"].values()
        if c.get("user_id") == CURRENT_USER_ID and not c.get("is_archived")
    ]
    items.sort(key=lambda i: i.get("last_activity_at") or datetime.min, reverse=True)
    
    return [
        {"id": c["id"], "title": c["title"], "last_activity_at": c["last_activity_at"]}
        for c in items[:limit]
    ]


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Get chat with messages."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    return {**chat, "messages": messages}


def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    """Create new chat."""
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-generate title if not provided
    title = data.title
    if not title:
        if data.initial_message:
            title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
        else:
            title = "New Chat"
    
    chat = {
        "id": chat_id,
        "title": title,
        "user_id": CURRENT_USER_ID,
        "agent_type": data.agent_type or "auto",
        "is_archived": False,
        "project_id": data.project_id,
        "created_at": now,
        "last_activity_at": now,
    }
    
    store["chats"][chat_id] = chat
    
    # Create initial message and response if provided
    if data.initial_message:
        _create_message(store, chat_id, "user", data.initial_message)
        _create_message(store, chat_id, "assistant", f"Thank you for your message. I understand you're asking about: {data.initial_message[:100]}. How can I help you further?")
        chat["last_activity_at"] = datetime.utcnow()
    
    return chat


def _create_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    """Create a chat message."""
    message_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    message = {
        "id": message_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    
    store["chat_messages"][message_id] = message
    return message


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    """Update chat."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        chat[field] = value
    
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    """Delete chat and its messages."""
    if chat_id not in store["chats"]:
        return False
    
    # Delete messages
    message_ids = [
        m["id"] for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    for msg_id in message_ids:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[dict]:
    """Send message and generate AI response."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    # Create user message
    user_message = _create_message(store, chat_id, "user", content)
    
    # Generate AI response (mocked)
    ai_response = f"I've analyzed your request: '{content[:100]}'. Based on the context of our conversation, here are my recommendations..."
    assistant_message = _create_message(store, chat_id, "assistant", ai_response)
    
    # Update last activity
    chat["last_activity_at"] = datetime.utcnow()
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Archive chat."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = True
    return chat


# Prompt functions
def get_prompts(
    store: dict[str, Any],
    category: str = None,
    search: str = None,
) -> dict:
    """Get prompts from library."""
    items = list(store["prompts"].values())
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in i.get("content", "").lower()
        ]
    
    return {"items": items}


# Favorite functions
def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get user's favorites."""
    items = [f for f in store["favorites"].values() if f.get("user_id") == CURRENT_USER_ID]
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    # Join item names
    for item in items:
        item_name = ""
        if item["item_type"] == "project":
            project = store["projects"].get(item["item_id"])
            item_name = project.get("name", "") if project else ""
        elif item["item_type"] == "chat":
            chat = store["chats"].get(item["item_id"])
            item_name = chat.get("title", "") if chat else ""
        elif item["item_type"] == "prompt":
            prompt = store["prompts"].get(item["item_id"])
            item_name = prompt.get("title", "") if prompt else ""
        item["item_name"] = item_name
    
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


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest):
    """Add item to favorites."""
    # Verify item exists
    collection_map = {
        "project": "projects",
        "chat": "chats",
        "prompt": "prompts",
    }
    collection = collection_map.get(data.item_type)
    if not collection or not store[collection].get(data.item_id):
        return "not_found"
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == CURRENT_USER_ID
            and fav.get("item_type") == data.item_type
            and fav.get("item_id") == data.item_id
        ):
            return "duplicate"
    
    favorite_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get item name
    item = store[collection].get(data.item_id, {})
    item_name = item.get("name") or item.get("title", "")
    
    favorite = {
        "id": favorite_id,
        "user_id": CURRENT_USER_ID,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    
    store["favorites"][favorite_id] = favorite
    return favorite


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Remove favorite."""
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    total_tasks = len(tasks)
    
    # Tasks by status
    tasks_by_status = {
        "review": 0,
        "approval": 0,
        "input_required": 0,
        "completed": 0,
    }
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    # Tasks by client
    client_counts = {}
    for task in tasks:
        client_id = task.get("client_id")
        client = store["clients"].get(client_id, {})
        client_name = client.get("name", "Unknown")
        client_counts[client_name] = client_counts.get(client_name, 0) + 1
    
    tasks_by_client = [
        {"client_name": name, "task_count": count}
        for name, count in client_counts.items()
    ]
    
    # Active projects
    active_projects = sum(
        1 for p in store["projects"].values()
        if p.get("status") == "active"
    )
    
    # Recent activity (mocked)
    recent_activity = [
        {
            "type": "task_completed",
            "description": "Completed quarterly financial review",
            "timestamp": datetime.utcnow() - timedelta(hours=2),
        },
        {
            "type": "task_assigned",
            "description": "New task assigned: Annual audit preparation",
            "timestamp": datetime.utcnow() - timedelta(hours=5),
        },
        {
            "type": "project_created",
            "description": "New project created: Q2 Tax Planning",
            "timestamp": datetime.utcnow() - timedelta(days=1),
        },
    ]
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_client": tasks_by_client,
        "active_projects": active_projects,
        "recent_activity": recent_activity,
    }


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get marketplace items."""
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort
    sort_key_map = {
        "name": "name",
        "created_at": "created_at",
        "popularity": "download_count",
        "rating": "rating",
    }
    sort_field = sort_key_map.get(sort_by, "download_count")
    reverse = order == "desc"
    items.sort(key=lambda i: (i.get(sort_field) is None, i.get(sort_field) or 0), reverse=reverse)
    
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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get marketplace item."""
    return store["marketplace_items"].get(item_id)


# Notification functions
def get_notifications(
    store: dict[str, Any],
    is_read: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get user notifications."""
    items = [n for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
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
        }
    }


def get_notification_count(store: dict[str, Any]) -> dict:
    """Get unread notification count."""
    unread = sum(
        1 for n in store["notifications"].values()
        if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read")
    )
    return {"unread_count": unread}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Mark notification as read."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    
    notification["is_read"] = True
    return notification


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data."""
    store = get_store()
    
    # Check if already seeded
    if store.get("users"):
        return
    
    now = datetime.utcnow()
    
    # Create users
    user1_id = CURRENT_USER_ID
    user2_id = str(uuid.uuid4())
    
    store["users"][user1_id] = {
        "id": user1_id,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Project Manager",
        "department": "Operations",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][user2_id] = {
        "id": user2_id,
        "name": "Jane Smith",
        "email": "jane.smith@example.com",
        "role": "Senior Analyst",
        "department": "Finance",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "industry": "Manufacturing",
        "contact_email": "contact@acme.com",
        "contact_phone": "+1-555-0100",
        "created_at": now,
        "updated_at": now,
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "industry": "Technology",
        "contact_email": "info@techstart.io",
        "contact_phone": "+1-555-0200",
        "created_at": now,
        "updated_at": now,
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Group",
        "industry": "Financial Services",
        "contact_email": "hello@globalfinance.com",
        "contact_phone": "+1-555-0300",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Q2 Financial Audit",
        "description": "Comprehensive financial audit for Q2 2024",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now,
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Annual Tax Planning",
        "description": "Strategic tax planning and optimization",
        "client_id": client2_id,
        "client_name": "TechStart Inc",
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now,
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Compliance Review",
        "description": "Regulatory compliance assessment",
        "client_id": client3_id,
        "client_name": "Global Finance Group",
        "status": "on_hold",
        "created_at": now - timedelta(days=45),
        "updated_at": now,
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Document Collection",
        "project_id": project1_id,
        "phase_name": "Preparation",
        "sequence_order": 1,
        "status": "completed",
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Initial Review",
        "project_id": project1_id,
        "phase_name": "Analysis",
        "sequence_order": 2,
        "status": "in_progress",
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Tax Assessment",
        "project_id": project2_id,
        "phase_name": "Planning",
        "sequence_order": 1,
        "status": "in_progress",
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Compliance Check",
        "project_id": project3_id,
        "phase_name": "Review",
        "sequence_order": 1,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "task_name": "Review Financial Statements",
        "description": "Analyze Q2 financial statements for accuracy",
        "status": "review",
        "assigned_user_id": user1_id,
        "project_id": project1_id,
        "step_id": step2_id,
        "client_id": client1_id,
        "due_date": (now + timedelta(days=7)).date(),
        "completed_date": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now,
    }
    
    store["tasks"][task2_id] = {
        "id": task2_id,
        "task_name": "Approve Expense Reports",
        "description": "Review and approve pending expense reports",
        "status": "approval",
        "assigned_user_id": user1_id,
        "project_id": project1_id,
        "step_id": step2_id,
        "client_id": client1_id,
        "due_date": (now + timedelta(days=3)).date(),
        "completed_date": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now,
    }
    
    store["tasks"][task3_id] = {
        "id": task3_id,
        "task_name": "Provide Tax Documents",
        "description": "Collect and submit required tax documentation",
        "status": "input_required",
        "assigned_user_id": user1_id,
        "project_id": project2_id,
        "step_id": step3_id,
        "client_id": client2_id,
        "due_date": (now + timedelta(days=14)).date(),
        "completed_date": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now,
    }
    
    store["tasks"][task4_id] = {
        "id": task4_id,
        "task_name": "Verify Compliance Records",
        "description": "Check regulatory compliance documentation",
        "status": "review",
        "assigned_user_id": user1_id,
        "project_id": project3_id,
        "step_id": step4_id,
        "client_id": client3_id,
        "due_date": (now + timedelta(days=21)).date(),
        "completed_date": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now,
    }
    
    store["tasks"][task5_id] = {
        "id": task5_id,
        "task_name": "Complete Initial Assessment",
        "description": "Initial project assessment completed",
        "status": "completed",
        "assigned_user_id": user1_id,
        "project_id": project1_id,
        "step_id": step1_id,
        "client_id": client1_id,
        "due_date": (now - timedelta(days=5)).date(),
        "completed_date": now - timedelta(days=3),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Help with Q2 Audit Analysis",
        "user_id": user1_id,
        "agent_type": "auto",
        "is_archived": False,
        "project_id": project1_id,
        "created_at": now - timedelta(hours=24),
        "last_activity_at": now - timedelta(hours=2),
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Tax Planning Strategies",
        "user_id": user1_id,
        "agent_type": "reinvent",
        "is_archived": False,
        "project_id": project2_id,
        "created_at": now - timedelta(hours=48),
        "last_activity_at": now - timedelta(hours=12),
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Can you help me analyze the Q2 financial statements?",
        "created_at": now - timedelta(hours=24),
    }
    
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Of course! I'd be happy to help analyze the Q2 financial statements. Could you share the key metrics you'd like me to focus on?",
        "created_at": now - timedelta(hours=23, minutes=55),
    }
    
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "What are the best tax optimization strategies for tech startups?",
        "created_at": now - timedelta(hours=48),
    }
    
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "For tech startups, there are several effective tax optimization strategies to consider: R&D tax credits, qualified small business stock exclusions, and strategic timing of expenses...",
        "created_at": now - timedelta(hours=47, minutes=50),
    }
    
    # Create prompts
    prompt1_id = str(uuid.uuid4())
    prompt2_id = str(uuid.uuid4())
    prompt3_id = str(uuid.uuid4())
    prompt4_id = str(uuid.uuid4())
    prompt5_id = str(uuid.uuid4())
    
    store["prompts"][prompt1_id] = {
        "id": prompt1_id,
        "title": "What's Next for My Tasks?",
        "content": "Analyze my current worklist and suggest the optimal order of completion based on due dates, dependencies, and priorities.",
        "category": "whats_next",
        "description": "Get AI recommendations for task prioritization",
        "created_at": now,
    }
    
    store["prompts"][prompt2_id] = {
        "id": prompt2_id,
        "title": "Financial Statement Analysis",
        "content": "Review and analyze the provided financial statements, identifying key trends, anomalies, and areas requiring attention.",
        "category": "analysis",
        "description": "Deep dive into financial data",
        "created_at": now,
    }
    
    store["prompts"][prompt3_id] = {
        "id": prompt3_id,
        "title": "Tax Optimization Strategy",
        "content": "Develop a comprehensive tax optimization strategy considering current regulations, industry best practices, and client-specific factors.",
        "category": "strategy",
        "description": "Strategic tax planning assistance",
        "created_at": now,
    }
    
    store["prompts"][prompt4_id] = {
        "id": prompt4_id,
        "title": "Compliance Checklist Generator",
        "content": "Generate a detailed compliance checklist based on the specified regulatory framework and industry requirements.",
        "category": "implementation",
        "description": "Create actionable compliance checklists",
        "created_at": now,
    }
    
    store["prompts"][prompt5_id] = {
        "id": prompt5_id,
        "title": "General Question Assistant",
        "content": "I'm here to help with any questions you have about your work, projects, or professional development.",
        "category": "general",
        "description": "Ask anything",
        "created_at": now,
    }
    
    # Create favorites
    fav1_id = str(uuid.uuid4())
    
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user1_id,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "Q2 Financial Audit",
        "created_at": now - timedelta(days=5),
    }
    
    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Financial Audit Template",
        "category": "templates",
        "description": "Comprehensive template for conducting financial audits with predefined steps and checklists.",
        "long_description": "This template provides a complete framework for financial audits, including document collection, analysis phases, and reporting guidelines.",
        "icon_url": None,
        "rating": 4.8,
        "download_count": 1250,
        "author": "AIRE Team",
        "created_at": now - timedelta(days=90),
    }
    
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Tax Planning Agent",
        "category": "agents",
        "description": "AI agent specialized in tax planning and optimization strategies.",
        "long_description": "An intelligent agent that helps identify tax optimization opportunities and provides strategic recommendations.",
        "icon_url": None,
        "rating": 4.5,
        "download_count": 890,
        "author": "AIRE Team",
        "created_at": now - timedelta(days=60),
    }
    
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "QuickBooks Integration",
        "category": "integrations",
        "description": "Seamlessly connect with QuickBooks for automatic data synchronization.",
        "long_description": "This integration enables real-time data sync between AIRE and QuickBooks, streamlining your accounting workflows.",
        "icon_url": None,
        "rating": 4.2,
        "download_count": 2100,
        "author": "AIRE Partners",
        "created_at": now - timedelta(days=120),
    }
    
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Compliance Review Workflow",
        "category": "workflows",
        "description": "Automated workflow for regulatory compliance reviews.",
        "long_description": "A pre-configured workflow that automates compliance review processes with built-in checkpoints and approvals.",
        "icon_url": None,
        "rating": 4.6,
        "download_count": 750,
        "author": "AIRE Team",
        "created_at": now - timedelta(days=45),
    }
    
    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user1_id,
        "type": "task_assigned",
        "title": "New Task Assigned",
        "message": "You have been assigned a new task: Review Financial Statements",
        "is_read": False,
        "link_url": f"/tasks/{task1_id}",
        "created_at": now - timedelta(hours=5),
    }
    
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user1_id,
        "type": "project_update",
        "title": "Project Status Updated",
        "message": "The Q2 Financial Audit project status has been updated to 'In Progress'",
        "is_read": False,
        "link_url": f"/projects/{project1_id}",
        "created_at": now - timedelta(hours=12),
    }
    
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user1_id,
        "type": "task_completed",
        "title": "Task Completed",
        "message": "Complete Initial Assessment has been marked as completed",
        "is_read": True,
        "link_url": f"/tasks/{task5_id}",
        "created_at": now - timedelta(days=3),
    }