import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    WaveCreate, WaveUpdate,
    TaskCreate, TaskUpdate
)
from src.database import get_store

_APPLICATIONS = "applications"
_WAVES = "waves"
_TASKS = "tasks"


def _compute_application_fields(store: dict[str, Any], app_id: str) -> dict:
    """Compute total_waves, completed_waves, and progress_percent for an application."""
    waves = [w for w in store[_WAVES].values() if w.get("application_id") == app_id]
    total_waves = len(waves)
    completed_waves = sum(1 for w in waves if w.get("status") == "completed")
    
    wave_ids = [w["id"] for w in waves]
    tasks = [t for t in store[_TASKS].values() if t.get("wave_id") in wave_ids]
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    
    progress_percent = 0
    if total_tasks > 0:
        progress_percent = int((completed_tasks / total_tasks) * 100)
    
    return {
        "total_waves": total_waves,
        "completed_waves": completed_waves,
        "progress_percent": progress_percent
    }


def _compute_wave_fields(store: dict[str, Any], wave_id: str) -> dict:
    """Compute total_tasks and completed_tasks for a wave."""
    tasks = [t for t in store[_TASKS].values() if t.get("wave_id") == wave_id]
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks
    }


def _compute_is_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date is None:
        return False
    if status == "completed":
        return False
    today = date.today()
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    return due_date < today


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    """Add computed fields to application record."""
    computed = _compute_application_fields(store, app["id"])
    return {**app, **computed}


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields and application_name to wave record."""
    computed = _compute_wave_fields(store, wave["id"])
    app = store[_APPLICATIONS].get(wave.get("application_id"), {})
    application_name = app.get("name", "")
    return {**wave, **computed, "application_name": application_name}


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields, wave_name, and application_name to task record."""
    wave = store[_WAVES].get(task.get("wave_id"), {})
    wave_name = wave.get("name", "")
    app = store[_APPLICATIONS].get(wave.get("application_id"), {})
    application_name = app.get("name", "")
    is_overdue = _compute_is_overdue(task)
    return {**task, "wave_name": wave_name, "application_name": application_name, "is_overdue": is_overdue}


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    """Create a new application. Returns None if name already exists."""
    for app in store[_APPLICATIONS].values():
        if app.get("name") == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[_APPLICATIONS][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get an application by ID."""
    record = store[_APPLICATIONS].get(application_id)
    if record is None:
        return None
    return _enrich_application(store, record)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List applications with filtering, sorting, and pagination."""
    items = list(store[_APPLICATIONS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    enriched = [_enrich_application(store, i) for i in items]
    
    reverse = (order == "desc")
    if sort_by == "progress_percent":
        enriched.sort(key=lambda i: i.get("progress_percent", 0), reverse=reverse)
    else:
        enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_application(
    store: dict[str, Any],
    application_id: str,
    data: ApplicationUpdate
) -> Optional[Union[dict, str]]:
    """Update an application. Returns None if not found, 'duplicate' if name conflict."""
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record.get("name"):
        for app in store[_APPLICATIONS].values():
            if app.get("name") == update_data["name"] and app["id"] != application_id:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    """Delete an application and cascade to waves and tasks."""
    if application_id not in store[_APPLICATIONS]:
        return False
    
    wave_ids_to_delete = [
        w["id"] for w in store[_WAVES].values()
        if w.get("application_id") == application_id
    ]
    
    for wave_id in wave_ids_to_delete:
        task_ids_to_delete = [
            t["id"] for t in store[_TASKS].values()
            if t.get("wave_id") == wave_id
        ]
        for task_id in task_ids_to_delete:
            del store[_TASKS][task_id]
        del store[_WAVES][wave_id]
    
    del store[_APPLICATIONS][application_id]
    return True


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> Optional[Union[dict, str]]:
    """Create a new wave. Returns None if application not found, 'duplicate' if wave_number conflict."""
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    for wave in store[_WAVES].values():
        if (wave.get("application_id") == data.application_id and
            wave.get("wave_number") == data.wave_number):
            return "duplicate"
    
    if data.start_date and data.end_date and data.end_date < data.start_date:
        return "invalid_dates"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[_WAVES][record_id] = record
    return _enrich_wave(store, record)


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get a wave by ID."""
    record = store[_WAVES].get(wave_id)
    if record is None:
        return None
    return _enrich_wave(store, record)


def get_waves(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "wave_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List waves with filtering, sorting, and pagination."""
    items = list(store[_WAVES].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    enriched = [_enrich_wave(store, i) for i in items]
    
    reverse = (order == "desc")
    enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_wave(
    store: dict[str, Any],
    wave_id: str,
    data: WaveUpdate
) -> Optional[Union[dict, str]]:
    """Update a wave. Returns None if not found, 'duplicate' if wave_number conflict."""
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_wave_number = update_data.get("wave_number", record.get("wave_number"))
    if new_wave_number != record.get("wave_number"):
        for wave in store[_WAVES].values():
            if (wave.get("application_id") == record.get("application_id") and
                wave.get("wave_number") == new_wave_number and
                wave["id"] != wave_id):
                return "duplicate"
    
    test_start = update_data.get("start_date", record.get("start_date"))
    test_end = update_data.get("end_date", record.get("end_date"))
    if test_start and test_end and test_end < test_start:
        return "invalid_dates"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    """Delete a wave and cascade to tasks."""
    if wave_id not in store[_WAVES]:
        return False
    
    task_ids_to_delete = [
        t["id"] for t in store[_TASKS].values()
        if t.get("wave_id") == wave_id
    ]
    for task_id in task_ids_to_delete:
        del store[_TASKS][task_id]
    
    del store[_WAVES][wave_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    """Create a new task. Returns None if wave not found."""
    if data.wave_id not in store[_WAVES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store[_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a task by ID."""
    record = store[_TASKS].get(task_id)
    if record is None:
        return None
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List tasks with filtering, sorting, and pagination."""
    items = list(store[_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    enriched = [_enrich_task(store, i) for i in items]
    
    reverse = (order == "desc")
    enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_task(
    store: dict[str, Any],
    task_id: str,
    data: TaskUpdate
) -> Optional[dict]:
    """Update a task. Returns None if not found."""
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# Dashboard function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    applications = list(store[_APPLICATIONS].values())
    waves = list(store[_WAVES].values())
    tasks = list(store[_TASKS].values())
    
    total_applications = len(applications)
    applications_in_progress = sum(1 for a in applications if a.get("status") == "in_progress")
    applications_completed = sum(1 for a in applications if a.get("status") == "completed")
    
    total_waves = len(waves)
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    
    total_tasks = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "completed")
    tasks_blocked = sum(1 for t in tasks if t.get("status") == "blocked")
    tasks_overdue = sum(1 for t in tasks if _compute_is_overdue(t))
    
    overall_progress_percent = 0
    if total_tasks > 0:
        overall_progress_percent = int((tasks_completed / total_tasks) * 100)
    
    return {
        "total_applications": total_applications,
        "applications_in_progress": applications_in_progress,
        "applications_completed": applications_completed,
        "total_waves": total_waves,
        "waves_in_progress": waves_in_progress,
        "waves_completed": waves_completed,
        "total_tasks": total_tasks,
        "tasks_completed": tasks_completed,
        "tasks_blocked": tasks_blocked,
        "tasks_overdue": tasks_overdue,
        "overall_progress_percent": overall_progress_percent
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_APPLICATIONS]:
        return
    
    today = date.today()
    
    # Create applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application for account management and service requests",
        status="in_progress",
        target_completion_date=today + timedelta(days=180),
        tech_lead="Sarah Chen"
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        name="Admin Dashboard",
        description="Internal administration dashboard for managing users and system configuration",
        status="not_started",
        target_completion_date=today + timedelta(days=270),
        tech_lead="Mike Johnson"
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        name="Reporting Module",
        description="Business intelligence and reporting module with charts and data exports",
        status="in_progress",
        target_completion_date=today + timedelta(days=120),
        tech_lead="Emily Rodriguez"
    )
    app3 = create_application(store, app3_data)
    
    # Create waves for Customer Portal
    wave1_data = WaveCreate(
        application_id=app1["id"],
        name="Foundation Setup",
        wave_number=1,
        description="Set up React project structure, routing, and authentication",
        status="completed",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        rollout_percentage=100
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        application_id=app1["id"],
        name="Core Components",
        wave_number=2,
        description="Migrate shared components and state management",
        status="in_progress",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        rollout_percentage=50
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        application_id=app1["id"],
        name="Feature Pages",
        wave_number=3,
        description="Migrate main feature pages and business logic",
        status="planned",
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=90),
        rollout_percentage=0
    )
    wave3 = create_wave(store, wave3_data)
    
    # Create waves for Reporting Module
    wave4_data = WaveCreate(
        application_id=app3["id"],
        name="Chart Migration",
        wave_number=1,
        description="Migrate chart components to React with recharts",
        status="in_progress",
        start_date=today - timedelta(days=14),
        end_date=today + timedelta(days=30),
        rollout_percentage=30
    )
    wave4 = create_wave(store, wave4_data)
    
    # Create tasks for waves
    task1_data = TaskCreate(
        wave_id=wave1["id"],
        title="Set up React project with Vite",
        description="Initialize new React project using Vite bundler with TypeScript configuration",
        status="completed",
        priority="high",
        assignee="Alex Kim",
        due_date=today - timedelta(days=50),
        estimated_hours=8.0
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        wave_id=wave1["id"],
        title="Configure React Router",
        description="Set up client-side routing matching existing Angular routes",
        status="completed",
        priority="high",
        assignee="Alex Kim",
        due_date=today - timedelta(days=45),
        estimated_hours=4.0
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        wave_id=wave2["id"],
        title="Migrate Button component",
        description="Convert Angular Button component to React with all variants",
        status="completed",
        priority="medium",
        assignee="Jordan Lee",
        due_date=today - timedelta(days=20),
        estimated_hours=3.0
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        wave_id=wave2["id"],
        title="Migrate Form components",
        description="Convert form input components including validation",
        status="in_progress",
        priority="high",
        assignee="Jordan Lee",
        due_date=today + timedelta(days=7),
        estimated_hours=16.0
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        wave_id=wave2["id"],
        title="Set up Redux Toolkit",
        description="Configure Redux Toolkit store and migrate NgRx patterns",
        status="in_review",
        priority="high",
        assignee="Sarah Chen",
        due_date=today + timedelta(days=3),
        estimated_hours=12.0
    )
    create_task(store, task5_data)
    
    task6_data = TaskCreate(
        wave_id=wave3["id"],
        title="Migrate Account Settings page",
        description="Convert account settings page with all tabs and forms",
        status="todo",
        priority="medium",
        assignee="Chris Taylor",
        due_date=today + timedelta(days=45),
        estimated_hours=24.0
    )
    create_task(store, task6_data)
    
    task7_data = TaskCreate(
        wave_id=wave4["id"],
        title="Migrate Bar Chart component",
        description="Convert bar chart from ng2-charts to recharts",
        status="in_progress",
        priority="high",
        assignee="Emily Rodriguez",
        due_date=today + timedelta(days=10),
        estimated_hours=8.0
    )
    create_task(store, task7_data)
    
    task8_data = TaskCreate(
        wave_id=wave4["id"],
        title="Migrate Line Chart component",
        description="Convert line chart with time series support",
        status="blocked",
        priority="high",
        assignee="Emily Rodriguez",
        due_date=today - timedelta(days=2),
        estimated_hours=10.0
    )
    create_task(store, task8_data)