import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    StepCreateRequest, StepUpdateRequest,
    TaskCreateRequest, TaskUpdateRequest, TaskCompleteRequest,
    FavoriteCreateRequest,
    ChatCreateRequest, ChatUpdateRequest,
    MessageCreateRequest,
)
from src.database import get_store

# Current user ID (mocked for MVP)
CURRENT_USER_ID = "u-00000001-0000-0000-0000-000000000001"


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ========== USER FUNCTIONS ==========
def get_users(store: dict[str, Any], search: str = None, role: str = None,
              page: int = 1, page_size: int = 25) -> dict:
    items = [u for u in store["users"].values()]
    
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u.get("name", "").lower() or search_lower in u.get("email", "").lower()]
    
    if role:
        items = [u for u in items if u.get("role") == role]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_current_user(store: dict[str, Any]) -> dict:
    return store["users"].get(CURRENT_USER_ID)


def _get_user_summary(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return {"id": user["id"], "name": user["name"], "avatar_url": user.get("avatar_url")}


# ========== CLIENT FUNCTIONS ==========
def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 25) -> dict:
    items = [c for c in store["clients"].values() if not c.get("is_deleted")]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    items.sort(key=lambda c: c.get("name", "").lower())
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client or client.get("is_deleted"):
        return None
    
    projects = [
        {"id": p["id"], "name": p["name"], "status": p.get("status")}
        for p in store["projects"].values()
        if p.get("client_id") == client_id and not p.get("is_deleted")
    ]
    
    return {
        **client,
        "projects": projects
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client or client.get("is_deleted"):
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = _now()
    
    return _enrich_client(store, client)


def delete_client(store: dict[str, Any], client_id: str) -> Optional[str]:
    client = store["clients"].get(client_id)
    if not client or client.get("is_deleted"):
        return None
    
    active_projects = [
        p for p in store["projects"].values()
        if p.get("client_id") == client_id and not p.get("is_deleted")
    ]
    if active_projects:
        return "has_projects"
    
    client["is_deleted"] = True
    client["updated_at"] = _now()
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = len([
        p for p in store["projects"].values()
        if p.get("client_id") == client["id"] and not p.get("is_deleted")
    ])
    return {**client, "project_count": project_count}


# ========== PROJECT FUNCTIONS ==========
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client or client.get("is_deleted"):
        return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    _create_activity(store, "PROJECT_CREATED", f"Project '{record['name']}' created", record_id, "project")
    
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 10) -> dict:
    items = [p for p in store["projects"].values() if not p.get("is_deleted")]
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    
    if status:
        items = [p for p in items if p.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("is_deleted"):
        return None
    
    client = store["clients"].get(project.get("client_id"))
    steps = [
        _enrich_step(store, s) for s in store["steps"].values()
        if s.get("project_id") == project_id and not s.get("is_deleted")
    ]
    steps.sort(key=lambda s: s.get("order_index", 0))
    
    return {
        **project,
        "client": {"id": client["id"], "name": client["name"]} if client else None,
        "steps": steps
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("is_deleted"):
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project or project.get("is_deleted"):
        return False
    
    project["is_deleted"] = True
    project["updated_at"] = _now()
    
    # Cascade soft delete to steps and tasks
    for step in store["steps"].values():
        if step.get("project_id") == project_id:
            step["is_deleted"] = True
            step["updated_at"] = _now()
    
    for task in store["tasks"].values():
        step = store["steps"].get(task.get("step_id"))
        if step and step.get("project_id") == project_id:
            task["is_deleted"] = True
            task["updated_at"] = _now()
    
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"))
    client_name = client["name"] if client else ""
    
    step_count = len([
        s for s in store["steps"].values()
        if s.get("project_id") == project["id"] and not s.get("is_deleted")
    ])
    
    task_count = 0
    for step in store["steps"].values():
        if step.get("project_id") == project["id"] and not step.get("is_deleted"):
            task_count += len([
                t for t in store["tasks"].values()
                if t.get("step_id") == step["id"] and not t.get("is_deleted")
            ])
    
    return {
        **project,
        "client_name": client_name,
        "step_count": step_count,
        "task_count": task_count
    }


# ========== STEP FUNCTIONS ==========
def create_step(store: dict[str, Any], project_id: str, data: StepCreateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("is_deleted"):
        return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    
    # Auto-assign order_index if not provided
    existing_steps = [s for s in store["steps"].values() if s.get("project_id") == project_id and not s.get("is_deleted")]
    order_index = data.order_index if data.order_index is not None else len(existing_steps)
    
    record = {
        "id": record_id,
        "project_id": project_id,
        "name": data.name,
        "description": data.description,
        "order_index": order_index,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    
    return _enrich_step(store, record)


def get_project_steps(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("is_deleted"):
        return None
    
    steps = [
        _enrich_step(store, s) for s in store["steps"].values()
        if s.get("project_id") == project_id and not s.get("is_deleted")
    ]
    steps.sort(key=lambda s: s.get("order_index", 0))
    
    return {"items": steps}


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step or step.get("is_deleted"):
        return None
    
    project = store["projects"].get(step.get("project_id"))
    tasks = [
        _enrich_task(store, t) for t in store["tasks"].values()
        if t.get("step_id") == step_id and not t.get("is_deleted")
    ]
    
    return {
        **step,
        "project": {"id": project["id"], "name": project["name"], "status": project.get("status")} if project else None,
        "tasks": tasks
    }


def update_step(store: dict[str, Any], step_id: str, data: StepUpdateRequest) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step or step.get("is_deleted"):
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        step[field] = value
    step["updated_at"] = _now()
    
    return _enrich_step(store, step)


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    step = store["steps"].get(step_id)
    if not step or step.get("is_deleted"):
        return False
    
    step["is_deleted"] = True
    step["updated_at"] = _now()
    
    # Cascade soft delete to tasks
    for task in store["tasks"].values():
        if task.get("step_id") == step_id:
            task["is_deleted"] = True
            task["updated_at"] = _now()
    
    return True


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    task_count = len([
        t for t in store["tasks"].values()
        if t.get("step_id") == step["id"] and not t.get("is_deleted")
    ])
    return {**step, "task_count": task_count}


# ========== TASK FUNCTIONS ==========
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> Optional[dict]:
    step = store["steps"].get(data.step_id)
    if not step or step.get("is_deleted"):
        return None
    
    project = store["projects"].get(step.get("project_id"))
    if not project:
        return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": data.task_type,  # Initial status matches task_type
        "is_deleted": False,
        "completed_at": None,
        "completion_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    # Create task history entry
    _create_task_history(store, record_id, "CREATED", None, None, None)
    
    # Create assignment history if assignee provided
    if data.assignee_id:
        _create_assignment_history(store, record_id, "ASSIGNED", None, data.assignee_id)
    
    # Create activity
    _create_activity(store, "TASK_CREATED", f"Task '{record['name']}' created", record_id, "task")
    
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], search: str = None, client_ids: list = None,
              project_ids: list = None, statuses: list = None, task_types: list = None,
              assignee_id: str = None, priorities: list = None, due_date_from: str = None,
              due_date_to: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = [t for t in store["tasks"].values() if not t.get("is_deleted")]
    
    # Build lookup maps for filtering
    step_to_project = {}
    project_to_client = {}
    for s in store["steps"].values():
        if not s.get("is_deleted"):
            step_to_project[s["id"]] = s.get("project_id")
    for p in store["projects"].values():
        if not p.get("is_deleted"):
            project_to_client[p["id"]] = p.get("client_id")
    
    if search:
        search_lower = search.lower()
        filtered = []
        for t in items:
            step = store["steps"].get(t.get("step_id"))
            project = store["projects"].get(step.get("project_id")) if step else None
            client = store["clients"].get(project.get("client_id")) if project else None
            
            if (search_lower in t.get("name", "").lower() or
                (step and search_lower in step.get("name", "").lower()) or
                (project and search_lower in project.get("name", "").lower()) or
                (client and search_lower in client.get("name", "").lower())):
                filtered.append(t)
        items = filtered
    
    if client_ids:
        filtered = []
        for t in items:
            step = store["steps"].get(t.get("step_id"))
            project_id = step.get("project_id") if step else None
            client_id = project_to_client.get(project_id)
            if client_id in client_ids:
                filtered.append(t)
        items = filtered
    
    if project_ids:
        filtered = []
        for t in items:
            step = store["steps"].get(t.get("step_id"))
            if step and step.get("project_id") in project_ids:
                filtered.append(t)
        items = filtered
    
    if statuses:
        items = [t for t in items if t.get("status") in statuses]
    
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    
    if assignee_id:
        items = [t for t in items if t.get("assignee_id") == assignee_id]
    
    if priorities:
        items = [t for t in items if t.get("priority") in priorities]
    
    if due_date_from:
        try:
            from_date = date.fromisoformat(due_date_from)
            items = [t for t in items if t.get("due_date") and t["due_date"] >= from_date]
        except ValueError:
            pass
    
    if due_date_to:
        try:
            to_date = date.fromisoformat(due_date_to)
            items = [t for t in items if t.get("due_date") and t["due_date"] <= to_date]
        except ValueError:
            pass
    
    # Sort
    def get_sort_key(t):
        if sort_by in ["client_name", "project_name", "step_name"]:
            enriched = _enrich_task(store, t)
            return enriched.get(sort_by, "") or ""
        return t.get(sort_by) or ""
    
    reverse = (order == "desc")
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_ids: list = None,
                      project_ids: list = None, statuses: list = None, task_types: list = None,
                      page: int = 1, page_size: int = 10) -> dict:
    # Get all non-deleted tasks
    all_tasks = [t for t in store["tasks"].values() if not t.get("is_deleted")]
    
    # Apply filters
    if search:
        search_lower = search.lower()
        filtered = []
        for t in all_tasks:
            step = store["steps"].get(t.get("step_id"))
            project = store["projects"].get(step.get("project_id")) if step else None
            client = store["clients"].get(project.get("client_id")) if project else None
            
            if ((step and search_lower in step.get("name", "").lower()) or
                (project and search_lower in project.get("name", "").lower()) or
                (client and search_lower in client.get("name", "").lower())):
                filtered.append(t)
        all_tasks = filtered
    
    if statuses:
        all_tasks = [t for t in all_tasks if t.get("status") in statuses]
    
    if task_types:
        all_tasks = [t for t in all_tasks if t.get("task_type") in task_types]
    
    # Build hierarchy
    client_groups = {}
    
    for task in all_tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step or step.get("is_deleted"):
            continue
        
        project = store["projects"].get(step.get("project_id"))
        if not project or project.get("is_deleted"):
            continue
        
        if project_ids and project["id"] not in project_ids:
            continue
        
        client = store["clients"].get(project.get("client_id"))
        if not client or client.get("is_deleted"):
            continue
        
        if client_ids and client["id"] not in client_ids:
            continue
        
        client_id = client["id"]
        project_id = project["id"]
        
        if client_id not in client_groups:
            client_groups[client_id] = {
                "id": client_id,
                "name": client["name"],
                "projects": {}
            }
        
        if project_id not in client_groups[client_id]["projects"]:
            client_groups[client_id]["projects"][project_id] = {
                "id": project_id,
                "name": project["name"],
                "tasks": []
            }
        
        client_groups[client_id]["projects"][project_id]["tasks"].append({
            "id": task["id"],
            "step_name": step["name"],
            "task_type": task["task_type"],
            "status": task["status"]
        })
    
    # Convert to list format
    client_list = []
    total_tasks = 0
    
    for client_data in client_groups.values():
        project_list = []
        client_task_count = 0
        
        for project_data in client_data["projects"].values():
            step_ids = set()
            for t in project_data["tasks"]:
                task_record = store["tasks"].get(t["id"])
                if task_record:
                    step_ids.add(task_record.get("step_id"))
            
            project_list.append({
                "id": project_data["id"],
                "name": project_data["name"],
                "step_count": len(step_ids),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"]
            })
            client_task_count += len(project_data["tasks"])
        
        client_list.append({
            "id": client_data["id"],
            "name": client_data["name"],
            "project_count": len(project_list),
            "task_count": client_task_count,
            "projects": project_list
        })
        total_tasks += client_task_count
    
    # Sort clients by name
    client_list.sort(key=lambda c: c["name"])
    
    # Paginate clients
    total_clients = len(client_list)
    start = (page - 1) * page_size
    paginated = client_list[start:start + page_size]
    
    return {
        "clients": paginated,
        "total_tasks": total_tasks,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("is_deleted"):
        return None
    
    step = store["steps"].get(task.get("step_id"))
    project = store["projects"].get(step.get("project_id")) if step else None
    client = store["clients"].get(project.get("client_id")) if project else None
    assignee = store["users"].get(task.get("assignee_id")) if task.get("assignee_id") else None
    marketplace_item = store["marketplace_items"].get(task.get("marketplace_item_id")) if task.get("marketplace_item_id") else None
    
    # Get assignment history
    assignment_history = []
    for ah in store["assignment_history"].values():
        if ah.get("task_id") == task_id:
            entry = {
                "id": ah["id"],
                "action": ah["action"],
                "from_user": _get_user_summary(store, ah.get("from_user_id")) if ah.get("from_user_id") else None,
                "to_user": _get_user_summary(store, ah.get("to_user_id")) if ah.get("to_user_id") else None,
                "performed_by": _get_user_summary(store, ah.get("performed_by_id")),
                "timestamp": ah["created_at"]
            }
            assignment_history.append(entry)
    assignment_history.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return {
        **task,
        "step": {"id": step["id"], "name": step["name"]} if step else None,
        "project": {"id": project["id"], "name": project["name"], "status": project.get("status")} if project else None,
        "client": {"id": client["id"], "name": client["name"]} if client else None,
        "assignee": {"id": assignee["id"], "name": assignee["name"], "avatar_url": assignee.get("avatar_url")} if assignee else None,
        "marketplace_item": {"id": marketplace_item["id"], "name": marketplace_item["name"], "category": marketplace_item["category"]} if marketplace_item else None,
        "assignment_history": assignment_history
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("is_deleted"):
        return None
    
    old_assignee = task.get("assignee_id")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "step_id":  # step_id is immutable
            old_value = task.get(field)
            if old_value != value:
                _create_task_history(store, task_id, "UPDATED", field, str(old_value) if old_value else None, str(value) if value else None)
                task[field] = value
    
    task["updated_at"] = _now()
    
    # Handle assignee change
    new_assignee = task.get("assignee_id")
    if old_assignee != new_assignee:
        if old_assignee and new_assignee:
            _create_assignment_history(store, task_id, "REASSIGNED", old_assignee, new_assignee)
        elif new_assignee:
            _create_assignment_history(store, task_id, "ASSIGNED", None, new_assignee)
            _create_activity(store, "TASK_ASSIGNED", f"Task '{task['name']}' assigned", task_id, "task")
        elif old_assignee:
            _create_assignment_history(store, task_id, "UNASSIGNED", old_assignee, None)
    
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    task = store["tasks"].get(task_id)
    if not task or task.get("is_deleted"):
        return False
    
    task["is_deleted"] = True
    task["updated_at"] = _now()
    
    _create_task_history(store, task_id, "DELETED", None, None, None)
    
    return True


def complete_task(store: dict[str, Any], task_id: str, data: Optional[TaskCompleteRequest] = None):
    task = store["tasks"].get(task_id)
    if not task or task.get("is_deleted"):
        return None
    
    if task.get("status") == "COMPLETED":
        return "already_completed"
    
    old_status = task.get("status")
    task["status"] = "COMPLETED"
    task["completed_at"] = _now()
    if data and data.completion_notes:
        task["completion_notes"] = data.completion_notes
    task["updated_at"] = _now()
    
    _create_task_history(store, task_id, "COMPLETED", "status", old_status, "COMPLETED")
    _create_activity(store, "TASK_COMPLETED", f"Task '{task['name']}' completed", task_id, "task")
    
    return _enrich_task(store, task)


def reopen_task(store: dict[str, Any], task_id: str):
    task = store["tasks"].get(task_id)
    if not task or task.get("is_deleted"):
        return None
    
    if task.get("status") != "COMPLETED":
        return "not_completed"
    
    task["status"] = task.get("task_type")
    task["completed_at"] = None
    task["updated_at"] = _now()
    
    _create_task_history(store, task_id, "REOPENED", "status", "COMPLETED", task["status"])
    
    return _enrich_task(store, task)


def get_task_history(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("is_deleted"):
        return None
    
    history = []
    for th in store["task_history"].values():
        if th.get("task_id") == task_id:
            entry = {
                "id": th["id"],
                "action": th["action"],
                "field": th.get("field"),
                "old_value": th.get("old_value"),
                "new_value": th.get("new_value"),
                "performed_by": _get_user_summary(store, th.get("performed_by_id")),
                "timestamp": th["created_at"]
            }
            history.append(entry)
    
    history.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return {"items": history}


def export_tasks(store: dict[str, Any], search: str = None, client_id: str = None,
                 project_id: str = None, status: str = None) -> list:
    items = [t for t in store["tasks"].values() if not t.get("is_deleted")]
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if search_lower in t.get("name", "").lower()]
    
    if status:
        items = [t for t in items if t.get("status") == status]
    
    if project_id:
        filtered = []
        for t in items:
            step = store["steps"].get(t.get("step_id"))
            if step and step.get("project_id") == project_id:
                filtered.append(t)
        items = filtered
    
    if client_id:
        filtered = []
        for t in items:
            step = store["steps"].get(t.get("step_id"))
            project = store["projects"].get(step.get("project_id")) if step else None
            if project and project.get("client_id") == client_id:
                filtered.append(t)
        items = filtered
    
    return [_enrich_task(store, t) for t in items]


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id"))
    project = store["projects"].get(step.get("project_id")) if step else None
    client = store["clients"].get(project.get("client_id")) if project else None
    assignee = store["users"].get(task.get("assignee_id")) if task.get("assignee_id") else None
    
    return {
        **task,
        "step_name": step["name"] if step else None,
        "project_id": project["id"] if project else None,
        "project_name": project["name"] if project else None,
        "client_id": client["id"] if client else None,
        "client_name": client["name"] if client else None,
        "assignee_name": assignee["name"] if assignee else None,
    }


def _create_task_history(store: dict[str, Any], task_id: str, action: str,
                         field: str = None, old_value: str = None, new_value: str = None):
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_id": task_id,
        "action": action,
        "field": field,
        "old_value": old_value,
        "new_value": new_value,
        "performed_by_id": CURRENT_USER_ID,
        "created_at": _now()
    }
    store["task_history"][record_id] = record


def _create_assignment_history(store: dict[str, Any], task_id: str, action: str,
                               from_user_id: str = None, to_user_id: str = None):
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_id": task_id,
        "action": action,
        "from_user_id": from_user_id,
        "to_user_id": to_user_id,
        "performed_by_id": CURRENT_USER_ID,
        "created_at": _now()
    }
    store["assignment_history"][record_id] = record


# ========== MARKETPLACE FUNCTIONS ==========
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          page: int = 1, page_size: int = 10) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ========== FAVORITE FUNCTIONS ==========
def get_favorites(store: dict[str, Any], entity_type: str = None,
                  page: int = 1, page_size: int = 25) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == CURRENT_USER_ID]
    
    if entity_type:
        items = [f for f in items if f.get("entity_type") == entity_type]
    
    # Enrich with entity names
    enriched = []
    for f in items:
        entity_name = None
        if f.get("entity_type") == "PROJECT":
            project = store["projects"].get(f.get("entity_id"))
            entity_name = project["name"] if project else None
        elif f.get("entity_type") == "MARKETPLACE_ITEM":
            item = store["marketplace_items"].get(f.get("entity_id"))
            entity_name = item["name"] if item else None
        elif f.get("entity_type") == "CHAT":
            chat = store["chats"].get(f.get("entity_id"))
            entity_name = chat["title"] if chat else None
        
        enriched.append({**f, "entity_name": entity_name})
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest):
    # Validate entity exists
    entity_exists = False
    entity_name = None
    
    if data.entity_type == "PROJECT":
        project = store["projects"].get(data.entity_id)
        if project and not project.get("is_deleted"):
            entity_exists = True
            entity_name = project["name"]
    elif data.entity_type == "MARKETPLACE_ITEM":
        item = store["marketplace_items"].get(data.entity_id)
        if item:
            entity_exists = True
            entity_name = item["name"]
    elif data.entity_type == "CHAT":
        chat = store["chats"].get(data.entity_id)
        if chat:
            entity_exists = True
            entity_name = chat["title"]
    
    if not entity_exists:
        return None
    
    # Check for duplicate
    for f in store["favorites"].values():
        if (f.get("user_id") == CURRENT_USER_ID and
            f.get("entity_type") == data.entity_type and
            f.get("entity_id") == data.entity_id):
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "created_at": _now()
    }
    store["favorites"][record_id] = record
    
    return {**record, "entity_name": entity_name}


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != CURRENT_USER_ID:
        return False
    
    del store["favorites"][favorite_id]
    return True


