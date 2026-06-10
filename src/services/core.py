import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatMessageCreate,
    TaskStatusUpdate,
)
from src.database import get_store

# Mock current user ID
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


# ============ TASK FUNCTIONS ============

def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by assigned user
    items = [t for t in items if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    # Search across client_name, project_name, step_name, task_type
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
    if client_id:
        items = [t for t in items if t.get("client_id") in client_id]
    if project_id:
        items = [t for t in items if t.get("project_id") in project_id]
    if task_type:
        items = [t for t in items if t.get("task_type") in task_type]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)
    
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


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by assigned user
    items = [t for t in items if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in str(t.get("client_name", "")).lower()
            or search_lower in str(t.get("project_name", "")).lower()
            or search_lower in str(t.get("step_name", "")).lower()
            or search_lower in str(t.get("task_type", "")).lower()
        ]
    
    # Filters
    if client_id:
        items = [t for t in items if t.get("client_id") in client_id]
    if project_id:
        items = [t for t in items if t.get("project_id") in project_id]
    if task_type:
        items = [t for t in items if t.get("task_type") in task_type]
    
    # Group by client > project
    client_groups: dict[str, dict] = {}
    for task in items:
        cid = task["client_id"]
        pid = task["project_id"]
        
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
                "task_count": 0,
            }
        
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "step_ids": set(),
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append(task)
        client_groups[cid]["projects"][pid]["step_ids"].add(task["step_id"])
        client_groups[cid]["task_count"] += 1
    
    # Build response structure
    clients_list = []
    for cid, cdata in client_groups.items():
        projects_list = []
        for pid, pdata in cdata["projects"].items():
            projects_list.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["step_ids"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        clients_list.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects_list),
            "task_count": cdata["task_count"],
            "projects": projects_list,
        })
    
    # Paginate clients
    total_clients = len(clients_list)
    total_tasks = len(items)
    start = (page - 1) * page_size
    paginated_clients = clients_list[start:start + page_size]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if task and task.get("assigned_user_id") == CURRENT_USER_ID:
        return task
    return None


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()
    
    if data.status == "Completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    
    return task


def get_task_filters(store: dict[str, Any]) -> dict:
    items = list(store["tasks"].values())
    items = [t for t in items if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    clients_seen = {}
    projects_seen = {}
    task_types_seen = set()
    
    for task in items:
        cid = task["client_id"]
        pid = task["project_id"]
        if cid not in clients_seen:
            clients_seen[cid] = {"id": cid, "name": task["client_name"]}
        if pid not in projects_seen:
            projects_seen[pid] = {"id": pid, "name": task["project_name"]}
        task_types_seen.add(task["task_type"])
    
    return {
        "clients": list(clients_seen.values()),
        "projects": list(projects_seen.values()),
        "task_types": list(task_types_seen),
    }


# ============ CLIENT FUNCTIONS ============

def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("name", "")).lower()]
    
    # Add project_count
    for client in items:
        client["project_count"] = sum(
            1 for p in store["projects"].values() if p.get("client_id") == client["id"]
        )
    
    items.sort(key=lambda c: c.get("created_at") or "", reverse=True)
    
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
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = sum(
            1 for p in store["projects"].values() if p.get("client_id") == client_id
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
    client["project_count"] = sum(
        1 for p in store["projects"].values() if p.get("client_id") == client_id
    )
    return client


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        delete_project(store, pid)
    
    del store["clients"][client_id]
    return True


# ============ PROJECT FUNCTIONS ============

def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[List[str]] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in str(p.get("name", "")).lower()]
    
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    
    if status:
        items = [p for p in items if p.get("status") in status]
    
    # Add client_name and task_count
    for project in items:
        client = store["clients"].get(project["client_id"])
        project["client_name"] = client["name"] if client else "Unknown"
        project["task_count"] = sum(
            1 for t in store["tasks"].values() if t.get("project_id") == project["id"]
        )
    
    reverse = order == "desc"
    items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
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
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project["client_id"])
        project["client_name"] = client["name"] if client else "Unknown"
        project["task_count"] = sum(
            1 for t in store["tasks"].values() if t.get("project_id") == project_id
        )
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client["name"] if client else "Unknown",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Create activity
    _create_activity(store, "project_created", f"Project '{data.name}' was created", "project", record_id)
    
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    client = store["clients"].get(project["client_id"])
    project["client_name"] = client["name"] if client else "Unknown"
    project["task_count"] = sum(
        1 for t in store["tasks"].values() if t.get("project_id") == project_id
    )
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in step_ids:
        del store["steps"][sid]
    
    # Cascade delete tasks
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]
    
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    project["status"] = "Archived"
    project["updated_at"] = datetime.utcnow()
    
    client = store["clients"].get(project["client_id"])
    project["client_name"] = client["name"] if client else "Unknown"
    project["task_count"] = sum(
        1 for t in store["tasks"].values() if t.get("project_id") == project_id
    )
    return project


