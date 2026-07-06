import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import TaskUpdateRequest, FavoriteCreateRequest


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# Helper to get step with project and client info
def _get_task_context(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id"))
    if not step:
        return {}
    project = store["projects"].get(step.get("project_id"))
    if not project:
        return {}
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return {}
    return {
        "step_name": step.get("step_name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("project_name", ""),
        "client_id": client.get("id", ""),
        "client_name": client.get("client_name", ""),
    }


def _build_task_response(store: dict[str, Any], task: dict) -> dict:
    context = _get_task_context(store, task)
    return {
        "id": task["id"],
        "task_name": task["task_name"],
        "step_id": task["step_id"],
        "step_name": context.get("step_name", ""),
        "project_id": context.get("project_id", ""),
        "project_name": context.get("project_name", ""),
        "client_id": context.get("client_id", ""),
        "client_name": context.get("client_name", ""),
        "assigned_user_id": task.get("assigned_user_id"),
        "status": task["status"],
        "description": task.get("description"),
        "due_date": task.get("due_date"),
        "completed_at": task.get("completed_at"),
        "can_complete": task["status"] != "Completed",
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def _get_user_tasks(store: dict[str, Any], user_id: str) -> List[dict]:
    tasks = []
    for task in store["tasks"].values():
        if task.get("assigned_user_id") == user_id:
            context = _get_task_context(store, task)
            if context:
                tasks.append({**task, **context})
    return tasks


def _filter_tasks(
    tasks: List[dict],
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None
) -> List[dict]:
    result = tasks
    
    if search:
        search_lower = search.lower()
        result = [
            t for t in result
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_name", "").lower()
        ]
    
    if client_ids:
        result = [t for t in result if t.get("client_id") in client_ids]
    
    if project_ids:
        result = [t for t in result if t.get("project_id") in project_ids]
    
    if statuses:
        result = [t for t in result if t.get("status") in statuses]
    
    return result


def _sort_tasks(tasks: List[dict], sort_by: str, order: str) -> List[dict]:
    reverse = order == "desc"
    
    def sort_key(t):
        val = t.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (date, datetime)):
            return val.isoformat() if val else ""
        return str(val).lower()
    
    return sorted(tasks, key=sort_key, reverse=reverse)


# Worklist Services
def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None,
    view: str = "hierarchical",
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    tasks = _get_user_tasks(store, user_id)
    tasks = _filter_tasks(tasks, search, client_ids, project_ids, statuses)
    tasks = _sort_tasks(tasks, sort_by, order)
    
    # Build hierarchical structure
    clients_map: dict[str, dict] = {}
    
    for task in tasks:
        client_id = task["client_id"]
        project_id = task["project_id"]
        step_id = task["step_id"]
        
        if client_id not in clients_map:
            clients_map[client_id] = {
                "id": client_id,
                "client_name": task["client_name"],
                "project_count": 0,
                "task_count": 0,
                "projects": {}
            }
        
        client_data = clients_map[client_id]
        
        if project_id not in client_data["projects"]:
            client_data["projects"][project_id] = {
                "id": project_id,
                "project_name": task["project_name"],
                "step_count": 0,
                "task_count": 0,
                "steps": {}
            }
        
        project_data = client_data["projects"][project_id]
        
        if step_id not in project_data["steps"]:
            step = store["steps"].get(step_id, {})
            project_data["steps"][step_id] = {
                "id": step_id,
                "step_name": task["step_name"],
                "phase_description": step.get("phase_description"),
                "task_count": 0,
                "tasks": []
            }
        
        step_data = project_data["steps"][step_id]
        step_data["tasks"].append({
            "id": task["id"],
            "task_name": task["task_name"],
            "status": task["status"],
            "can_complete": task["status"] != "Completed",
            "due_date": task.get("due_date")
        })
        step_data["task_count"] += 1
        project_data["task_count"] += 1
        client_data["task_count"] += 1
    
    # Convert maps to lists and compute counts
    clients_list = []
    for client_data in clients_map.values():
        projects_list = []
        for project_data in client_data["projects"].values():
            steps_list = list(project_data["steps"].values())
            project_data["steps"] = steps_list
            project_data["step_count"] = len(steps_list)
            projects_list.append(project_data)
        client_data["projects"] = projects_list
        client_data["project_count"] = len(projects_list)
        clients_list.append(client_data)
    
    total_clients = len(clients_list)
    total_tasks = len(tasks)
    
    # Paginate by clients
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
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
        }
    }


