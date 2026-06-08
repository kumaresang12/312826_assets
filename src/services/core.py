import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    FavoriteCreate,
    ChatCreate,
)
from src.database import get_store


# Collection names
CLIENTS = "clients"
PROJECTS = "projects"
WORKLIST_TASKS = "worklist_tasks"
MARKETPLACE_ITEMS = "marketplace_items"
FAVORITES = "favorites"
NOTIFICATIONS = "notifications"
CHATS = "chats"
ACTIVITY_LOGS = "activity_logs"

# Simulated current user ID
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


# ========== Client Functions ==========

def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    # Check uniqueness
    for c in store[CLIENTS].values():
        if c["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store[CLIENTS][record_id] = record
    return _enrich_client(store, record)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store[CLIENTS].get(client_id)
    if not record:
        return None
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_client(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store[CLIENTS].get(client_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        for c in store[CLIENTS].values():
            if c["id"] != client_id and c["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store[CLIENTS]:
        return False
    
    # Cascade delete projects
    project_ids = [p["id"] for p in store[PROJECTS].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        delete_project(store, pid)
    
    del store[CLIENTS][client_id]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store[PROJECTS].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ========== Project Functions ==========

def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    client = store[CLIENTS].get(data.client_id)
    if not client:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client["name"],
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS][record_id] = record
    
    _create_activity(store, "project_created", f"Project '{data.name}' was created", "project", record_id, data.name)
    
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[PROJECTS].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PROJECTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[PROJECTS].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS]:
        return False
    
    # Cascade delete tasks
    task_ids = [t["id"] for t in store[WORKLIST_TASKS].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store[WORKLIST_TASKS][tid]
    
    del store[PROJECTS][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[PROJECTS].get(project_id)
    if not record:
        return None
    
    record["status"] = "archived"
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    task_count = sum(1 for t in store[WORKLIST_TASKS].values() if t.get("project_id") == project["id"])
    client = store[CLIENTS].get(project.get("client_id"), {})
    return {**project, "task_count": task_count, "client_name": client.get("name", project.get("client_name", ""))}


# ========== WorklistTask Functions ==========

def get_worklist_tasks(store: dict[str, Any], search: str = None, client_ids: list = None,
                       project_ids: list = None, task_types: list = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    items = list(store[WORKLIST_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], search: str = None, client_ids: list = None,
                               project_ids: list = None, task_types: list = None, status: str = None,
                               clients_page: int = 1, clients_per_page: int = 10) -> dict:
    items = list(store[WORKLIST_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Group by client, then by project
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
                "step_ids": set(),
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append(task)
        if task.get("step_id"):
            client_groups[cid]["projects"][pid]["step_ids"].add(task["step_id"])
    
    # Build grouped response
    grouped_clients = []
    for cid, cdata in client_groups.items():
        projects = []
        total_client_tasks = 0
        for pid, pdata in cdata["projects"].items():
            task_count = len(pdata["tasks"])
            total_client_tasks += task_count
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["step_ids"]),
                "task_count": task_count,
                "tasks": pdata["tasks"],
            })
        
        grouped_clients.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": total_client_tasks,
            "projects": projects,
        })
    
    grouped_clients.sort(key=lambda c: c["client_name"])
    
    total_clients = len(grouped_clients)
    total_tasks = len(items)
    start = (clients_page - 1) * clients_per_page
    paginated_clients = grouped_clients[start:start + clients_per_page]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": clients_page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        }
    }


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store[WORKLIST_TASKS].get(task_id)


def update_worklist_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    record = store[WORKLIST_TASKS].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    new_status = data.status
    
    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    
    if new_status == "completed" and old_status != "completed":
        record["completed_at"] = datetime.utcnow()
        _create_activity(store, "task_completed", f"Task '{record['step_name']}' was completed", "task", task_id, record["step_name"])
    elif new_status == "pending" and old_status == "completed":
        record["completed_at"] = None
    
    return record


def get_worklist_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store[WORKLIST_TASKS].values())
    
    clients_map = {}
    projects_map = {}
    task_types_set = set()
    
    for task in tasks:
        cid = task.get("client_id")
        pid = task.get("project_id")
        
        if cid and cid not in clients_map:
            clients_map[cid] = {"id": cid, "name": task.get("client_name", "")}
        
        if pid and pid not in projects_map:
            projects_map[pid] = {"id": pid, "name": task.get("project_name", "")}
        
        if task.get("task_type"):
            task_types_set.add(task["task_type"])
    
    return {
        "clients": list(clients_map.values()),
        "projects": list(projects_map.values()),
        "task_types": list(task_types_set) if task_types_set else ["review", "approval", "input_required"],
    }


def _create_worklist_task(store: dict[str, Any], client_id: str, client_name: str,
                          project_id: str, project_name: str, step_name: str,
                          task_type: str, status: str = "pending",
                          assigned_at: datetime = None) -> dict:
    record_id = str(uuid.uuid4())
    step_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "client_id": client_id,
        "client_name": client_name,
        "project_id": project_id,
        "project_name": project_name,
        "step_id": step_id,
        "step_name": step_name,
        "task_type": task_type,
        "status": status,
        "assigned_to": CURRENT_USER_ID,
        "assigned_at": assigned_at or now,
        "completed_at": now if status == "completed" else None,
        "created_at": now,
        "updated_at": now,
    }
    store[WORKLIST_TASKS][record_id] = record
    return record


