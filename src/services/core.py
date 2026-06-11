import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate, ChatArchiveUpdate, ChatMessageCreate,
    TaskStatusUpdate
)

# Mock user ID for demo
MOCK_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


# ============ TASK FUNCTIONS ============

def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_name: Optional[list[str]] = None,
    project_name: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    group_by: str = "none"
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter out tasks with deleted projects/steps
    valid_project_ids = set(store["projects"].keys())
    valid_step_ids = set(store["steps"].keys())
    items = [t for t in items if t.get("project_id") in valid_project_ids and t.get("step_id") in valid_step_ids]
    
    # Search across multiple fields
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in str(t.get("client_name", "")).lower()
            or search_lower in str(t.get("project_name", "")).lower()
            or search_lower in str(t.get("step_name", "")).lower()
            or search_lower in str(t.get("task_type", "")).lower()
        ]
    
    # Multi-value filters
    if client_name:
        items = [t for t in items if t.get("client_name") in client_name]
    if project_name:
        items = [t for t in items if t.get("project_name") in project_name]
    if task_type:
        items = [t for t in items if t.get("task_type") in task_type]
    
    # Single-value filter
    if status:
        items = [t for t in items if t.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    # Validate project and step still exist
    if task.get("project_id") not in store["projects"]:
        return None
    if task.get("step_id") not in store["steps"]:
        return None
    return task


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    now = datetime.utcnow()
    old_status = task.get("status")
    new_status = data.status
    
    task["status"] = new_status
    task["updated_at"] = now
    
    if new_status == "completed" and old_status != "completed":
        task["completed_at"] = now
        # Create activity record
        create_activity(
            store,
            activity_type="task_completed",
            description=f"Completed task: {task.get('step_name')} for {task.get('project_name')}",
            entity_type="task",
            entity_id=task_id
        )
    elif new_status == "pending":
        task["completed_at"] = None
    
    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    # Filter out invalid tasks
    valid_project_ids = set(store["projects"].keys())
    valid_step_ids = set(store["steps"].keys())
    tasks = [t for t in tasks if t.get("project_id") in valid_project_ids and t.get("step_id") in valid_step_ids]
    
    clients = sorted(set(t.get("client_name") for t in tasks if t.get("client_name")))
    projects = sorted(set(t.get("project_name") for t in tasks if t.get("project_name")))
    task_types = ["Review", "Approval", "Input Required"]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types
    }


# ============ CLIENT FUNCTIONS ============

def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = list(store["clients"].values())
    
    # Add computed project_count
    for client in items:
        client["project_count"] = sum(
            1 for p in store["projects"].values()
            if p.get("client_id") == client["id"]
        )
    
    # Search
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("name", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda c: c.get(sort_by) or "", reverse=reverse)
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = sum(
            1 for p in store["projects"].values()
            if p.get("client_id") == client_id
        )
    return client


def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "project_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    
    # Update denormalized client_name in projects and tasks
    if "name" in data.model_dump(exclude_unset=True):
        new_name = data.name
        for project in store["projects"].values():
            if project.get("client_id") == client_id:
                project["client_name"] = new_name
        for task in store["tasks"].values():
            if task.get("client_id") == client_id:
                task["client_name"] = new_name
    
    client["project_count"] = sum(
        1 for p in store["projects"].values()
        if p.get("client_id") == client_id
    )
    return client


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    project_ids_to_delete = [
        p["id"] for p in store["projects"].values()
        if p.get("client_id") == client_id
    ]
    for project_id in project_ids_to_delete:
        delete_project(store, project_id)
    
    del store["clients"][client_id]
    return True


# ============ PROJECT FUNCTIONS ============

