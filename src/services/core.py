import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate
)
from src.database import get_store

_PROJECTS = "projects"
_TASKS = "tasks"


def _compute_is_overdue(task: dict) -> bool:
    """Check if a task is overdue: has due_date, due_date < today, and status != 'done'."""
    due_date = task.get("due_date")
    if not due_date:
        return False
    if task.get("status") == "done":
        return False
    today = date.today()
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < today


def _get_task_count(store: dict[str, Any], project_id: str) -> int:
    """Count tasks for a given project."""
    tasks = store.get(_TASKS, {})
    return sum(1 for t in tasks.values() if t.get("project_id") == project_id)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add task_count to project."""
    enriched = dict(project)
    enriched["task_count"] = _get_task_count(store, project["id"])
    return enriched


def _enrich_task(task: dict) -> dict:
    """Add is_overdue to task."""
    enriched = dict(task)
    enriched["is_overdue"] = _compute_is_overdue(task)
    return enriched


# Project CRUD
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name.strip(),
        "description": data.description,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store[_PROJECTS][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[_PROJECTS].get(project_id)
    if project:
        return _enrich_project(store, project)
    return None


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PROJECTS].values())

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Validate sort_by
    valid_sort_fields = ["name", "status", "created_at", "updated_at"]
    if sort_by not in valid_sort_fields:
        sort_by = "created_at"

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    if page < 1:
        page = 1
    if page_size > 100:
        page_size = 100
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with task_count
    enriched = [_enrich_project(store, p) for p in paginated]

    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[_PROJECTS].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "name" and value is not None:
            record[field] = value.strip()
        else:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS]:
        return False
    
    # Cascade delete tasks
    task_ids_to_delete = [
        tid for tid, task in store[_TASKS].items()
        if task.get("project_id") == project_id
    ]
    for tid in task_ids_to_delete:
        del store[_TASKS][tid]
    
    del store[_PROJECTS][project_id]
    return True


# Task CRUD
def create_task(store: dict[str, Any], project_id: str, data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "project_id": project_id,
        "title": data.title.strip(),
        "description": data.description,
        "status": data.status,
        "priority": data.priority,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    return _enrich_task(record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if task:
        return _enrich_task(task)
    return None


def get_project_tasks(
    store: dict[str, Any],
    project_id: str,
    status: Optional[str] = None,
    priority: Optional[str] = None
) -> list:
    items = [t for t in store[_TASKS].values() if t.get("project_id") == project_id]

    if status:
        items = [t for t in items if t.get("status") == status]

    if priority:
        items = [t for t in items if t.get("priority") == priority]

    return [_enrich_task(t) for t in items]


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "title" and value is not None:
            record[field] = value.strip()
        else:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store[_PROJECTS].values())
    tasks = list(store[_TASKS].values())

    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    completed_projects = sum(1 for p in projects if p.get("status") == "completed")

    total_tasks = len(tasks)
    tasks_todo = sum(1 for t in tasks if t.get("status") == "todo")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")

    today = date.today()
    overdue_tasks = 0
    for task in tasks:
        due_date = task.get("due_date")
        if due_date and task.get("status") != "done":
            if isinstance(due_date, str):
                due_date = date.fromisoformat(due_date)
            if due_date < today:
                overdue_tasks += 1

    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "completed_projects": completed_projects,
        "total_tasks": total_tasks,
        "tasks_todo": tasks_todo,
        "tasks_in_progress": tasks_in_progress,
        "tasks_done": tasks_done,
        "overdue_tasks": overdue_tasks
    }


def get_recent_projects(store: dict[str, Any], limit: int = 5) -> list:
    projects = list(store[_PROJECTS].values())
    projects.sort(key=lambda p: p.get("updated_at") or "", reverse=True)
    recent = projects[:limit]
    return [_enrich_project(store, p) for p in recent]


def get_recent_tasks(store: dict[str, Any], limit: int = 5) -> list:
    tasks = list(store[_TASKS].values())
    tasks.sort(key=lambda t: t.get("updated_at") or "", reverse=True)
    recent = tasks[:limit]

    result = []
    for task in recent:
        project = store[_PROJECTS].get(task.get("project_id"))
        project_name = project.get("name", "Unknown") if project else "Unknown"
        enriched = _enrich_task(task)
        enriched["project_name"] = project_name
        result.append(enriched)
    return result


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PROJECTS]:
        return  # Already seeded

    today = date.today()

    # Create projects
    p1_id = str(uuid.uuid4())
    p2_id = str(uuid.uuid4())
    p3_id = str(uuid.uuid4())
    p4_id = str(uuid.uuid4())

    now = datetime.utcnow()

    store[_PROJECTS][p1_id] = {
        "id": p1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of the company website with modern design and improved UX.",
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }

    store[_PROJECTS][p2_id] = {
        "id": p2_id,
        "name": "Mobile App Development",
        "description": "Build a cross-platform mobile application for iOS and Android.",
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }

    store[_PROJECTS][p3_id] = {
        "id": p3_id,
        "name": "Data Migration Project",
        "description": "Migrate legacy database to new cloud infrastructure.",
        "status": "completed",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=15),
    }

    store[_PROJECTS][p4_id] = {
        "id": p4_id,
        "name": "API Integration",
        "description": "Integrate third-party payment and shipping APIs.",
        "status": "on_hold",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=5),
    }

    # Create tasks for Website Redesign
    t1_id = str(uuid.uuid4())
    store[_TASKS][t1_id] = {
        "id": t1_id,
        "project_id": p1_id,
        "title": "Design homepage mockup",
        "description": "Create wireframes and visual designs for the new homepage.",
        "status": "done",
        "priority": "high",
        "due_date": today - timedelta(days=10),
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5),
    }

    t2_id = str(uuid.uuid4())
    store[_TASKS][t2_id] = {
        "id": t2_id,
        "project_id": p1_id,
        "title": "Implement responsive navigation",
        "description": "Build mobile-friendly navigation menu.",
        "status": "in_progress",
        "priority": "medium",
        "due_date": today + timedelta(days=5),
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=1),
    }

    t3_id = str(uuid.uuid4())
    store[_TASKS][t3_id] = {
        "id": t3_id,
        "project_id": p1_id,
        "title": "Set up analytics tracking",
        "description": "Integrate Google Analytics and conversion tracking.",
        "status": "todo",
        "priority": "low",
        "due_date": today + timedelta(days=14),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }

    # Create tasks for Mobile App Development
    t4_id = str(uuid.uuid4())
    store[_TASKS][t4_id] = {
        "id": t4_id,
        "project_id": p2_id,
        "title": "Set up React Native project",
        "description": "Initialize project structure and configure development environment.",
        "status": "done",
        "priority": "high",
        "due_date": today - timedelta(days=20),
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=18),
    }

    t5_id = str(uuid.uuid4())
    store[_TASKS][t5_id] = {
        "id": t5_id,
        "project_id": p2_id,
        "title": "Implement user authentication",
        "description": "Build login, registration, and password reset flows.",
        "status": "in_progress",
        "priority": "high",
        "due_date": today - timedelta(days=2),  # Overdue
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=1),
    }

    t6_id = str(uuid.uuid4())
    store[_TASKS][t6_id] = {
        "id": t6_id,
        "project_id": p2_id,
        "title": "Design app icons and splash screen",
        "description": "Create visual assets for app stores.",
        "status": "todo",
        "priority": "medium",
        "due_date": today + timedelta(days=21),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }

    # Create tasks for Data Migration (completed project)
    t7_id = str(uuid.uuid4())
    store[_TASKS][t7_id] = {
        "id": t7_id,
        "project_id": p3_id,
        "title": "Export legacy data",
        "description": "Extract all data from the legacy system.",
        "status": "done",
        "priority": "high",
        "due_date": today - timedelta(days=60),
        "created_at": now - timedelta(days=85),
        "updated_at": now - timedelta(days=55),
    }

    t8_id = str(uuid.uuid4())
    store[_TASKS][t8_id] = {
        "id": t8_id,
        "project_id": p3_id,
        "title": "Validate migrated data",
        "description": "Run integrity checks on the migrated data.",
        "status": "done",
        "priority": "high",
        "due_date": today - timedelta(days=30),
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=20),
    }

    # Create tasks for API Integration (on hold)
    t9_id = str(uuid.uuid4())
    store[_TASKS][t9_id] = {
        "id": t9_id,
        "project_id": p4_id,
        "title": "Research payment gateway options",
        "description": "Compare Stripe, PayPal, and Square APIs.",
        "status": "done",
        "priority": "medium",
        "due_date": today - timedelta(days=8),
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=6),
    }

    t10_id = str(uuid.uuid4())
    store[_TASKS][t10_id] = {
        "id": t10_id,
        "project_id": p4_id,
        "title": "Implement Stripe integration",
        "description": "Build payment processing with Stripe API.",
        "status": "todo",
        "priority": "high",
        "due_date": today - timedelta(days=3),  # Overdue
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=5),
    }