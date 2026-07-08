import uuid
from datetime import datetime
from typing import Any, Optional, List
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    StepCreateRequest, StepUpdateRequest,
    TaskCreateRequest, TaskStatusUpdateRequest,
)

CURRENT_USER_ID = "550e8400-e29b-41d4-a716-446655440001"


def _now() -> datetime:
    return datetime.utcnow()


# User Services
def get_current_user(store: dict[str, Any]) -> dict:
    return store["users"].get(CURRENT_USER_ID)


def get_users(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u["name"].lower() or search_lower in u["email"].lower()]
    
    if role:
        items = [u for u in items if u["role"] == role]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Client Services
def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return _enrich_client(store, record)


def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c["name"].lower()]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_client(store, c) for c in paginated]
    
    return {
        "data": enriched,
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
        return _enrich_client(store, client)
    return None


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    projects = [p for p in store["projects"].values() if p["client_id"] == client["id"]]
    project_count = len(projects)
    task_count = 0
    for project in projects:
        steps = [s for s in store["steps"].values() if s["project_id"] == project["id"]]
        for step in steps:
            tasks = [t for t in store["tasks"].values() if t["step_id"] == step["id"]]
            task_count += len(tasks)
    return {**client, "project_count": project_count, "task_count": task_count}


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = _now()
    return _enrich_client(store, client)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    projects = [p for p in store["projects"].values() if p["client_id"] == client_id]
    for project in projects:
        delete_project(store, project["id"])
    
    del store["clients"][client_id]
    return True


# Project Services
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    is_favorite: bool = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p["name"].lower()]
    
    if client_id:
        items = [p for p in items if p["client_id"] == client_id]
    
    if status:
        items = [p for p in items if p["status"] == status]
    
    if is_favorite is not None:
        current_user = get_current_user(store)
        fav_project_ids = {
            f["project_id"] for f in store["project_favorites"].values()
            if f["user_id"] == current_user["id"]
        }
        if is_favorite:
            items = [p for p in items if p["id"] in fav_project_ids]
        else:
            items = [p for p in items if p["id"] not in fav_project_ids]
    
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda x: x.get("name", "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=reverse)
    elif sort_by == "updated_at":
        items.sort(key=lambda x: x.get("updated_at", datetime.min), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    enriched = _enrich_project(store, project)
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    steps.sort(key=lambda x: x.get("order", 0))
    
    steps_with_tasks = []
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t["step_id"] == step["id"]]
        enriched_tasks = [_enrich_task(store, t) for t in tasks]
        step_data = {
            **step,
            "task_count": len(tasks),
            "tasks": enriched_tasks,
        }
        steps_with_tasks.append(step_data)
    
    enriched["steps"] = steps_with_tasks
    return enriched


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project["client_id"])
    client_name = client["name"] if client else None
    
    steps = [s for s in store["steps"].values() if s["project_id"] == project["id"]]
    step_count = len(steps)
    
    task_count = 0
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t["step_id"] == step["id"]]
        task_count += len(tasks)
    
    current_user = get_current_user(store)
    is_favorite = any(
        f["project_id"] == project["id"] and f["user_id"] == current_user["id"]
        for f in store["project_favorites"].values()
    )
    
    return {
        **project,
        "client_name": client_name,
        "step_count": step_count,
        "task_count": task_count,
        "is_favorite": is_favorite,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    for step in steps:
        delete_step(store, step["id"])
    
    fav_ids = [f_id for f_id, f in store["project_favorites"].items() if f["project_id"] == project_id]
    for fav_id in fav_ids:
        del store["project_favorites"][fav_id]
    
    del store["projects"][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    current_user = get_current_user(store)
    existing_fav = None
    for fav_id, fav in store["project_favorites"].items():
        if fav["project_id"] == project_id and fav["user_id"] == current_user["id"]:
            existing_fav = fav_id
            break
    
    if existing_fav:
        del store["project_favorites"][existing_fav]
    else:
        fav_id = str(uuid.uuid4())
        store["project_favorites"][fav_id] = {
            "id": fav_id,
            "project_id": project_id,
            "user_id": current_user["id"],
            "created_at": _now(),
        }
    
    return _enrich_project(store, project)


# Step Services
def create_step(store: dict[str, Any], data: StepCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    existing_steps = [s for s in store["steps"].values() if s["project_id"] == data.project_id]
    order = data.order if data.order is not None else len(existing_steps)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "order": order,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return _enrich_step(store, record)


def get_steps(
    store: dict[str, Any],
    project_id: str = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["steps"].values())
    
    if project_id:
        items = [s for s in items if s["project_id"] == project_id]
    
    items.sort(key=lambda x: x.get("order", 0))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_step(store, s) for s in paginated]
    
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if step:
        return _enrich_step(store, step)
    return None


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    project = store["projects"].get(step["project_id"])
    project_name = project["name"] if project else None
    tasks = [t for t in store["tasks"].values() if t["step_id"] == step["id"]]
    return {**step, "project_name": project_name, "task_count": len(tasks)}


def update_step(store: dict[str, Any], step_id: str, data: StepUpdateRequest) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        step[field] = value
    step["updated_at"] = _now()
    return _enrich_step(store, step)


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    
    task_ids = [t_id for t_id, t in store["tasks"].items() if t["step_id"] == step_id]
    for task_id in task_ids:
        del store["tasks"][task_id]
    
    del store["steps"][step_id]
    return True


# Task Services
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    _create_activity(store, "task_assigned", f"Task '{data.name}' was created", "task", record_id, data.name)
    
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    step_id: str = None,
    assigned_user_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    if step_id:
        items = [t for t in items if t["step_id"] == step_id]
    
    if assigned_user_id:
        items = [t for t in items if t.get("assigned_user_id") == assigned_user_id]
    
    if status:
        items = [t for t in items if t["status"] == status]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if task:
        return _enrich_task(store, task)
    return None


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task["step_id"])
    step_name = step["name"] if step else None
    
    project = None
    project_id = None
    project_name = None
    client_id = None
    client_name = None
    
    if step:
        project = store["projects"].get(step["project_id"])
        if project:
            project_id = project["id"]
            project_name = project["name"]
            client = store["clients"].get(project["client_id"])
            if client:
                client_id = client["id"]
                client_name = client["name"]
    
    assigned_user_name = None
    if task.get("assigned_user_id"):
        user = store["users"].get(task["assigned_user_id"])
        if user:
            assigned_user_name = user["name"]
    
    return {
        **task,
        "step_name": step_name,
        "project_id": project_id,
        "project_name": project_name,
        "client_id": client_id,
        "client_name": client_name,
        "assigned_user_name": assigned_user_name,
    }


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdateRequest) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    old_status = task["status"]
    task["status"] = data.status
    task["updated_at"] = _now()
    
    if data.status == "completed":
        _create_activity(store, "task_completed", f"Task '{task['name']}' was completed", "task", task_id, task["name"])
    elif old_status != data.status:
        _create_activity(store, "status_changed", f"Task '{task['name']}' status changed to {data.status}", "task", task_id, task["name"])
    
    return _enrich_task(store, task)


