import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
    UserPreferencesUpdateRequest,
)
from src.database import get_store


def _get_client_for_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    """Get the client for a given step by traversing step -> project -> client."""
    step = store["steps"].get(step_id)
    if not step:
        return None
    project = store["projects"].get(step["project_id"])
    if not project:
        return None
    return store["clients"].get(project["client_id"])


def _get_project_for_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    """Get the project for a given step."""
    step = store["steps"].get(step_id)
    if not step:
        return None
    return store["projects"].get(step["project_id"])


def _count_project_tasks(store: dict[str, Any], project_id: str) -> int:
    """Count tasks for a project."""
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    step_ids = [s["id"] for s in steps]
    return len([t for t in store["tasks"].values() if t["step_id"] in step_ids])


def _count_project_steps(store: dict[str, Any], project_id: str) -> int:
    """Count steps for a project."""
    return len([s for s in store["steps"].values() if s["project_id"] == project_id])


def _count_client_tasks(store: dict[str, Any], client_id: str) -> int:
    """Count tasks for a client."""
    projects = [p for p in store["projects"].values() if p["client_id"] == client_id]
    total = 0
    for project in projects:
        total += _count_project_tasks(store, project["id"])
    return total


def _count_client_projects(store: dict[str, Any], client_id: str) -> int:
    """Count projects for a client."""
    return len([p for p in store["projects"].values() if p["client_id"] == client_id])