# ========== CHAT FUNCTIONS ==========
def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    title = data.title or "New Chat"
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        if project:
            project_name = project["name"]
    
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "title": title,
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Handle initial message
    if data.initial_message:
        send_message(store, record_id, MessageCreateRequest(content=data.initial_message))
    
    _create_activity(store, "CHAT_STARTED", f"Chat '{title}' started", record_id, "chat")
    
    message_count = len([m for m in store["messages"].values() if m.get("chat_id") == record_id])
    
    return {
        **record,
        "project_name": project_name,
        "message_count": message_count
    }


def get_chats(store: dict[str, Any], search: str = None, archived: bool = False,
              page: int = 1, page_size: int = 25) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == CURRENT_USER_ID]
    
    items = [c for c in items if c.get("is_archived") == archived]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("title", "").lower()]
    
    items.sort(key=lambda c: c.get("updated_at") or c.get("created_at"), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with message counts and project names
    enriched = []
    for c in paginated:
        message_count = len([m for m in store["messages"].values() if m.get("chat_id") == c["id"]])
        project_name = None
        if c.get("project_id"):
            project = store["projects"].get(c["project_id"])
            project_name = project["name"] if project else None
        
        enriched.append({
            **c,
            "message_count": message_count,
            "project_name": project_name
        })
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at"))
    
    project = None
    if chat.get("project_id"):
        p = store["projects"].get(chat["project_id"])
        if p:
            project = {"id": p["id"], "name": p["name"], "status": p.get("status")}
    
    return {
        **chat,
        "project": project,
        "messages": messages
    }


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()
    
    message_count = len([m for m in store["messages"].values() if m.get("chat_id") == chat_id])
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project["name"] if project else None
    
    return {
        **chat,
        "message_count": message_count,
        "project_name": project_name
    }


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat:
        return False
    
    # Delete messages
    message_ids = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["messages"][mid]
    
    del store["chats"][chat_id]
    return True


def send_message(store: dict[str, Any], chat_id: str, data: MessageCreateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = _now()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "USER",
        "content": data.content,
        "agent": data.agent,
        "created_at": now
    }
    store["messages"][user_msg_id] = user_message
    
    # Create AI response (mocked)
    ai_msg_id = str(uuid.uuid4())
    ai_response = {
        "id": ai_msg_id,
        "chat_id": chat_id,
        "role": "ASSISTANT",
        "content": f"I received your message: '{data.content}'. How can I help you further?",
        "agent": data.agent,
        "created_at": now
    }
    store["messages"][ai_msg_id] = ai_response
    
    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now
    
    return ai_response


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    
    message_count = len([m for m in store["messages"].values() if m.get("chat_id") == chat_id])
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project["name"] if project else None
    
    return {
        **chat,
        "message_count": message_count,
        "project_name": project_name
    }


# ========== DASHBOARD FUNCTIONS ==========
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = [t for t in store["tasks"].values() if not t.get("is_deleted")]
    
    total_tasks = len(tasks)
    
    tasks_by_status = {
        "review": sum(1 for t in tasks if t.get("status") == "REVIEW"),
        "approval": sum(1 for t in tasks if t.get("status") == "APPROVAL"),
        "input_required": sum(1 for t in tasks if t.get("status") == "INPUT_REQUIRED"),
        "completed": sum(1 for t in tasks if t.get("status") == "COMPLETED"),
    }
    
    tasks_by_priority = {
        "low": sum(1 for t in tasks if t.get("priority") == "LOW"),
        "medium": sum(1 for t in tasks if t.get("priority") == "MEDIUM"),
        "high": sum(1 for t in tasks if t.get("priority") == "HIGH"),
        "urgent": sum(1 for t in tasks if t.get("priority") == "URGENT"),
    }
    
    today = _today()
    overdue_tasks = sum(
        1 for t in tasks
        if t.get("due_date") and t.get("status") != "COMPLETED" and t["due_date"] < today
    )
    
    # Recent completions (last 7 days)
    seven_days_ago = _now() - timedelta(days=7)
    recent_completions = sum(
        1 for t in tasks
        if t.get("status") == "COMPLETED" and t.get("completed_at") and t["completed_at"] >= seven_days_ago
    )
    
    active_projects = len([
        p for p in store["projects"].values()
        if not p.get("is_deleted") and p.get("status") == "ACTIVE"
    ])
    
    total_clients = len([c for c in store["clients"].values() if not c.get("is_deleted")])
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "overdue_tasks": overdue_tasks,
        "recent_completions": recent_completions,
        "active_projects": active_projects,
        "total_clients": total_clients
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp"), reverse=True)
    
    return {"items": activities[:limit]}


def _create_activity(store: dict[str, Any], activity_type: str, description: str,
                     entity_id: str, entity_type: str):
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "type": activity_type,
        "description": description,
        "entity_id": entity_id,
        "entity_type": entity_type,
        "performed_by": _get_user_summary(store, CURRENT_USER_ID),
        "timestamp": _now()
    }
    store["activities"][record_id] = record


