import uuid
import csv
import io
from datetime import datetime, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    UserPreferencesUpdateRequest, FavoriteCreateRequest, ChatCreateRequest
)


def _now() -> datetime:
    return datetime.utcnow()


def _get_task_hierarchy(store: dict[str, Any], task: dict) -> dict:
    """Get full hierarchy for a task (step, project, client)."""
    step = store["steps"].get(task.get("step_id", ""), {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    user = store["users"].get(task.get("assigned_user_id", ""), {})
    return {
        "step": step,
        "project": project,
        "client": client,
        "user": user,
    }


def _count_project_steps(store: dict[str, Any], project_id: str) -> int:
    return len([s for s in store["steps"].values() if s.get("project_id") == project_id])


def _count_project_tasks(store: dict[str, Any], project_id: str) -> int:
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    return len([t for t in store["tasks"].values() if t.get("step_id") in step_ids])


def _count_client_projects(store: dict[str, Any], client_id: str) -> int:
    return len([p for p in store["projects"].values() if p.get("client_id") == client_id])


def _count_client_tasks(store: dict[str, Any], client_id: str) -> int:
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") in project_ids]
    return len([t for t in store["tasks"].values() if t.get("step_id") in step_ids])


def _get_flat_tasks(store: dict[str, Any], user_id: str) -> List[dict]:
    """Get all tasks with denormalized hierarchy info."""
    tasks = list(store["tasks"].values())
    flat_rows = []
    
    for task in tasks:
        hierarchy = _get_task_hierarchy(store, task)
        step = hierarchy["step"]
        project = hierarchy["project"]
        client = hierarchy["client"]
        
        if not client:
            continue
            
        flat_rows.append({
            "id": task["id"],
            "client_id": client.get("id", ""),
            "client_name": client.get("name", ""),
            "project_id": project.get("id", ""),
            "project_name": project.get("name", ""),
            "step_id": step.get("id", ""),
            "step_name": step.get("name", ""),
            "task_name": task.get("name", ""),
            "status": task.get("status", "REVIEW"),
            "created_at": task.get("created_at"),
            "updated_at": task.get("updated_at"),
        })
    
    return flat_rows


def _filter_flat_tasks(
    items: List[dict],
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    step_id: Optional[str] = None,
    statuses: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
) -> List[dict]:
    """Apply filters to flat task list."""
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_name", "").lower()
        )]
    
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    if step_id:
        items = [i for i in items if i.get("step_id") == step_id]
    
    if statuses:
        items = [i for i in items if i.get("status") in statuses]
    
    return items


def _sort_items(items: List[dict], sort_by: str, order: str) -> List[dict]:
    """Sort items by specified field."""
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val).lower()
    
    items.sort(key=get_sort_key, reverse=reverse)
    return items


