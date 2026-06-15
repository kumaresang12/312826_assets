"""Core business logic using in-memory store."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Tuple

from src.database import get_store
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate,
    UserUpdate,
)


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _new_id() -> str:
    return str(uuid.uuid4())


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    return store["users"].get(user_id)


def update_current_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> dict:
    user = store["users"].get(user_id)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = _now()
    return user


# Client functions
def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return {**record, "project_count": 0}


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add project_count
    for item in paginated:
        item["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == item["id"])
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return {**client, "project_count": project_count}


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = _now()
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return {**client, "project_count": project_count}


def delete_client(store: dict[str, Any], client_id: str) -> Tuple[bool, Optional[str]]:
    if client_id not in store["clients"]:
        return False, "not_found"
    
    active_projects = [p for p in store["projects"].values() 
                       if p.get("client_id") == client_id and p.get("status") != "archived"]
    if active_projects:
        return False, "Cannot delete client with active projects"
    
    del store["clients"][client_id]
    return True, None


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None
    
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Create activity log
    _create_activity_log(store, "00000000-0000-0000-0000-000000000001", "project_created", 
                         f"Created project {data.name}", "project", record_id)
    
    return {**record, "client_name": client["name"], "task_count": 0}


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add client_name and task_count
    for item in paginated:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else ""
        item["task_count"] = _get_project_task_count(store, item["id"])
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    return {
        **project,
        "client_name": client["name"] if client else "",
        "task_count": _get_project_task_count(store, project_id)
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    client = store["clients"].get(project.get("client_id"))
    return {
        **project,
        "client_name": client["name"] if client else "",
        "task_count": _get_project_task_count(store, project_id)
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project:
        return False
    project["status"] = "archived"
    project["updated_at"] = _now()
    return True


def _get_project_task_count(store: dict[str, Any], project_id: str) -> int:
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    return sum(1 for t in store["worklist_tasks"].values() if t.get("step_id") in step_ids)


# Worklist Task functions
def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_id: str = None, project_id: str = None, task_type: str = None,
                       status: str = None, sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_id") == user_id]
    
    # Enrich tasks with related data
    enriched = []
    for task in tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        enriched.append({
            **task,
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_name": step["name"],
        })
    
    # Apply filters
    if search:
        search_lower = search.lower()
        enriched = [t for t in enriched if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    if client_id:
        enriched = [t for t in enriched if t.get("client_id") == client_id]
    
    if project_id:
        enriched = [t for t in enriched if t.get("project_id") == project_id]
    
    if task_type:
        enriched = [t for t in enriched if t.get("task_type") == task_type]
    
    if status:
        enriched = [t for t in enriched if t.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    enriched.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                                client_id: str = None, project_id: str = None,
                                task_type: str = None, clients_page: int = 1,
                                clients_per_page: int = 10) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_id") == user_id]
    
    # Group by client -> project
    client_groups = {}
    for task in tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        # Apply filters
        if search:
            search_lower = search.lower()
            if not (search_lower in client["name"].lower() or
                    search_lower in project["name"].lower() or
                    search_lower in step["name"].lower() or
                    search_lower in task.get("task_type", "").lower()):
                continue
        
        if client_id and client["id"] != client_id:
            continue
        if project_id and project["id"] != project_id:
            continue
        if task_type and task.get("task_type") != task_type:
            continue
        
        cid = client["id"]
        pid = project["id"]
        
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": client["name"],
                "projects": {}
            }
        
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": project["name"],
                "tasks": []
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append({
            "id": task["id"],
            "step_name": step["name"],
            "task_type": task.get("task_type"),
            "status": task.get("status"),
        })
    
    # Convert to list format
    clients_list = []
    for cid, cdata in client_groups.items():
        projects_list = []
        client_task_count = 0
        for pid, pdata in cdata["projects"].items():
            task_count = len(pdata["tasks"])
            client_task_count += task_count
            step_count = len(set(t["step_name"] for t in pdata["tasks"]))
            projects_list.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": step_count,
                "task_count": task_count,
                "tasks": pdata["tasks"]
            })
        clients_list.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects_list),
            "task_count": client_task_count,
            "projects": projects_list
        })
    
    # Paginate clients
    total_clients = len(clients_list)
    total_tasks = sum(c["task_count"] for c in clients_list)
    start = (clients_page - 1) * clients_per_page
    paginated_clients = clients_list[start:start + clients_per_page]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": clients_page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 1
        }
    }


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_id") != user_id:
        return None
    
    step = store["steps"].get(task.get("step_id"))
    if not step:
        return None
    project = store["projects"].get(step.get("project_id"))
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    return {
        **task,
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_name": step["name"],
    }


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_id") != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    if status == "completed":
        task["completed_at"] = _now()
        _create_activity_log(store, user_id, "task_completed", 
                            f"Completed task", "task", task_id)
    else:
        task["completed_at"] = None
    
    return get_worklist_task(store, task_id, user_id)


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_id") == user_id]
    
    clients_set = {}
    projects_set = {}
    task_types_set = set()
    
    for task in tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        clients_set[client["id"]] = client["name"]
        projects_set[project["id"]] = {"name": project["name"], "client_id": client["id"]}
        task_types_set.add(task.get("task_type"))
    
    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v["name"], "client_id": v["client_id"]} for k, v in projects_set.items()],
        "task_types": list(task_types_set)
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_id") == user_id]
    
    pending = sum(1 for t in tasks if t.get("status") == "pending")
    completed = sum(1 for t in tasks if t.get("status") == "completed")
    
    by_type = {"review": 0, "approval": 0, "input_required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in by_type:
            by_type[tt] += 1
    
    # Get active projects count
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    
    # Get active clients (clients with active projects)
    active_client_ids = set(p.get("client_id") for p in store["projects"].values() if p.get("status") == "active")
    active_clients = len(active_client_ids)
    
    # Tasks completed this week
    week_ago = _now() - timedelta(days=7)
    completed_this_week = sum(1 for t in tasks 
                              if t.get("status") == "completed" and 
                              t.get("completed_at") and t.get("completed_at") >= week_ago)
    
    return {
        "total_pending_tasks": pending,
        "total_completed_tasks": completed,
        "tasks_by_type": by_type,
        "active_projects": active_projects,
        "active_clients": active_clients,
        "tasks_completed_this_week": completed_this_week
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int) -> dict:
    activities = [a for a in store["activity_logs"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    return {
        "items": [{
            "id": a["id"],
            "activity_type": a.get("activity_type"),
            "description": a.get("description"),
            "entity_id": a.get("entity_id"),
            "entity_type": a.get("entity_type"),
            "timestamp": a.get("created_at")
        } for a in activities[:limit]]
    }


def _create_activity_log(store: dict[str, Any], user_id: str, activity_type: str, 
                         description: str, entity_type: str, entity_id: str) -> None:
    record_id = _new_id()
    store["activity_logs"][record_id] = {
        "id": record_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": _now()
    }


# Marketplace functions
def get_marketplace_items(store: dict[str, Any], user_id: str, search: str = None,
                          category: str = None, sort_by: str = "popularity",
                          order: str = "desc", page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or 
                 search_lower in i.get("description", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Check installation status
    user_installations = {i.get("item_id") for i in store["marketplace_installations"].values() 
                          if i.get("user_id") == user_id}
    
    for item in items:
        item["is_installed"] = item["id"] in user_installations
    
    # Sort
    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_key) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str, user_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    is_installed = any(i.get("item_id") == item_id and i.get("user_id") == user_id 
                       for i in store["marketplace_installations"].values())
    
    return {**item, "is_installed": is_installed}


def install_marketplace_item(store: dict[str, Any], item_id: str, user_id: str, 
                              project_id: str = None) -> Tuple[Optional[dict], Optional[str]]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None, "not_found"
    
    # Check if already installed
    existing = any(i.get("item_id") == item_id and i.get("user_id") == user_id 
                   for i in store["marketplace_installations"].values())
    if existing:
        return None, "Item already installed"
    
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        "item_id": item_id,
        "user_id": user_id,
        "project_id": project_id,
        "status": "installed",
        "installed_at": now,
        "created_at": now
    }
    store["marketplace_installations"][record_id] = record
    
    # Increment install count
    item["install_count"] = item.get("install_count", 0) + 1
    
    return {
        "installation_id": record_id,
        "item_id": item_id,
        "installed_at": now,
        "status": "installed"
    }, None


# Favorite functions
def get_favorites(store: dict[str, Any], user_id: str, entity_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if entity_type:
        favorites = [f for f in favorites if f.get("entity_type") == entity_type]
    
    # Resolve entity names
    for fav in favorites:
        et = fav.get("entity_type")
        eid = fav.get("entity_id")
        name = ""
        if et == "project":
            proj = store["projects"].get(eid)
            name = proj["name"] if proj else ""
        elif et == "client":
            client = store["clients"].get(eid)
            name = client["name"] if client else ""
        elif et == "marketplace_item":
            item = store["marketplace_items"].get(eid)
            name = item["name"] if item else ""
        fav["entity_name"] = name
    
    favorites.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate) -> Tuple[Optional[dict], Optional[str]]:
    et = data.entity_type
    eid = data.entity_id
    
    # Validate entity exists
    entity_name = ""
    if et == "project":
        entity = store["projects"].get(eid)
        entity_name = entity["name"] if entity else None
    elif et == "client":
        entity = store["clients"].get(eid)
        entity_name = entity["name"] if entity else None
    elif et == "marketplace_item":
        entity = store["marketplace_items"].get(eid)
        entity_name = entity["name"] if entity else None
    
    if not entity_name:
        return None, "not_found"
    
    # Check for duplicate
    existing = any(f.get("user_id") == user_id and f.get("entity_type") == et and f.get("entity_id") == eid 
                   for f in store["favorites"].values())
    if existing:
        return None, "Favorite already exists"
    
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "entity_type": et,
        "entity_id": eid,
        "created_at": now
    }
    store["favorites"][record_id] = record
    
    return {**record, "entity_name": entity_name}, None


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> dict:
    record_id = _new_id()
    now = _now()
    
    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": title,
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][record_id] = record
    
    message_count = 0
    
    # Handle initial message
    if data.initial_message:
        _create_chat_message(store, record_id, "user", data.initial_message)
        _create_chat_message(store, record_id, "assistant", 
                            f"Thank you for your message. I'm here to help you with your project management tasks.")
        record["last_message_at"] = _now()
        message_count = 2
    
    # Create activity log
    _create_activity_log(store, user_id, "chat_started", "Started a new chat", "chat", record_id)
    
    return {
        **record,
        "project_name": project_name,
        "message_count": message_count
    }


def get_chats(store: dict[str, Any], user_id: str, search: str = None,
              is_archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    chats = [c for c in store["chats"].values() 
             if c.get("user_id") == user_id and c.get("is_archived") == is_archived]
    
    if search:
        search_lower = search.lower()
        chats = [c for c in chats if search_lower in (c.get("title") or "").lower()]
    
    # Add message_count and project_name
    for chat in chats:
        chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            chat["project_name"] = project["name"] if project else None
        else:
            chat["project_name"] = None
    
    chats.sort(key=lambda x: x.get("updated_at") or datetime.min, reverse=True)
    
    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda x: x.get("created_at") or datetime.min)
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project["name"] if project else None
    
    return {
        **chat,
        "project_name": project_name,
        "messages": messages
    }


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()
    
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project["name"] if project else None
    
    return {**chat, "message_count": message_count, "project_name": project_name}


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    # Delete messages
    msg_ids_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids_to_delete:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    user_msg = _create_chat_message(store, chat_id, "user", content)
    assistant_msg = _create_chat_message(store, chat_id, "assistant", 
                                         f"I understand you're asking about: {content[:100]}... Let me help you with that.")
    
    chat["last_message_at"] = _now()
    chat["updated_at"] = _now()
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg
    }


def _create_chat_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    record_id = _new_id()
    now = _now()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now
    }
    store["chat_messages"][record_id] = record
    return record


# Notification functions
def get_notifications(store: dict[str, Any], user_id: str, is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    notifications = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if is_read is not None:
        notifications = [n for n in notifications if n.get("is_read") == is_read]
    
    notifications.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    total = len(notifications)
    start = (page - 1) * page_size
    paginated = notifications[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
        }
    }


def get_notification_count(store: dict[str, Any], user_id: str) -> dict:
    count = sum(1 for n in store["notifications"].values() 
                if n.get("user_id") == user_id and not n.get("is_read"))
    return {"unread_count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str, user_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification or notification.get("user_id") != user_id:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    # Create default user
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "email": "john.doe@example.com",
        "full_name": "John Doe",
        "job_title": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now
    }
    
    # Create clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation", "description": "Global technology company", "industry": "Technology", "contact_email": "contact@acme.com"},
        {"name": "Global Finance Inc", "description": "Financial services provider", "industry": "Finance", "contact_email": "info@globalfinance.com"},
        {"name": "Healthcare Solutions", "description": "Healthcare technology solutions", "industry": "Healthcare", "contact_email": "support@healthsolutions.com"},
    ]
    for data in clients_data:
        cid = _new_id()
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            **data,
            "created_at": now,
            "updated_at": now
        }
    
    # Create projects
    project_ids = []
    projects_data = [
        {"name": "ERP Implementation", "description": "Enterprise resource planning system implementation", "client_id": client_ids[0], "status": "active"},
        {"name": "Mobile App Development", "description": "Customer-facing mobile application", "client_id": client_ids[0], "status": "active"},
        {"name": "Financial Dashboard", "description": "Real-time financial analytics dashboard", "client_id": client_ids[1], "status": "active"},
        {"name": "Patient Portal", "description": "Patient self-service portal", "client_id": client_ids[2], "status": "on_hold"},
    ]
    for data in projects_data:
        pid = _new_id()
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            **data,
            "created_at": now,
            "updated_at": now
        }
    
    # Create steps
    step_ids = []
    steps_data = [
        {"name": "Requirements Analysis", "project_id": project_ids[0], "order_index": 1},
        {"name": "System Design", "project_id": project_ids[0], "order_index": 2},
        {"name": "UI/UX Design", "project_id": project_ids[1], "order_index": 1},
        {"name": "Backend Development", "project_id": project_ids[1], "order_index": 2},
        {"name": "Data Integration", "project_id": project_ids[2], "order_index": 1},
        {"name": "User Acceptance Testing", "project_id": project_ids[3], "order_index": 1},
    ]
    for data in steps_data:
        sid = _new_id()
        step_ids.append(sid)
        store["steps"][sid] = {
            "id": sid,
            **data,
            "created_at": now,
            "updated_at": now
        }
    
    # Create worklist tasks
    tasks_data = [
        {"step_id": step_ids[0], "assigned_to_id": user_id, "task_type": "review", "status": "pending"},
        {"step_id": step_ids[1], "assigned_to_id": user_id, "task_type": "approval", "status": "pending"},
        {"step_id": step_ids[2], "assigned_to_id": user_id, "task_type": "input_required", "status": "pending"},
        {"step_id": step_ids[3], "assigned_to_id": user_id, "task_type": "review", "status": "completed"},
        {"step_id": step_ids[4], "assigned_to_id": user_id, "task_type": "approval", "status": "pending"},
    ]
    for data in tasks_data:
        tid = _new_id()
        completed_at = now if data["status"] == "completed" else None
        store["worklist_tasks"][tid] = {
            "id": tid,
            **data,
            "assigned_at": now - timedelta(days=2),
            "completed_at": completed_at,
            "created_at": now,
            "updated_at": now
        }
    
    # Create marketplace items
    marketplace_data = [
        {"name": "Project Template Pro", "description": "Professional project management templates", "long_description": "Complete set of project management templates including timelines, budgets, and resource allocation.", "category": "template", "popularity_score": 95, "install_count": 1250, "features": ["Gantt charts", "Budget tracking", "Resource management"], "requirements": ["Basic subscription"], "screenshots": []},
        {"name": "Agile Accelerator", "description": "Agile methodology toolkit", "long_description": "Comprehensive toolkit for implementing agile methodologies in your projects.", "category": "accelerator", "popularity_score": 88, "install_count": 890, "features": ["Sprint planning", "Retrospectives", "Velocity tracking"], "requirements": ["Team license"], "screenshots": []},
        {"name": "Slack Integration", "description": "Connect your workspace with Slack", "long_description": "Seamlessly integrate your project management with Slack for real-time notifications.", "category": "integration", "popularity_score": 92, "install_count": 2100, "features": ["Real-time notifications", "Channel sync", "Command shortcuts"], "requirements": ["Slack workspace"], "screenshots": []},
        {"name": "Analytics Dashboard", "description": "Advanced project analytics", "long_description": "Get deep insights into your project performance with advanced analytics.", "category": "solution", "popularity_score": 85, "install_count": 670, "features": ["Custom reports", "KPI tracking", "Trend analysis"], "requirements": ["Pro subscription"], "screenshots": []},
    ]
    for data in marketplace_data:
        mid = _new_id()
        store["marketplace_items"][mid] = {
            "id": mid,
            **data,
            "icon_url": None,
            "created_at": now,
            "updated_at": now
        }
    
    # Create notifications
    notifications_data = [
        {"type": "task_assigned", "title": "New Task Assigned", "message": "You have been assigned to review Requirements Analysis", "is_read": False, "entity_type": "task", "entity_id": None},
        {"type": "system", "title": "System Update", "message": "New features have been added to the platform", "is_read": True, "entity_type": None, "entity_id": None},
        {"type": "mention", "title": "You were mentioned", "message": "Sarah mentioned you in a comment on Mobile App Development", "is_read": False, "entity_type": "project", "entity_id": project_ids[1]},
    ]
    for data in notifications_data:
        nid = _new_id()
        store["notifications"][nid] = {
            "id": nid,
            "user_id": user_id,
            **data,
            "created_at": now - timedelta(hours=3)
        }
    
    # Create activity logs
    activity_data = [
        {"activity_type": "project_created", "description": "Created project ERP Implementation", "entity_type": "project", "entity_id": project_ids[0]},
        {"activity_type": "task_assigned", "description": "Assigned to review Requirements Analysis", "entity_type": "task", "entity_id": None},
        {"activity_type": "task_completed", "description": "Completed Backend Development review", "entity_type": "task", "entity_id": None},
    ]
    for data in activity_data:
        aid = _new_id()
        store["activity_logs"][aid] = {
            "id": aid,
            "user_id": user_id,
            **data,
            "created_at": now - timedelta(hours=1)
        }