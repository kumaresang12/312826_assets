import uuid
from datetime import datetime
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    StepCreateRequest, StepUpdateRequest,
    TaskCreateRequest, TaskUpdateRequest,
    ChatCreateRequest
)


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _compute_step_display_name(step: dict) -> str:
    if step.get("phase_name"):
        return f"{step['phase_name']} / {step['name']}"
    return step["name"]


def _get_project_counts(store: dict[str, Any], project_id: str) -> tuple[int, int]:
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    step_count = len(steps)
    step_ids = [s["id"] for s in steps]
    task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)
    return step_count, task_count


def _get_client_counts(store: dict[str, Any], client_id: str) -> tuple[int, int]:
    projects = [p for p in store["projects"].values() if p.get("client_id") == client_id]
    project_count = len(projects)
    task_count = 0
    for project in projects:
        _, tc = _get_project_counts(store, project["id"])
        task_count += tc
    return project_count, task_count


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count, task_count = _get_client_counts(store, client["id"])
    return {**client, "project_count": project_count, "task_count": task_count}


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id", ""))
    client_name = client["name"] if client else ""
    step_count, task_count = _get_project_counts(store, project["id"])
    return {
        **project,
        "client_name": client_name,
        "step_count": step_count,
        "task_count": task_count,
    }


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    project = store["projects"].get(step.get("project_id", ""))
    project_name = project["name"] if project else ""
    display_name = _compute_step_display_name(step)
    task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return {
        **step,
        "project_name": project_name,
        "display_name": display_name,
        "task_count": task_count,
    }


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id", ""))
    step_name = step["name"] if step else ""
    step_display_name = _compute_step_display_name(step) if step else ""
    
    project_id = ""
    project_name = ""
    client_id = ""
    client_name = ""
    
    if step:
        project = store["projects"].get(step.get("project_id", ""))
        if project:
            project_id = project["id"]
            project_name = project["name"]
            client = store["clients"].get(project.get("client_id", ""))
            if client:
                client_id = client["id"]
                client_name = client["name"]
    
    assigned_user_name = None
    if task.get("assigned_user_id"):
        user = store["users"].get(task["assigned_user_id"])
        if user:
            assigned_user_name = user["full_name"]
    
    return {
        **task,
        "step_name": step_name,
        "step_display_name": step_display_name,
        "project_id": project_id,
        "project_name": project_name,
        "client_id": client_id,
        "client_name": client_name,
        "assigned_user_name": assigned_user_name,
    }


# User Functions
def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    users = list(store["users"].values())
    return users[0] if users else None


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Client Functions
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
    page_size: int = 10
) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        return _enrich_client(store, client)
    return None


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects, steps, tasks
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for project_id in project_ids:
        delete_project(store, project_id)
    
    del store["clients"][client_id]
    return True


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_favorite": False,
        "last_accessed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_type: str = None,
    is_favorite: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if project_type:
        items = [i for i in items if i.get("project_type") == project_type]
    
    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]
    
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


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        return _enrich_project(store, project)
    return None


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    # Update last accessed
    project["last_accessed_at"] = _now()
    
    enriched = _enrich_project(store, project)
    
    # Get steps for this project
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("order_index", 0))
    enriched_steps = [_enrich_step(store, s) for s in steps]
    
    return {**enriched, "steps": enriched_steps}


def get_recent_projects(store: dict[str, Any], limit: int = 5) -> dict:
    items = list(store["projects"].values())
    items = [i for i in items if i.get("last_accessed_at")]
    items.sort(key=lambda i: i.get("last_accessed_at") or "", reverse=True)
    items = items[:limit]
    enriched = [_enrich_project(store, p) for p in items]
    return {"items": enriched}


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def toggle_project_favorite(store: dict[str, Any], project_id: str, is_favorite: bool) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["is_favorite"] = is_favorite
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps and tasks
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in step_ids:
        delete_step(store, step_id)
    
    del store["projects"][project_id]
    return True


