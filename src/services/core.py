import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    DashboardStats, TasksByStatus, TasksByPriority, ProjectsByStatus
)

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"

PRIORITY_ORDER = {"low": 0, "medium": 1, "high": 2, "urgent": 3}


def _compute_task_counts(store: dict[str, Any], project_id: str) -> tuple[int, int]:
    """Compute task_count and completed_task_count for a project."""
    tasks = list(store[TASKS_COLLECTION].values())
    project_tasks = [t for t in tasks if t.get("project_id") == project_id]
    task_count = len(project_tasks)
    completed_task_count = sum(1 for t in project_tasks if t.get("status") == "completed")
    return task_count, completed_task_count


def _is_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if not task.get("due_date"):
        return False
    if task.get("status") in ["completed", "cancelled"]:
        return False
    due = task["due_date"]
    if isinstance(due, str):
        due = date.fromisoformat(due)
    return due < date.today()


def _get_project_name(store: dict[str, Any], project_id: Optional[str]) -> Optional[str]:
    """Get project name by ID."""
    if not project_id:
        return None
    project = store[PROJECTS_COLLECTION].get(project_id)
    return project.get("name") if project else None


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to project."""
    task_count, completed_task_count = _compute_task_counts(store, project["id"])
    return {
        **project,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to task."""
    return {
        **task,
        "is_overdue": _is_overdue(task),
        "project_name": _get_project_name(store, task.get("project_id")),
    }


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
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
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def list_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "due_date":
        items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_project(store, p) for p in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Set project_id to NULL on associated tasks
    for task in store[TASKS_COLLECTION].values():
        if task.get("project_id") == project_id:
            task["project_id"] = None
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


def list_project_tasks(store: dict[str, Any], project_id: str) -> Optional[list]:
    """Get all tasks for a project."""
    if project_id not in store[PROJECTS_COLLECTION]:
        return None
    
    tasks = [
        _enrich_task(store, t) 
        for t in store[TASKS_COLLECTION].values() 
        if t.get("project_id") == project_id
    ]
    return tasks


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify project exists if project_id provided
    if data.project_id and data.project_id not in store[PROJECTS_COLLECTION]:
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
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def list_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    project_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TASKS_COLLECTION].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Project filter
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        items.sort(key=lambda i: PRIORITY_ORDER.get(i.get("priority", "medium"), 1), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_task(store, t) for t in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Any]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify project exists if project_id is being updated to a non-null value
    if "project_id" in update_data and update_data["project_id"] is not None:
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


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[TASKS_COLLECTION].values())
    projects = list(store[PROJECTS_COLLECTION].values())

    # Tasks by status
    tasks_by_status = {"todo": 0, "in_progress": 0, "completed": 0, "cancelled": 0}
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

    # Projects by status
    projects_by_status = {"active": 0, "completed": 0, "on_hold": 0, "archived": 0}
    for project in projects:
        status = project.get("status", "active")
        if status in projects_by_status:
            projects_by_status[status] += 1

    # Overdue tasks
    overdue_count = sum(1 for task in tasks if _is_overdue(task))

    return {
        "total_tasks": len(tasks),
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "total_projects": len(projects),
        "projects_by_status": projects_by_status,
        "overdue_tasks": overdue_count,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[PROJECTS_COLLECTION]:
        return  # Already seeded

    today = date.today()

    # Create sample projects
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
        "description": "Migrate legacy database to cloud infrastructure",
        "status": "on_hold",
        "due_date": today + timedelta(days=90),
        "created_at": now,
        "updated_at": now,
    }

    # Create sample tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())

    store[TASKS_COLLECTION][task1_id] = {
        "id": task1_id,
        "title": "Design homepage mockup",
        "description": "Create initial wireframes and visual design for the new homepage",
        "status": "in_progress",
        "priority": "high",
        "project_id": project1_id,
        "due_date": today + timedelta(days=7),
        "created_at": now,
        "updated_at": now,
    }

    store[TASKS_COLLECTION][task2_id] = {
        "id": task2_id,
        "title": "Implement responsive navigation",
        "description": "Build mobile-friendly navigation component with hamburger menu",
        "status": "todo",
        "priority": "medium",
        "project_id": project1_id,
        "due_date": today + timedelta(days=14),
        "created_at": now,
        "updated_at": now,
    }

    store[TASKS_COLLECTION][task3_id] = {
        "id": task3_id,
        "title": "Set up React Native project",
        "description": "Initialize the mobile app project with required dependencies and configuration",
        "status": "completed",
        "priority": "urgent",
        "project_id": project2_id,
        "due_date": today - timedelta(days=5),
        "created_at": now,
        "updated_at": now,
    }

    store[TASKS_COLLECTION][task4_id] = {
        "id": task4_id,
        "title": "Review database schema",
        "description": "Analyze current database structure and identify migration requirements",
        "status": "todo",
        "priority": "low",
        "project_id": project3_id,
        "due_date": today - timedelta(days=3),
        "created_at": now,
        "updated_at": now,
    }

    store[TASKS_COLLECTION][task5_id] = {
        "id": task5_id,
        "title": "Update project documentation",
        "description": "Write comprehensive documentation for all API endpoints",
        "status": "in_progress",
        "priority": "medium",
        "project_id": None,
        "due_date": today + timedelta(days=21),
        "created_at": now,
        "updated_at": now,
    }