# ============ MARKETPLACE FUNCTIONS ============

def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[List[str]] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    if category:
        items = [i for i in items if i.get("category") in category]
    
    # Add is_favorited
    for item in items:
        item["is_favorited"] = any(
            f.get("item_type") == "marketplace_item" and f.get("item_id") == item["id"]
            and f.get("user_id") == CURRENT_USER_ID
            for f in store["favorites"].values()
        )
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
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
    item = store["marketplace_items"].get(item_id)
    if item:
        item["is_favorited"] = any(
            f.get("item_type") == "marketplace_item" and f.get("item_id") == item_id
            and f.get("user_id") == CURRENT_USER_ID
            for f in store["favorites"].values()
        )
    return item


# ============ FAVORITE FUNCTIONS ============

def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == CURRENT_USER_ID]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Add item_name
    for fav in items:
        fav["item_name"] = _get_item_name(store, fav["item_type"], fav["item_id"])
    
    items.sort(key=lambda f: f.get("created_at") or "", reverse=True)
    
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


def _get_item_name(store: dict[str, Any], item_type: str, item_id: str) -> str:
    if item_type == "project":
        item = store["projects"].get(item_id)
        return item["name"] if item else "Unknown"
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item["name"] if item else "Unknown"
    elif item_type == "chat":
        item = store["chats"].get(item_id)
        return item["title"] if item else "Unknown"
    return "Unknown"


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Validate item exists
    if data.item_type == "project" and data.item_id not in store["projects"]:
        return None
    elif data.item_type == "marketplace_item" and data.item_id not in store["marketplace_items"]:
        return None
    elif data.item_type == "chat" and data.item_id not in store["chats"]:
        return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav.get("user_id") == CURRENT_USER_ID and
            fav.get("item_type") == data.item_type and
            fav.get("item_id") == data.item_id):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        **data.model_dump(),
        "item_name": _get_item_name(store, data.item_type, data.item_id),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != CURRENT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    user_tasks = [t for t in tasks if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    pending_tasks = sum(1 for t in user_tasks if t.get("status") == "Pending")
    
    today = date.today()
    completed_today = sum(
        1 for t in user_tasks
        if t.get("status") == "Completed" and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "Active")
    total_clients = len(store["clients"])
    
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in user_tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = [a for a in store["activities"].values() if a.get("user_id") == CURRENT_USER_ID]
    items.sort(key=lambda a: a.get("created_at") or "", reverse=True)
    return {"items": items[:limit]}


def _create_activity(store: dict[str, Any], activity_type: str, description: str, entity_type: str, entity_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


# ============ CHAT FUNCTIONS ============

def get_chats(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == CURRENT_USER_ID]
    
    items = [c for c in items if c.get("is_archived") == archived]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    # Add project_name and message_count
    for chat in items:
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            chat["project_name"] = project["name"] if project else None
        else:
            chat["project_name"] = None
        chat["message_count"] = sum(
            1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]
        )
    
    items.sort(key=lambda c: c.get("updated_at") or "", reverse=True)
    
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


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return None
    
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    chat["messages"] = messages
    
    return chat


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None
    
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    _create_activity(store, "chat_started", f"Chat '{record['title']}' was started", "chat", record_id)
    
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return False
    
    # Delete messages
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None
    
    chat["message_count"] = sum(
        1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id
    )
    
    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return None
    
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg
    
    # Create assistant response (mock)
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{data.content[:50]}...' and I'm here to help with your Reinvention.AI platform needs.",
        "created_at": now + timedelta(seconds=1),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    # Update chat
    chat["updated_at"] = now
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


# ============ USER FUNCTIONS ============

def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Platform User",
        "avatar_url": None,
    }