def get_worklist_flat(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None,
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    tasks = _get_user_tasks(store, user_id)
    tasks = _filter_tasks(tasks, search, client_ids, project_ids, statuses)
    tasks = _sort_tasks(tasks, sort_by, order)
    
    total_tasks = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]
    
    items = [
        {
            "task_id": t["id"],
            "task_name": t["task_name"],
            "step_id": t["step_id"],
            "step_name": t["step_name"],
            "project_id": t["project_id"],
            "project_name": t["project_name"],
            "client_id": t["client_id"],
            "client_name": t["client_name"],
            "status": t["status"],
            "can_complete": t["status"] != "Completed",
            "due_date": t.get("due_date")
        }
        for t in paginated
    ]
    
    return {
        "items": items,
        "total_tasks": total_tasks,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_tasks,
            "total_pages": (total_tasks + page_size - 1) // page_size if total_tasks > 0 else 0
        }
    }


# Task Services
def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _build_task_response(store, task)


def update_task(
    store: dict[str, Any],
    task_id: str,
    data: TaskUpdateRequest,
    user_id: str
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = task["status"]
    
    for field, value in update_data.items():
        task[field] = value
    
    task["updated_at"] = _now()
    
    # Log activity if status changed
    if "status" in update_data and update_data["status"] != old_status:
        _log_activity(store, user_id, "updated", "task", task_id, task["task_name"], task)
    
    return _build_task_response(store, task)


def complete_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    if task["status"] == "Completed":
        return {"error": "already_completed"}
    
    task["status"] = "Completed"
    task["completed_at"] = _now()
    task["updated_at"] = _now()
    
    _log_activity(store, user_id, "completed", "task", task_id, task["task_name"], task)
    
    return _build_task_response(store, task)


def _log_activity(
    store: dict[str, Any],
    user_id: str,
    action: str,
    entity_type: str,
    entity_id: str,
    entity_name: str,
    task: Optional[dict] = None
):
    context = _get_task_context(store, task) if task else {}
    
    activity = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "project_id": context.get("project_id"),
        "client_id": context.get("client_id"),
        "project_name": context.get("project_name"),
        "client_name": context.get("client_name"),
        "timestamp": _now()
    }
    store["activities"][activity["id"]] = activity


# Client Services
def get_clients(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None
) -> dict:
    tasks = _get_user_tasks(store, user_id)
    
    client_stats: dict[str, dict] = {}
    for task in tasks:
        client_id = task["client_id"]
        if client_id not in client_stats:
            client_stats[client_id] = {
                "id": client_id,
                "client_name": task["client_name"],
                "project_ids": set(),
                "task_count": 0
            }
        client_stats[client_id]["project_ids"].add(task["project_id"])
        client_stats[client_id]["task_count"] += 1
    
    clients = []
    for stats in client_stats.values():
        if search and search.lower() not in stats["client_name"].lower():
            continue
        clients.append({
            "id": stats["id"],
            "client_name": stats["client_name"],
            "project_count": len(stats["project_ids"]),
            "task_count": stats["task_count"]
        })
    
    clients.sort(key=lambda c: c["client_name"].lower())
    
    return {"clients": clients}