def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = list(store["projects"].values())
    
    # Add computed fields
    for project in items:
        project["task_count"] = sum(
            1 for t in store["tasks"].values()
            if t.get("project_id") == project["id"]
        )
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("name") if client else None
    
    # Search
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in str(p.get("name", "")).lower()]
    
    # Filters
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    if status:
        items = [p for p in items if p.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda p: p.get(sort_by) or datetime.min, reverse=reverse)
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        project["task_count"] = sum(
            1 for t in store["tasks"].values()
            if t.get("project_id") == project_id
        )
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("name") if client else None
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Validate client exists
    if data.client_id not in store["clients"]:
        return None
    
    client = store["clients"].get(data.client_id)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client.get("name") if client else None,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "active"
    
    store["projects"][record_id] = record
    
    # Create activity
    create_activity(
        store,
        activity_type="project_created",
        description=f"Created project: {record['name']}",
        entity_type="project",
        entity_id=record_id
    )
    
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    # Update denormalized project_name in tasks
    if "name" in data.model_dump(exclude_unset=True):
        new_name = data.name
        for task in store["tasks"].values():
            if task.get("project_id") == project_id:
                task["project_name"] = new_name
    
    project["task_count"] = sum(
        1 for t in store["tasks"].values()
        if t.get("project_id") == project_id
    )
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else None
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    step_ids_to_delete = [
        s["id"] for s in store["steps"].values()
        if s.get("project_id") == project_id
    ]
    for step_id in step_ids_to_delete:
        del store["steps"][step_id]
    
    # Cascade delete tasks
    task_ids_to_delete = [
        t["id"] for t in store["tasks"].values()
        if t.get("project_id") == project_id
    ]
    for task_id in task_ids_to_delete:
        del store["tasks"][task_id]
    
    del store["projects"][project_id]
    return True


# ============ MARKETPLACE FUNCTIONS ============

def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12
) -> dict:
    items = list(store["marketplace_items"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ FAVORITE FUNCTIONS ============

def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = [
        f for f in store["favorites"].values()
        if f.get("user_id") == MOCK_USER_ID
    ]
    
    # Resolve item_name
    for fav in items:
        fav["item_name"] = _resolve_favorite_item_name(store, fav)
    
    # Filter
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Sort by created_at desc
    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _resolve_favorite_item_name(store: dict[str, Any], favorite: dict) -> Optional[str]:
    item_type = favorite.get("item_type")
    item_id = favorite.get("item_id")
    
    if item_type == "project":
        project = store["projects"].get(item_id)
        return project.get("name") if project else None
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item.get("name") if item else None
    elif item_type == "chat":
        chat = store["chats"].get(item_id)
        return chat.get("title") if chat else None
    return None


def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Validate item exists
    item_type = data.item_type
    item_id = data.item_id
    
    if item_type == "project" and item_id not in store["projects"]:
        return None
    elif item_type == "marketplace_item" and item_id not in store["marketplace_items"]:
        return None
    elif item_type == "chat" and item_id not in store["chats"]:
        return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav.get("user_id") == MOCK_USER_ID and
            fav.get("item_type") == item_type and
            fav.get("item_id") == item_id):
            # Return existing favorite
            fav["item_name"] = _resolve_favorite_item_name(store, fav)
            return fav
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        **data.model_dump(),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    record["item_name"] = _resolve_favorite_item_name(store, record)
    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    # Filter valid tasks
    valid_project_ids = set(store["projects"].keys())
    valid_step_ids = set(store["steps"].keys())
    tasks = [t for t in tasks if t.get("project_id") in valid_project_ids and t.get("step_id") in valid_step_ids]
    
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    
    today = date.today()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_clients = len(clients)
    
    # Tasks by type
    tasks_by_type = {
        "Review": 0,
        "Approval": 0,
        "Input Required": 0
    }
    for task in tasks:
        task_type = task.get("task_type")
        if task_type in tasks_by_type:
            tasks_by_type[task_type] += 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def create_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": now,
    }
    store["activities"][record_id] = record
    return record


# ============ CHAT FUNCTIONS ============