def _build_flat_task_row(store: dict[str, Any], task: dict) -> dict:
    """Build a flat task row with all hierarchy info."""
    step = store["steps"].get(task["step_id"], {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    
    return {
        "id": task["id"],
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("name", ""),
        "step_id": step.get("id", ""),
        "step_name": step.get("name", ""),
        "task_name": task["name"],
        "status": task["status"],
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at"),
    }


def _filter_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    step_id: Optional[str] = None,
    statuses: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
) -> List[dict]:
    """Filter tasks based on criteria."""
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    filtered = []
    for task in tasks:
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        project = store["projects"].get(step["project_id"])
        if not project:
            continue
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        
        if client_ids and client["id"] not in client_ids:
            continue
        if project_ids and project["id"] not in project_ids:
            continue
        if step_id and step["id"] != step_id:
            continue
        if statuses and task["status"] not in statuses:
            continue
        
        if search:
            search_lower = search.lower()
            if not (
                search_lower in client["name"].lower()
                or search_lower in project["name"].lower()
                or search_lower in step["name"].lower()
                or search_lower in task["name"].lower()
            ):
                continue
        
        filtered.append(task)
    
    return filtered


def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    step_id: Optional[str] = None,
    statuses: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get hierarchical worklist."""
    filtered_tasks = _filter_tasks(
        store, user_id, search, client_ids, project_ids, step_id, statuses, task_types
    )
    
    clients_dict = {}
    for task in filtered_tasks:
        step = store["steps"].get(task["step_id"])
        project = store["projects"].get(step["project_id"])
        client = store["clients"].get(project["client_id"])
        
        if client["id"] not in clients_dict:
            clients_dict[client["id"]] = {
                "id": client["id"],
                "name": client["name"],
                "projects": {},
            }
        
        if project["id"] not in clients_dict[client["id"]]["projects"]:
            clients_dict[client["id"]]["projects"][project["id"]] = {
                "id": project["id"],
                "name": project["name"],
                "steps": {},
            }
        
        if step["id"] not in clients_dict[client["id"]]["projects"][project["id"]]["steps"]:
            clients_dict[client["id"]]["projects"][project["id"]]["steps"][step["id"]] = {
                "id": step["id"],
                "name": step["name"],
                "tasks": [],
            }
        
        clients_dict[client["id"]]["projects"][project["id"]]["steps"][step["id"]]["tasks"].append({
            "id": task["id"],
            "name": task["name"],
            "status": task["status"],
        })
    
    clients_list = []
    for client_data in clients_dict.values():
        projects_list = []
        total_client_tasks = 0
        for project_data in client_data["projects"].values():
            steps_list = list(project_data["steps"].values())
            project_task_count = sum(len(s["tasks"]) for s in steps_list)
            total_client_tasks += project_task_count
            projects_list.append({
                "id": project_data["id"],
                "name": project_data["name"],
                "step_count": len(steps_list),
                "task_count": project_task_count,
                "steps": steps_list,
            })
        clients_list.append({
            "id": client_data["id"],
            "name": client_data["name"],
            "project_count": len(projects_list),
            "task_count": total_client_tasks,
            "projects": projects_list,
        })
    
    reverse = order == "desc"
    if sort_by == "client_name":
        clients_list.sort(key=lambda c: c["name"].lower(), reverse=reverse)
    
    total_clients = len(clients_list)
    start = (page - 1) * page_size
    paginated = clients_list[start : start + page_size]
    
    total_tasks = len(filtered_tasks)
    
    return {
        "clients": paginated,
        "summary": {
            "total_tasks": total_tasks,
            "total_clients": total_clients,
        },
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        },
    }


def get_worklist_flat(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    step_id: Optional[str] = None,
    statuses: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get flat worklist view."""
    filtered_tasks = _filter_tasks(
        store, user_id, search, client_ids, project_ids, step_id, statuses, task_types
    )
    
    flat_rows = [_build_flat_task_row(store, task) for task in filtered_tasks]
    
    reverse = order == "desc"
    sort_key_map = {
        "client_name": lambda r: r["client_name"].lower(),
        "project_name": lambda r: r["project_name"].lower(),
        "step_name": lambda r: r["step_name"].lower(),
        "task_name": lambda r: r["task_name"].lower(),
        "status": lambda r: r["status"],
        "created_at": lambda r: r["created_at"] or datetime.min,
    }
    sort_fn = sort_key_map.get(sort_by, sort_key_map["client_name"])
    flat_rows.sort(key=sort_fn, reverse=reverse)
    
    total = len(flat_rows)
    start = (page - 1) * page_size
    paginated = flat_rows[start : start + page_size]
    
    unique_clients = set(r["client_id"] for r in flat_rows)
    
    return {
        "items": paginated,
        "summary": {
            "total_tasks": total,
            "total_clients": len(unique_clients),
        },
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def export_worklist(
    store: dict[str, Any],
    user_id: str,
    export_format: str,
    client_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None,
) -> List[dict]:
    """Export worklist data."""
    filtered_tasks = _filter_tasks(
        store, user_id, client_ids=client_ids, statuses=statuses
    )
    
    rows = []
    for task in filtered_tasks:
        row = _build_flat_task_row(store, task)
        if row.get("created_at"):
            row["created_at"] = row["created_at"].isoformat() if isinstance(row["created_at"], datetime) else row["created_at"]
        if row.get("updated_at"):
            row["updated_at"] = row["updated_at"].isoformat() if isinstance(row["updated_at"], datetime) else row["updated_at"]
        rows.append(row)
    
    return rows


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get task with full hierarchy."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    step = store["steps"].get(task["step_id"], {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    user = store["users"].get(task["assigned_user_id"], {})
    
    return {
        "id": task["id"],
        "name": task["name"],
        "status": task["status"],
        "step": {"id": step.get("id", ""), "name": step.get("name", "")},
        "project": {"id": project.get("id", ""), "name": project.get("name", "")},
        "client": {"id": client.get("id", ""), "name": client.get("name", "")},
        "assigned_user": {
            "id": user.get("id", ""),
            "name": user.get("name", ""),
            "role": user.get("role", ""),
        },
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at"),
    }


def update_task_status(
    store: dict[str, Any], task_id: str, status: str, user_id: str
) -> Optional[dict]:
    """Update task status."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    old_status = task["status"]
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    activity_id = str(uuid.uuid4())
    store["activity_logs"][activity_id] = {
        "id": activity_id,
        "user_id": user_id,
        "action": "status_changed",
        "entity_type": "task",
        "entity_id": task_id,
        "entity_name": task["name"],
        "old_value": old_status,
        "new_value": status,
        "timestamp": datetime.utcnow(),
    }
    
    return task


def get_clients(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Get clients list."""
    user_tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    client_ids_with_tasks = set()
    for task in user_tasks:
        step = store["steps"].get(task["step_id"])
        if step:
            project = store["projects"].get(step["project_id"])
            if project:
                client_ids_with_tasks.add(project["client_id"])
    
    clients = [store["clients"][cid] for cid in client_ids_with_tasks if cid in store["clients"]]
    
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c["name"].lower()]
    
    clients.sort(key=lambda c: c["name"].lower())
    
    items = []
    for client in clients:
        items.append({
            "id": client["id"],
            "name": client["name"],
            "project_count": _count_client_projects(store, client["id"]),
            "task_count": _count_client_tasks(store, client["id"]),
        })
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    """Get client details."""
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    projects = [p for p in store["projects"].values() if p["client_id"] == client_id]
    project_summaries = []
    for project in projects:
        client_name = store["clients"].get(project["client_id"], {}).get("name", "")
        project_summaries.append({
            "id": project["id"],
            "name": project["name"],
            "client_id": project["client_id"],
            "client_name": client_name,
            "step_count": _count_project_steps(store, project["id"]),
            "task_count": _count_project_tasks(store, project["id"]),
        })
    
    return {
        "id": client["id"],
        "name": client["name"],
        "project_count": len(projects),
        "task_count": _count_client_tasks(store, client_id),
        "projects": project_summaries,
        "created_at": client.get("created_at"),
    }


def get_projects(
    store: dict[str, Any],
    client_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Get projects list."""
    projects = list(store["projects"].values())
    
    if client_id:
        projects = [p for p in projects if p["client_id"] == client_id]
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]
    
    projects.sort(key=lambda p: p["name"].lower())
    
    items = []
    for project in projects:
        client = store["clients"].get(project["client_id"], {})
        items.append({
            "id": project["id"],
            "name": project["name"],
            "client_id": project["client_id"],
            "client_name": client.get("name", ""),
            "step_count": _count_project_steps(store, project["id"]),
            "task_count": _count_project_tasks(store, project["id"]),
        })
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_project(
    store: dict[str, Any], data: ProjectCreateRequest, user_id: str
) -> dict:
    """Create a new project."""
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = {
        "id": project_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    
    activity_id = str(uuid.uuid4())
    store["activity_logs"][activity_id] = {
        "id": activity_id,
        "user_id": user_id,
        "action": "project_created",
        "entity_type": "project",
        "entity_id": project_id,
        "entity_name": data.name,
        "old_value": None,
        "new_value": None,
        "timestamp": now,
    }
    
    return {
        **project,
        "step_count": 0,
        "task_count": 0,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get project details."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project["client_id"], {})
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    
    steps_with_tasks = []
    total_tasks = 0
    for step in steps:
        tasks = [
            {"id": t["id"], "name": t["name"], "status": t["status"]}
            for t in store["tasks"].values()
            if t["step_id"] == step["id"]
        ]
        total_tasks += len(tasks)
        steps_with_tasks.append({
            "id": step["id"],
            "name": step["name"],
            "tasks": tasks,
        })
    
    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "client": {"id": client.get("id", ""), "name": client.get("name", "")},
        "steps": steps_with_tasks,
        "step_count": len(steps),
        "task_count": total_tasks,
        "created_at": project.get("created_at"),
        "updated_at": project.get("updated_at"),
    }


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdateRequest
) -> Optional[dict]:
    """Update a project."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    return {
        **project,
        "step_count": _count_project_steps(store, project_id),
        "task_count": _count_project_tasks(store, project_id),
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and cascade."""
    if project_id not in store["projects"]:
        return False
    
    steps = [s["id"] for s in store["steps"].values() if s["project_id"] == project_id]
    for step_id in steps:
        tasks = [t["id"] for t in store["tasks"].values() if t["step_id"] == step_id]
        for task_id in tasks:
            del store["tasks"][task_id]
        del store["steps"][step_id]
    
    del store["projects"][project_id]
    return True


def get_steps(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    search: Optional[str] = None,
) -> dict:
    """Get steps list."""
    steps = list(store["steps"].values())
    
    if project_id:
        steps = [s for s in steps if s["project_id"] == project_id]
    
    if search:
        search_lower = search.lower()
        steps = [s for s in steps if search_lower in s["name"].lower()]
    
    items = [
        {"id": s["id"], "name": s["name"], "project_id": s["project_id"]}
        for s in steps
    ]
    
    return {"items": items}


def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user profile."""
    return store["users"].get(user_id)


def get_user_preferences(store: dict[str, Any], user_id: str) -> dict:
    """Get or create user preferences."""
    for pref in store["user_preferences"].values():
        if pref["user_id"] == user_id:
            return pref
    
    pref_id = str(uuid.uuid4())
    now = datetime.utcnow()
    pref = {
        "id": pref_id,
        "user_id": user_id,
        "default_page_size": 10,
        "default_worklist_view": "hierarchical",
        "collapsed_clients": [],
        "created_at": now,
        "updated_at": now,
    }
    store["user_preferences"][pref_id] = pref
    return pref


def update_user_preferences(
    store: dict[str, Any], user_id: str, data: UserPreferencesUpdateRequest
) -> dict:
    """Update user preferences."""
    pref = get_user_preferences(store, user_id)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        pref[field] = value
    pref["updated_at"] = datetime.utcnow()
    
    return pref


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    favorite_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get user favorites."""
    favorites = [f for f in store["favorites"].values() if f["user_id"] == user_id]
    
    if favorite_type:
        favorites = [f for f in favorites if f["type"] == favorite_type]
    
    items = []
    for fav in favorites:
        name = ""
        client_name = None
        if fav["type"] == "project":
            project = store["projects"].get(fav["reference_id"], {})
            name = project.get("name", "")
            client = store["clients"].get(project.get("client_id", ""), {})
            client_name = client.get("name")
        elif fav["type"] == "client":
            client = store["clients"].get(fav["reference_id"], {})
            name = client.get("name", "")
        
        items.append({
            "id": fav["id"],
            "type": fav["type"],
            "reference_id": fav["reference_id"],
            "name": name,
            "client_name": client_name,
            "created_at": fav.get("created_at"),
        })
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(
    store: dict[str, Any], user_id: str, data: FavoriteCreateRequest
) -> dict:
    """Add a favorite."""
    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    fav = {
        "id": fav_id,
        "user_id": user_id,
        "type": data.type,
        "reference_id": data.reference_id,
        "created_at": now,
    }
    store["favorites"][fav_id] = fav
    return fav


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    """Remove a favorite."""
    fav = store["favorites"].get(favorite_id)
    if not fav or fav["user_id"] != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    """Get dashboard summary."""
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    counts_by_status = {
        "REVIEW": 0,
        "MARK_AS_COMPLETED": 0,
        "APPROVAL": 0,
        "COMPLETED": 0,
        "INPUT_REQUIRED": 0,
    }
    
    for task in tasks:
        status = task["status"]
        if status in counts_by_status:
            counts_by_status[status] += 1
    
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    completed_this_week = sum(
        1 for t in tasks
        if t["status"] == "COMPLETED"
        and t.get("updated_at")
        and t["updated_at"] >= week_ago
    )
    
    client_ids = set()
    project_ids = set()
    for task in tasks:
        step = store["steps"].get(task["step_id"])
        if step:
            project_ids.add(step["project_id"])
            project = store["projects"].get(step["project_id"])
            if project:
                client_ids.add(project["client_id"])
    
    return {
        "task_counts_by_status": counts_by_status,
        "total_tasks": len(tasks),
        "total_clients": len(client_ids),
        "total_projects": len(project_ids),
        "tasks_completed_this_week": completed_this_week,
        "tasks_due_today": 0,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int) -> dict:
    """Get recent activity."""
    activities = [a for a in store["activity_logs"].values() if a["user_id"] == user_id]
    activities.sort(key=lambda a: a["timestamp"], reverse=True)
    
    return {"activities": activities[:limit]}


def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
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
            if search_lower in i["name"].lower()
            or search_lower in i.get("description", "").lower()
        ]
    
    if category:
        items = [i for i in items if i["category"] == category]
    
    reverse = order == "desc"
    sort_key_map = {
        "name": lambda i: i["name"].lower(),
        "popularity": lambda i: i.get("popularity_score", 0),
        "created_at": lambda i: i.get("created_at") or datetime.min,
    }
    sort_fn = sort_key_map.get(sort_by, sort_key_map["popularity"])
    items.sort(key=sort_fn, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get marketplace item details."""
    return store["marketplace_items"].get(item_id)


def get_chats(
    store: dict[str, Any],
    user_id: str,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get user chats."""
    chats = [
        c for c in store["chats"].values()
        if c["user_id"] == user_id and c["is_archived"] == archived
    ]
    
    chats.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or datetime.min, reverse=True)
    
    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    """Create a new chat."""
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat
    return chat


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    """Get chat with messages."""
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    
    messages = [
        m for m in store["chat_messages"].values()
        if m["chat_id"] == chat_id
    ]
    messages.sort(key=lambda m: m["timestamp"])
    
    return {
        **chat,
        "messages": messages,
    }


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    """Delete a chat and its messages."""
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return False
    
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    for msg_id in msg_ids:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def archive_chat(
    store: dict[str, Any], chat_id: str, user_id: str, is_archived: bool
) -> Optional[dict]:
    """Archive or unarchive a chat."""
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    
    chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()
    return chat


def get_filter_options(store: dict[str, Any], user_id: str) -> dict:
    """Get filter options for worklist."""
    user_tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    client_ids = set()
    project_ids = set()
    step_ids = set()
    
    for task in user_tasks:
        step = store["steps"].get(task["step_id"])
        if step:
            step_ids.add(step["id"])
            project = store["projects"].get(step["project_id"])
            if project:
                project_ids.add(project["id"])
                client_ids.add(project["client_id"])
    
    clients = [
        {"id": c["id"], "name": c["name"]}
        for c in store["clients"].values()
        if c["id"] in client_ids
    ]
    
    projects = [
        {"id": p["id"], "name": p["name"], "client_id": p["client_id"]}
        for p in store["projects"].values()
        if p["id"] in project_ids
    ]
    
    steps = [
        {"id": s["id"], "name": s["name"], "project_id": s["project_id"]}
        for s in store["steps"].values()
        if s["id"] in step_ids
    ]
    
    return {
        "clients": clients,
        "projects": projects,
        "steps": steps,
        "task_types": [],
        "statuses": ["REVIEW", "MARK_AS_COMPLETED", "APPROVAL", "COMPLETED", "INPUT_REQUIRED"],
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    user1_id = "550e8400-e29b-41d4-a716-446655440001"
    store["users"][user1_id] = {
        "id": user1_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    user2_id = "550e8400-e29b-41d4-a716-446655440002"
    store["users"][user2_id] = {
        "id": user2_id,
        "name": "Michael Chen",
        "email": "michael.chen@company.com",
        "role": "Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    client1_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "created_at": now,
        "updated_at": now,
    }
    
    client2_id = str(uuid.uuid4())
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Tech Industries",
        "created_at": now,
        "updated_at": now,
    }
    
    client3_id = str(uuid.uuid4())
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Sunrise Healthcare",
        "created_at": now,
        "updated_at": now,
    }
    
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "client_id": client1_id,
        "name": "Q4 Financial Audit",
        "description": "Annual financial audit for Q4 2024",
        "created_at": now,
        "updated_at": now,
    }
    
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "client_id": client1_id,
        "name": "Tax Compliance Review",
        "description": "Annual tax compliance assessment",
        "created_at": now,
        "updated_at": now,
    }
    
    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id,
        "client_id": client2_id,
        "name": "IT Systems Assessment",
        "description": "Comprehensive IT infrastructure review",
        "created_at": now,
        "updated_at": now,
    }
    
    project4_id = str(uuid.uuid4())
    store["projects"][project4_id] = {
        "id": project4_id,
        "client_id": client3_id,
        "name": "HIPAA Compliance Audit",
        "description": "Healthcare data compliance review",
        "created_at": now,
        "updated_at": now,
    }
    
    step1_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "project_id": project1_id,
        "name": "Document Collection",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    step2_id = str(uuid.uuid4())
    store["steps"][step2_id] = {
        "id": step2_id,
        "project_id": project1_id,
        "name": "Data Analysis",
        "display_order": 2,
        "created_at": now,
        "updated_at": now,
    }
    
    step3_id = str(uuid.uuid4())
    store["steps"][step3_id] = {
        "id": step3_id,
        "project_id": project1_id,
        "name": "Report Preparation",
        "display_order": 3,
        "created_at": now,
        "updated_at": now,
    }
    
    step4_id = str(uuid.uuid4())
    store["steps"][step4_id] = {
        "id": step4_id,
        "project_id": project2_id,
        "name": "Tax Document Review",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    step5_id = str(uuid.uuid4())
    store["steps"][step5_id] = {
        "id": step5_id,
        "project_id": project3_id,
        "name": "Infrastructure Assessment",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    step6_id = str(uuid.uuid4())
    store["steps"][step6_id] = {
        "id": step6_id,
        "project_id": project4_id,
        "name": "Policy Review",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    tasks_data = [
        (step1_id, "Review balance sheet documents", "REVIEW", user1_id),
        (step1_id, "Collect bank statements", "COMPLETED", user1_id),
        (step1_id, "Verify vendor invoices", "INPUT_REQUIRED", user1_id),
        (step2_id, "Analyze revenue trends", "REVIEW", user1_id),
        (step2_id, "Calculate depreciation", "MARK_AS_COMPLETED", user1_id),
        (step3_id, "Draft executive summary", "APPROVAL", user1_id),
        (step4_id, "Review W-2 forms", "REVIEW", user1_id),
        (step4_id, "Verify deductions", "INPUT_REQUIRED", user1_id),
        (step5_id, "Server inventory audit", "REVIEW", user1_id),
        (step5_id, "Network security scan", "COMPLETED", user1_id),
        (step6_id, "Review patient data policies", "APPROVAL", user1_id),
        (step6_id, "Audit access controls", "REVIEW", user1_id),
    ]
    
    for step_id, name, status, assigned_user_id in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "step_id": step_id,
            "assigned_user_id": assigned_user_id,
            "name": name,
            "status": status,
            "created_at": now - timedelta(days=5),
            "updated_at": now,
        }
    
    mp_items = [
        {
            "name": "Financial Audit Template",
            "category": "template",
            "description": "Comprehensive template for financial audits",
            "full_description": "A complete template including all standard audit procedures, checklists, and report formats.",
            "popularity_score": 150,
        },
        {
            "name": "Tax Calculation Accelerator",
            "category": "accelerator",
            "description": "Automated tax calculation workflows",
            "full_description": "Speed up tax calculations with pre-built formulas and validation rules.",
            "popularity_score": 120,
        },
        {
            "name": "Document Scanner Tool",
            "category": "tool",
            "description": "AI-powered document scanning and extraction",
            "full_description": "Extract data from scanned documents using advanced OCR technology.",
            "popularity_score": 200,
        },
        {
            "name": "ERP Integration",
            "category": "integration",
            "description": "Connect with major ERP systems",
            "full_description": "Seamlessly integrate with SAP, Oracle, and other ERP platforms.",
            "popularity_score": 180,
        },
    ]
    
    for item_data in mp_items:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **item_data,
            "icon_url": None,
            "documentation_url": None,
            "created_at": now,
        }
    
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": user1_id,
        "title": "Q4 Audit Questions",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "What documents do I need for the balance sheet review?",
        "timestamp": now - timedelta(hours=2),
    }
    
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "For the balance sheet review, you'll need: 1) General ledger reports, 2) Bank reconciliation statements, 3) Accounts receivable aging reports, 4) Fixed asset schedules.",
        "timestamp": now - timedelta(hours=1),
    }
    
    activity1_id = str(uuid.uuid4())
    store["activity_logs"][activity1_id] = {
        "id": activity1_id,
        "user_id": user1_id,
        "action": "status_changed",
        "entity_type": "task",
        "entity_id": list(store["tasks"].keys())[0],
        "entity_name": "Collect bank statements",
        "old_value": "REVIEW",
        "new_value": "COMPLETED",
        "timestamp": now - timedelta(hours=3),
    }
    
    activity2_id = str(uuid.uuid4())
    store["activity_logs"][activity2_id] = {
        "id": activity2_id,
        "user_id": user1_id,
        "action": "project_created",
        "entity_type": "project",
        "entity_id": project1_id,
        "entity_name": "Q4 Financial Audit",
        "old_value": None,
        "new_value": None,
        "timestamp": now - timedelta(days=2),
    }