def _paginate(items: List[dict], page: int, page_size: int) -> tuple[List[dict], dict]:
    """Paginate items and return pagination meta."""
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return paginated, {
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Worklist Operations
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
    flat_tasks = _get_flat_tasks(store, user_id)
    flat_tasks = _filter_flat_tasks(flat_tasks, search, client_ids, project_ids, step_id, statuses, task_types)
    
    # Build hierarchy
    client_map: dict[str, dict] = {}
    
    for task in flat_tasks:
        client_id = task["client_id"]
        project_id = task["project_id"]
        step_id_val = task["step_id"]
        
        if client_id not in client_map:
            client_map[client_id] = {
                "id": client_id,
                "name": task["client_name"],
                "projects": {},
            }
        
        client_data = client_map[client_id]
        if project_id not in client_data["projects"]:
            client_data["projects"][project_id] = {
                "id": project_id,
                "name": task["project_name"],
                "steps": {},
            }
        
        project_data = client_data["projects"][project_id]
        if step_id_val not in project_data["steps"]:
            project_data["steps"][step_id_val] = {
                "id": step_id_val,
                "name": task["step_name"],
                "tasks": [],
            }
        
        project_data["steps"][step_id_val]["tasks"].append({
            "id": task["id"],
            "name": task["task_name"],
            "status": task["status"],
        })
    
    # Convert to list format
    clients_list = []
    for client_id, client_data in client_map.items():
        projects_list = []
        for project_id, project_data in client_data["projects"].items():
            steps_list = list(project_data["steps"].values())
            task_count = sum(len(s["tasks"]) for s in steps_list)
            projects_list.append({
                "id": project_id,
                "name": project_data["name"],
                "step_count": len(steps_list),
                "task_count": task_count,
                "steps": steps_list,
            })
        
        total_tasks = sum(p["task_count"] for p in projects_list)
        clients_list.append({
            "id": client_id,
            "name": client_data["name"],
            "project_count": len(projects_list),
            "task_count": total_tasks,
            "projects": projects_list,
        })
    
    # Sort clients
    clients_list = _sort_items(clients_list, "name" if sort_by == "client_name" else sort_by, order)
    
    # Paginate at client level
    paginated_clients, pagination = _paginate(clients_list, page, page_size)
    
    total_tasks = sum(c["task_count"] for c in clients_list)
    
    return {
        "clients": paginated_clients,
        "summary": {
            "total_tasks": total_tasks,
            "total_clients": len(clients_list),
        },
        "pagination": pagination,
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
    flat_tasks = _get_flat_tasks(store, user_id)
    flat_tasks = _filter_flat_tasks(flat_tasks, search, client_ids, project_ids, step_id, statuses, task_types)
    flat_tasks = _sort_items(flat_tasks, sort_by, order)
    
    total_tasks = len(flat_tasks)
    unique_clients = len(set(t["client_id"] for t in flat_tasks))
    
    paginated, pagination = _paginate(flat_tasks, page, page_size)
    
    return {
        "items": paginated,
        "summary": {
            "total_tasks": total_tasks,
            "total_clients": unique_clients,
        },
        "pagination": pagination,
    }


def export_worklist(
    store: dict[str, Any],
    user_id: str,
    export_format: str = "csv",
    client_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None,
) -> Any:
    """Export worklist as CSV or JSON."""
    flat_tasks = _get_flat_tasks(store, user_id)
    flat_tasks = _filter_flat_tasks(flat_tasks, client_ids=client_ids, statuses=statuses)
    
    if export_format == "json":
        return flat_tasks
    
    # CSV export
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "client_name", "project_name", "step_name", "task_name", "status", "created_at"])
    
    for task in flat_tasks:
        created = task.get("created_at")
        created_str = created.isoformat() if created else ""
        writer.writerow([
            task["id"],
            task["client_name"],
            task["project_name"],
            task["step_name"],
            task["task_name"],
            task["status"],
            created_str,
        ])
    
    return output.getvalue()


def get_filter_options(store: dict[str, Any], user_id: str) -> dict:
    """Get all available filter options."""
    clients = [{"id": c["id"], "name": c["name"]} for c in store["clients"].values()]
    projects = [{"id": p["id"], "name": p["name"], "client_id": p["client_id"]} for p in store["projects"].values()]
    steps = [{"id": s["id"], "name": s["name"], "project_id": s["project_id"]} for s in store["steps"].values()]
    
    task_types = list(set(t.get("task_type", "General") for t in store["tasks"].values() if t.get("task_type")))
    if not task_types:
        task_types = ["General"]
    
    statuses = ["REVIEW", "MARK_AS_COMPLETED", "APPROVAL", "COMPLETED", "INPUT_REQUIRED"]
    
    return {
        "clients": clients,
        "projects": projects,
        "steps": steps,
        "task_types": task_types,
        "statuses": statuses,
    }


