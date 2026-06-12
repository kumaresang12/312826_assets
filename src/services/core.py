import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate, ProjectCreate, ProjectUpdate,
    TaskStatusUpdate, ChatCreate, ChatUpdate, ChatMessageCreate
)
from src.database import get_store

# Mock user ID for single-user mode
MOCK_USER_ID = "11111111-1111-1111-1111-111111111111"


# ============== CLIENT FUNCTIONS ==============

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return _enrich_client(store, record)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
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
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    # Check if client has projects
    has_projects = any(p.get("client_id") == client_id for p in store["projects"].values())
    if has_projects:
        return False
    del store["clients"][client_id]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ============== PROJECT FUNCTIONS ==============

def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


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
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "client_name":
        items.sort(key=lambda i: store["clients"].get(i.get("client_id", ""), {}).get("name", "").lower(), reverse=reverse)
    else:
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
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    step_ids_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in step_ids_to_delete:
        # Cascade delete tasks
        task_ids_to_delete = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in task_ids_to_delete:
            del store["tasks"][task_id]
        del store["steps"][step_id]
    
    # Remove favorites for this project
    fav_ids_to_delete = [f["id"] for f in store["favorites"].values() 
                         if f.get("item_type") == "project" and f.get("item_id") == project_id]
    for fav_id in fav_ids_to_delete:
        del store["favorites"][fav_id]
    
    del store["projects"][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id", ""), {})
    client_name = client.get("name", "Unknown Client")
    
    # Count tasks via steps
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project["id"]]
    task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)
    
    # Check if favorite
    is_favorite = any(
        f.get("user_id") == MOCK_USER_ID and 
        f.get("item_type") == "project" and 
        f.get("item_id") == project["id"]
        for f in store["favorites"].values()
    )
    
    return {
        **project,
        "client_name": client_name,
        "task_count": task_count,
        "is_favorite": is_favorite,
    }


# ============== TASK FUNCTIONS ==============

def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    task_types: List[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = []
    
    for task in store["tasks"].values():
        enriched = _enrich_task(store, task)
        if enriched:
            items.append(enriched)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("project_name", "")).lower() or
            search_lower in str(i.get("step_name", "")).lower() or
            search_lower in str(i.get("task_type", "")).lower()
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
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    task_types: List[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    all_tasks = []
    for task in store["tasks"].values():
        enriched = _enrich_task(store, task)
        if enriched:
            all_tasks.append(enriched)
    
    if search:
        search_lower = search.lower()
        all_tasks = [t for t in all_tasks if (
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]
    
    if client_ids:
        all_tasks = [t for t in all_tasks if t.get("client_id") in client_ids]
    
    if project_ids:
        all_tasks = [t for t in all_tasks if t.get("project_id") in project_ids]
    
    if task_types:
        all_tasks = [t for t in all_tasks if t.get("task_type") in task_types]
    
    # Group by client -> project
    client_groups = {}
    for task in all_tasks:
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
        
        client_groups[cid]["projects"][pid]["tasks"].append({
            "id": task["id"],
            "step_name": task["step_name"],
            "task_type": task["task_type"],
            "status": task["status"],
        })
        client_groups[cid]["projects"][pid]["step_ids"].add(task["step_id"])
        client_groups[cid]["task_count"] += 1
    
    # Convert to list format
    clients_list = []
    for cg in client_groups.values():
        projects_list = []
        for pg in cg["projects"].values():
            projects_list.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(pg["step_ids"]),
                "task_count": len(pg["tasks"]),
                "tasks": pg["tasks"],
            })
        clients_list.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects_list),
            "task_count": cg["task_count"],
            "projects": projects_list,
        })
    
    clients_list.sort(key=lambda c: c["client_name"].lower())
    
    total_clients = len(clients_list)
    total_tasks = len(all_tasks)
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
    if not task:
        return None
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    old_status = task.get("status")
    new_status = data.status
    
    task["status"] = new_status
    task["updated_at"] = datetime.utcnow()
    
    if new_status == "completed" and old_status != "completed":
        task["completed_at"] = datetime.utcnow()
    elif new_status == "pending" and old_status == "completed":
        task["completed_at"] = None
    
    return _enrich_task(store, task)