# ========== Dashboard Functions ==========

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[WORKLIST_TASKS].values())
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    
    today = date.today()
    completed_today = sum(
        1 for t in tasks
        if t.get("completed_at") and t["completed_at"].date() == today
    )
    
    # Tasks by type
    by_type = {}
    for t in tasks:
        tt = t.get("task_type")
        if tt:
            by_type[tt] = by_type.get(tt, 0) + 1
    
    tasks_by_type = [{"task_type": k, "count": v} for k, v in by_type.items()]
    
    # Tasks by client
    by_client = {}
    for t in tasks:
        cn = t.get("client_name")
        if cn:
            by_client[cn] = by_client.get(cn, 0) + 1
    
    tasks_by_client = [{"client_name": k, "count": v} for k, v in by_client.items()]
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_today": completed_today,
        "overdue_tasks": 0,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store[ACTIVITY_LOGS].values())
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return {"items": items[:limit]}


def _create_activity(store: dict[str, Any], activity_type: str, description: str,
                     entity_type: str, entity_id: str, entity_name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store[ACTIVITY_LOGS][record_id] = record
    return record


# ========== Marketplace Functions ==========

def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          is_favorited: bool = None, sort_by: str = "popularity",
                          order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[MARKETPLACE_ITEMS].values())
    
    # Get favorited item IDs
    favorited_ids = {f["item_id"] for f in store[FAVORITES].values()}
    
    # Enrich with is_favorited
    items = [{**i, "is_favorited": i["id"] in favorited_ids} for i in items]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in (i.get("description") or "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_favorited is not None:
        items = [i for i in items if i.get("is_favorited") == is_favorited]
    
    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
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
    item = store[MARKETPLACE_ITEMS].get(item_id)
    if not item:
        return None
    
    favorited_ids = {f["item_id"] for f in store[FAVORITES].values()}
    return {**item, "is_favorited": item["id"] in favorited_ids}


def _create_marketplace_item(store: dict[str, Any], name: str, description: str,
                             category: str, icon_url: str = None, popularity_score: int = 0) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "icon_url": icon_url,
        "popularity_score": popularity_score,
        "created_at": now,
        "updated_at": now,
    }
    store[MARKETPLACE_ITEMS][record_id] = record
    return record


# ========== Favorites Functions ==========

def get_favorites(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    favorites = list(store[FAVORITES].values())
    favorites.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]
    
    # Enrich with item data
    favorited_ids = {f["item_id"] for f in store[FAVORITES].values()}
    enriched = []
    for fav in paginated:
        item = store[MARKETPLACE_ITEMS].get(fav["item_id"])
        if item:
            enriched.append({
                **fav,
                "item": {**item, "is_favorited": True}
            })
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    item = store[MARKETPLACE_ITEMS].get(data.item_id)
    if not item:
        return None
    
    # Check if already favorited
    for fav in store[FAVORITES].values():
        if fav.get("item_id") == data.item_id:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "item_id": data.item_id,
        "user_id": CURRENT_USER_ID,
        "created_at": now,
    }
    store[FAVORITES][record_id] = record
    
    return {
        **record,
        "item": {**item, "is_favorited": True}
    }


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store[FAVORITES]:
        return False
    del store[FAVORITES][favorite_id]
    return True


# ========== Notifications Functions ==========

def get_notifications(store: dict[str, Any], is_read: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[NOTIFICATIONS].values())
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    unread_count = sum(1 for n in store[NOTIFICATIONS].values() if not n.get("is_read"))
    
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