# Step Functions
def create_step(store: dict[str, Any], data: StepCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return _enrich_step(store, record)


def get_steps(
    store: dict[str, Any],
    project_id: str = None,
    search: str = None,
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = list(store["steps"].values())
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in (i.get("phase_name") or "").lower()
        )]
    
    items.sort(key=lambda i: i.get("order_index", 0))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_step(store, s) for s in paginated]
    
    return {
        "items": enriched,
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


def update_step(store: dict[str, Any], step_id: str, data: StepUpdateRequest) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_step(store, record)


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    
    # Cascade delete tasks
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
    for task_id in task_ids:
        delete_task(store, task_id)
    
    del store["steps"][step_id]
    return True


# Task Functions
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
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: List[str] = None,
    project_id: List[str] = None,
    status: List[str] = None,
    assigned_user_id: str = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = list(store["tasks"].values())
    enriched_items = [_enrich_task(store, t) for t in items]
    
    if search:
        search_lower = search.lower()
        enriched_items = [t for t in enriched_items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("name", "").lower()
        )]
    
    if client_id:
        enriched_items = [t for t in enriched_items if t.get("client_id") in client_id]
    
    if project_id:
        enriched_items = [t for t in enriched_items if t.get("project_id") in project_id]
    
    if status:
        enriched_items = [t for t in enriched_items if t.get("status") in status]
    
    if assigned_user_id:
        enriched_items = [t for t in enriched_items if t.get("assigned_user_id") == assigned_user_id]
    
    # Sorting
    sort_key = sort_by
    if sort_by == "client":
        sort_key = "client_name"
    elif sort_by == "project":
        sort_key = "project_name"
    elif sort_by == "step":
        sort_key = "step_name"
    elif sort_by == "task":
        sort_key = "name"
    
    reverse = (order == "desc")
    enriched_items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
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


def get_task_detail(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    enriched = _enrich_task(store, task)
    
    # Get full nested objects
    step = None
    project = None
    client = None
    assigned_user = None
    
    if task.get("step_id"):
        step_data = store["steps"].get(task["step_id"])
        if step_data:
            step = _enrich_step(store, step_data)
            if step_data.get("project_id"):
                project_data = store["projects"].get(step_data["project_id"])
                if project_data:
                    project = _enrich_project(store, project_data)
                    if project_data.get("client_id"):
                        client_data = store["clients"].get(project_data["client_id"])
                        if client_data:
                            client = _enrich_client(store, client_data)
    
    if task.get("assigned_user_id"):
        assigned_user = store["users"].get(task["assigned_user_id"])
    
    return {
        "id": task["id"],
        "name": task["name"],
        "description": task.get("description"),
        "status": task["status"],
        "step": step,
        "project": project,
        "client": client,
        "assigned_user": assigned_user,
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_task(store, record)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    record["status"] = status
    record["updated_at"] = _now()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


# Worklist Functions
def get_worklist(
    store: dict[str, Any],
    search: str = None,
    client_id: List[str] = None,
    project_id: List[str] = None,
    status: List[str] = None,
    clients_per_page: int = 10,
    page: int = 1
) -> dict:
    # Get all tasks and enrich them
    all_tasks = [_enrich_task(store, t) for t in store["tasks"].values()]
    
    # Apply filters
    if search:
        search_lower = search.lower()
        all_tasks = [t for t in all_tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower()
        )]
    
    if client_id:
        all_tasks = [t for t in all_tasks if t.get("client_id") in client_id]
    
    if project_id:
        all_tasks = [t for t in all_tasks if t.get("project_id") in project_id]
    
    if status:
        all_tasks = [t for t in all_tasks if t.get("status") in status]
    
    # Group by client
    client_groups = {}
    for task in all_tasks:
        cid = task.get("client_id")
        if cid:
            if cid not in client_groups:
                client_groups[cid] = {"projects": {}}
            pid = task.get("project_id")
            if pid:
                if pid not in client_groups[cid]["projects"]:
                    client_groups[cid]["projects"][pid] = []
                client_groups[cid]["projects"][pid].append(task)
    
    # Build hierarchical structure
    clients_list = []
    for cid, data in client_groups.items():
        client = store["clients"].get(cid)
        if not client:
            continue
        
        projects_list = []
        for pid, tasks in data["projects"].items():
            project = store["projects"].get(pid)
            if not project:
                continue
            projects_list.append({
                "project": _enrich_project(store, project),
                "tasks": tasks,
            })
        
        clients_list.append({
            "client": _enrich_client(store, client),
            "projects": projects_list,
        })
    
    # Sort clients by name
    clients_list.sort(key=lambda c: c["client"]["name"])
    
    # Paginate by clients
    total_clients = len(clients_list)
    start = (page - 1) * clients_per_page
    paginated_clients = clients_list[start:start + clients_per_page]
    
    # Calculate summary
    tasks_by_status = {}
    for task in all_tasks:
        s = task.get("status")
        tasks_by_status[s] = tasks_by_status.get(s, 0) + 1
    
    return {
        "clients": paginated_clients,
        "summary": {
            "total_tasks": len(all_tasks),
            "total_clients": total_clients,
            "tasks_by_status": tasks_by_status,
        },
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        }
    }


