import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate,
)


def _now() -> datetime:
    return datetime.utcnow()


# ============ USER FUNCTIONS ============

def create_user(store: dict[str, Any], name: str, email: str, role: str, avatar_url: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "email": email,
        "role": role,
        "avatar_url": avatar_url,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# ============ CLIENT FUNCTIONS ============

def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    items.sort(key=lambda x: x.get("name", "").lower())
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "clients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    # Check unique name
    for c in store["clients"].values():
        if c.get("name", "").lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Any:
    record = store["clients"].get(client_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name if being changed
    if "name" in update_data:
        for cid, c in store["clients"].items():
            if cid != client_id and c.get("name", "").lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = _now()
    
    return record


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    
    # Check for associated projects
    for p in store["projects"].values():
        if p.get("client_id") == client_id:
            return "has_projects"
    
    # Soft delete
    store["clients"][client_id]["is_active"] = False
    store["clients"][client_id]["updated_at"] = _now()
    return "deleted"


# ============ PROJECT FUNCTIONS ============

def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    
    if status:
        items = [p for p in items if p.get("status") == status]
    
    # Add client_name
    for p in items:
        client = store["clients"].get(p.get("client_id"))
        p["client_name"] = client.get("name", "") if client else ""
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name", "") if client else ""
    
    # Calculate task counts
    tasks = [t for t in store["worklist_tasks"].values() if t.get("project_id") == project_id]
    project["task_count"] = len(tasks)
    project["pending_task_count"] = len([t for t in tasks if t.get("status") == "Pending"])
    
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Verify client exists
    if data.client_id not in store["clients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    client = store["clients"].get(data.client_id)
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client.get("name", "") if client else "",
        "status": "Active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = _now()
    
    # Update client_name
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client.get("name", "") if client else ""
    
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Soft delete by archiving
    store["projects"][project_id]["status"] = "Archived"
    store["projects"][project_id]["updated_at"] = _now()
    return True


# ============ STEP FUNCTIONS ============

def create_step(store: dict[str, Any], name: str, project_id: str, order_index: int = 0) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "journey_id": None,
        "order_index": order_index,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


# ============ WORKLIST TASK FUNCTIONS ============

def create_worklist_task(store: dict[str, Any], client_id: str, project_id: str,
                         step_id: str, task_type: str, assigned_to_user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    client = store["clients"].get(client_id, {})
    project = store["projects"].get(project_id, {})
    step = store["steps"].get(step_id, {})
    
    record = {
        "id": record_id,
        "client_id": client_id,
        "client_name": client.get("name", ""),
        "project_id": project_id,
        "project_name": project.get("name", ""),
        "step_id": step_id,
        "step_name": step.get("name", ""),
        "task_type": task_type,
        "status": "Pending",
        "assigned_to_user_id": assigned_to_user_id,
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_tasks"][record_id] = record
    return record


def _filter_valid_tasks(store: dict[str, Any], user_id: str) -> List[dict]:
    """Filter tasks to exclude those with archived projects or deleted steps."""
    tasks = []
    for t in store["worklist_tasks"].values():
        if t.get("assigned_to_user_id") != user_id:
            continue
        
        project = store["projects"].get(t.get("project_id"))
        if not project or project.get("status") == "Archived":
            continue
        
        step = store["steps"].get(t.get("step_id"))
        if not step or step.get("is_deleted"):
            continue
        
        # Enrich with current names
        task_copy = dict(t)
        task_copy["client_name"] = store["clients"].get(t.get("client_id"), {}).get("name", "")
        task_copy["project_name"] = project.get("name", "")
        task_copy["step_name"] = step.get("name", "")
        tasks.append(task_copy)
    
    return tasks


def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: List[str] = None, project_ids: List[str] = None,
                       task_types: List[str] = None, sort_by: str = "assigned_at",
                       order: str = "desc", page: int = 1, page_size: int = 10) -> dict:
    items = _filter_valid_tasks(store, user_id)
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "tasks": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                               client_ids: List[str] = None, project_ids: List[str] = None,
                               task_types: List[str] = None, clients_page: int = 1,
                               clients_per_page: int = 10) -> dict:
    items = _filter_valid_tasks(store, user_id)
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    
    # Group by client
    clients_map = {}
    for t in items:
        cid = t.get("client_id")
        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": t.get("client_name", ""),
                "projects": {},
            }
        
        pid = t.get("project_id")
        if pid not in clients_map[cid]["projects"]:
            clients_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": t.get("project_name", ""),
                "tasks": [],
                "steps": set(),
            }
        
        clients_map[cid]["projects"][pid]["tasks"].append(t)
        clients_map[cid]["projects"][pid]["steps"].add(t.get("step_id"))
    
    # Convert to response format
    client_groups = []
    for cid, cdata in clients_map.items():
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        
        client_groups.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })
    
    client_groups.sort(key=lambda x: x.get("client_name", "").lower())
    
    total_clients = len(client_groups)
    total_tasks = len(items)
    start = (clients_page - 1) * clients_per_page
    paginated_clients = client_groups[start:start + clients_per_page]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": clients_page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 1,
        }
    }


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None
    
    # Enrich with current names
    task_copy = dict(task)
    task_copy["client_name"] = store["clients"].get(task.get("client_id"), {}).get("name", "")
    project = store["projects"].get(task.get("project_id"), {})
    task_copy["project_name"] = project.get("name", "")
    step = store["steps"].get(task.get("step_id"), {})
    task_copy["step_name"] = step.get("name", "")
    
    return task_copy


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    if status == "Completed":
        task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    
    # Enrich with current names
    task["client_name"] = store["clients"].get(task.get("client_id"), {}).get("name", "")
    project = store["projects"].get(task.get("project_id"), {})
    task["project_name"] = project.get("name", "")
    step = store["steps"].get(task.get("step_id"), {})
    task["step_name"] = step.get("name", "")
    
    return task


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = _filter_valid_tasks(store, user_id)
    
    clients_set = {}
    projects_set = {}
    task_types_set = set()
    
    for t in tasks:
        cid = t.get("client_id")
        if cid and cid not in clients_set:
            clients_set[cid] = {"id": cid, "name": t.get("client_name", "")}
        
        pid = t.get("project_id")
        if pid and pid not in projects_set:
            projects_set[pid] = {"id": pid, "name": t.get("project_name", ""), "client_id": cid}
        
        tt = t.get("task_type")
        if tt:
            task_types_set.add(tt)
    
    return {
        "clients": list(clients_set.values()),
        "projects": list(projects_set.values()),
        "task_types": list(task_types_set),
    }


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = _filter_valid_tasks(store, user_id)
    
    pending = [t for t in tasks if t.get("status") == "Pending"]
    completed = [t for t in tasks if t.get("status") == "Completed"]
    
    by_type = {"review": 0, "approval": 0, "input_required": 0}
    for t in pending:
        tt = t.get("task_type", "")
        if tt == "Review":
            by_type["review"] += 1
        elif tt == "Approval":
            by_type["approval"] += 1
        elif tt == "Input Required":
            by_type["input_required"] += 1
    
    active_projects = set()
    active_clients = set()
    for t in tasks:
        if t.get("status") == "Pending":
            active_projects.add(t.get("project_id"))
            active_clients.add(t.get("client_id"))
    
    today = _now().date()
    week_start = today - timedelta(days=today.weekday())
    
    completed_today = 0
    completed_this_week = 0
    for t in completed:
        completed_at = t.get("completed_at")
        if completed_at:
            completed_date = completed_at.date()
            if completed_date == today:
                completed_today += 1
            if completed_date >= week_start:
                completed_this_week += 1
    
    return {
        "total_pending_tasks": len(pending),
        "total_completed_tasks": len(completed),
        "tasks_by_type": by_type,
        "active_projects_count": len(active_projects),
        "active_clients_count": len(active_clients),
        "tasks_completed_today": completed_today,
        "tasks_completed_this_week": completed_this_week,
    }


