import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate
)

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"

PRIORITY_ORDER = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
STATUS_ORDER = {"todo": 0, "in_progress": 1, "review": 2, "done": 3}


def _check_project_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if project name is unique (case-insensitive)."""
    name_lower = name.lower()
    for project_id, project in store[PROJECTS_COLLECTION].items():
        if project_id != exclude_id and project.get("name", "").lower() == name_lower:
            return False
    return True


def _check_task_title_unique_in_project(store: dict[str, Any], project_id: str, title: str, exclude_id: Optional[str] = None) -> bool:
    """Check if task title is unique within a project (case-insensitive)."""
    title_lower = title.lower()
    for task_id, task in store[TASKS_COLLECTION].items():
        if task_id != exclude_id and task.get("project_id") == project_id and task.get("title", "").lower() == title_lower:
            return False
    return True


def _compute_task_counts(store: dict[str, Any], project_id: str) -> tuple[int, int]:
    """Compute task_count and completed_task_count for a project."""
    task_count = 0
    completed_count = 0
    for task in store[TASKS_COLLECTION].values():
        if task.get("project_id") == project_id:
            task_count += 1
            if task.get("status") == "done":
                completed_count += 1
    return task_count, completed_count


def _get_project_name(store: dict[str, Any], project_id: str) -> Optional[str]:
    """Get project name by ID."""
    project = store[PROJECTS_COLLECTION].get(project_id)
    return project.get("name") if project else None


def _compute_is_overdue(task: dict) -> bool:
    """Compute if a task is overdue."""
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date is None or status == "done":
        return False
    today = date.today()
    if isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < today


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to project."""
    task_count, completed_task_count = _compute_task_counts(store, project["id"])
    return {
        **project,
        "task_count": task_count,
        "completed_task_count": completed_task_count
    }


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to task."""
    return {
        **task,
        "project_name": _get_project_name(store, task.get("project_id")),
        "is_overdue": _compute_is_overdue(task)
    }


# Project CRUD functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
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


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if project is None:
        return None
    return _enrich_project(store, project)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[Union[dict, str]]:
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
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete all tasks associated with this project
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("project_id") == project_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Task CRUD functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[Union[dict, str]]:
    # Validate project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        return None
    
    # Check title uniqueness within project
    if not _check_task_title_unique_in_project(store, data.project_id, data.title):
        return "duplicate"
    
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
    if task is None:
        return None
    return _enrich_task(store, task)


def get_tasks(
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
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        items.sort(key=lambda i: PRIORITY_ORDER.get(i.get("priority", "medium"), 2), reverse=not reverse)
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Union[dict, str]]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new project_id if provided
    new_project_id = update_data.get("project_id", record.get("project_id"))
    if "project_id" in update_data and update_data["project_id"] not in store[PROJECTS_COLLECTION]:
        return "project_not_found"
    
    # Check title uniqueness if title or project_id is being updated
    new_title = update_data.get("title", record.get("title"))
    if "title" in update_data or "project_id" in update_data:
        if not _check_task_title_unique_in_project(store, new_project_id, new_title, task_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store[PROJECTS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_tasks = len(tasks)
    
    tasks_by_status = {"todo": 0, "in_progress": 0, "review": 0, "done": 0}
    tasks_by_priority = {"low": 0, "medium": 0, "high": 0, "urgent": 0}
    overdue_tasks = 0
    
    for task in tasks:
        status = task.get("status", "todo")
        priority = task.get("priority", "medium")
        
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
        
        if _compute_is_overdue(task):
            overdue_tasks += 1
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "overdue_tasks": overdue_tasks
    }


def get_recent_tasks(store: dict[str, Any], limit: int = 5) -> list[dict]:
    tasks = list(store[TASKS_COLLECTION].values())
    tasks.sort(key=lambda t: t.get("updated_at") or "", reverse=True)
    recent = tasks[:limit]
    return [_enrich_task(store, t) for t in recent]


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[PROJECTS_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample projects
    project1 = create_project(store, ProjectCreate(
        name="Website Redesign",
        description="Complete overhaul of the company website with modern design and improved UX",
        status="active",
        due_date=today + timedelta(days=60)
    ))
    
    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        description="Native iOS and Android application for customer engagement",
        status="active",
        due_date=today + timedelta(days=90)
    ))
    
    project3 = create_project(store, ProjectCreate(
        name="Database Migration",
        description="Migrate legacy database to new cloud infrastructure",
        status="on_hold",
        due_date=today + timedelta(days=30)
    ))
    
    project4 = create_project(store, ProjectCreate(
        name="Q1 Marketing Campaign",
        description="Launch marketing campaign for Q1 product releases",
        status="completed",
        due_date=today - timedelta(days=15)
    ))
    
    # Create sample tasks
    if project1:
        create_task(store, TaskCreate(
            title="Design homepage mockups",
            description="Create initial design mockups for the new homepage layout",
            status="done",
            priority="high",
            project_id=project1["id"],
            due_date=today - timedelta(days=5)
        ))
        
        create_task(store, TaskCreate(
            title="Implement responsive navigation",
            description="Build mobile-friendly navigation component",
            status="in_progress",
            priority="high",
            project_id=project1["id"],
            due_date=today + timedelta(days=7)
        ))
        
        create_task(store, TaskCreate(
            title="Set up CI/CD pipeline",
            description="Configure automated deployment pipeline for the website",
            status="todo",
            priority="medium",
            project_id=project1["id"],
            due_date=today + timedelta(days=14)
        ))
    
    if project2:
        create_task(store, TaskCreate(
            title="Create app wireframes",
            description="Design initial wireframes for all main app screens",
            status="review",
            priority="urgent",
            project_id=project2["id"],
            due_date=today - timedelta(days=2)
        ))
        
        create_task(store, TaskCreate(
            title="Set up React Native project",
            description="Initialize React Native project with required dependencies",
            status="todo",
            priority="high",
            project_id=project2["id"],
            due_date=today + timedelta(days=10)
        ))
    
    if project3:
        create_task(store, TaskCreate(
            title="Analyze current database schema",
            description="Document existing database structure and relationships",
            status="done",
            priority="medium",
            project_id=project3["id"],
            due_date=today - timedelta(days=20)
        ))
        
        create_task(store, TaskCreate(
            title="Plan migration strategy",
            description="Create detailed migration plan with rollback procedures",
            status="todo",
            priority="high",
            project_id=project3["id"],
            due_date=today + timedelta(days=5)
        ))
    
    if project4:
        create_task(store, TaskCreate(
            title="Create campaign assets",
            description="Design banners, social media posts, and email templates",
            status="done",
            priority="high",
            project_id=project4["id"],
            due_date=today - timedelta(days=30)
        ))
        
        create_task(store, TaskCreate(
            title="Launch social media ads",
            description="Deploy advertising campaigns across social platforms",
            status="done",
            priority="urgent",
            project_id=project4["id"],
            due_date=today - timedelta(days=25)
        ))