def get_unread_notification_count(store: dict[str, Any]) -> dict:
    unread_count = sum(1 for n in store[NOTIFICATIONS].values() if not n.get("is_read"))
    return {"unread_count": unread_count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store[NOTIFICATIONS].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for n in store[NOTIFICATIONS].values():
        if not n.get("is_read"):
            n["is_read"] = True
            count += 1
    return {"updated_count": count}


def _create_notification(store: dict[str, Any], title: str, message: str,
                         notification_type: str, entity_type: str = None,
                         entity_id: str = None, is_read: bool = False) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "is_read": is_read,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store[NOTIFICATIONS][record_id] = record
    return record


# ========== Chat Functions ==========

def get_chats(store: dict[str, Any], is_archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CHATS].values())
    items = [i for i in items if i.get("is_archived") == is_archived]
    
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_chat(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    project_name = None
    if data.project_id:
        project = store[PROJECTS].get(data.project_id)
        if not project:
            return None
        project_name = project.get("name")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "title": data.title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CHATS][record_id] = record
    return record


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store[CHATS].get(chat_id)
    if not record:
        return None
    return _enrich_chat(store, record)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store[CHATS]:
        return False
    del store[CHATS][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store[CHATS].get(chat_id)
    if not record:
        return None
    
    record["is_archived"] = True
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_chat(store, record)


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project = store[PROJECTS].get(chat["project_id"])
        if project:
            project_name = project.get("name")
    return {**chat, "project_name": project_name or chat.get("project_name")}


# ========== Seed Data ==========

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CLIENTS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store[CLIENTS][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store[CLIENTS][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Innovative startup accelerator",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    store[CLIENTS][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Ltd",
        "description": "International financial services",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store[PROJECTS][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of corporate website",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=3),
    }
    store[PROJECTS][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "iOS and Android mobile application",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    store[PROJECTS][project3_id] = {
        "id": project3_id,
        "name": "Data Analytics Platform",
        "description": "Business intelligence dashboard",
        "client_id": client2_id,
        "client_name": "TechStart Inc",
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    }
    store[PROJECTS][project4_id] = {
        "id": project4_id,
        "name": "Legacy System Migration",
        "description": "Cloud migration project",
        "client_id": client3_id,
        "client_name": "Global Finance Ltd",
        "status": "archived",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create worklist tasks
    _create_worklist_task(store, client1_id, "Acme Corporation", project1_id, "Website Redesign",
                          "Review Homepage Mockups", "review", "pending", now - timedelta(days=2))
    _create_worklist_task(store, client1_id, "Acme Corporation", project1_id, "Website Redesign",
                          "Approve Color Scheme", "approval", "pending", now - timedelta(days=1))
    _create_worklist_task(store, client1_id, "Acme Corporation", project2_id, "Mobile App Development",
                          "Provide App Store Credentials", "input_required", "pending", now - timedelta(hours=12))
    _create_worklist_task(store, client2_id, "TechStart Inc", project3_id, "Data Analytics Platform",
                          "Review Dashboard Layout", "review", "completed", now - timedelta(days=3))
    _create_worklist_task(store, client2_id, "TechStart Inc", project3_id, "Data Analytics Platform",
                          "Approve Data Sources", "approval", "pending", now - timedelta(hours=6))
    _create_worklist_task(store, client3_id, "Global Finance Ltd", project4_id, "Legacy System Migration",
                          "Verify Migration Results", "review", "completed", now - timedelta(days=5))
    
    # Create marketplace items
    _create_marketplace_item(store, "AI Document Analyzer", "Automatically analyze and extract data from documents",
                             "ai_starter", None, 95)
    _create_marketplace_item(store, "Project Timeline Template", "Pre-built project timeline with milestones",
                             "template", None, 78)
    _create_marketplace_item(store, "Slack Integration", "Connect your workspace with Slack notifications",
                             "integration", None, 120)
    _create_marketplace_item(store, "Automated Invoice Workflow", "End-to-end invoice processing automation",
                             "workflow", None, 65)
    _create_marketplace_item(store, "AI Meeting Summarizer", "Generate meeting notes automatically",
                             "ai_starter", None, 88)
    
    # Create notifications
    _create_notification(store, "New Task Assigned", "You have been assigned to review Homepage Mockups",
                         "task_assigned", "task", list(store[WORKLIST_TASKS].keys())[0])
    _create_notification(store, "Task Completed", "Dashboard Layout review has been completed",
                         "task_completed", "task", list(store[WORKLIST_TASKS].keys())[3], True)
    _create_notification(store, "System Update", "New features have been added to the platform",
                         "system")
    _create_notification(store, "Mentioned in Comment", "John mentioned you in a comment on Website Redesign",
                         "mention", "project", project1_id)
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store[CHATS][chat1_id] = {
        "id": chat1_id,
        "user_id": CURRENT_USER_ID,
        "title": "Website Design Discussion",
        "project_id": project1_id,
        "project_name": "Website Redesign",
        "is_archived": False,
        "message_count": 5,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(hours=2),
    }
    store[CHATS][chat2_id] = {
        "id": chat2_id,
        "user_id": CURRENT_USER_ID,
        "title": "General Questions",
        "project_id": None,
        "project_name": None,
        "is_archived": False,
        "message_count": 12,
        "last_message_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(hours=5),
    }
    
    # Create activity logs
    _create_activity(store, "project_created", "Project 'Website Redesign' was created", "project", project1_id, "Website Redesign")
    _create_activity(store, "task_assigned", "Task 'Review Homepage Mockups' was assigned", "task", list(store[WORKLIST_TASKS].keys())[0], "Review Homepage Mockups")
    _create_activity(store, "task_completed", "Task 'Review Dashboard Layout' was completed", "task", list(store[WORKLIST_TASKS].keys())[3], "Review Dashboard Layout")