# Task Operations
def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get task details with full hierarchy."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    hierarchy = _get_task_hierarchy(store, task)
    
    return {
        "id": task["id"],
        "name": task["name"],
        "status": task["status"],
        "step": {"id": hierarchy["step"].get("id", ""), "name": hierarchy["step"].get("name", "")},
        "project": {"id": hierarchy["project"].get("id", ""), "name": hierarchy["project"].get("name", "")},
        "client": {"id": hierarchy["client"].get("id", ""), "name": hierarchy["client"].get("name", "")},
        "assigned_user": {
            "id": hierarchy["user"].get("id", ""),
            "name": hierarchy["user"].get("name", ""),
            "role": hierarchy["user"].get("role", ""),
        },
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at"),
    }


def update_task_status(store: dict[str, Any], task_id: str, status: str, user_id: str) -> Optional[dict]:
    """Update task status."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    old_status = task.get("status")
    task["status"] = status
    task["updated_at"] = _now()
    
    # Log activity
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
        "timestamp": _now(),
    }
    
    return task


# Client Operations
def get_clients(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Get list of clients."""
    clients = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]
    
    # Add counts
    clients_with_counts = []
    for client in clients:
        clients_with_counts.append({
            "id": client["id"],
            "name": client["name"],
            "project_count": _count_client_projects(store, client["id"]),
            "task_count": _count_client_tasks(store, client["id"]),
        })
    
    paginated, pagination = _paginate(clients_with_counts, page, page_size)
    
    return {
        "items": paginated,
        "pagination": pagination,
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    """Get client details."""
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    projects = [p for p in store["projects"].values() if p.get("client_id") == client_id]
    
    projects_summary = []
    for project in projects:
        projects_summary.append({
            "id": project["id"],
            "name": project["name"],
            "client_id": client_id,
            "client_name": client["name"],
            "step_count": _count_project_steps(store, project["id"]),
            "task_count": _count_project_tasks(store, project["id"]),
        })
    
    return {
        "id": client["id"],
        "name": client["name"],
        "project_count": len(projects),
        "task_count": _count_client_tasks(store, client_id),
        "projects": projects_summary,
        "created_at": client.get("created_at"),
    }


# Project Operations
def get_projects(
    store: dict[str, Any],
    client_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    """Get list of projects."""
    projects = list(store["projects"].values())
    
    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]
    
    projects_summary = []
    for project in projects:
        client = store["clients"].get(project.get("client_id", ""), {})
        projects_summary.append({
            "id": project["id"],
            "name": project["name"],
            "client_id": project.get("client_id", ""),
            "client_name": client.get("name", ""),
            "step_count": _count_project_steps(store, project["id"]),
            "task_count": _count_project_tasks(store, project["id"]),
        })
    
    paginated, pagination = _paginate(projects_summary, page, page_size)
    
    return {
        "items": paginated,
        "pagination": pagination,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get project details with steps and tasks."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id", ""), {})
    
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps_with_tasks = []
    
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
        task_summaries = [{"id": t["id"], "name": t["name"], "status": t["status"]} for t in tasks]
        steps_with_tasks.append({
            "id": step["id"],
            "name": step["name"],
            "tasks": task_summaries,
        })
    
    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "client": {"id": client.get("id", ""), "name": client.get("name", "")},
        "steps": steps_with_tasks,
        "step_count": len(steps_with_tasks),
        "task_count": sum(len(s["tasks"]) for s in steps_with_tasks),
        "created_at": project.get("created_at"),
        "updated_at": project.get("updated_at"),
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest, user_id: str) -> dict:
    """Create a new project."""
    project_id = str(uuid.uuid4())
    now = _now()
    
    project = {
        "id": project_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    
    # Log activity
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


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    """Update a project."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    
    return {
        **project,
        "step_count": _count_project_steps(store, project_id),
        "task_count": _count_project_tasks(store, project_id),
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and cascade to steps/tasks."""
    if project_id not in store["projects"]:
        return False
    
    # Delete associated steps and tasks
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    
    for step_id in step_ids:
        task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in task_ids:
            del store["tasks"][task_id]
        del store["steps"][step_id]
    
    del store["projects"][project_id]
    return True


# Step Operations
def get_steps(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    search: Optional[str] = None,
) -> dict:
    """Get list of steps."""
    steps = list(store["steps"].values())
    
    if project_id:
        steps = [s for s in steps if s.get("project_id") == project_id]
    
    if search:
        search_lower = search.lower()
        steps = [s for s in steps if search_lower in s.get("name", "").lower()]
    
    items = [{"id": s["id"], "name": s["name"], "project_id": s.get("project_id", "")} for s in steps]
    
    return {"items": items}


# User Operations
def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get user profile."""
    return store["users"].get(user_id)


def get_user_preferences(store: dict[str, Any], user_id: str) -> dict:
    """Get user preferences, creating defaults if not exists."""
    for pref in store["user_preferences"].values():
        if pref.get("user_id") == user_id:
            return {
                "default_page_size": pref.get("default_page_size", 10),
                "default_worklist_view": pref.get("default_worklist_view", "hierarchical"),
                "collapsed_clients": pref.get("collapsed_clients", []),
            }
    
    # Create default preferences
    pref_id = str(uuid.uuid4())
    pref = {
        "id": pref_id,
        "user_id": user_id,
        "default_page_size": 10,
        "default_worklist_view": "hierarchical",
        "collapsed_clients": [],
        "created_at": _now(),
        "updated_at": _now(),
    }
    store["user_preferences"][pref_id] = pref
    
    return {
        "default_page_size": 10,
        "default_worklist_view": "hierarchical",
        "collapsed_clients": [],
    }


def update_user_preferences(store: dict[str, Any], user_id: str, data: UserPreferencesUpdateRequest) -> dict:
    """Update user preferences."""
    existing_pref = None
    for pref in store["user_preferences"].values():
        if pref.get("user_id") == user_id:
            existing_pref = pref
            break
    
    if not existing_pref:
        get_user_preferences(store, user_id)
        for pref in store["user_preferences"].values():
            if pref.get("user_id") == user_id:
                existing_pref = pref
                break
    
    for field, value in data.model_dump(exclude_unset=True).items():
        existing_pref[field] = value
    existing_pref["updated_at"] = _now()
    
    return {
        "default_page_size": existing_pref.get("default_page_size", 10),
        "default_worklist_view": existing_pref.get("default_worklist_view", "hierarchical"),
        "collapsed_clients": existing_pref.get("collapsed_clients", []),
    }


# Favorites Operations
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    fav_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get user's favorites."""
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if fav_type:
        favorites = [f for f in favorites if f.get("type") == fav_type]
    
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
    
    paginated, pagination = _paginate(items, page, page_size)
    
    return {
        "items": paginated,
        "pagination": pagination,
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> dict:
    """Add a new favorite."""
    fav_id = str(uuid.uuid4())
    now = _now()
    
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
    if not fav or fav.get("user_id") != user_id:
        return False
    
    del store["favorites"][favorite_id]
    return True


# Dashboard Operations
def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    """Get dashboard summary statistics."""
    tasks = list(store["tasks"].values())
    
    counts_by_status = {
        "REVIEW": 0,
        "MARK_AS_COMPLETED": 0,
        "APPROVAL": 0,
        "COMPLETED": 0,
        "INPUT_REQUIRED": 0,
    }
    
    for task in tasks:
        status = task.get("status", "REVIEW")
        if status in counts_by_status:
            counts_by_status[status] += 1
    
    # Count tasks completed this week
    now = _now()
    week_ago = now - timedelta(days=7)
    completed_this_week = sum(
        1 for t in tasks
        if t.get("status") == "COMPLETED" and t.get("updated_at") and t["updated_at"] >= week_ago
    )
    
    return {
        "task_counts_by_status": counts_by_status,
        "total_tasks": len(tasks),
        "total_clients": len(store["clients"]),
        "total_projects": len(store["projects"]),
        "tasks_completed_this_week": completed_this_week,
        "tasks_due_today": 0,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    """Get recent activity."""
    activities = list(store["activity_logs"].values())
    activities.sort(key=lambda a: a.get("timestamp", _now()), reverse=True)
    
    return {
        "activities": activities[:limit],
    }


# Marketplace Operations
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
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort
    sort_field = "popularity_score" if sort_by == "popularity" else sort_by
    items = _sort_items(items, sort_field, order)
    
    paginated, pagination = _paginate(items, page, page_size)
    
    return {
        "items": paginated,
        "pagination": pagination,
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get marketplace item details."""
    return store["marketplace_items"].get(item_id)


# Chat Operations
def get_chats(
    store: dict[str, Any],
    user_id: str,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get user's chats."""
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id and c.get("is_archived", False) == archived]
    
    # Sort by last message or created_at
    chats.sort(key=lambda c: c.get("last_message_at") or c.get("created_at", _now()), reverse=True)
    
    paginated, pagination = _paginate(chats, page, page_size)
    
    return {
        "items": paginated,
        "pagination": pagination,
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    """Get chat details with messages."""
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("timestamp", _now()))
    
    return {
        "id": chat["id"],
        "title": chat.get("title", "New Chat"),
        "is_archived": chat.get("is_archived", False),
        "project_id": chat.get("project_id"),
        "messages": messages,
        "created_at": chat.get("created_at"),
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    """Create a new chat."""
    chat_id = str(uuid.uuid4())
    now = _now()
    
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


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    """Delete a chat and its messages."""
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    # Delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in message_ids:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str, is_archived: bool) -> Optional[dict]:
    """Archive or unarchive a chat."""
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat["is_archived"] = is_archived
    chat["updated_at"] = _now()
    
    return chat


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    # Create users
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@example.com",
        "role": "Senior Analyst",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    user_id_2 = "00000000-0000-0000-0000-000000000002"
    store["users"][user_id_2] = {
        "id": user_id_2,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@example.com",
        "role": "Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create clients
    client_ids = []
    client_data = [
        {"name": "Acme Corporation"},
        {"name": "Global Industries"},
        {"name": "Tech Innovations Inc"},
        {"name": "Financial Partners LLC"},
    ]
    
    for cd in client_data:
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            "name": cd["name"],
            "created_at": now,
            "updated_at": now,
        }
    
    # Create projects
    project_ids = []
    project_data = [
        {"name": "Q4 Audit 2024", "client_idx": 0, "description": "Annual audit for Q4 2024"},
        {"name": "Tax Compliance Review", "client_idx": 0, "description": "Tax compliance assessment"},
        {"name": "Financial Statement Analysis", "client_idx": 1, "description": "Quarterly financial analysis"},
        {"name": "Risk Assessment", "client_idx": 2, "description": "Enterprise risk assessment"},
        {"name": "Regulatory Filing", "client_idx": 3, "description": "SEC quarterly filing"},
    ]
    
    for pd in project_data:
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            "name": pd["name"],
            "client_id": client_ids[pd["client_idx"]],
            "description": pd["description"],
            "created_at": now,
            "updated_at": now,
        }
    
    # Create steps
    step_ids = []
    step_data = [
        {"name": "Document Collection", "project_idx": 0},
        {"name": "Initial Review", "project_idx": 0},
        {"name": "Detailed Testing", "project_idx": 0},
        {"name": "Tax Form Preparation", "project_idx": 1},
        {"name": "Compliance Check", "project_idx": 1},
        {"name": "Data Analysis", "project_idx": 2},
        {"name": "Report Generation", "project_idx": 2},
        {"name": "Risk Identification", "project_idx": 3},
        {"name": "Mitigation Planning", "project_idx": 3},
        {"name": "Filing Preparation", "project_idx": 4},
    ]
    
    for sd in step_data:
        sid = str(uuid.uuid4())
        step_ids.append(sid)
        store["steps"][sid] = {
            "id": sid,
            "name": sd["name"],
            "project_id": project_ids[sd["project_idx"]],
            "display_order": len([s for s in step_ids if store["steps"].get(s, {}).get("project_id") == project_ids[sd["project_idx"]]]),
            "created_at": now,
            "updated_at": now,
        }
    
    # Create tasks
    task_data = [
        {"name": "Collect bank statements", "step_idx": 0, "status": "REVIEW"},
        {"name": "Gather invoices", "step_idx": 0, "status": "COMPLETED"},
        {"name": "Review balance sheet", "step_idx": 1, "status": "APPROVAL"},
        {"name": "Verify inventory counts", "step_idx": 2, "status": "INPUT_REQUIRED"},
        {"name": "Test revenue recognition", "step_idx": 2, "status": "REVIEW"},
        {"name": "Prepare Form 1040", "step_idx": 3, "status": "MARK_AS_COMPLETED"},
        {"name": "Schedule K-1 review", "step_idx": 3, "status": "REVIEW"},
        {"name": "Compliance checklist", "step_idx": 4, "status": "COMPLETED"},
        {"name": "Analyze revenue trends", "step_idx": 5, "status": "REVIEW"},
        {"name": "Calculate ratios", "step_idx": 5, "status": "APPROVAL"},
        {"name": "Draft quarterly report", "step_idx": 6, "status": "INPUT_REQUIRED"},
        {"name": "Identify key risks", "step_idx": 7, "status": "REVIEW"},
        {"name": "Risk scoring matrix", "step_idx": 7, "status": "MARK_AS_COMPLETED"},
        {"name": "Develop action plans", "step_idx": 8, "status": "REVIEW"},
        {"name": "Prepare 10-Q draft", "step_idx": 9, "status": "APPROVAL"},
    ]
    
    for td in task_data:
        tid = str(uuid.uuid4())
        store["tasks"][tid] = {
            "id": tid,
            "name": td["name"],
            "step_id": step_ids[td["step_idx"]],
            "assigned_user_id": user_id,
            "status": td["status"],
            "task_type": "General",
            "created_at": now - timedelta(days=5),
            "updated_at": now,
        }
    
    # Create marketplace items
    marketplace_data = [
        {
            "name": "Audit Workflow Template",
            "category": "template",
            "description": "Pre-configured workflow for standard audit engagements",
            "full_description": "Complete audit workflow template with all standard phases and tasks pre-defined.",
            "popularity_score": 150,
        },
        {
            "name": "Tax Calculator",
            "category": "tool",
            "description": "Automated tax calculation tool with support for multiple jurisdictions",
            "full_description": "Advanced tax calculation tool supporting federal, state, and international tax calculations.",
            "popularity_score": 200,
        },
        {
            "name": "Risk Assessment Accelerator",
            "category": "accelerator",
            "description": "Speed up risk assessments with pre-built frameworks",
            "full_description": "Comprehensive risk assessment framework with industry-specific templates.",
            "popularity_score": 175,
        },
        {
            "name": "ERP Integration",
            "category": "integration",
            "description": "Connect with major ERP systems for data import",
            "full_description": "Seamless integration with SAP, Oracle, and other major ERP systems.",
            "popularity_score": 120,
        },
    ]
    
    for md in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            "name": md["name"],
            "category": md["category"],
            "description": md["description"],
            "full_description": md["full_description"],
            "icon_url": None,
            "documentation_url": None,
            "popularity_score": md["popularity_score"],
            "created_at": now,
        }
    
    # Create sample activity log
    activity_id = str(uuid.uuid4())
    store["activity_logs"][activity_id] = {
        "id": activity_id,
        "user_id": user_id,
        "action": "status_changed",
        "entity_type": "task",
        "entity_id": list(store["tasks"].keys())[0],
        "entity_name": "Collect bank statements",
        "old_value": "INPUT_REQUIRED",
        "new_value": "REVIEW",
        "timestamp": now - timedelta(hours=2),
    }
    
    activity_id_2 = str(uuid.uuid4())
    store["activity_logs"][activity_id_2] = {
        "id": activity_id_2,
        "user_id": user_id,
        "action": "project_created",
        "entity_type": "project",
        "entity_id": project_ids[0],
        "entity_name": "Q4 Audit 2024",
        "old_value": None,
        "new_value": None,
        "timestamp": now - timedelta(days=1),
    }