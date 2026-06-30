import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import ProjectCreate, ProjectUpdate, TaskCreate, TaskUpdate
from src.database import get_store

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"

PRIORITY_ORDER = {"high": 3, "medium": 2, "low": 1}


def _is_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _get_task_counts(store: dict[str, Any], project_id: str) -> tuple[int, int]:
    """Get total task count and completed task count for a project."""
    tasks = store[TASKS_COLLECTION].values()
    project_tasks = [t for t in tasks if t.get("project_id") == project_id]
    total = len(project_tasks)
    completed = sum(1 for t in project_tasks if t.get("status") == "done")
    return total, completed


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to a project."""
    task_count, completed_task_count = _get_task_counts(store, project["id"])
    return {
        **project,
        "task_count": task_count,
        "completed_task_count": completed_task_count
    }


def _get_project_name(store: dict[str, Any], project_id: Optional[str]) -> Optional[str]:
    """Get project name by ID."""
    if not project_id:
        return None
    project = store[PROJECTS_COLLECTION].get(project_id)
    return project.get("name") if project else None


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to a task."""
    return {
        **task,
        "project_name": _get_project_name(store, task.get("project_id")),
        "is_overdue": _is_overdue(task)
    }


def _check_project_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if project name is unique (case-insensitive)."""
    name_lower = name.lower()
    for project_id, project in store[PROJECTS_COLLECTION].items():
        if exclude_id and project_id == exclude_id:
            continue
        if project.get("name", "").lower() == name_lower:
            return False
    return True


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    """Create a new project."""
    if not _check_project_name_unique(store, data.name):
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


def list_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List projects with filtering, sorting, and pagination."""
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    
    # Status filter
    if status:
        items = [p for p in items if p.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "due_date":
        items.sort(key=lambda p: (p.get(sort_by) is None, p.get(sort_by) or ""), reverse=reverse)
    else:
        items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get a single project by ID."""
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[Union[dict, str]]:
    """Update a project."""
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data and not _check_project_name_unique(store, update_data["name"], project_id):
        return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and set associated tasks' project_id to NULL."""
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Set project_id to NULL for all associated tasks
    for task in store[TASKS_COLLECTION].values():
        if task.get("project_id") == project_id:
            task["project_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    """Create a new task."""
    # Verify project exists if project_id is provided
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
    """List tasks with filtering, sorting, and pagination."""
    items = list(store[TASKS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [t for t in items if search_lower in t.get("title", "").lower()]
    
    # Project filter
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    
    # Status filter
    if status:
        items = [t for t in items if t.get("status") == status]
    
    # Priority filter
    if priority:
        items = [t for t in items if t.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "priority":
        items.sort(key=lambda t: PRIORITY_ORDER.get(t.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda t: (t.get(sort_by) is None, t.get(sort_by) or ""), reverse=reverse)
    else:
        items.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single task by ID."""
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Union[dict, str]]:
    """Update a task."""
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify project exists if project_id is being updated
    if "project_id" in update_data and update_data["project_id"] is not None:
        if update_data["project_id"] not in store[PROJECTS_COLLECTION]:
            return "project_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    projects = list(store[PROJECTS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    
    total_tasks = len(tasks)
    tasks_todo = sum(1 for t in tasks if t.get("status") == "todo")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    overdue_tasks = sum(1 for t in tasks if _is_overdue(t))
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_todo": tasks_todo,
        "tasks_in_progress": tasks_in_progress,
        "tasks_done": tasks_done,
        "overdue_tasks": overdue_tasks
    }


def get_recent_tasks(store: dict[str, Any], limit: int = 5) -> list[dict]:
    """Get the most recently updated tasks."""
    tasks = list(store[TASKS_COLLECTION].values())
    tasks.sort(key=lambda t: t.get("updated_at") or "", reverse=True)
    recent = tasks[:limit]
    return [_enrich_task(store, t) for t in recent]


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PROJECTS_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample projects
    project1 = create_project(store, ProjectCreate(
        name="Website Redesign",
        description="Complete overhaul of the company website with modern design",
        status="active",
        due_date=today + timedelta(days=30)
    ))
    
    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        description="Build native iOS and Android applications",
        status="active",
        due_date=today + timedelta(days=60)
    ))
    
    project3 = create_project(store, ProjectCreate(
        name="Q3 Marketing Campaign",
        description="Marketing initiatives for Q3 2024",
        status="completed",
        due_date=today - timedelta(days=15)
    ))
    
    project4 = create_project(store, ProjectCreate(
        name="Internal Tools Migration",
        description="Migrate legacy internal tools to cloud infrastructure",
        status="archived",
        due_date=None
    ))
    
    # Create sample tasks
    if project1:
        create_task(store, TaskCreate(
            title="Design homepage mockups",
            description="Create initial design mockups for the new homepage",
            status="done",
            priority="high",
            project_id=project1["id"],
            due_date=today - timedelta(days=5)
        ))
        
        create_task(store, TaskCreate(
            title="Implement responsive navigation",
            description="Build responsive navigation menu component",
            status="in_progress",
            priority="high",
            project_id=project1["id"],
            due_date=today + timedelta(days=7)
        ))
        
        create_task(store, TaskCreate(
            title="Set up CI/CD pipeline",
            description="Configure automated deployment pipeline",
            status="todo",
            priority="medium",
            project_id=project1["id"],
            due_date=today + timedelta(days=14)
        ))
    
    if project2:
        create_task(store, TaskCreate(
            title="Define app architecture",
            description="Document technical architecture for mobile apps",
            status="done",
            priority="high",
            project_id=project2["id"],
            due_date=today - timedelta(days=10)
        ))
        
        create_task(store, TaskCreate(
            title="Build authentication module",
            description="Implement user authentication with OAuth",
            status="in_progress",
            priority="high",
            project_id=project2["id"],
            due_date=today + timedelta(days=3)
        ))
        
        create_task(store, TaskCreate(
            title="Design push notification system",
            description="Plan and design push notification infrastructure",
            status="todo",
            priority="medium",
            project_id=project2["id"],
            due_date=today + timedelta(days=21)
        ))
    
    if project3:
        create_task(store, TaskCreate(
            title="Create social media content calendar",
            description="Plan content for all social media platforms",
            status="done",
            priority="medium",
            project_id=project3["id"],
            due_date=today - timedelta(days=20)
        ))
    
    # Task without project (orphan task)
    create_task(store, TaskCreate(
        title="Review quarterly OKRs",
        description="Prepare and review team OKRs for next quarter",
        status="todo",
        priority="low",
        project_id=None,
        due_date=today - timedelta(days=2)  # This will be overdue
    ))
    
    create_task(store, TaskCreate(
        title="Update team documentation",
        description="Refresh onboarding and process documentation",
        status="todo",
        priority="low",
        project_id=None,
        due_date=today + timedelta(days=30)
    ))