def get_client(store: dict[str, Any], client_id: str, user_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    tasks = _get_user_tasks(store, user_id)
    client_tasks = [t for t in tasks if t["client_id"] == client_id]
    project_ids = set(t["project_id"] for t in client_tasks)
    
    return {
        "id": client["id"],
        "client_name": client["client_name"],
        "description": client.get("description"),
        "project_count": len(project_ids),
        "task_count": len(client_tasks),
        "created_at": client["created_at"],
        "updated_at": client["updated_at"]
    }


# Project Services
def get_projects(
    store: dict[str, Any],
    user_id: str,
    client_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 25
) -> dict:
    tasks = _get_user_tasks(store, user_id)
    
    project_stats: dict[str, dict] = {}
    for task in tasks:
        project_id = task["project_id"]
        if client_id and task["client_id"] != client_id:
            continue
        if project_id not in project_stats:
            project = store["projects"].get(project_id, {})
            project_stats[project_id] = {
                "id": project_id,
                "project_name": task["project_name"],
                "client_id": task["client_id"],
                "client_name": task["client_name"],
                "step_ids": set(),
                "task_count": 0,
                "status": project.get("status", "Active")
            }
        project_stats[project_id]["step_ids"].add(task["step_id"])
        project_stats[project_id]["task_count"] += 1
    
    projects = []
    for stats in project_stats.values():
        if search and search.lower() not in stats["project_name"].lower():
            continue
        projects.append({
            "id": stats["id"],
            "project_name": stats["project_name"],
            "client_id": stats["client_id"],
            "client_name": stats["client_name"],
            "step_count": len(stats["step_ids"]),
            "task_count": stats["task_count"],
            "status": stats["status"]
        })
    
    projects.sort(key=lambda p: p["project_name"].lower())
    
    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]
    
    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    # Get all tasks for this project assigned to user
    tasks = _get_user_tasks(store, user_id)
    project_tasks = [t for t in tasks if t["project_id"] == project_id]
    
    # Build steps structure
    steps_map: dict[str, dict] = {}
    for task in project_tasks:
        step_id = task["step_id"]
        if step_id not in steps_map:
            step = store["steps"].get(step_id, {})
            steps_map[step_id] = {
                "id": step_id,
                "step_name": task["step_name"],
                "phase_description": step.get("phase_description"),
                "task_count": 0,
                "tasks": []
            }
        steps_map[step_id]["tasks"].append({
            "id": task["id"],
            "task_name": task["task_name"],
            "status": task["status"],
            "can_complete": task["status"] != "Completed",
            "due_date": task.get("due_date")
        })
        steps_map[step_id]["task_count"] += 1
    
    steps_list = list(steps_map.values())
    
    return {
        "id": project["id"],
        "project_name": project["project_name"],
        "client_id": client["id"],
        "client_name": client["client_name"],
        "description": project.get("description"),
        "status": project.get("status", "Active"),
        "steps": steps_list,
        "step_count": len(steps_list),
        "task_count": len(project_tasks),
        "created_at": project["created_at"],
        "updated_at": project["updated_at"]
    }