# Activity Services
def _create_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: str,
    entity_id: str,
    entity_name: str,
) -> dict:
    current_user = get_current_user(store)
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": current_user["id"],
        "type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "timestamp": _now(),
    }
    store["activities"][record_id] = record
    return record


# Worklist Services
def get_worklist(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    step_id: str = None,
    task_name: str = None,
    status: list[str] = None,
    view: str = "hierarchy",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    current_user = get_current_user(store)
    
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == current_user["id"]]
    
    enriched_tasks = []
    for task in tasks:
        enriched = _enrich_task(store, task)
        enriched_tasks.append(enriched)
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if (t.get("client_name") and search_lower in t["client_name"].lower())
            or (t.get("project_name") and search_lower in t["project_name"].lower())
            or (t.get("step_name") and search_lower in t["step_name"].lower())
        ]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") == client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") == project_id]
    
    if step_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("step_id") == step_id]
    
    if task_name:
        task_name_lower = task_name.lower()
        enriched_tasks = [t for t in enriched_tasks if task_name_lower in t["name"].lower()]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t["status"] in status]
    
    total_tasks = len(enriched_tasks)
    
    client_map = {}
    for task in enriched_tasks:
        c_id = task.get("client_id")
        if not c_id:
            continue
        if c_id not in client_map:
            client_map[c_id] = {
                "client_id": c_id,
                "client_name": task.get("client_name", "Unknown"),
                "projects": {},
            }
        
        p_id = task.get("project_id")
        if p_id not in client_map[c_id]["projects"]:
            client_map[c_id]["projects"][p_id] = {
                "project_id": p_id,
                "project_name": task.get("project_name", "Unknown"),
                "steps": {},
            }
        
        s_id = task.get("step_id")
        if s_id not in client_map[c_id]["projects"][p_id]["steps"]:
            client_map[c_id]["projects"][p_id]["steps"][s_id] = {
                "step_id": s_id,
                "step_name": task.get("step_name", "Unknown"),
                "tasks": [],
            }
        
        client_map[c_id]["projects"][p_id]["steps"][s_id]["tasks"].append({
            "task_id": task["id"],
            "task_name": task["name"],
            "status": task["status"],
            "step_name": task.get("step_name", ""),
            "client_name": task.get("client_name"),
            "project_name": task.get("project_name"),
        })
    
    data = []
    for c_id, c_data in client_map.items():
        projects = []
        total_client_tasks = 0
        for p_id, p_data in c_data["projects"].items():
            steps = []
            total_project_tasks = 0
            for s_id, s_data in p_data["steps"].items():
                steps.append({
                    "step_id": s_data["step_id"],
                    "step_name": s_data["step_name"],
                    "tasks": s_data["tasks"],
                })
                total_project_tasks += len(s_data["tasks"])
            
            projects.append({
                "project_id": p_data["project_id"],
                "project_name": p_data["project_name"],
                "step_count": len(steps),
                "task_count": total_project_tasks,
                "steps": steps,
            })
            total_client_tasks += total_project_tasks
        
        data.append({
            "client_id": c_data["client_id"],
            "client_name": c_data["client_name"],
            "project_count": len(projects),
            "task_count": total_client_tasks,
            "projects": projects,
        })
    
    total_clients = len(data)
    start = (page - 1) * page_size
    paginated_data = data[start:start + page_size]
    
    return {
        "data": paginated_data,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        },
        "summary": {
            "total_tasks": total_tasks,
            "total_clients": total_clients,
        }
    }


