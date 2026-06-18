import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse,
    TaskCreate, TaskUpdate, TaskResponse,
    TasksByStatus, TasksByPriority, DashboardStats
)

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"


def _get_task_count(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id)


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store[PROJECTS_COLLECTION].get(project_id)
    return project["name"] if project else "Unknown"


def _is_task_overdue(task: dict) -> bool:
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, date) and not isinstance(due_date, datetime):
        return due_date < date.today()
    if isinstance(due_date, datetime):
        return due_date.date() < date.today()
    return False


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "task_count": _get_task_count(store, project["id"])
    }


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "project_name": _get_project_name(store, task["project_id"]),
        "is_overdue": _is_task_overdue(task)
    }


def _project_name_exists(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for proj in store[PROJECTS_COLLECTION].values():
        if proj["name"].lower() == name_lower:
            if exclude_id and proj["id"] == exclude_id:
                continue
            return True
    return False


# Project CRUD
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if _project_name_exists(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if record is None:
        return None
    return _enrich_project(store, record)


def list_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Validate sort_by
    valid_sort_fields = ["name", "created_at", "due_date", "status"]
    if sort_by not in valid_sort_fields:
        sort_by = "created_at"
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    if page < 1:
        page = 1
    if page_size > 100:
        page_size = 100
    
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[Union[dict, str]]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and _project_name_exists(store, update_data["name"], exclude_id=project_id):
        return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete tasks
    task_ids_to_delete = [
        tid for tid, task in store[TASKS_COLLECTION].items()
        if task.get("project_id") == project_id
    ]
    for tid in task_ids_to_delete:
        del store[TASKS_COLLECTION][tid]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Task CRUD
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if record is None:
        return None
    return _enrich_task(store, record)


def list_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Project filter
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Validate sort_by
    valid_sort_fields = ["title", "created_at", "due_date", "priority", "status"]
    if sort_by not in valid_sort_fields:
        sort_by = "created_at"
    
    # Sort with priority ordering
    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"todo": 0, "in_progress": 1, "review": 2, "done": 3}
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 4)
        if sort_by == "status":
            return status_order.get(val, 4)
        if val is None:
            return "" if sort_by == "title" else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    if page < 1:
        page = 1
    if page_size > 100:
        page_size = 100
    
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Union[dict, str]]:
    record = store[TASKS_COLLECTION].get(task_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new project_id if provided
    if "project_id" in update_data:
        if update_data["project_id"] not in store[PROJECTS_COLLECTION]:
            return "project_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store[PROJECTS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    
    total_projects = len(projects)
    total_tasks = len(tasks)
    
    # Tasks by status
    tasks_by_status = {"todo": 0, "in_progress": 0, "review": 0, "done": 0}
    for task in tasks:
        status = task.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    # Tasks by priority
    tasks_by_priority = {"low": 0, "medium": 0, "high": 0, "urgent": 0}
    for task in tasks:
        priority = task.get("priority", "medium")
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
    
    # Overdue tasks
    overdue_tasks = sum(1 for task in tasks if _is_task_overdue(task))
    
    # Recent tasks (last 5 by created_at)
    sorted_tasks = sorted(tasks, key=lambda t: t.get("created_at", datetime.min), reverse=True)
    recent_tasks = [_enrich_task(store, t) for t in sorted_tasks[:5]]
    
    return {
        "total_projects": total_projects,
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "overdue_tasks": overdue_tasks,
        "recent_tasks": recent_tasks
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[PROJECTS_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[PROJECTS_COLLECTION][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of the company website with modern design and improved UX",
        "status": "active",
        "due_date": today + timedelta(days=30),
        "created_at": now,
        "updated_at": now,
    }
    
    store[PROJECTS_COLLECTION][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Build a cross-platform mobile application for customer engagement",
        "status": "active",
        "due_date": today + timedelta(days=60),
        "created_at": now,
        "updated_at": now,
    }
    
    store[PROJECTS_COLLECTION][project3_id] = {
        "id": project3_id,
        "name": "Database Migration",
        "description": "Migrate legacy database to new cloud infrastructure",
        "status": "on_hold",
        "due_date": today + timedelta(days=45),
        "created_at": now,
        "updated_at": now,
    }
    
    # Create tasks for projects
    tasks_data = [
        {
            "title": "Design homepage mockup",
            "description": "Create wireframes and visual designs for the new homepage",
            "project_id": project1_id,
            "status": "in_progress",
            "priority": "high",
            "due_date": today + timedelta(days=7),
        },
        {
            "title": "Implement responsive navigation",
            "description": "Build mobile-friendly navigation component",
            "project_id": project1_id,
            "status": "todo",
            "priority": "medium",
            "due_date": today + timedelta(days=14),
        },
        {
            "title": "Set up React Native project",
            "description": "Initialize the mobile app project with required dependencies",
            "project_id": project2_id,
            "status": "done",
            "priority": "high",
            "due_date": today - timedelta(days=5),
        },
        {
            "title": "Design app authentication flow",
            "description": "Create login, signup, and password reset screens",
            "project_id": project2_id,
            "status": "review",
            "priority": "urgent",
            "due_date": today + timedelta(days=3),
        },
        {
            "title": "Audit current database schema",
            "description": "Document existing tables, relationships, and data types",
            "project_id": project3_id,
            "status": "todo",
            "priority": "low",
            "due_date": today + timedelta(days=20),
        },
    ]
    
    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        store[TASKS_COLLECTION][task_id] = {
            "id": task_id,
            **task_data,
            "created_at": now,
            "updated_at": now,
        }