def get_task_filter_options(store: dict[str, Any]) -> dict:
    clients_set = {}
    projects_set = {}
    task_types_set = set()
    
    for task in store["tasks"].values():
        enriched = _enrich_task(store, task)
        if enriched:
            clients_set[enriched["client_id"]] = enriched["client_name"]
            projects_set[enriched["project_id"]] = enriched["project_name"]
            task_types_set.add(enriched["task_type"])
    
    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_set.items()],
        "task_types": list(task_types_set),
    }


def _enrich_task(store: dict[str, Any], task: dict) -> Optional[dict]:
    step = store["steps"].get(task.get("step_id", ""))
    if not step:
        return None
    
    project = store["projects"].get(step.get("project_id", ""))
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id", ""))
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


# ============== DASHBOARD FUNCTIONS ==============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    pending_tasks = [t for t in tasks if t.get("status") == "pending"]
    
    review_count = sum(1 for t in pending_tasks if t.get("task_type") == "Review")
    approval_count = sum(1 for t in pending_tasks if t.get("task_type") == "Approval")
    input_required_count = sum(1 for t in pending_tasks if t.get("task_type") == "Input Required")
    
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    
    tasks_completed_today = sum(
        1 for t in tasks
        if t.get("completed_at") and t["completed_at"].date() == today
    )
    
    tasks_completed_this_week = sum(
        1 for t in tasks
        if t.get("completed_at") and t["completed_at"].date() >= week_start
    )
    
    return {
        "total_pending_tasks": len(pending_tasks),
        "tasks_by_type": {
            "review": review_count,
            "approval": approval_count,
            "input_required": input_required_count,
        },
        "total_projects": len(projects),
        "active_projects": active_projects,
        "total_clients": len(clients),
        "tasks_completed_today": tasks_completed_today,
        "tasks_completed_this_week": tasks_completed_this_week,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 5) -> dict:
    activities = []
    
    # Task completions
    for task in store["tasks"].values():
        if task.get("completed_at"):
            enriched = _enrich_task(store, task)
            if enriched:
                activities.append({
                    "id": str(uuid.uuid4()),
                    "type": "task_completed",
                    "title": f"Task completed: {enriched['task_type']}",
                    "description": f"Completed {enriched['task_type'].lower()} for {enriched['project_name']} - {enriched['step_name']}",
                    "timestamp": task["completed_at"],
                })
    
    # Task assignments (use assigned_at)
    for task in store["tasks"].values():
        if task.get("assigned_at") and task.get("status") == "pending":
            enriched = _enrich_task(store, task)
            if enriched:
                activities.append({
                    "id": str(uuid.uuid4()),
                    "type": "task_assigned",
                    "title": f"New task assigned: {enriched['task_type']}",
                    "description": f"{enriched['task_type']} required for {enriched['project_name']} - {enriched['step_name']}",
                    "timestamp": task["assigned_at"],
                })
    
    # Project creations
    for project in store["projects"].values():
        client = store["clients"].get(project.get("client_id", ""), {})
        activities.append({
            "id": str(uuid.uuid4()),
            "type": "project_created",
            "title": f"Project created: {project['name']}",
            "description": f"New project for {client.get('name', 'Unknown Client')}",
            "timestamp": project["created_at"],
        })
    
    activities.sort(key=lambda a: a["timestamp"], reverse=True)
    
    return {"items": activities[:limit]}


# ============== MARKETPLACE FUNCTIONS ==============