def get_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
    is_archived: Optional[bool] = False,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = [
        c for c in store["chats"].values()
        if c.get("user_id") == MOCK_USER_ID
    ]
    
    # Add computed fields
    for chat in items:
        chat["message_count"] = sum(
            1 for m in store["chat_messages"].values()
            if m.get("chat_id") == chat["id"]
        )
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            chat["project_name"] = project.get("name") if project else None
        else:
            chat["project_name"] = None
    
    # Search
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("title", "")).lower()]
    
    # Filters
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    if is_archived is not None:
        items = [c for c in items if c.get("is_archived") == is_archived]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda c: c.get(sort_by) or datetime.min, reverse=reverse)
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("timestamp") or datetime.min)
    
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project.get("name") if project else None
    else:
        chat["project_name"] = None
    
    return {
        **chat,
        "messages": messages
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    # Validate project if provided
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        **data.model_dump(),
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    if record.get("project_id"):
        project = store["projects"].get(record["project_id"])
        record["project_name"] = project.get("name") if project else None
    else:
        record["project_name"] = None
    
    store["chats"][record_id] = record
    
    # Create activity
    create_activity(
        store,
        activity_type="chat_started",
        description=f"Started chat: {record['title']}",
        entity_type="chat",
        entity_id=record_id
    )
    
    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    
    chat["message_count"] = sum(
        1 for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    )
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project.get("name") if project else None
    else:
        chat["project_name"] = None
    
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete all messages
    message_ids_to_delete = [
        m["id"] for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    for msg_id in message_ids_to_delete:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, data: ChatArchiveUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = data.is_archived
    chat["updated_at"] = datetime.utcnow()
    
    chat["message_count"] = sum(
        1 for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    )
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project.get("name") if project else None
    else:
        chat["project_name"] = None
    
    return chat


def create_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "timestamp": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    # Create assistant response (mock)
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: \"{data.content[:100]}{'...' if len(data.content) > 100 else ''}\". How can I help you further?",
        "timestamp": now + timedelta(seconds=1),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    # Update chat timestamp
    chat["updated_at"] = now
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message
    }


# ============ USER FUNCTIONS ============

def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(MOCK_USER_ID)
    if user:
        return user
    # Return mock user if not found
    return {
        "id": MOCK_USER_ID,
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Platform User",
        "avatar_url": None
    }


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create mock user
    store["users"][MOCK_USER_ID] = {
        "id": MOCK_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Senior Consultant",
        "avatar_url": None
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global manufacturing and technology conglomerate",
        "industry": "Manufacturing",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Innovations",
        "description": "Fast-growing SaaS startup focused on AI solutions",
        "industry": "Technology",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Partners",
        "description": "International financial services and consulting firm",
        "industry": "Financial Services",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation program for manufacturing operations",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "AI Customer Service Bot",
        "description": "Implementation of AI-powered customer service automation",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=12),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Risk Assessment Platform",
        "description": "Development of automated risk assessment and compliance platform",
        "client_id": client3_id,
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(hours=6),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Supply Chain Optimization",
        "description": "AI-driven supply chain optimization and forecasting",
        "client_id": client1_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Analysis",
        "project_id": project1_id,
        "order": 1,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=35),
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Architecture Design",
        "project_id": project1_id,
        "order": 2,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=20),
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Bot Training Data Review",
        "project_id": project2_id,
        "order": 1,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=10),
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Compliance Framework Setup",
        "project_id": project3_id,
        "order": 1,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=5),
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Model Validation",
        "project_id": project3_id,
        "order": 2,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create tasks
    task_data = [
        {
            "client_id": client1_id,
            "client_name": "Acme Corporation",
            "project_id": project1_id,
            "project_name": "Digital Transformation Initiative",
            "step_id": step1_id,
            "step_name": "Requirements Analysis",
            "task_type": "Review",
            "status": "pending",
            "assigned_at": now - timedelta(days=5),
        },
        {
            "client_id": client1_id,
            "client_name": "Acme Corporation",
            "project_id": project1_id,
            "project_name": "Digital Transformation Initiative",
            "step_id": step2_id,
            "step_name": "Architecture Design",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(days=3),
        },
        {
            "client_id": client2_id,
            "client_name": "TechStart Innovations",
            "project_id": project2_id,
            "project_name": "AI Customer Service Bot",
            "step_id": step3_id,
            "step_name": "Bot Training Data Review",
            "task_type": "Input Required",
            "status": "pending",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "client_id": client3_id,
            "client_name": "Global Finance Partners",
            "project_id": project3_id,
            "project_name": "Risk Assessment Platform",
            "step_id": step4_id,
            "step_name": "Compliance Framework Setup",
            "task_type": "Review",
            "status": "completed",
            "assigned_at": now - timedelta(days=7),
            "completed_at": now - timedelta(days=1),
        },
        {
            "client_id": client3_id,
            "client_name": "Global Finance Partners",
            "project_id": project3_id,
            "project_name": "Risk Assessment Platform",
            "step_id": step5_id,
            "step_name": "Model Validation",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(hours=12),
        },
    ]
    
    for task in task_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            **task,
            "completed_at": task.get("completed_at"),
            "created_at": task["assigned_at"],
            "updated_at": task.get("completed_at") or task["assigned_at"],
        }
    
    # Create marketplace items
    marketplace_data = [
        {
            "name": "Customer Journey Mapper",
            "description": "AI-powered tool for mapping and optimizing customer journeys across touchpoints",
            "category": "ai_starter",
            "icon_url": None,
            "popularity": 245,
            "is_featured": True,
        },
        {
            "name": "Process Automation Template",
            "description": "Pre-built templates for common business process automation scenarios",
            "category": "template",
            "icon_url": None,
            "popularity": 189,
            "is_featured": True,
        },
        {
            "name": "Data Quality Analyzer",
            "description": "Comprehensive tool for analyzing and improving data quality metrics",
            "category": "tool",
            "icon_url": None,
            "popularity": 156,
            "is_featured": False,
        },
        {
            "name": "Salesforce Connector",
            "description": "Seamless integration with Salesforce CRM for data synchronization",
            "category": "integration",
            "icon_url": None,
            "popularity": 312,
            "is_featured": True,
        },
        {
            "name": "Sentiment Analysis Engine",
            "description": "Real-time sentiment analysis for customer feedback and social media",
            "category": "ai_starter",
            "icon_url": None,
            "popularity": 178,
            "is_featured": False,
        },
    ]
    
    for item in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **item,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
        }
    
    # Create sample chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": MOCK_USER_ID,
        "title": "Digital Transformation Strategy Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=2),
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": MOCK_USER_ID,
        "title": "AI Implementation Best Practices",
        "project_id": None,
        "is_archived": False,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=1),
    }
    
    # Create sample chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key considerations for digital transformation in manufacturing?",
        "timestamp": now - timedelta(hours=3),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Key considerations for digital transformation in manufacturing include: 1) Legacy system integration, 2) Workforce training and change management, 3) Data security and compliance, 4) Scalability of solutions, and 5) ROI measurement frameworks.",
        "timestamp": now - timedelta(hours=3) + timedelta(seconds=30),
    }
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "What are the best practices for implementing AI in customer service?",
        "timestamp": now - timedelta(hours=1),
    }
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "Best practices for AI in customer service include: 1) Start with well-defined use cases, 2) Ensure quality training data, 3) Implement human escalation paths, 4) Continuously monitor and improve, and 5) Maintain transparency with customers about AI interactions.",
        "timestamp": now - timedelta(hours=1) + timedelta(seconds=30),
    }
    
    # Create sample activities
    activities_data = [
        {
            "activity_type": "project_created",
            "description": "Created project: Risk Assessment Platform",
            "entity_type": "project",
            "entity_id": project3_id,
            "timestamp": now - timedelta(days=20),
        },
        {
            "activity_type": "task_assigned",
            "description": "New task assigned: Requirements Analysis review",
            "entity_type": "task",
            "entity_id": None,
            "timestamp": now - timedelta(days=5),
        },
        {
            "activity_type": "task_completed",
            "description": "Completed task: Compliance Framework Setup review",
            "entity_type": "task",
            "entity_id": None,
            "timestamp": now - timedelta(days=1),
        },
        {
            "activity_type": "chat_started",
            "description": "Started chat: AI Implementation Best Practices",
            "entity_type": "chat",
            "entity_id": chat2_id,
            "timestamp": now - timedelta(days=1),
        },
    ]
    
    for activity in activities_data:
        activity_id = str(uuid.uuid4())
        store["activities"][activity_id] = {
            "id": activity_id,
            "user_id": MOCK_USER_ID,
            **activity,
        }