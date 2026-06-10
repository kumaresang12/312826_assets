import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatMessageCreate,
    TaskStatusUpdate,
)

# Mock current user ID for all operations
CURRENT_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


# Helper functions
def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else "Unknown"


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else "Unknown"


def _get_step_name(store: dict[str, Any], step_id: str) -> str:
    step = store["steps"].get(step_id)
    return step["name"] if step else "Unknown"


def _count_projects_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p["client_id"] == client_id)


def _count_tasks_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t["project_id"] == project_id)


def _count_messages_for_chat(store: dict[str, Any], chat_id: str) -> int:
    return sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "client_name": _get_client_name(store, task["client_id"]),
        "project_name": _get_project_name(store, task["project_id"]),
        "step_name": _get_step_name(store, task["step_id"]),
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "task_count": _count_tasks_for_project(store, project["id"]),
    }


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    return {
        **client,
        "project_count": _count_projects_for_client(store, client["id"]),
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project_name = _get_project_name(store, chat["project_id"])
    return {
        **chat,
        "project_name": project_name,
        "message_count": _count_messages_for_chat(store, chat["id"]),
    }


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: list[str] = None,
    project_id: list[str] = None,
    task_type: list[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [t for t in store["tasks"].values() if t["assigned_user_id"] == CURRENT_USER_ID]
    
    # Enrich with names
    items = [_enrich_task(store, t) for t in items]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_type", "").lower()
        ]
    
    # Filters
    if client_id:
        items = [t for t in items if t["client_id"] in client_id]
    if project_id:
        items = [t for t in items if t["project_id"] in project_id]
    if task_type:
        items = [t for t in items if t["task_type"] in task_type]
    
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
    search: str = None,
    client_id: list[str] = None,
    project_id: list[str] = None,
    task_type: list[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [t for t in store["tasks"].values() if t["assigned_user_id"] == CURRENT_USER_ID]
    items = [_enrich_task(store, t) for t in items]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_type", "").lower()
        ]
    
    # Filters
    if client_id:
        items = [t for t in items if t["client_id"] in client_id]
    if project_id:
        items = [t for t in items if t["project_id"] in project_id]
    if task_type:
        items = [t for t in items if t["task_type"] in task_type]
    
    # Group by client then project
    client_groups = {}
    for task in items:
        cid = task["client_id"]
        pid = task["project_id"]
        
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }
        
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append({
            "step_name": task["step_name"],
            "task_type": task["task_type"],
            "status": task["status"],
            "task_id": task["id"],
        })
        client_groups[cid]["projects"][pid]["steps"].add(task["step_id"])
    
    # Convert to list format
    result_items = []
    for cid, cgroup in client_groups.items():
        projects = []
        total_tasks = 0
        for pid, pgroup in cgroup["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pgroup["project_name"],
                "step_count": len(pgroup["steps"]),
                "task_count": len(pgroup["tasks"]),
                "tasks": pgroup["tasks"],
            })
            total_tasks += len(pgroup["tasks"])
        
        result_items.append({
            "client_id": cid,
            "client_name": cgroup["client_name"],
            "project_count": len(projects),
            "task_count": total_tasks,
            "projects": projects,
        })
    
    total_tasks = len(items)
    total_clients = len(result_items)
    
    # Paginate client groups
    start = (page - 1) * page_size
    paginated = result_items[start:start + page_size]
    
    return {
        "items": paginated,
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
    if not task or task["assigned_user_id"] != CURRENT_USER_ID:
        return None
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task["assigned_user_id"] != CURRENT_USER_ID:
        return None
    
    now = datetime.utcnow()
    old_status = task["status"]
    new_status = data.status
    
    task["status"] = new_status
    task["updated_at"] = now
    
    if new_status == "Completed" and old_status != "Completed":
        task["completed_at"] = now
        # Create activity
        activity_id = str(uuid.uuid4())
        store["activities"][activity_id] = {
            "id": activity_id,
            "user_id": CURRENT_USER_ID,
            "activity_type": "task_completed",
            "description": f"Completed task in {_get_project_name(store, task['project_id'])}",
            "entity_type": "task",
            "entity_id": task_id,
            "created_at": now,
        }
    elif new_status == "Mark as Completed" and old_status == "Completed":
        task["completed_at"] = None
    
    return _enrich_task(store, task)


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == CURRENT_USER_ID]
    
    client_ids = set()
    project_ids = set()
    task_types = set()
    
    for task in tasks:
        client_ids.add(task["client_id"])
        project_ids.add(task["project_id"])
        task_types.add(task["task_type"])
    
    clients = [{"id": cid, "name": _get_client_name(store, cid)} for cid in client_ids]
    projects = [{"id": pid, "name": _get_project_name(store, pid)} for pid in project_ids]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": list(task_types),
    }


