import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import ProjectCreate, ProjectUpdate, TaskCreate, TaskUpdate

_PROJECTS = "projects"
_TASKS = "tasks"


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
    store[_PROJECTS][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[_PROJECTS].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_PROJECTS].values())

    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Enrich with task counts
    enriched = [_enrich_project(store, p) for p in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdate
) -> Optional[dict]:
    record = store[_PROJECTS].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[_PROJECTS]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [
        task_id
        for task_id, task in store[_TASKS].items()
        if task.get("project_id") == project_id
    ]
    for task_id in tasks_to_delete:
        del store[_TASKS][task_id]
    
    del store[_PROJECTS][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields: task_count, completed_task_count"""
    project_id = project["id"]
    tasks = [t for t in store[_TASKS].values() if t.get("project_id") == project_id]
    task_count = len(tasks)
    completed_task_count = sum(1 for t in tasks if t.get("status") == "done")
    return {
        **project,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    status: str = None,
    priority: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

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
    reverse = order == "desc"
    
    # Priority order mapping for sorting
    priority_order = {"urgent": 4, "high": 3, "medium": 2, "low": 1}
    status_order = {"done": 4, "review": 3, "in_progress": 2, "todo": 1}
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 0)
        elif sort_by == "status":
            return status_order.get(val, 0)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Enrich with project_name and is_overdue
    enriched = [_enrich_task(store, t) for t in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(
    store: dict[str, Any], task_id: str, data: TaskUpdate
) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields: project_name, is_overdue"""
    project_id = task.get("project_id")
    project = store[_PROJECTS].get(project_id, {})
    project_name = project.get("name", "Unknown Project")
    
    # Calculate is_overdue
    due_date = task.get("due_date")
    status = task.get("status")
    today = date.today()
    
    is_overdue = False
    if due_date is not None and status != "done":
        if isinstance(due_date, date):
            is_overdue = due_date < today
    
    return {
        **task,
        "project_name": project_name,
        "is_overdue": is_overdue,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store[_PROJECTS].values())
    tasks = list(store[_TASKS].values())
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    
    total_tasks = len(tasks)
    tasks_todo = sum(1 for t in tasks if t.get("status") == "todo")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    
    # Calculate overdue tasks
    today = date.today()
    overdue_tasks = 0
    for t in tasks:
        due_date = t.get("due_date")
        status = t.get("status")
        if due_date is not None and status != "done":
            if isinstance(due_date, date) and due_date < today:
                overdue_tasks += 1
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_todo": tasks_todo,
        "tasks_in_progress": tasks_in_progress,
        "tasks_done": tasks_done,
        "overdue_tasks": overdue_tasks,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[_PROJECTS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample projects
    project1 = create_project(
        store,
        ProjectCreate(
            name="Website Redesign",
            description="Complete overhaul of the company website with new branding and improved UX",
            status="active",
            due_date=today + timedelta(days=30),
        ),
    )
    
    project2 = create_project(
        store,
        ProjectCreate(
            name="Mobile App Development",
            description="Develop iOS and Android applications for customer engagement",
            status="active",
            due_date=today + timedelta(days=60),
        ),
    )
    
    project3 = create_project(
        store,
        ProjectCreate(
            name="API Integration",
            description="Integrate third-party payment and analytics APIs",
            status="on_hold",
            due_date=today + timedelta(days=45),
        ),
    )
    
    project4 = create_project(
        store,
        ProjectCreate(
            name="Database Migration",
            description="Migrate legacy database to cloud infrastructure",
            status="completed",
            due_date=today - timedelta(days=10),
        ),
    )
    
    # Create sample tasks for Website Redesign
    create_task(
        store,
        TaskCreate(
            title="Design homepage mockups",
            description="Create initial design mockups for the new homepage layout",
            project_id=project1["id"],
            status="done",
            priority="high",
            due_date=today - timedelta(days=5),
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Implement responsive navigation",
            description="Build mobile-friendly navigation component",
            project_id=project1["id"],
            status="in_progress",
            priority="high",
            due_date=today + timedelta(days=3),
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Optimize images for web",
            description="Compress and optimize all images for faster loading",
            project_id=project1["id"],
            status="todo",
            priority="medium",
            due_date=today + timedelta(days=10),
        ),
    )
    
    # Create sample tasks for Mobile App Development
    create_task(
        store,
        TaskCreate(
            title="Set up React Native project",
            description="Initialize the React Native project with proper configuration",
            project_id=project2["id"],
            status="done",
            priority="high",
            due_date=today - timedelta(days=15),
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Implement user authentication",
            description="Build login, registration, and password reset flows",
            project_id=project2["id"],
            status="in_progress",
            priority="urgent",
            due_date=today - timedelta(days=2),  # Overdue
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Design app icon and splash screen",
            description="Create branded app icon and splash screen graphics",
            project_id=project2["id"],
            status="review",
            priority="medium",
            due_date=today + timedelta(days=5),
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Implement push notifications",
            description="Set up Firebase Cloud Messaging for push notifications",
            project_id=project2["id"],
            status="todo",
            priority="low",
            due_date=today + timedelta(days=20),
        ),
    )
    
    # Create sample tasks for API Integration
    create_task(
        store,
        TaskCreate(
            title="Research payment gateway options",
            description="Compare Stripe, PayPal, and Square for payment processing",
            project_id=project3["id"],
            status="done",
            priority="high",
            due_date=today - timedelta(days=20),
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Implement Stripe integration",
            description="Integrate Stripe API for payment processing",
            project_id=project3["id"],
            status="todo",
            priority="high",
            due_date=today + timedelta(days=15),
        ),
    )
    
    # Create sample tasks for Database Migration (completed project)
    create_task(
        store,
        TaskCreate(
            title="Export legacy database",
            description="Create complete backup and export of legacy database",
            project_id=project4["id"],
            status="done",
            priority="urgent",
            due_date=today - timedelta(days=25),
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Set up cloud database instance",
            description="Configure AWS RDS instance with proper security settings",
            project_id=project4["id"],
            status="done",
            priority="high",
            due_date=today - timedelta(days=20),
        ),
    )
    
    create_task(
        store,
        TaskCreate(
            title="Migrate and verify data",
            description="Transfer all data and verify integrity",
            project_id=project4["id"],
            status="done",
            priority="urgent",
            due_date=today - timedelta(days=12),
        ),
    )