# ========== SEED DATA ==========
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    now = _now()
    today = _today()
    
    # Create users
    users = [
        {"id": CURRENT_USER_ID, "name": "John Smith", "email": "john.smith@company.com", "role": "ADMIN", "title": "Senior Project Manager", "avatar_url": None, "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Sarah Johnson", "email": "sarah.johnson@company.com", "role": "MANAGER", "title": "Team Lead", "avatar_url": None, "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Michael Chen", "email": "michael.chen@company.com", "role": "ASSIGNEE", "title": "Developer", "avatar_url": None, "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Emily Davis", "email": "emily.davis@company.com", "role": "ASSIGNEE", "title": "Designer", "avatar_url": None, "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Robert Wilson", "email": "robert.wilson@company.com", "role": "VIEWER", "title": "Stakeholder", "avatar_url": None, "created_at": now},
    ]
    for u in users:
        store["users"][u["id"]] = u
    
    # Create clients
    clients = [
        {"id": str(uuid.uuid4()), "name": "Acme Corporation", "description": "Global technology company", "industry": "Technology", "website": "https://acme.com", "is_deleted": False, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "TechStart Inc", "description": "Innovative startup", "industry": "Software", "website": "https://techstart.io", "is_deleted": False, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Global Finance Ltd", "description": "International financial services", "industry": "Finance", "website": "https://globalfinance.com", "is_deleted": False, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Healthcare Plus", "description": "Healthcare solutions provider", "industry": "Healthcare", "website": "https://healthcareplus.org", "is_deleted": False, "created_at": now, "updated_at": now},
    ]
    for c in clients:
        store["clients"][c["id"]] = c
    
    # Create projects
    projects = [
        {"id": str(uuid.uuid4()), "name": "Website Redesign", "description": "Complete overhaul of corporate website", "client_id": clients[0]["id"], "status": "ACTIVE", "start_date": today - timedelta(days=30), "end_date": today + timedelta(days=60), "is_deleted": False, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Mobile App Development", "description": "Native iOS and Android application", "client_id": clients[0]["id"], "status": "ACTIVE", "start_date": today - timedelta(days=15), "end_date": today + timedelta(days=90), "is_deleted": False, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "CRM Integration", "description": "Salesforce CRM integration project", "client_id": clients[1]["id"], "status": "ACTIVE", "start_date": today - timedelta(days=10), "end_date": today + timedelta(days=45), "is_deleted": False, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Security Audit", "description": "Comprehensive security assessment", "client_id": clients[2]["id"], "status": "ON_HOLD", "start_date": today - timedelta(days=5), "end_date": today + timedelta(days=30), "is_deleted": False, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Data Migration", "description": "Legacy system data migration", "client_id": clients[3]["id"], "status": "COMPLETED", "start_date": today - timedelta(days=60), "end_date": today - timedelta(days=5), "is_deleted": False, "created_at": now, "updated_at": now},
    ]
    for p in projects:
        store["projects"][p["id"]] = p
    
    # Create steps for each project
    step_templates = [
        ["Discovery", "Design", "Development", "Testing", "Deployment"],
        ["Requirements", "Architecture", "Implementation", "QA", "Release"],
        ["Analysis", "Planning", "Execution", "Review"],
    ]
    
    steps = []
    for i, project in enumerate(projects):
        template = step_templates[i % len(step_templates)]
        for j, step_name in enumerate(template):
            step = {
                "id": str(uuid.uuid4()),
                "name": step_name,
                "description": f"{step_name} phase for {project['name']}",
                "project_id": project["id"],
                "order_index": j,
                "is_deleted": False,
                "created_at": now,
                "updated_at": now
            }
            steps.append(step)
            store["steps"][step["id"]] = step
    
    # Create tasks
    task_names = [
        "Review requirements document",
        "Approve design mockups",
        "Provide feedback on wireframes",
        "Review technical specifications",
        "Approve budget allocation",
        "Input client preferences",
        "Review code changes",
        "Approve deployment plan",
    ]
    
    task_types = ["REVIEW", "APPROVAL", "INPUT_REQUIRED"]
    priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"]
    
    for i, step in enumerate(steps[:15]):
        task_type = task_types[i % len(task_types)]
        task = {
            "id": str(uuid.uuid4()),
            "name": task_names[i % len(task_names)],
            "description": f"Task for {step['name']} step",
            "task_type": task_type,
            "status": task_type if i % 4 != 0 else "COMPLETED",
            "step_id": step["id"],
            "assignee_id": users[i % len(users)]["id"] if i % 3 != 0 else None,
            "priority": priorities[i % len(priorities)],
            "due_date": today + timedelta(days=(i * 3) - 5),
            "marketplace_item_id": None,
            "completion_notes": "Task completed successfully" if i % 4 == 0 else None,
            "completed_at": now - timedelta(days=2) if i % 4 == 0 else None,
            "is_deleted": False,
            "created_at": now - timedelta(days=i),
            "updated_at": now - timedelta(days=i),
        }
        store["tasks"][task["id"]] = task
        
        # Create task history
        _create_task_history(store, task["id"], "CREATED", None, None, None)
        if task.get("assignee_id"):
            _create_assignment_history(store, task["id"], "ASSIGNED", None, task["assignee_id"])
    
    # Create marketplace items
    marketplace_items = [
        {"id": str(uuid.uuid4()), "name": "AI Document Analyzer", "description": "Automatically analyze and summarize documents using AI", "category": "AI_STARTER", "icon_url": None, "tags": ["ai", "documents", "analysis"], "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Project Template Pack", "description": "Pre-built project templates for common workflows", "category": "TEMPLATE", "icon_url": None, "tags": ["templates", "workflow", "productivity"], "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Quick Deploy Accelerator", "description": "Streamline deployment processes", "category": "ACCELERATOR", "icon_url": None, "tags": ["deployment", "automation", "devops"], "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Code Review Assistant", "description": "AI-powered code review suggestions", "category": "TOOL", "icon_url": None, "tags": ["code", "review", "ai"], "created_at": now},
        {"id": str(uuid.uuid4()), "name": "Meeting Scheduler", "description": "Smart meeting scheduling with availability detection", "category": "TOOL", "icon_url": None, "tags": ["meetings", "scheduling", "productivity"], "created_at": now},
    ]
    for item in marketplace_items:
        store["marketplace_items"][item["id"]] = item
    
    # Create sample chats
    chat1 = {
        "id": str(uuid.uuid4()),
        "user_id": CURRENT_USER_ID,
        "title": "Project Planning Discussion",
        "project_id": projects[0]["id"],
        "is_archived": False,
        "last_message_at": now,
        "created_at": now - timedelta(days=2),
        "updated_at": now
    }
    store["chats"][chat1["id"]] = chat1
    
    # Add messages to chat
    messages = [
        {"id": str(uuid.uuid4()), "chat_id": chat1["id"], "role": "USER", "content": "Can you help me plan the website redesign project?", "agent": "Auto", "created_at": now - timedelta(hours=2)},
        {"id": str(uuid.uuid4()), "chat_id": chat1["id"], "role": "ASSISTANT", "content": "Of course! I'd be happy to help you plan the website redesign project. Let's start by identifying the key phases and milestones.", "agent": "Auto", "created_at": now - timedelta(hours=2)},
    ]
    for msg in messages:
        store["messages"][msg["id"]] = msg
    
    # Create activities
    activities = [
        {"id": str(uuid.uuid4()), "type": "PROJECT_CREATED", "description": "Project 'Website Redesign' created", "entity_id": projects[0]["id"], "entity_type": "project", "performed_by": _get_user_summary(store, CURRENT_USER_ID), "timestamp": now - timedelta(days=30)},
        {"id": str(uuid.uuid4()), "type": "TASK_CREATED", "description": "Task 'Review requirements document' created", "entity_id": list(store["tasks"].keys())[0], "entity_type": "task", "performed_by": _get_user_summary(store, CURRENT_USER_ID), "timestamp": now - timedelta(days=25)},
        {"id": str(uuid.uuid4()), "type": "TASK_ASSIGNED", "description": "Task assigned to Sarah Johnson", "entity_id": list(store["tasks"].keys())[1], "entity_type": "task", "performed_by": _get_user_summary(store, CURRENT_USER_ID), "timestamp": now - timedelta(days=20)},
        {"id": str(uuid.uuid4()), "type": "TASK_COMPLETED", "description": "Task 'Review requirements document' completed", "entity_id": list(store["tasks"].keys())[0], "entity_type": "task", "performed_by": _get_user_summary(store, CURRENT_USER_ID), "timestamp": now - timedelta(days=15)},
        {"id": str(uuid.uuid4()), "type": "CHAT_STARTED", "description": "Chat 'Project Planning Discussion' started", "entity_id": chat1["id"], "entity_type": "chat", "performed_by": _get_user_summary(store, CURRENT_USER_ID), "timestamp": now - timedelta(days=2)},
    ]
    for activity in activities:
        store["activities"][activity["id"]] = activity