def get_worklist_filters(store: dict[str, Any]) -> dict:
    current_user = get_current_user(store)
    
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == current_user["id"]]
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    client_counts = {}
    project_counts = {}
    step_counts = {}
    status_counts = {}
    
    for task in enriched_tasks:
        c_id = task.get("client_id")
        if c_id:
            if c_id not in client_counts:
                client_counts[c_id] = {"name": task.get("client_name", "Unknown"), "count": 0}
            client_counts[c_id]["count"] += 1
        
        p_id = task.get("project_id")
        if p_id:
            if p_id not in project_counts:
                project_counts[p_id] = {"name": task.get("project_name", "Unknown"), "count": 0}
            project_counts[p_id]["count"] += 1
        
        s_id = task.get("step_id")
        if s_id:
            if s_id not in step_counts:
                step_counts[s_id] = {"name": task.get("step_name", "Unknown"), "count": 0}
            step_counts[s_id]["count"] += 1
        
        status = task["status"]
        if status not in status_counts:
            status_counts[status] = 0
        status_counts[status] += 1
    
    return {
        "clients": [{"id": k, "name": v["name"], "count": v["count"]} for k, v in client_counts.items()],
        "projects": [{"id": k, "name": v["name"], "count": v["count"]} for k, v in project_counts.items()],
        "steps": [{"id": k, "name": v["name"], "count": v["count"]} for k, v in step_counts.items()],
        "statuses": [{"id": k, "name": k.replace("_", " ").title(), "count": v} for k, v in status_counts.items()],
    }


def export_worklist(
    store: dict[str, Any],
    client_id: str = None,
    project_id: str = None,
    status: str = None,
    export_format: str = "csv",
) -> Any:
    current_user = get_current_user(store)
    
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == current_user["id"]]
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") == client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") == project_id]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t["status"] == status]
    
    export_items = [
        {
            "task_name": t["name"],
            "status": t["status"],
            "step_name": t.get("step_name", ""),
            "project_name": t.get("project_name", ""),
            "client_name": t.get("client_name", ""),
        }
        for t in enriched_tasks
    ]
    
    if export_format == "json":
        return export_items
    
    lines = ["task_name,status,step_name,project_name,client_name"]
    for item in export_items:
        lines.append(f'"{item["task_name"]}","{item["status"]}","{item["step_name"]}","{item["project_name"]}","{item["client_name"]}"')
    
    return "\n".join(lines)