# Client Functions
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    items = [_enrich_client(store, c) for c in items]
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
    if not client:
        return None
    return _enrich_client(store, client)


def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    now = datetime.utcnow()
    client_id = str(uuid.uuid4())
    record = {
        "id": client_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client_id] = record
    return _enrich_client(store, record)


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    
    return _enrich_client(store, client)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    project_ids = [p["id"] for p in store["projects"].values() if p["client_id"] == client_id]
    for pid in project_ids:
        delete_project(store, pid)
    
    # Delete tasks directly associated with client
    task_ids = [t["id"] for t in store["tasks"].values() if t["client_id"] == client_id]
    for tid in task_ids:
        del store["tasks"][tid]
    
    del store["clients"][client_id]
    return True


# Project Functions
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
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    
    if client_id:
        items = [p for p in items if p["client_id"] == client_id]
    
    if status:
        items = [p for p in items if p["status"] == status]
    
    items = [_enrich_project(store, p) for p in items]
    
    # Handle sort_by client_name
    if sort_by == "client_name":
        items.sort(key=lambda p: p.get("client_name", ""), reverse=(order == "desc"))
    else:
        items.sort(key=lambda p: p.get(sort_by) or "", reverse=(order == "desc"))
    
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
    if not project:
        return None
    return _enrich_project(store, project)


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Validate client exists
    if data.client_id not in store["clients"]:
        return None
    
    now = datetime.utcnow()
    project_id = str(uuid.uuid4())
    record = {
        "id": project_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = record
    
    # Create activity
    activity_id = str(uuid.uuid4())
    store["activities"][activity_id] = {
        "id": activity_id,
        "user_id": CURRENT_USER_ID,
        "activity_type": "project_created",
        "description": f"Created project {record['name']}",
        "entity_type": "project",
        "entity_id": project_id,
        "created_at": now,
    }
    
    return _enrich_project(store, record)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    step_ids = [s["id"] for s in store["steps"].values() if s["project_id"] == project_id]
    for sid in step_ids:
        del store["steps"][sid]
    
    # Cascade delete tasks
    task_ids = [t["id"] for t in store["tasks"].values() if t["project_id"] == project_id]
    for tid in task_ids:
        del store["tasks"][tid]
    
    # Set chat project_id to null
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["project_id"] = None
    
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    project["status"] = "Archived"
    project["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, project)


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()]
    
    if category:
        items = [i for i in items if i["category"] == category]
    
    # Handle sort_by popularity
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=(order == "desc"))
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=(order == "desc"))
    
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
    return store["marketplace_items"].get(item_id)


# Favorite Functions
def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f["user_id"] == CURRENT_USER_ID]
    
    if item_type:
        items = [f for f in items if f["item_type"] == item_type]
    
    # Enrich with item_name
    enriched = []
    for fav in items:
        item_name = "Unknown"
        if fav["item_type"] == "project":
            item_name = _get_project_name(store, fav["item_id"])
        elif fav["item_type"] == "marketplace_item":
            mi = store["marketplace_items"].get(fav["item_id"])
            item_name = mi["name"] if mi else "Unknown"
        elif fav["item_type"] == "chat":
            chat = store["chats"].get(fav["item_id"])
            item_name = chat["title"] if chat else "Unknown"
        enriched.append({**fav, "item_name": item_name})
    
    enriched.sort(key=lambda f: f.get("created_at") or "", reverse=True)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Validate item exists
    item_name = None
    if data.item_type == "project":
        item = store["projects"].get(data.item_id)
        item_name = item["name"] if item else None
    elif data.item_type == "marketplace_item":
        item = store["marketplace_items"].get(data.item_id)
        item_name = item["name"] if item else None
    elif data.item_type == "chat":
        item = store["chats"].get(data.item_id)
        item_name = item["title"] if item else None
    
    if not item_name:
        return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav["user_id"] == CURRENT_USER_ID and 
            fav["item_type"] == data.item_type and 
            fav["item_id"] == data.item_id):
            return None
    
    now = datetime.utcnow()
    fav_id = str(uuid.uuid4())
    record = {
        "id": fav_id,
        "user_id": CURRENT_USER_ID,
        **data.model_dump(),
        "created_at": now,
    }
    store["favorites"][fav_id] = record
    
    return {**record, "item_name": item_name}


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav["user_id"] != CURRENT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == CURRENT_USER_ID]
    
    pending_tasks = sum(1 for t in tasks if t["status"] == "Mark as Completed")
    
    today = date.today()
    completed_tasks_today = sum(
        1 for t in tasks
        if t["status"] == "Completed" and t.get("completed_at") and t["completed_at"].date() == today
    )
    
    active_projects = sum(1 for p in store["projects"].values() if p["status"] == "Active")
    total_clients = len(store["clients"])
    
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        if t["status"] == "Mark as Completed":
            tt = t["task_type"]
            tasks_by_type[tt] = tasks_by_type.get(tt, 0) + 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = [a for a in store["activities"].values() if a["user_id"] == CURRENT_USER_ID]
    activities.sort(key=lambda a: a.get("created_at") or "", reverse=True)
    return {"items": activities[:limit]}