def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    is_favorite: bool = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = [_enrich_marketplace_item(store, i) for i in store["marketplace_items"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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
    if not item:
        return None
    return _enrich_marketplace_item(store, item)


def toggle_marketplace_favorite(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    existing_fav = None
    for fav in store["favorites"].values():
        if (fav.get("user_id") == MOCK_USER_ID and 
            fav.get("item_type") == "marketplace_item" and 
            fav.get("item_id") == item_id):
            existing_fav = fav
            break
    
    if existing_fav:
        del store["favorites"][existing_fav["id"]]
        return {"is_favorite": False}
    else:
        fav_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store["favorites"][fav_id] = {
            "id": fav_id,
            "user_id": MOCK_USER_ID,
            "item_type": "marketplace_item",
            "item_id": item_id,
            "created_at": now,
        }
        return {"is_favorite": True}


def _enrich_marketplace_item(store: dict[str, Any], item: dict) -> dict:
    is_favorite = any(
        f.get("user_id") == MOCK_USER_ID and 
        f.get("item_type") == "marketplace_item" and 
        f.get("item_id") == item["id"]
        for f in store["favorites"].values()
    )
    return {**item, "is_favorite": is_favorite}


# ============== FAVORITE FUNCTIONS ==============

def get_favorites(
    store: dict[str, Any],
    fav_type: str = "all",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == MOCK_USER_ID]
    
    if fav_type and fav_type != "all":
        items = [f for f in items if f.get("item_type") == fav_type]
    
    enriched = []
    for fav in items:
        item_name = ""
        item_description = None
        
        if fav.get("item_type") == "marketplace_item":
            mi = store["marketplace_items"].get(fav.get("item_id", ""), {})
            item_name = mi.get("name", "Unknown Item")
            item_description = mi.get("description", "")[:500] if mi.get("description") else None
        elif fav.get("item_type") == "project":
            proj = store["projects"].get(fav.get("item_id", ""), {})
            item_name = proj.get("name", "Unknown Project")
            item_description = proj.get("description", "")[:500] if proj.get("description") else None
        
        enriched.append({
            "id": fav["id"],
            "type": fav["item_type"],
            "item_id": fav["item_id"],
            "item_name": item_name,
            "item_description": item_description,
            "created_at": fav["created_at"],
        })
    
    enriched.sort(key=lambda f: f["created_at"], reverse=True)
    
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


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============== CHAT FUNCTIONS ==============

def get_chats(
    store: dict[str, Any],
    project_id: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == MOCK_USER_ID]
    
    items = [c for c in items if c.get("is_archived", False) == is_archived]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    enriched = [_enrich_chat(store, c) for c in items]
    enriched.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or datetime.min, reverse=True)
    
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


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    chat = {
        "id": chat_id,
        "user_id": MOCK_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat
    return _enrich_chat(store, chat)


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    return {
        "chat": _enrich_chat(store, chat),
        "messages": messages,
    }


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Cascade delete messages
    msg_ids_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in msg_ids_to_delete:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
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
    
    # Create mock AI response
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I understand you said: '{data.content[:100]}...'. How can I help you further?",
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    # Update chat
    chat["last_message_at"] = assistant_msg["created_at"]
    chat["updated_at"] = assistant_msg["created_at"]
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"], {})
        project_name = project.get("name")
    
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]]
    last_message_at = chat.get("last_message_at")
    if messages:
        latest = max(messages, key=lambda m: m.get("created_at") or datetime.min)
        last_message_at = latest.get("created_at")
    
    return {
        **chat,
        "project_name": project_name,
        "message_count": message_count,
        "last_message_at": last_message_at,
    }


# ============== USER FUNCTIONS ==============

def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(MOCK_USER_ID)
    if user:
        return user
    return {
        "id": MOCK_USER_ID,
        "name": "Demo User",
        "role": "Project Manager",
        "avatar_url": None,
        "email": "demo@reinvention.ai",
    }


# ============== SEED DATA ==============

def seed_data() -> None:
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    
    # Create mock user
    store["users"][MOCK_USER_ID] = {
        "id": MOCK_USER_ID,
        "name": "Alex Johnson",
        "role": "Senior Project Manager",
        "avatar_url": None,
        "email": "alex.johnson@reinvention.ai",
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
        "description": "Global technology and manufacturing conglomerate",
        "industry": "Technology",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "GlobalBank Financial",
        "description": "International banking and financial services",
        "industry": "Finance",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "MediCare Health Systems",
        "description": "Healthcare provider network and hospital management",
        "industry": "Healthcare",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create projects
    proj1_id = str(uuid.uuid4())
    proj2_id = str(uuid.uuid4())
    proj3_id = str(uuid.uuid4())
    proj4_id = str(uuid.uuid4())
    
    store["projects"][proj1_id] = {
        "id": proj1_id,
        "name": "Digital Transformation Initiative",
        "description": "Enterprise-wide digital transformation including cloud migration and process automation",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    
    store["projects"][proj2_id] = {
        "id": proj2_id,
        "name": "Customer Experience Platform",
        "description": "New omnichannel customer experience platform with AI-powered chatbots",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2),
    }
    
    store["projects"][proj3_id] = {
        "id": proj3_id,
        "name": "Fraud Detection System",
        "description": "AI-based real-time fraud detection and prevention system",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    
    store["projects"][proj4_id] = {
        "id": proj4_id,
        "name": "Patient Portal Modernization",
        "description": "Redesign and modernization of patient-facing healthcare portal",
        "client_id": client3_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=7),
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
        "project_id": proj1_id,
        "journey_id": None,
        "sequence_order": 1,
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=50),
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Architecture Design",
        "project_id": proj1_id,
        "journey_id": None,
        "sequence_order": 2,
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=40),
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "UX Research",
        "project_id": proj2_id,
        "journey_id": None,
        "sequence_order": 1,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=35),
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Model Training",
        "project_id": proj3_id,
        "journey_id": None,
        "sequence_order": 1,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=20),
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Stakeholder Interviews",
        "project_id": proj4_id,
        "journey_id": None,
        "sequence_order": 1,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=15),
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "assigned_user_id": MOCK_USER_ID,
        "task_type": "Review",
        "status": "pending",
        "assigned_at": now - timedelta(days=10),
        "completed_at": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }
    
    store["tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "assigned_user_id": MOCK_USER_ID,
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=8),
        "completed_at": None,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=3),
    }
    
    store["tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "assigned_user_id": MOCK_USER_ID,
        "task_type": "Input Required",
        "status": "pending",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    
    store["tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step4_id,
        "assigned_user_id": MOCK_USER_ID,
        "task_type": "Review",
        "status": "completed",
        "assigned_at": now - timedelta(days=15),
        "completed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    
    store["tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step5_id,
        "assigned_user_id": MOCK_USER_ID,
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create marketplace items
    mi1_id = str(uuid.uuid4())
    mi2_id = str(uuid.uuid4())
    mi3_id = str(uuid.uuid4())
    mi4_id = str(uuid.uuid4())
    
    store["marketplace_items"][mi1_id] = {
        "id": mi1_id,
        "name": "Document Analysis AI",
        "description": "AI-powered document analysis and extraction tool for processing contracts, invoices, and reports",
        "category": "ai_starter",
        "icon_url": None,
        "popularity_score": 150,
        "tags": ["AI", "documents", "automation"],
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=30),
    }
    
    store["marketplace_items"][mi2_id] = {
        "id": mi2_id,
        "name": "Project Kickoff Template",
        "description": "Comprehensive project kickoff template with stakeholder mapping and timeline planning",
        "category": "template",
        "icon_url": None,
        "popularity_score": 200,
        "tags": ["project management", "templates", "planning"],
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=20),
    }
    
    store["marketplace_items"][mi3_id] = {
        "id": mi3_id,
        "name": "Risk Assessment Calculator",
        "description": "Interactive risk assessment and mitigation planning tool",
        "category": "tool",
        "icon_url": None,
        "popularity_score": 85,
        "tags": ["risk", "assessment", "planning"],
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    store["marketplace_items"][mi4_id] = {
        "id": mi4_id,
        "name": "Digital Transformation Accelerator",
        "description": "End-to-end framework for planning and executing digital transformation initiatives",
        "category": "accelerator",
        "icon_url": None,
        "popularity_score": 250,
        "tags": ["digital transformation", "framework", "enterprise"],
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create some favorites
    fav1_id = str(uuid.uuid4())
    fav2_id = str(uuid.uuid4())
    
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": MOCK_USER_ID,
        "item_type": "marketplace_item",
        "item_id": mi2_id,
        "created_at": now - timedelta(days=20),
    }
    
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": MOCK_USER_ID,
        "item_type": "project",
        "item_id": proj1_id,
        "created_at": now - timedelta(days=15),
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": MOCK_USER_ID,
        "title": "Digital Transformation Discussion",
        "project_id": proj1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": MOCK_USER_ID,
        "title": "General Questions",
        "project_id": None,
        "is_archived": False,
        "last_message_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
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
        "content": "What are the key milestones for the digital transformation project?",
        "created_at": now - timedelta(hours=3),
    }
    
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The key milestones for the Digital Transformation Initiative include: 1) Requirements Analysis completion, 2) Architecture Design approval, 3) Cloud migration pilot, 4) Full deployment. Would you like more details on any specific milestone?",
        "created_at": now - timedelta(hours=2),
    }
    
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How do I create a new project?",
        "created_at": now - timedelta(days=1, hours=2),
    }
    
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "To create a new project, navigate to the Projects section from the sidebar, then click the 'New Project' button. You'll need to provide a project name, select a client, and optionally add a description and initial status.",
        "created_at": now - timedelta(days=1),
    }