# Dashboard Services
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    current_user = get_current_user(store)
    
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == current_user["id"]]
    total_tasks = len(tasks)
    
    status_counts = {}
    for task in tasks:
        status = task["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
    
    tasks_by_status = [{"status": k, "count": v} for k, v in status_counts.items()]
    
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    client_counts = {}
    for task in enriched_tasks:
        c_id = task.get("client_id")
        if c_id:
            if c_id not in client_counts:
                client_counts[c_id] = {"client_name": task.get("client_name", "Unknown"), "count": 0}
            client_counts[c_id]["count"] += 1
    
    tasks_by_client = [
        {"client_id": k, "client_name": v["client_name"], "task_count": v["count"]}
        for k, v in client_counts.items()
    ]
    
    completed = status_counts.get("completed", 0)
    completion_rate = (completed / total_tasks * 100) if total_tasks > 0 else 0.0
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_client": tasks_by_client,
        "completion_rate": round(completion_rate, 2),
        "tasks_due_soon": 0,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    current_user = get_current_user(store)
    
    activities = [a for a in store["activities"].values() if a["user_id"] == current_user["id"]]
    activities.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return {"activities": activities[:limit]}


# Favorites Services
def get_favorites(
    store: dict[str, Any],
    page: int = 1,
    page_size: int = 10,
) -> dict:
    current_user = get_current_user(store)
    
    fav_project_ids = {
        f["project_id"] for f in store["project_favorites"].values()
        if f["user_id"] == current_user["id"]
    }
    
    projects = [p for p in store["projects"].values() if p["id"] in fav_project_ids]
    
    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


# Marketplace Services
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower() or search_lower in i["description"].lower()]
    
    if category:
        items = [i for i in items if i["category"] == category]
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda x: x.get("popularity_score", 0), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda x: x.get("name", "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    # Users
    users = [
        {
            "id": "550e8400-e29b-41d4-a716-446655440001",
            "name": "Matthew Hogger",
            "email": "matthew.hogger@company.com",
            "role": "solution_architect",
            "avatar_url": None,
            "created_at": now,
        },
        {
            "id": "550e8400-e29b-41d4-a716-446655440002",
            "name": "Sarah Johnson",
            "email": "sarah.johnson@company.com",
            "role": "project_manager",
            "avatar_url": None,
            "created_at": now,
        },
        {
            "id": "550e8400-e29b-41d4-a716-446655440003",
            "name": "James Wilson",
            "email": "james.wilson@company.com",
            "role": "developer",
            "avatar_url": None,
            "created_at": now,
        },
        {
            "id": "550e8400-e29b-41d4-a716-446655440004",
            "name": "Emily Chen",
            "email": "emily.chen@company.com",
            "role": "consultant",
            "avatar_url": None,
            "created_at": now,
        },
    ]
    for user in users:
        store["users"][user["id"]] = user
    
    # Clients
    clients = [
        {
            "id": "660e8400-e29b-41d4-a716-446655440001",
            "name": "Acme Corporation",
            "description": "Global manufacturing and technology conglomerate",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "660e8400-e29b-41d4-a716-446655440002",
            "name": "TechStart Inc",
            "description": "Innovative startup in the fintech space",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "660e8400-e29b-41d4-a716-446655440003",
            "name": "Global Retail Partners",
            "description": "International retail chain with digital transformation needs",
            "created_at": now,
            "updated_at": now,
        },
    ]
    for client in clients:
        store["clients"][client["id"]] = client
    
    # Projects
    projects = [
        {
            "id": "770e8400-e29b-41d4-a716-446655440001",
            "name": "ERP Migration",
            "description": "Migrate legacy ERP system to cloud-based solution",
            "client_id": "660e8400-e29b-41d4-a716-446655440001",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "770e8400-e29b-41d4-a716-446655440002",
            "name": "Payment Gateway Integration",
            "description": "Implement new payment processing system",
            "client_id": "660e8400-e29b-41d4-a716-446655440002",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "770e8400-e29b-41d4-a716-446655440003",
            "name": "E-commerce Platform Upgrade",
            "description": "Modernize online shopping experience",
            "client_id": "660e8400-e29b-41d4-a716-446655440003",
            "status": "active",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "770e8400-e29b-41d4-a716-446655440004",
            "name": "Data Analytics Dashboard",
            "description": "Build real-time analytics and reporting dashboard",
            "client_id": "660e8400-e29b-41d4-a716-446655440001",
            "status": "on_hold",
            "created_at": now,
            "updated_at": now,
        },
    ]
    for project in projects:
        store["projects"][project["id"]] = project
    
    # Project Favorites
    store["project_favorites"]["880e8400-e29b-41d4-a716-446655440001"] = {
        "id": "880e8400-e29b-41d4-a716-446655440001",
        "project_id": "770e8400-e29b-41d4-a716-446655440001",
        "user_id": "550e8400-e29b-41d4-a716-446655440001",
        "created_at": now,
    }
    
    # Steps
    steps = [
        {
            "id": "880e8400-e29b-41d4-a716-446655440011",
            "name": "Requirements Gathering",
            "description": "Collect and document all requirements",
            "project_id": "770e8400-e29b-41d4-a716-446655440001",
            "order": 0,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "880e8400-e29b-41d4-a716-446655440012",
            "name": "System Design",
            "description": "Create technical architecture and design documents",
            "project_id": "770e8400-e29b-41d4-a716-446655440001",
            "order": 1,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "880e8400-e29b-41d4-a716-446655440013",
            "name": "Implementation",
            "description": "Build and configure the solution",
            "project_id": "770e8400-e29b-41d4-a716-446655440001",
            "order": 2,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "880e8400-e29b-41d4-a716-446655440021",
            "name": "API Development",
            "description": "Develop payment gateway APIs",
            "project_id": "770e8400-e29b-41d4-a716-446655440002",
            "order": 0,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "880e8400-e29b-41d4-a716-446655440022",
            "name": "Security Review",
            "description": "Conduct security audit and penetration testing",
            "project_id": "770e8400-e29b-41d4-a716-446655440002",
            "order": 1,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "880e8400-e29b-41d4-a716-446655440031",
            "name": "Frontend Redesign",
            "description": "Redesign user interface and experience",
            "project_id": "770e8400-e29b-41d4-a716-446655440003",
            "order": 0,
            "created_at": now,
            "updated_at": now,
        },
    ]
    for step in steps:
        store["steps"][step["id"]] = step
    
    # Tasks (assigned to current user Matthew Hogger)
    tasks = [
        {
            "id": "990e8400-e29b-41d4-a716-446655440001",
            "name": "Review functional requirements document",
            "description": "Review and approve the functional requirements document",
            "step_id": "880e8400-e29b-41d4-a716-446655440011",
            "status": "review",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "990e8400-e29b-41d4-a716-446655440002",
            "name": "Stakeholder interview notes",
            "description": "Document key findings from stakeholder interviews",
            "step_id": "880e8400-e29b-41d4-a716-446655440011",
            "status": "input_required",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "990e8400-e29b-41d4-a716-446655440003",
            "name": "Approve architecture design",
            "description": "Review and sign off on system architecture",
            "step_id": "880e8400-e29b-41d4-a716-446655440012",
            "status": "approval",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "990e8400-e29b-41d4-a716-446655440004",
            "name": "Data migration strategy review",
            "description": "Review data migration approach and timeline",
            "step_id": "880e8400-e29b-41d4-a716-446655440013",
            "status": "review",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "990e8400-e29b-41d4-a716-446655440005",
            "name": "API specification review",
            "description": "Review payment API specifications",
            "step_id": "880e8400-e29b-41d4-a716-446655440021",
            "status": "review",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "990e8400-e29b-41d4-a716-446655440006",
            "name": "Security assessment approval",
            "description": "Approve security assessment findings and remediation plan",
            "step_id": "880e8400-e29b-41d4-a716-446655440022",
            "status": "approval",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "990e8400-e29b-41d4-a716-446655440007",
            "name": "UI mockups review",
            "description": "Review and provide feedback on UI mockups",
            "step_id": "880e8400-e29b-41d4-a716-446655440031",
            "status": "completed",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": "990e8400-e29b-41d4-a716-446655440008",
            "name": "Mobile responsive design input",
            "description": "Provide input on mobile responsive design requirements",
            "step_id": "880e8400-e29b-41d4-a716-446655440031",
            "status": "input_required",
            "assigned_user_id": "550e8400-e29b-41d4-a716-446655440001",
            "created_at": now,
            "updated_at": now,
        },
    ]
    for task in tasks:
        store["tasks"][task["id"]] = task
    
    # Activities
    activities = [
        {
            "id": "aa0e8400-e29b-41d4-a716-446655440001",
            "user_id": "550e8400-e29b-41d4-a716-446655440001",
            "type": "task_completed",
            "description": "Task 'UI mockups review' was completed",
            "entity_type": "task",
            "entity_id": "990e8400-e29b-41d4-a716-446655440007",
            "entity_name": "UI mockups review",
            "timestamp": now,
        },
        {
            "id": "aa0e8400-e29b-41d4-a716-446655440002",
            "user_id": "550e8400-e29b-41d4-a716-446655440001",
            "type": "project_created",
            "description": "Project 'ERP Migration' was created",
            "entity_type": "project",
            "entity_id": "770e8400-e29b-41d4-a716-446655440001",
            "entity_name": "ERP Migration",
            "timestamp": now,
        },
    ]
    for activity in activities:
        store["activities"][activity["id"]] = activity
    
    # Marketplace Items
    marketplace_items = [
        {
            "id": "bb0e8400-e29b-41d4-a716-446655440001",
            "name": "SAP S/4HANA Migration Template",
            "category": "template",
            "description": "Comprehensive project template for SAP S/4HANA migrations",
            "long_description": "This template includes all phases of SAP S/4HANA migration projects including assessment, design, build, test, and go-live phases with predefined tasks and milestones.",
            "icon_url": None,
            "popularity_score": 245,
            "tags": ["SAP", "ERP", "Migration", "S/4HANA"],
            "created_at": now,
        },
        {
            "id": "bb0e8400-e29b-41d4-a716-446655440002",
            "name": "DevOps Pipeline Accelerator",
            "category": "accelerator",
            "description": "Pre-configured CI/CD pipeline setup for enterprise deployments",
            "long_description": "Accelerate your DevOps journey with pre-built pipeline configurations for Jenkins, GitLab CI, and Azure DevOps.",
            "icon_url": None,
            "popularity_score": 189,
            "tags": ["DevOps", "CI/CD", "Automation"],
            "created_at": now,
        },
        {
            "id": "bb0e8400-e29b-41d4-a716-446655440003",
            "name": "Data Quality Assessment Component",
            "category": "component",
            "description": "Reusable data quality rules and validation framework",
            "long_description": "A comprehensive set of data quality rules, validation scripts, and reporting dashboards for assessing data quality before migration projects.",
            "icon_url": None,
            "popularity_score": 156,
            "tags": ["Data Quality", "Assessment", "Migration"],
            "created_at": now,
        },
        {
            "id": "bb0e8400-e29b-41d4-a716-446655440004",
            "name": "Salesforce Integration Kit",
            "category": "integration",
            "description": "Pre-built connectors and APIs for Salesforce integration",
            "long_description": "Complete integration kit with REST APIs, authentication handlers, and data mapping templates for Salesforce CRM integrations.",
            "icon_url": None,
            "popularity_score": 203,
            "tags": ["Salesforce", "CRM", "Integration", "API"],
            "created_at": now,
        },
        {
            "id": "bb0e8400-e29b-41d4-a716-446655440005",
            "name": "Agile Project Management Template",
            "category": "template",
            "description": "Sprint-based project template with agile ceremonies",
            "long_description": "Project template designed for agile methodologies including sprint planning, daily standups, retrospectives, and backlog management.",
            "icon_url": None,
            "popularity_score": 312,
            "tags": ["Agile", "Scrum", "Project Management"],
            "created_at": now,
        },
    ]
    for item in marketplace_items:
        store["marketplace_items"][item["id"]] = item