def get_dashboard_recent_tasks(store: dict[str, Any], user_id: str, limit: int) -> dict:
    tasks = _filter_valid_tasks(store, user_id)
    pending = [t for t in tasks if t.get("status") == "Pending"]
    pending.sort(key=lambda x: x.get("assigned_at") or "", reverse=True)
    
    return {"tasks": pending[:limit]}


# ============ MARKETPLACE FUNCTIONS ============

def create_marketplace_item(store: dict[str, Any], name: str, description: str,
                            category: str, icon_url: str = None, popularity_score: int = 0,
                            is_featured: bool = False) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "icon_url": icon_url,
        "popularity_score": popularity_score,
        "is_featured": is_featured,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          sort_by: str = "popularity", order: str = "desc",
                          page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ FAVORITE FUNCTIONS ============

def get_favorites(store: dict[str, Any], user_id: str, item_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Resolve item names
    for f in items:
        it = f.get("item_type")
        iid = f.get("item_id")
        name = ""
        if it == "project":
            proj = store["projects"].get(iid)
            name = proj.get("name", "") if proj else ""
        elif it == "marketplace_item":
            mi = store["marketplace_items"].get(iid)
            name = mi.get("name", "") if mi else ""
        elif it == "chat":
            chat = store["chats"].get(iid)
            name = chat.get("title", "") if chat else ""
        f["item_name"] = name
    
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "favorites": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate) -> Any:
    # Validate item exists
    it = data.item_type
    iid = data.item_id
    item_name = ""
    
    if it == "project":
        proj = store["projects"].get(iid)
        if not proj:
            return "item_not_found"
        item_name = proj.get("name", "")
    elif it == "marketplace_item":
        mi = store["marketplace_items"].get(iid)
        if not mi:
            return "item_not_found"
        item_name = mi.get("name", "")
    elif it == "chat":
        chat = store["chats"].get(iid)
        if not chat:
            return "item_not_found"
        item_name = chat.get("title", "")
    
    # Check for duplicate
    for f in store["favorites"].values():
        if f.get("user_id") == user_id and f.get("item_type") == it and f.get("item_id") == iid:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": it,
        "item_id": iid,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ CHAT FUNCTIONS ============