def get_worklist_summary(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    tasks_by_status = {}
    client_ids = set()
    
    for task in tasks:
        s = task.get("status")
        tasks_by_status[s] = tasks_by_status.get(s, 0) + 1
        
        # Get client through step -> project -> client
        step = store["steps"].get(task.get("step_id", ""))
        if step:
            project = store["projects"].get(step.get("project_id", ""))
            if project:
                client_ids.add(project.get("client_id"))
    
    return {
        "total_tasks": len(tasks),
        "total_clients": len(client_ids),
        "tasks_by_status": tasks_by_status,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    clients = list(store["clients"].values())
    projects = list(store["projects"].values())
    
    completed = sum(1 for t in tasks if t.get("status") == "Completed")
    in_review = sum(1 for t in tasks if t.get("status") == "Review")
    requiring_input = sum(1 for t in tasks if t.get("status") == "Input Required")
    approval = sum(1 for t in tasks if t.get("status") == "Approval")
    pending = in_review + requiring_input + approval
    
    return {
        "total_tasks": len(tasks),
        "total_clients": len(clients),
        "total_projects": len(projects),
        "tasks_completed": completed,
        "tasks_pending": pending,
        "tasks_in_review": in_review,
        "tasks_requiring_input": requiring_input,
    }


def get_tasks_by_status(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    status_counts = {}
    for task in tasks:
        s = task.get("status")
        status_counts[s] = status_counts.get(s, 0) + 1
    
    items = [{"status": s, "count": c} for s, c in status_counts.items()]
    return {"items": items}


def get_tasks_by_client(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    client_counts = {}
    for task in tasks:
        step = store["steps"].get(task.get("step_id", ""))
        if step:
            project = store["projects"].get(step.get("project_id", ""))
            if project:
                cid = project.get("client_id")
                client = store["clients"].get(cid)
                if client:
                    if cid not in client_counts:
                        client_counts[cid] = {"client_id": cid, "client_name": client["name"], "count": 0}
                    client_counts[cid]["count"] += 1
    
    items = list(client_counts.values())
    return {"items": items}


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sorting
    sort_key = sort_by
    if sort_by == "popularity":
        sort_key = "popularity_score"
    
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
    return store["marketplace_items"].get(item_id)


# Chat Functions
def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        if project:
            project_name = project["name"]
    
    # Get current user
    current_user = get_current_user(store)
    user_id = current_user["id"] if current_user else None
    
    record = {
        "id": record_id,
        "title": data.title,
        "project_id": data.project_id,
        "project_name": project_name,
        "user_id": user_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def get_chats(
    store: dict[str, Any],
    project_id: str = None,
    page: int = 1,
    page_size: int = 10
) -> dict:
    current_user = get_current_user(store)
    user_id = current_user["id"] if current_user else None
    
    items = [c for c in store["chats"].values() if not c.get("is_archived")]
    
    if user_id:
        items = [c for c in items if c.get("user_id") == user_id]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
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


def get_recent_chats(store: dict[str, Any], limit: int = 5) -> dict:
    current_user = get_current_user(store)
    user_id = current_user["id"] if current_user else None
    
    items = [c for c in store["chats"].values() if not c.get("is_archived")]
    
    if user_id:
        items = [c for c in items if c.get("user_id") == user_id]
    
    # Sort by last_message_at, then by created_at
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    items = items[:limit]
    
    return {"items": items}


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    # Get messages for this chat
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    
    return {
        **chat,
        "messages": messages,
    }


def get_archived_chats(store: dict[str, Any], page: int = 1, page_size: int = 10) -> dict:
    current_user = get_current_user(store)
    user_id = current_user["id"] if current_user else None
    
    items = [c for c in store["chats"].values() if c.get("is_archived")]
    
    if user_id:
        items = [c for c in items if c.get("user_id") == user_id]
    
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


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete chat messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


# Filter Options
def get_filter_options(store: dict[str, Any]) -> dict:
    # Get clients that have tasks
    client_ids_with_tasks = set()
    project_ids_with_tasks = set()
    
    for task in store["tasks"].values():
        step = store["steps"].get(task.get("step_id", ""))
        if step:
            project = store["projects"].get(step.get("project_id", ""))
            if project:
                project_ids_with_tasks.add(project["id"])
                client_ids_with_tasks.add(project.get("client_id"))
    
    clients = [
        {"id": c["id"], "name": c["name"]}
        for c in store["clients"].values()
        if c["id"] in client_ids_with_tasks
    ]
    clients.sort(key=lambda c: c["name"])
    
    projects = [
        {"id": p["id"], "name": p["name"], "client_id": p.get("client_id", "")}
        for p in store["projects"].values()
        if p["id"] in project_ids_with_tasks
    ]
    projects.sort(key=lambda p: p["name"])
    
    statuses = ["Review", "Completed", "Input Required", "Approval"]
    
    return {
        "clients": clients,
        "projects": projects,
        "statuses": statuses,
    }


# Seed Data
def seed_data() -> None:
    store = get_store()
    
    # Check if already seeded
    if store["users"]:
        return
    
    now = _now()
    
    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    
    store["users"][user1_id] = {
        "id": user1_id,
        "full_name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][user2_id] = {
        "id": user2_id,
        "full_name": "Michael Chen",
        "email": "michael.chen@company.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["users"][user3_id] = {
        "id": user3_id,
        "full_name": "Emily Rodriguez",
        "email": "emily.rodriguez@company.com",
        "role": "Technical Analyst",
        "avatar_url": None,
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
        "description": "Global manufacturing and distribution company",
        "created_at": now,
        "updated_at": now,
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechVentures Inc",
        "description": "Technology startup focused on cloud solutions",
        "created_at": now,
        "updated_at": now,
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Retail Group",
        "description": "International retail chain with e-commerce presence",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "SAP S/4HANA Migration",
        "description": "Complete migration from legacy ERP to SAP S/4HANA",
        "project_type": "SAP S/4HANA Enhancement",
        "client_id": client1_id,
        "is_favorite": True,
        "last_accessed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Finance Module Optimization",
        "description": "Optimization of financial processes and reporting",
        "project_type": "SAP S/4HANA Optimization",
        "client_id": client1_id,
        "is_favorite": False,
        "last_accessed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Cloud Infrastructure Setup",
        "description": "Implementation of cloud-native SAP infrastructure",
        "project_type": "Technology Reinvention",
        "client_id": client2_id,
        "is_favorite": True,
        "last_accessed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Retail Analytics Dashboard",
        "description": "Real-time analytics dashboard for retail operations",
        "project_type": "SAP S/4HANA Improvement",
        "client_id": client3_id,
        "is_favorite": False,
        "last_accessed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Data Migration",
        "phase_name": "Phase 1",
        "project_id": project1_id,
        "order_index": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "System Configuration",
        "phase_name": "Phase 1",
        "project_id": project1_id,
        "order_index": 1,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "User Acceptance Testing",
        "phase_name": "Phase 2",
        "project_id": project1_id,
        "order_index": 2,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Report Development",
        "phase_name": None,
        "project_id": project2_id,
        "order_index": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Infrastructure Provisioning",
        "phase_name": "Setup",
        "project_id": project3_id,
        "order_index": 0,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    task6_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "name": "Extract customer master data",
        "description": "Extract and validate customer master data from legacy system",
        "status": "Review",
        "step_id": step1_id,
        "assigned_user_id": user1_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tasks"][task2_id] = {
        "id": task2_id,
        "name": "Map data fields to S/4HANA",
        "description": "Create field mapping documentation",
        "status": "Input Required",
        "step_id": step1_id,
        "assigned_user_id": user2_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tasks"][task3_id] = {
        "id": task3_id,
        "name": "Configure GL accounts",
        "description": "Set up general ledger account structure",
        "status": "Completed",
        "step_id": step2_id,
        "assigned_user_id": user1_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tasks"][task4_id] = {
        "id": task4_id,
        "name": "Create test scenarios",
        "description": "Develop comprehensive UAT test scenarios",
        "status": "Approval",
        "step_id": step3_id,
        "assigned_user_id": user3_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tasks"][task5_id] = {
        "id": task5_id,
        "name": "Design profit center reports",
        "description": "Create profit center reporting templates",
        "status": "Input Required",
        "step_id": step4_id,
        "assigned_user_id": user2_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store["tasks"][task6_id] = {
        "id": task6_id,
        "name": "Set up Azure resources",
        "description": "Provision Azure infrastructure for SAP deployment",
        "status": "Review",
        "step_id": step5_id,
        "assigned_user_id": user3_id,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "SAP Data Migration Accelerator",
        "description": "Pre-built templates and scripts for accelerating SAP data migration projects",
        "category": "Accelerator",
        "icon_url": None,
        "popularity_score": 150,
        "created_at": now,
        "updated_at": now,
    }
    
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Financial Close Template",
        "description": "Comprehensive template for month-end and year-end financial close processes",
        "category": "Template",
        "icon_url": None,
        "popularity_score": 120,
        "created_at": now,
        "updated_at": now,
    }
    
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Test Automation Framework",
        "description": "Automated testing tool for SAP S/4HANA implementations",
        "category": "Tool",
        "icon_url": None,
        "popularity_score": 200,
        "created_at": now,
        "updated_at": now,
    }
    
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Azure DevOps Integration",
        "description": "Seamless integration between SAP projects and Azure DevOps for CI/CD",
        "category": "Integration",
        "icon_url": None,
        "popularity_score": 85,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Migration Planning Discussion",
        "project_id": project1_id,
        "project_name": "SAP S/4HANA Migration",
        "user_id": user1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Technical Architecture Review",
        "project_id": project3_id,
        "project_name": "Cloud Infrastructure Setup",
        "user_id": user1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key considerations for the data migration phase?",
        "created_at": now,
    }
    
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "For the data migration phase, consider: 1) Data quality assessment, 2) Field mapping documentation, 3) Validation rules, 4) Rollback procedures, and 5) Performance testing of migration scripts.",
        "created_at": now,
    }