# Filter Services
def get_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_user_tasks(store, user_id)
    
    client_counts: dict[str, dict] = {}
    project_counts: dict[str, dict] = {}
    status_counts: dict[str, int] = {}
    
    for task in tasks:
        # Clients
        client_id = task["client_id"]
        if client_id not in client_counts:
            client_counts[client_id] = {"id": client_id, "name": task["client_name"], "count": 0}
        client_counts[client_id]["count"] += 1
        
        # Projects
        project_id = task["project_id"]
        if project_id not in project_counts:
            project_counts[project_id] = {"id": project_id, "name": task["project_name"], "count": 0}
        project_counts[project_id]["count"] += 1
        
        # Statuses
        status = task["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
    
    return {
        "clients": list(client_counts.values()),
        "projects": list(project_counts.values()),
        "statuses": [{"status": s, "count": c} for s, c in status_counts.items()]
    }


# Dashboard Services
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_user_tasks(store, user_id)
    today = _today()
    week_ago = today - timedelta(days=7)
    
    status_counts: dict[str, int] = {}
    overdue_count = 0
    due_today_count = 0
    completed_this_week = 0
    client_ids = set()
    project_ids = set()
    
    for task in tasks:
        status = task["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
        
        due_date = task.get("due_date")
        if due_date and status != "Completed":
            if isinstance(due_date, datetime):
                due_date = due_date.date()
            if due_date < today:
                overdue_count += 1
            elif due_date == today:
                due_today_count += 1
        
        completed_at = task.get("completed_at")
        if completed_at and status == "Completed":
            if isinstance(completed_at, datetime):
                completed_date = completed_at.date()
            else:
                completed_date = completed_at
            if completed_date >= week_ago:
                completed_this_week += 1
        
        client_ids.add(task["client_id"])
        project_ids.add(task["project_id"])
    
    return {
        "total_tasks": len(tasks),
        "tasks_by_status": [{"status": s, "count": c} for s, c in status_counts.items()],
        "overdue_tasks": overdue_count,
        "tasks_due_today": due_today_count,
        "tasks_completed_this_week": completed_this_week,
        "clients_count": len(client_ids),
        "projects_count": len(project_ids)
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [
        a for a in store["activities"].values()
        if a.get("user_id") == user_id
    ]
    
    activities.sort(key=lambda a: a["timestamp"], reverse=True)
    activities = activities[:limit]
    
    return {
        "activities": [
            {
                "id": a["id"],
                "action": a["action"],
                "entity_type": a["entity_type"],
                "entity_id": a.get("entity_id"),
                "entity_name": a["entity_name"],
                "project_name": a.get("project_name"),
                "client_name": a.get("client_name"),
                "timestamp": a["timestamp"]
            }
            for a in activities
        ]
    }


# Marketplace Services
def get_marketplace_items(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "downloads",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12
) -> dict:
    items = list(store["marketplace_items"].values())
    
    # Get user's favorited marketplace items
    user_favorites = set(
        f["entity_id"] for f in store["favorites"].values()
        if f["user_id"] == user_id and f["entity_type"] == "marketplace_item"
    )
    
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
    reverse = order == "desc"
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return 0 if sort_by in ("downloads", "rating") else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [
            {
                "id": i["id"],
                "name": i["name"],
                "category": i["category"],
                "description": i["description"][:500] if i.get("description") else "",
                "downloads": i.get("downloads", 0),
                "rating": i.get("rating", 0),
                "is_favorited": i["id"] in user_favorites
            }
            for i in paginated
        ],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str, user_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    is_favorited = any(
        f["entity_id"] == item_id and f["user_id"] == user_id and f["entity_type"] == "marketplace_item"
        for f in store["favorites"].values()
    )
    
    return {
        "id": item["id"],
        "name": item["name"],
        "category": item["category"],
        "description": item.get("description", ""),
        "long_description": item.get("long_description"),
        "downloads": item.get("downloads", 0),
        "rating": item.get("rating", 0),
        "rating_count": item.get("rating_count", 0),
        "author": item.get("author"),
        "version": item.get("version"),
        "tags": item.get("tags", []),
        "is_favorited": is_favorited,
        "created_at": item["created_at"],
        "updated_at": item["updated_at"]
    }


# Favorites Services
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    entity_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    favorites = [
        f for f in store["favorites"].values()
        if f["user_id"] == user_id
    ]
    
    if entity_type:
        favorites = [f for f in favorites if f["entity_type"] == entity_type]
    
    favorites.sort(key=lambda f: f["created_at"], reverse=True)
    
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]
    
    result = []
    for fav in paginated:
        entity_name = ""
        entity_description = None
        
        if fav["entity_type"] == "client":
            entity = store["clients"].get(fav["entity_id"])
            if entity:
                entity_name = entity.get("client_name", "")
                entity_description = entity.get("description")
        elif fav["entity_type"] == "project":
            entity = store["projects"].get(fav["entity_id"])
            if entity:
                entity_name = entity.get("project_name", "")
                entity_description = entity.get("description")
        elif fav["entity_type"] == "task":
            entity = store["tasks"].get(fav["entity_id"])
            if entity:
                entity_name = entity.get("task_name", "")
                entity_description = entity.get("description")
        elif fav["entity_type"] == "marketplace_item":
            entity = store["marketplace_items"].get(fav["entity_id"])
            if entity:
                entity_name = entity.get("name", "")
                entity_description = entity.get("description")
        
        result.append({
            "id": fav["id"],
            "entity_type": fav["entity_type"],
            "entity_id": fav["entity_id"],
            "entity_name": entity_name,
            "entity_description": entity_description,
            "created_at": fav["created_at"]
        })
    
    return {
        "favorites": result,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> Optional[dict]:
    entity_type = data.entity_type
    entity_id = data.entity_id
    
    # Verify entity exists
    entity = None
    entity_name = ""
    entity_description = None
    
    if entity_type == "client":
        entity = store["clients"].get(entity_id)
        if entity:
            entity_name = entity.get("client_name", "")
            entity_description = entity.get("description")
    elif entity_type == "project":
        entity = store["projects"].get(entity_id)
        if entity:
            entity_name = entity.get("project_name", "")
            entity_description = entity.get("description")
    elif entity_type == "task":
        entity = store["tasks"].get(entity_id)
        if entity:
            entity_name = entity.get("task_name", "")
            entity_description = entity.get("description")
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
        if entity:
            entity_name = entity.get("name", "")
            entity_description = entity.get("description")
    
    if not entity:
        return None
    
    # Check if already favorited
    existing = any(
        f["user_id"] == user_id and f["entity_type"] == entity_type and f["entity_id"] == entity_id
        for f in store["favorites"].values()
    )
    if existing:
        return {"error": "already_favorited"}
    
    favorite_id = str(uuid.uuid4())
    favorite = {
        "id": favorite_id,
        "user_id": user_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": _now()
    }
    store["favorites"][favorite_id] = favorite
    
    return {
        "id": favorite_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "entity_description": entity_description,
        "created_at": favorite["created_at"]
    }


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite["user_id"] != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# User Services
def get_user_profile(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if not user:
        # Return default user
        return {
            "id": user_id,
            "user_name": "Demo User",
            "email": "demo@example.com",
            "role": "Analyst",
            "avatar_url": None
        }
    return {
        "id": user["id"],
        "user_name": user["user_name"],
        "email": user["email"],
        "role": user["role"],
        "avatar_url": user.get("avatar_url")
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    today = _today()
    
    # Create user
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "user_name": "John Smith",
        "email": "john.smith@example.com",
        "role": "Senior Analyst",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now
    }
    
    # Create clients
    clients = [
        {"id": str(uuid.uuid4()), "client_name": "Acme Corporation", "description": "Global manufacturing company"},
        {"id": str(uuid.uuid4()), "client_name": "TechStart Inc", "description": "Technology startup"},
        {"id": str(uuid.uuid4()), "client_name": "Global Finance Group", "description": "Financial services provider"},
    ]
    for client in clients:
        client["created_at"] = now
        client["updated_at"] = now
        store["clients"][client["id"]] = client
    
    # Create projects
    projects = [
        {"id": str(uuid.uuid4()), "project_name": "Q4 Financial Audit", "client_id": clients[0]["id"], "status": "Active", "description": "Year-end financial audit"},
        {"id": str(uuid.uuid4()), "project_name": "Tax Compliance Review", "client_id": clients[0]["id"], "status": "Active", "description": "Annual tax compliance"},
        {"id": str(uuid.uuid4()), "project_name": "IPO Readiness Assessment", "client_id": clients[1]["id"], "status": "Active", "description": "Pre-IPO due diligence"},
        {"id": str(uuid.uuid4()), "project_name": "Risk Management Framework", "client_id": clients[2]["id"], "status": "On Hold", "description": "Enterprise risk assessment"},
    ]
    for project in projects:
        project["created_at"] = now
        project["updated_at"] = now
        store["projects"][project["id"]] = project
    
    # Create steps
    steps = [
        {"id": str(uuid.uuid4()), "step_name": "Planning Phase", "project_id": projects[0]["id"], "phase_description": "Initial planning and scoping", "display_order": 1},
        {"id": str(uuid.uuid4()), "step_name": "Fieldwork", "project_id": projects[0]["id"], "phase_description": "On-site data collection", "display_order": 2},
        {"id": str(uuid.uuid4()), "step_name": "Reporting", "project_id": projects[0]["id"], "phase_description": "Final report preparation", "display_order": 3},
        {"id": str(uuid.uuid4()), "step_name": "Document Review", "project_id": projects[1]["id"], "phase_description": "Review tax documents", "display_order": 1},
        {"id": str(uuid.uuid4()), "step_name": "Analysis", "project_id": projects[1]["id"], "phase_description": "Compliance analysis", "display_order": 2},
        {"id": str(uuid.uuid4()), "step_name": "Due Diligence", "project_id": projects[2]["id"], "phase_description": "Financial due diligence", "display_order": 1},
        {"id": str(uuid.uuid4()), "step_name": "Assessment", "project_id": projects[3]["id"], "phase_description": "Risk assessment phase", "display_order": 1},
    ]
    for step in steps:
        step["created_at"] = now
        step["updated_at"] = now
        store["steps"][step["id"]] = step
    
    # Create tasks
    tasks = [
        {"id": str(uuid.uuid4()), "task_name": "Review audit plan", "step_id": steps[0]["id"], "assigned_user_id": user_id, "status": "Review", "due_date": today + timedelta(days=3)},
        {"id": str(uuid.uuid4()), "task_name": "Gather client documents", "step_id": steps[0]["id"], "assigned_user_id": user_id, "status": "Input Required", "due_date": today + timedelta(days=1)},
        {"id": str(uuid.uuid4()), "task_name": "Verify account balances", "step_id": steps[1]["id"], "assigned_user_id": user_id, "status": "Approval", "due_date": today + timedelta(days=5)},
        {"id": str(uuid.uuid4()), "task_name": "Test internal controls", "step_id": steps[1]["id"], "assigned_user_id": user_id, "status": "Review", "due_date": today - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "task_name": "Draft audit report", "step_id": steps[2]["id"], "assigned_user_id": user_id, "status": "Review", "due_date": today + timedelta(days=10)},
        {"id": str(uuid.uuid4()), "task_name": "Collect W-2 forms", "step_id": steps[3]["id"], "assigned_user_id": user_id, "status": "Completed", "completed_at": now - timedelta(days=2), "due_date": today - timedelta(days=3)},
        {"id": str(uuid.uuid4()), "task_name": "Review deductions", "step_id": steps[4]["id"], "assigned_user_id": user_id, "status": "Input Required", "due_date": today + timedelta(days=2)},
        {"id": str(uuid.uuid4()), "task_name": "Analyze financial statements", "step_id": steps[5]["id"], "assigned_user_id": user_id, "status": "Review", "due_date": today + timedelta(days=7)},
        {"id": str(uuid.uuid4()), "task_name": "Identify risk factors", "step_id": steps[6]["id"], "assigned_user_id": user_id, "status": "Approval", "due_date": today + timedelta(days=14)},
    ]
    for task in tasks:
        task["description"] = f"Task description for {task['task_name']}"
        task["created_at"] = now
        task["updated_at"] = now
        if "completed_at" not in task:
            task["completed_at"] = None
        store["tasks"][task["id"]] = task
    
    # Create marketplace items
    marketplace_items = [
        {
            "id": str(uuid.uuid4()),
            "name": "Audit Workpaper Template",
            "category": "Templates",
            "description": "Comprehensive workpaper template for financial audits",
            "long_description": "A detailed template covering all aspects of financial audit documentation",
            "downloads": 1250,
            "rating": 4.5,
            "rating_count": 89,
            "author": "Audit Solutions Inc",
            "version": "2.1.0",
            "tags": ["audit", "workpaper", "template"]
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Tax Calculator Tool",
            "category": "Tools",
            "description": "Advanced tax calculation tool with multiple jurisdiction support",
            "long_description": "Calculate taxes across different jurisdictions with ease",
            "downloads": 890,
            "rating": 4.2,
            "rating_count": 56,
            "author": "TaxPro Software",
            "version": "3.0.1",
            "tags": ["tax", "calculator", "compliance"]
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Risk Assessment Framework",
            "category": "Frameworks",
            "description": "Enterprise risk assessment framework based on COSO standards",
            "long_description": "Complete framework for enterprise risk management",
            "downloads": 675,
            "rating": 4.8,
            "rating_count": 42,
            "author": "Risk Management Institute",
            "version": "1.5.0",
            "tags": ["risk", "framework", "COSO"]
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Compliance Accelerator",
            "category": "Accelerators",
            "description": "Speed up compliance processes with automated workflows",
            "long_description": "Automate compliance workflows and reduce manual effort",
            "downloads": 445,
            "rating": 4.0,
            "rating_count": 28,
            "author": "ComplianceTech",
            "version": "2.0.0",
            "tags": ["compliance", "automation", "workflow"]
        },
        {
            "id": str(uuid.uuid4()),
            "name": "GAAP Reference Guide",
            "category": "Documentation",
            "description": "Comprehensive GAAP reference documentation",
            "long_description": "Complete reference guide for Generally Accepted Accounting Principles",
            "downloads": 2100,
            "rating": 4.7,
            "rating_count": 156,
            "author": "Accounting Standards Board",
            "version": "2024.1",
            "tags": ["GAAP", "accounting", "reference"]
        },
    ]
    for item in marketplace_items:
        item["created_at"] = now
        item["updated_at"] = now
        store["marketplace_items"][item["id"]] = item
    
    # Create initial activities
    activities = [
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "action": "completed",
            "entity_type": "task",
            "entity_id": tasks[5]["id"],
            "entity_name": tasks[5]["task_name"],
            "project_id": projects[1]["id"],
            "client_id": clients[0]["id"],
            "project_name": projects[1]["project_name"],
            "client_name": clients[0]["client_name"],
            "timestamp": now - timedelta(days=2)
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "action": "assigned",
            "entity_type": "task",
            "entity_id": tasks[0]["id"],
            "entity_name": tasks[0]["task_name"],
            "project_id": projects[0]["id"],
            "client_id": clients[0]["id"],
            "project_name": projects[0]["project_name"],
            "client_name": clients[0]["client_name"],
            "timestamp": now - timedelta(days=1)
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "action": "created",
            "entity_type": "project",
            "entity_id": projects[2]["id"],
            "entity_name": projects[2]["project_name"],
            "project_id": projects[2]["id"],
            "client_id": clients[1]["id"],
            "project_name": projects[2]["project_name"],
            "client_name": clients[1]["client_name"],
            "timestamp": now - timedelta(hours=12)
        },
    ]
    for activity in activities:
        store["activities"][activity["id"]] = activity