def get_chats(store: dict[str, Any], user_id: str, search: str = None,
              project_id: str = None, is_archived: bool = False,
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    items = [c for c in items if c.get("is_archived", False) == is_archived]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("title", "").lower()]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    # Enrich with project_name and message_count
    for c in items:
        pid = c.get("project_id")
        if pid:
            proj = store["projects"].get(pid)
            c["project_name"] = proj.get("name", "") if proj else ""
        else:
            c["project_name"] = None
        
        msgs = [m for m in store["chat_messages"].values() if m.get("chat_id") == c["id"]]
        c["message_count"] = len(msgs)
        if msgs:
            msgs.sort(key=lambda x: x.get("created_at") or "")
            c["last_message_at"] = msgs[-1].get("created_at")
        else:
            c["last_message_at"] = None
    
    items.sort(key=lambda x: x.get("updated_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "chats": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_recent_chats(store: dict[str, Any], user_id: str, limit: int) -> dict:
    items = [c for c in store["chats"].values()
             if c.get("user_id") == user_id and not c.get("is_archived", False)]
    
    # Enrich
    for c in items:
        pid = c.get("project_id")
        if pid:
            proj = store["projects"].get(pid)
            c["project_name"] = proj.get("name", "") if proj else ""
        else:
            c["project_name"] = None
        
        msgs = [m for m in store["chat_messages"].values() if m.get("chat_id") == c["id"]]
        c["message_count"] = len(msgs)
        if msgs:
            msgs.sort(key=lambda x: x.get("created_at") or "")
            c["last_message_at"] = msgs[-1].get("created_at")
        else:
            c["last_message_at"] = None
    
    items.sort(key=lambda x: x.get("updated_at") or "", reverse=True)
    
    return {"chats": items[:limit]}


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat_copy = dict(chat)
    
    pid = chat_copy.get("project_id")
    if pid:
        proj = store["projects"].get(pid)
        chat_copy["project_name"] = proj.get("name", "") if proj else ""
    else:
        chat_copy["project_name"] = None
    
    msgs = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    msgs.sort(key=lambda x: x.get("created_at") or "")
    chat_copy["messages"] = msgs
    
    return chat_copy


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> Any:
    if data.project_id and data.project_id not in store["projects"]:
        return "project_not_found"
    
    record_id = str(uuid.uuid4())
    now = _now()
    
    project_name = None
    if data.project_id:
        proj = store["projects"].get(data.project_id)
        project_name = proj.get("name", "") if proj else None
    
    record = {
        "id": record_id,
        "title": data.title,
        "user_id": user_id,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        chat[field] = value
    chat["updated_at"] = _now()
    
    # Enrich
    pid = chat.get("project_id")
    if pid:
        proj = store["projects"].get(pid)
        chat["project_name"] = proj.get("name", "") if proj else ""
    else:
        chat["project_name"] = None
    
    msgs = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    chat["message_count"] = len(msgs)
    if msgs:
        msgs.sort(key=lambda x: x.get("created_at") or "")
        chat["last_message_at"] = msgs[-1].get("created_at")
    else:
        chat["last_message_at"] = None
    
    return chat


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    # Delete messages
    to_delete = [mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for mid in to_delete:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def create_chat_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    
    # Update chat last_message_at
    if chat_id in store["chats"]:
        store["chats"][chat_id]["last_message_at"] = now
        store["chats"][chat_id]["updated_at"] = now
    
    return record


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create users
    user1 = create_user(store, "John Smith", "john.smith@example.com", "Senior Consultant", "https://example.com/avatar1.png")
    store["users"]["user-001"] = {**user1, "id": "user-001"}
    
    user2 = create_user(store, "Jane Doe", "jane.doe@example.com", "Project Manager", "https://example.com/avatar2.png")
    
    # Create clients
    client1 = create_client(store, ClientCreate(name="Acme Corporation", description="Global manufacturing company"))
    client2 = create_client(store, ClientCreate(name="TechStart Inc", description="Technology startup focused on AI solutions"))
    client3 = create_client(store, ClientCreate(name="Global Finance Ltd", description="International financial services firm"))
    
    # Create projects
    proj1 = create_project(store, ProjectCreate(name="Digital Transformation", description="Comprehensive digital overhaul", client_id=client1["id"]))
    proj2 = create_project(store, ProjectCreate(name="AI Implementation", description="Machine learning pipeline deployment", client_id=client2["id"]))
    proj3 = create_project(store, ProjectCreate(name="Risk Assessment Platform", description="Automated risk evaluation system", client_id=client3["id"]))
    proj4 = create_project(store, ProjectCreate(name="Process Automation", description="RPA implementation project", client_id=client1["id"]))
    
    # Create steps
    step1 = create_step(store, "Requirements Analysis", proj1["id"], 1)
    step2 = create_step(store, "Design Review", proj1["id"], 2)
    step3 = create_step(store, "Data Pipeline Setup", proj2["id"], 1)
    step4 = create_step(store, "Model Training", proj2["id"], 2)
    step5 = create_step(store, "Risk Framework Design", proj3["id"], 1)
    step6 = create_step(store, "Workflow Mapping", proj4["id"], 1)
    
    # Create worklist tasks
    now = _now()
    
    create_worklist_task(store, client1["id"], proj1["id"], step1["id"], "Review", "user-001")
    store["worklist_tasks"][list(store["worklist_tasks"].keys())[-1]]["assigned_at"] = now - timedelta(days=2)
    
    create_worklist_task(store, client1["id"], proj1["id"], step2["id"], "Approval", "user-001")
    store["worklist_tasks"][list(store["worklist_tasks"].keys())[-1]]["assigned_at"] = now - timedelta(days=1)
    
    create_worklist_task(store, client2["id"], proj2["id"], step3["id"], "Input Required", "user-001")
    store["worklist_tasks"][list(store["worklist_tasks"].keys())[-1]]["assigned_at"] = now - timedelta(hours=12)
    
    create_worklist_task(store, client2["id"], proj2["id"], step4["id"], "Review", "user-001")
    store["worklist_tasks"][list(store["worklist_tasks"].keys())[-1]]["assigned_at"] = now - timedelta(hours=6)
    
    create_worklist_task(store, client3["id"], proj3["id"], step5["id"], "Approval", "user-001")
    store["worklist_tasks"][list(store["worklist_tasks"].keys())[-1]]["assigned_at"] = now - timedelta(hours=3)
    
    create_worklist_task(store, client1["id"], proj4["id"], step6["id"], "Input Required", "user-001")
    store["worklist_tasks"][list(store["worklist_tasks"].keys())[-1]]["assigned_at"] = now - timedelta(hours=1)
    
    # Create marketplace items
    create_marketplace_item(store, "Document Analysis AI", "Automatically extract insights from documents using advanced NLP", "AI Starter", None, 150, True)
    create_marketplace_item(store, "Project Planning Template", "Comprehensive project planning framework with Gantt charts", "Template", None, 120, False)
    create_marketplace_item(store, "Data Visualization Toolkit", "Interactive dashboards and reporting tools", "Tool", None, 200, True)
    create_marketplace_item(store, "Salesforce Integration", "Seamless connection with Salesforce CRM", "Integration", None, 95, False)
    create_marketplace_item(store, "Sentiment Analysis Engine", "Real-time sentiment analysis for customer feedback", "AI Starter", None, 180, True)
    
    # Create chats
    chat1 = create_chat(store, "user-001", ChatCreate(title="Project Requirements Discussion", project_id=proj1["id"]))
    create_chat_message(store, chat1["id"], "user", "What are the key requirements for this project?")
    create_chat_message(store, chat1["id"], "assistant", "Based on the project scope, the key requirements include: 1) System integration with existing ERP, 2) Data migration from legacy systems, 3) User training program development.")
    
    chat2 = create_chat(store, "user-001", ChatCreate(title="AI Model Selection", project_id=proj2["id"]))
    create_chat_message(store, chat2["id"], "user", "Which ML model would be best for this use case?")
    create_chat_message(store, chat2["id"], "assistant", "For your classification task with structured data, I recommend starting with XGBoost or a neural network approach depending on the data volume.")
    
    chat3 = create_chat(store, "user-001", ChatCreate(title="General Queries"))
    create_chat_message(store, chat3["id"], "user", "How do I export reports?")
    create_chat_message(store, chat3["id"], "assistant", "You can export reports by navigating to the Reports section and clicking the Export button in the top right corner.")