# ============ NOTIFICATION FUNCTIONS ============

def get_notifications(
    store: dict[str, Any],
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID]
    
    if unread_only:
        items = [n for n in items if not n.get("is_read")]
    
    unread_count = sum(1 for n in store["notifications"].values()
                       if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read"))
    
    items.sort(key=lambda n: n.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "unread_count": unread_count,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification or notification.get("user_id") != CURRENT_USER_ID:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == CURRENT_USER_ID and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create user
    store["users"][CURRENT_USER_ID] = {
        "id": CURRENT_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation", "description": "Global manufacturing company", "industry": "Manufacturing"},
        {"name": "TechStart Inc", "description": "AI-driven startup accelerator", "industry": "Technology"},
        {"name": "Global Finance Partners", "description": "Investment banking firm", "industry": "Finance"},
        {"name": "HealthCare Plus", "description": "Healthcare services provider", "industry": "Healthcare"},
    ]
    
    for cdata in clients_data:
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            **cdata,
            "project_count": 0,
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
    
    # Create projects
    project_ids = []
    projects_data = [
        {"name": "Digital Transformation Initiative", "client_idx": 0, "status": "Active", "description": "End-to-end digital transformation"},
        {"name": "AI Integration Platform", "client_idx": 1, "status": "Active", "description": "Building AI capabilities"},
        {"name": "Risk Assessment Automation", "client_idx": 2, "status": "Active", "description": "Automating risk processes"},
        {"name": "Patient Portal Redesign", "client_idx": 3, "status": "On Hold", "description": "Modernizing patient experience"},
        {"name": "Supply Chain Optimization", "client_idx": 0, "status": "Completed", "description": "Optimizing supply chain"},
    ]
    
    for pdata in projects_data:
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        client = store["clients"][client_ids[pdata["client_idx"]]]
        store["projects"][pid] = {
            "id": pid,
            "name": pdata["name"],
            "description": pdata["description"],
            "client_id": client_ids[pdata["client_idx"]],
            "client_name": client["name"],
            "status": pdata["status"],
            "task_count": 0,
            "created_at": now - timedelta(days=20),
            "updated_at": now,
        }
    
    # Create steps
    step_ids = []
    steps_data = [
        {"name": "Requirements Gathering", "project_idx": 0, "order": 0},
        {"name": "Design Phase", "project_idx": 0, "order": 1},
        {"name": "Implementation", "project_idx": 0, "order": 2},
        {"name": "Data Analysis", "project_idx": 1, "order": 0},
        {"name": "Model Training", "project_idx": 1, "order": 1},
        {"name": "Risk Modeling", "project_idx": 2, "order": 0},
        {"name": "User Research", "project_idx": 3, "order": 0},
    ]
    
    for sdata in steps_data:
        sid = str(uuid.uuid4())
        step_ids.append(sid)
        store["steps"][sid] = {
            "id": sid,
            "name": sdata["name"],
            "project_id": project_ids[sdata["project_idx"]],
            "order_index": sdata["order"],
            "created_at": now - timedelta(days=15),
            "updated_at": now,
        }
    
    # Create tasks
    tasks_data = [
        {"step_idx": 0, "task_type": "Review", "status": "Pending"},
        {"step_idx": 0, "task_type": "Approval", "status": "Pending"},
        {"step_idx": 1, "task_type": "Input Required", "status": "Pending"},
        {"step_idx": 2, "task_type": "Review", "status": "Completed"},
        {"step_idx": 3, "task_type": "Approval", "status": "Pending"},
        {"step_idx": 4, "task_type": "Review", "status": "Pending"},
        {"step_idx": 5, "task_type": "Input Required", "status": "Pending"},
        {"step_idx": 6, "task_type": "Review", "status": "Pending"},
    ]
    
    for tdata in tasks_data:
        tid = str(uuid.uuid4())
        step = store["steps"][step_ids[tdata["step_idx"]]]
        project = store["projects"][step["project_id"]]
        client = store["clients"][project["client_id"]]
        
        completed_at = now if tdata["status"] == "Completed" else None
        
        store["tasks"][tid] = {
            "id": tid,
            "client_id": project["client_id"],
            "client_name": client["name"],
            "project_id": step["project_id"],
            "project_name": project["name"],
            "step_id": step["id"],
            "step_name": step["name"],
            "task_type": tdata["task_type"],
            "status": tdata["status"],
            "assigned_user_id": CURRENT_USER_ID,
            "assigned_at": now - timedelta(days=5),
            "completed_at": completed_at,
            "created_at": now - timedelta(days=10),
            "updated_at": now,
        }
    
    # Create marketplace items
    marketplace_data = [
        {"name": "AI Document Analyzer", "category": "AI Starter", "description": "Automatically analyze and extract insights from documents", "popularity": 150},
        {"name": "Project Dashboard Template", "category": "Template", "description": "Pre-built dashboard for project tracking", "popularity": 120},
        {"name": "Data Validation Tool", "category": "Tool", "description": "Validate and clean data automatically", "popularity": 95},
        {"name": "Salesforce Integration", "category": "Integration", "description": "Connect with Salesforce CRM", "popularity": 200},
        {"name": "Workflow Automation Starter", "category": "AI Starter", "description": "Automate repetitive workflows with AI", "popularity": 180},
    ]
    
    for mdata in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            **mdata,
            "icon_url": None,
            "is_favorited": False,
            "created_at": now - timedelta(days=60),
            "updated_at": now,
        }
    
    # Create chats
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": CURRENT_USER_ID,
        "title": "Project Planning Discussion",
        "project_id": project_ids[0],
        "project_name": store["projects"][project_ids[0]]["name"],
        "is_archived": False,
        "message_count": 2,
        "created_at": now - timedelta(days=2),
        "updated_at": now,
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "Can you help me plan the next phase of the digital transformation project?",
        "created_at": now - timedelta(days=2),
    }
    
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "Of course! Based on the current progress, I recommend focusing on stakeholder alignment and technical architecture review. Would you like me to create a detailed timeline?",
        "created_at": now - timedelta(days=2) + timedelta(seconds=30),
    }
    
    # Create notifications
    notifications_data = [
        {"title": "New Task Assigned", "message": "You have been assigned a new review task for Digital Transformation Initiative", "type": "task_assigned", "is_read": False},
        {"title": "Task Completed", "message": "Implementation review has been marked as completed", "type": "task_completed", "is_read": True},
        {"title": "Project Update", "message": "Patient Portal Redesign has been put on hold", "type": "project_update", "is_read": False},
        {"title": "System Maintenance", "message": "Scheduled maintenance this weekend", "type": "system", "is_read": True},
    ]
    
    for ndata in notifications_data:
        nid = str(uuid.uuid4())
        store["notifications"][nid] = {
            "id": nid,
            "user_id": CURRENT_USER_ID,
            "title": ndata["title"],
            "message": ndata["message"],
            "notification_type": ndata["type"],
            "is_read": ndata["is_read"],
            "entity_type": None,
            "entity_id": None,
            "created_at": now - timedelta(hours=ndata.get("hours", 1)),
        }
    
    # Create activities
    activities_data = [
        {"type": "task_completed", "description": "Completed review task for Implementation phase", "entity_type": "task"},
        {"type": "project_created", "description": "Created new project: AI Integration Platform", "entity_type": "project"},
        {"type": "chat_started", "description": "Started chat: Project Planning Discussion", "entity_type": "chat"},
        {"type": "task_assigned", "description": "Assigned to Risk Modeling review", "entity_type": "task"},
    ]
    
    for adata in activities_data:
        aid = str(uuid.uuid4())
        store["activities"][aid] = {
            "id": aid,
            "user_id": CURRENT_USER_ID,
            "activity_type": adata["type"],
            "description": adata["description"],
            "entity_type": adata["entity_type"],
            "entity_id": str(uuid.uuid4()),
            "created_at": now - timedelta(hours=len(activities_data)),
        }