# Chat Functions
def get_chats(
    store: dict[str, Any],
    project_id: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c["user_id"] == CURRENT_USER_ID and c["is_archived"] == is_archived]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    items = [_enrich_chat(store, c) for c in items]
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    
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
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    
    project_name = None
    if chat.get("project_id"):
        project_name = _get_project_name(store, chat["project_id"])
    
    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    # Validate project if provided
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    now = datetime.utcnow()
    chat_id = str(uuid.uuid4())
    record = {
        "id": chat_id,
        "user_id": CURRENT_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = record
    
    # Create activity
    activity_id = str(uuid.uuid4())
    store["activities"][activity_id] = {
        "id": activity_id,
        "user_id": CURRENT_USER_ID,
        "activity_type": "chat_started",
        "description": f"Started chat: {record['title']}",
        "entity_type": "chat",
        "entity_id": chat_id,
        "created_at": now,
    }
    
    return _enrich_chat(store, record)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return False
    
    # Delete messages
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    
    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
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
    
    # Create mock assistant response
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{data.content[:50]}...' and I'm here to help!",
        "created_at": now + timedelta(seconds=1),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now
    
    return user_msg


# Notification Functions
def get_notifications(
    store: dict[str, Any],
    is_read: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n["user_id"] == CURRENT_USER_ID]
    
    if is_read is not None:
        items = [n for n in items if n["is_read"] == is_read]
    
    items.sort(key=lambda n: n.get("created_at") or "", reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() if n["user_id"] == CURRENT_USER_ID and not n["is_read"])
    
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
    notif = store["notifications"].get(notification_id)
    if not notif or notif["user_id"] != CURRENT_USER_ID:
        return None
    
    notif["is_read"] = True
    return notif


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notif in store["notifications"].values():
        if notif["user_id"] == CURRENT_USER_ID and not notif["is_read"]:
            notif["is_read"] = True
            count += 1
    return {"updated_count": count}


# User Functions
def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    # Return mock user if not found
    return {
        "id": CURRENT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Product Manager",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create mock user
    store["users"][CURRENT_USER_ID] = {
        "id": CURRENT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Product Manager",
        "avatar_url": None,
        "created_at": now - timedelta(days=90),
    }
    
    # Create Clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation", "description": "Global technology solutions provider", "industry": "Technology"},
        {"name": "Global Finance Inc", "description": "International banking and financial services", "industry": "Finance"},
        {"name": "HealthCare Plus", "description": "Healthcare management and services", "industry": "Healthcare"},
        {"name": "RetailMax", "description": "Retail chain and e-commerce platform", "industry": "Retail"},
    ]
    for i, cd in enumerate(clients_data):
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            **cd,
            "created_at": now - timedelta(days=60 - i * 10),
            "updated_at": now - timedelta(days=60 - i * 10),
        }
    
    # Create Projects
    project_ids = []
    projects_data = [
        {"name": "Digital Transformation Initiative", "description": "Complete digital overhaul of legacy systems", "client_id": client_ids[0], "status": "Active"},
        {"name": "Mobile App Development", "description": "Native mobile application for customer engagement", "client_id": client_ids[0], "status": "Active"},
        {"name": "Risk Assessment Platform", "description": "AI-powered risk analysis tool", "client_id": client_ids[1], "status": "Active"},
        {"name": "Patient Portal Upgrade", "description": "Modernizing patient-facing applications", "client_id": client_ids[2], "status": "On Hold"},
        {"name": "E-commerce Optimization", "description": "Improving online shopping experience", "client_id": client_ids[3], "status": "Completed"},
    ]
    for i, pd in enumerate(projects_data):
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            **pd,
            "created_at": now - timedelta(days=45 - i * 5),
            "updated_at": now - timedelta(days=45 - i * 5),
        }
    
    # Create Steps
    step_ids = []
    steps_data = [
        {"name": "Requirements Gathering", "project_id": project_ids[0], "order_index": 0},
        {"name": "Architecture Design", "project_id": project_ids[0], "order_index": 1},
        {"name": "Implementation Phase 1", "project_id": project_ids[0], "order_index": 2},
        {"name": "UI/UX Design", "project_id": project_ids[1], "order_index": 0},
        {"name": "Backend Development", "project_id": project_ids[1], "order_index": 1},
        {"name": "Data Analysis", "project_id": project_ids[2], "order_index": 0},
        {"name": "Model Training", "project_id": project_ids[2], "order_index": 1},
    ]
    for i, sd in enumerate(steps_data):
        sid = str(uuid.uuid4())
        step_ids.append(sid)
        store["steps"][sid] = {
            "id": sid,
            **sd,
            "created_at": now - timedelta(days=40 - i * 3),
            "updated_at": now - timedelta(days=40 - i * 3),
        }
    
    # Create Tasks
    tasks_data = [
        {"client_id": client_ids[0], "project_id": project_ids[0], "step_id": step_ids[0], "task_type": "Review", "status": "Mark as Completed"},
        {"client_id": client_ids[0], "project_id": project_ids[0], "step_id": step_ids[1], "task_type": "Approval", "status": "Mark as Completed"},
        {"client_id": client_ids[0], "project_id": project_ids[0], "step_id": step_ids[2], "task_type": "Input Required", "status": "Mark as Completed"},
        {"client_id": client_ids[0], "project_id": project_ids[1], "step_id": step_ids[3], "task_type": "Review", "status": "Completed"},
        {"client_id": client_ids[0], "project_id": project_ids[1], "step_id": step_ids[4], "task_type": "Approval", "status": "Mark as Completed"},
        {"client_id": client_ids[1], "project_id": project_ids[2], "step_id": step_ids[5], "task_type": "Review", "status": "Mark as Completed"},
        {"client_id": client_ids[1], "project_id": project_ids[2], "step_id": step_ids[6], "task_type": "Input Required", "status": "Mark as Completed"},
    ]
    for i, td in enumerate(tasks_data):
        tid = str(uuid.uuid4())
        completed_at = now - timedelta(days=1) if td["status"] == "Completed" else None
        store["tasks"][tid] = {
            "id": tid,
            **td,
            "assigned_user_id": CURRENT_USER_ID,
            "assigned_at": now - timedelta(days=30 - i * 3),
            "completed_at": completed_at,
            "created_at": now - timedelta(days=30 - i * 3),
            "updated_at": now - timedelta(days=30 - i * 3),
        }
    
    # Create Marketplace Items
    marketplace_data = [
        {"name": "AI Document Analyzer", "description": "Automatically extract and analyze information from documents using advanced AI", "category": "AI Starter", "icon_url": None, "popularity_score": 95, "is_featured": True},
        {"name": "Project Dashboard Template", "description": "Pre-built dashboard template for project management and tracking", "category": "Template", "icon_url": None, "popularity_score": 87, "is_featured": True},
        {"name": "Data Visualization Toolkit", "description": "Comprehensive toolkit for creating interactive data visualizations", "category": "Tool", "icon_url": None, "popularity_score": 78, "is_featured": False},
        {"name": "Slack Integration", "description": "Connect your workspace with Slack for seamless notifications", "category": "Integration", "icon_url": None, "popularity_score": 92, "is_featured": True},
        {"name": "Customer Sentiment Analyzer", "description": "AI-powered tool to analyze customer feedback and sentiment", "category": "AI Starter", "icon_url": None, "popularity_score": 84, "is_featured": False},
    ]
    for i, md in enumerate(marketplace_data):
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            **md,
            "created_at": now - timedelta(days=100 - i * 15),
            "updated_at": now - timedelta(days=100 - i * 15),
        }
    
    # Create Chats
    chat_ids = []
    chats_data = [
        {"title": "Project Planning Discussion", "project_id": project_ids[0]},
        {"title": "Technical Architecture Review", "project_id": project_ids[1]},
        {"title": "General Questions", "project_id": None},
    ]
    for i, chd in enumerate(chats_data):
        chat_id = str(uuid.uuid4())
        chat_ids.append(chat_id)
        store["chats"][chat_id] = {
            "id": chat_id,
            "user_id": CURRENT_USER_ID,
            "title": chd["title"],
            "project_id": chd["project_id"],
            "is_archived": False,
            "last_message_at": now - timedelta(hours=i * 5),
            "created_at": now - timedelta(days=10 - i * 2),
            "updated_at": now - timedelta(hours=i * 5),
        }
    
    # Create Chat Messages
    messages_data = [
        {"chat_id": chat_ids[0], "role": "user", "content": "What's the timeline for the digital transformation project?"},
        {"chat_id": chat_ids[0], "role": "assistant", "content": "Based on the current project plan, the digital transformation initiative is scheduled to complete in Q3 2024."},
        {"chat_id": chat_ids[1], "role": "user", "content": "Can you review the proposed architecture?"},
        {"chat_id": chat_ids[1], "role": "assistant", "content": "I've reviewed the architecture. The microservices approach looks solid, but I recommend adding a caching layer."},
    ]
    for i, msgd in enumerate(messages_data):
        msg_id = str(uuid.uuid4())
        store["chat_messages"][msg_id] = {
            "id": msg_id,
            **msgd,
            "created_at": now - timedelta(hours=20 - i * 2),
        }
    
    # Create Notifications
    notifications_data = [
        {"title": "New Task Assigned", "message": "You have been assigned a new review task for Digital Transformation Initiative", "notification_type": "task_assigned", "is_read": False, "entity_type": "task", "entity_id": list(store["tasks"].keys())[0]},
        {"title": "Project Update", "message": "Mobile App Development project status has been updated", "notification_type": "project_update", "is_read": False, "entity_type": "project", "entity_id": project_ids[1]},
        {"title": "Task Completed", "message": "UI/UX Design review has been completed", "notification_type": "task_completed", "is_read": True, "entity_type": "task", "entity_id": list(store["tasks"].keys())[3]},
        {"title": "System Maintenance", "message": "Scheduled maintenance will occur this weekend", "notification_type": "system", "is_read": False, "entity_type": None, "entity_id": None},
    ]
    for i, nd in enumerate(notifications_data):
        nid = str(uuid.uuid4())
        store["notifications"][nid] = {
            "id": nid,
            "user_id": CURRENT_USER_ID,
            **nd,
            "created_at": now - timedelta(hours=i * 8),
        }
    
    # Create Activities
    activities_data = [
        {"activity_type": "task_completed", "description": "Completed UI/UX Design review", "entity_type": "task", "entity_id": list(store["tasks"].keys())[3]},
        {"activity_type": "project_created", "description": "Created project: E-commerce Optimization", "entity_type": "project", "entity_id": project_ids[4]},
        {"activity_type": "chat_started", "description": "Started chat: Project Planning Discussion", "entity_type": "chat", "entity_id": chat_ids[0]},
        {"activity_type": "task_assigned", "description": "Assigned to Requirements Gathering review", "entity_type": "task", "entity_id": list(store["tasks"].keys())[0]},
    ]
    for i, ad in enumerate(activities_data):
        aid = str(uuid.uuid4())
        store["activities"][aid] = {
            "id": aid,
            "user_id": CURRENT_USER_ID,
            **ad,
            "created_at": now - timedelta(hours=i * 12),
        }
    
    # Create Favorites
    favorites_data = [
        {"item_type": "project", "item_id": project_ids[0]},
        {"item_type": "marketplace_item", "item_id": list(store["marketplace_items"].keys())[0]},
        {"item_type": "chat", "item_id": chat_ids[0]},
    ]
    for i, fd in enumerate(favorites_data):
        fid = str(uuid.uuid4())
        store["favorites"][fid] = {
            "id": fid,
            "user_id": CURRENT_USER_ID,
            **fd,
            "created_at": now - timedelta(days=5 - i),
        }