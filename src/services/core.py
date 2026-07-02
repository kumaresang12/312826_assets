import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
)
from src.database import get_store

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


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

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Enrich with task_count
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
    # Dissociate all tasks from this project
    for task in store[TASKS_COLLECTION].values():
        if task.get("project_id") == project_id:
            task["project_id"] = None
            task["updated_at"] = datetime.utcnow()
    del store[PROJECTS_COLLECTION][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    task_count = sum(
        1 for t in store[TASKS_COLLECTION].values()
        if t.get("project_id") == project["id"]
    )
    return {**project, "task_count": task_count}


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "status": data.status,
        "priority": data.priority,
        "due_date": data.due_date,
        "project_id": data.project_id,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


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

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"urgent": 4, "high": 3, "medium": 2, "low": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Enrich with project_name and is_overdue
    enriched = [_enrich_task(store, t) for t in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def list_project_tasks(store: dict[str, Any], project_id: str) -> list:
    tasks = [
        t for t in store[TASKS_COLLECTION].values()
        if t.get("project_id") == project_id
    ]
    return [_enrich_task(store, t) for t in tasks]


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    project_name = None
    if task.get("project_id"):
        project = store[PROJECTS_COLLECTION].get(task["project_id"])
        if project:
            project_name = project.get("name")

    today = date.today()
    is_overdue = False
    if task.get("due_date") and task.get("status") != "done":
        task_due_date = task["due_date"]
        if isinstance(task_due_date, date):
            is_overdue = task_due_date < today

    return {**task, "project_name": project_name, "is_overdue": is_overdue}


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[TASKS_COLLECTION].values())
    projects = list(store[PROJECTS_COLLECTION].values())

    total_tasks = len(tasks)
    total_projects = len(projects)

    tasks_by_status = {"todo": 0, "in_progress": 0, "review": 0, "done": 0}
    tasks_by_priority = {"low": 0, "medium": 0, "high": 0, "urgent": 0}

    today = date.today()
    overdue_count = 0

    for task in tasks:
        status = task.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1

        priority = task.get("priority", "medium")
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1

        if task.get("due_date") and task.get("status") != "done":
            task_due_date = task["due_date"]
            if isinstance(task_due_date, date) and task_due_date < today:
                overdue_count += 1

    # Recent tasks - 5 most recent by created_at
    sorted_tasks = sorted(tasks, key=lambda t: t.get("created_at") or "", reverse=True)
    recent_tasks = [_enrich_task(store, t) for t in sorted_tasks[:5]]

    return {
        "total_tasks": total_tasks,
        "total_projects": total_projects,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "overdue_tasks": overdue_count,
        "recent_tasks": recent_tasks,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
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
        "description": "Complete overhaul of the company website with modern UI/UX",
        "status": "active",
        "due_date": today + timedelta(days=30),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }

    store[PROJECTS_COLLECTION][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Native mobile application for iOS and Android platforms",
        "status": "active",
        "due_date": today + timedelta(days=60),
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=5),
    }

    store[PROJECTS_COLLECTION][project3_id] = {
        "id": project3_id,
        "name": "Q4 Marketing Campaign",
        "description": "End of year marketing push across all channels",
        "status": "on_hold",
        "due_date": today + timedelta(days=90),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=15),
    }

    # Create sample tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())

    store[TASKS_COLLECTION][task1_id] = {
        "id": task1_id,
        "title": "Design homepage mockups",
        "description": "Create wireframes and high-fidelity mockups for the new homepage",
        "status": "in_progress",
        "priority": "high",
        "due_date": today + timedelta(days=7),
        "project_id": project1_id,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }

    store[TASKS_COLLECTION][task2_id] = {
        "id": task2_id,
        "title": "Set up CI/CD pipeline",
        "description": "Configure automated testing and deployment for the mobile app",
        "status": "todo",
        "priority": "medium",
        "due_date": today + timedelta(days=14),
        "project_id": project2_id,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }

    store[TASKS_COLLECTION][task3_id] = {
        "id": task3_id,
        "title": "Review content strategy",
        "description": "Analyze current content and propose improvements",
        "status": "review",
        "priority": "medium",
        "due_date": today - timedelta(days=2),  # Overdue
        "project_id": project1_id,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=2),
    }

    store[TASKS_COLLECTION][task4_id] = {
        "id": task4_id,
        "title": "User authentication module",
        "description": "Implement secure login and registration flow",
        "status": "done",
        "priority": "urgent",
        "due_date": today - timedelta(days=5),
        "project_id": project2_id,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=6),
    }

    store[TASKS_COLLECTION][task5_id] = {
        "id": task5_id,
        "title": "Budget planning for campaign",
        "description": "Prepare detailed budget breakdown for marketing activities",
        "status": "todo",
        "priority": "low",
        "due_date": today + timedelta(days=45),
        "project_id": project3_id,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }