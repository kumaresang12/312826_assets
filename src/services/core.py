import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    MigrationTaskCreate, MigrationTaskUpdate
)
from src.database import get_store

WAVES_COLLECTION = "waves"
APPLICATIONS_COLLECTION = "applications"
TASKS_COLLECTION = "migration_tasks"


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Check name uniqueness
    for wave in store[WAVES_COLLECTION].values():
        if wave["name"] == data.name:
            return {"error": "Wave name must be unique", "status_code": 400}
    
    # Check sequence_order uniqueness
    for wave in store[WAVES_COLLECTION].values():
        if wave["sequence_order"] == data.sequence_order:
            return {"error": "Sequence order must be unique", "status_code": 400}
    
    # Validate end_date >= start_date
    if data.end_date and data.end_date < data.start_date:
        return {"error": "End date must be >= start date", "status_code": 400}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    return _enrich_wave(store, record)


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if record:
        return _enrich_wave(store, record)
    return None


def get_waves(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "sequence_order",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[WAVES_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    enriched = [_enrich_wave(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if changed
    if "name" in update_data and update_data["name"] != record["name"]:
        for wave in store[WAVES_COLLECTION].values():
            if wave["id"] != wave_id and wave["name"] == update_data["name"]:
                return {"error": "Wave name must be unique", "status_code": 400}
    
    # Check sequence_order uniqueness if changed
    if "sequence_order" in update_data and update_data["sequence_order"] != record["sequence_order"]:
        for wave in store[WAVES_COLLECTION].values():
            if wave["id"] != wave_id and wave["sequence_order"] == update_data["sequence_order"]:
                return {"error": "Sequence order must be unique", "status_code": 400}
    
    # Validate end_date >= start_date
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record.get("end_date"))
    if new_end and new_start and new_end < new_start:
        return {"error": "End date must be >= start date", "status_code": 400}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[WAVES_COLLECTION]:
        return False
    
    # Set wave_id to NULL for all applications referencing this wave
    for app in store[APPLICATIONS_COLLECTION].values():
        if app.get("wave_id") == wave_id:
            app["wave_id"] = None
            app["updated_at"] = datetime.utcnow()
    
    del store[WAVES_COLLECTION][wave_id]
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    app_count = sum(1 for app in store[APPLICATIONS_COLLECTION].values() if app.get("wave_id") == wave["id"])
    return {**wave, "application_count": app_count}


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # If wave_id provided, verify wave exists
    if data.wave_id:
        if data.wave_id not in store[WAVES_COLLECTION]:
            return {"error": "Wave not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if record:
        return _enrich_application(store, record)
    return None


def get_applications(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    wave_id: str = None,
    criticality: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by criticality
    if criticality:
        items = [i for i in items if i.get("criticality") == criticality]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    enriched = [_enrich_application(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If wave_id changed, verify new wave exists
    if "wave_id" in update_data and update_data["wave_id"] is not None:
        if update_data["wave_id"] not in store[WAVES_COLLECTION]:
            return {"error": "Wave not found", "status_code": 404}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False
    
    # Cascade delete all associated migration tasks
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("application_id") == application_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[APPLICATIONS_COLLECTION][application_id]
    return True


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    wave_name = None
    if app.get("wave_id"):
        wave = store[WAVES_COLLECTION].get(app["wave_id"])
        if wave:
            wave_name = wave["name"]
    return {**app, "wave_name": wave_name}


# Migration Task functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    # Verify application exists
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        return {"error": "Application not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if record:
        return _enrich_task(store, record)
    return None


def get_migration_tasks(
    store: dict[str, Any],
    search: str = None,
    application_id: str = None,
    status: str = None,
    assigned_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "due_date":
                return date.max if reverse else date.min
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    enriched = [_enrich_task(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    application_name = ""
    app = store[APPLICATIONS_COLLECTION].get(task.get("application_id"))
    if app:
        application_name = app["name"]
    
    # Compute is_overdue
    is_overdue = False
    due_date = task.get("due_date")
    task_status = task.get("status")
    if due_date and task_status not in ("completed", "failed"):
        today = date.today()
        if isinstance(due_date, date) and due_date < today:
            is_overdue = True
    
    return {**task, "application_name": application_name, "is_overdue": is_overdue}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    
    total_applications = len(applications)
    applications_migrated = sum(1 for a in applications if a.get("status") == "migrated")
    applications_in_progress = sum(1 for a in applications if a.get("status") == "in_progress")
    applications_not_started = sum(1 for a in applications if a.get("status") == "not_started")
    applications_failed = sum(1 for a in applications if a.get("status") == "failed")
    
    total_waves = len(waves)
    active_waves = sum(1 for w in waves if w.get("status") == "in_progress")
    
    total_tasks = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "completed")
    
    today = date.today()
    tasks_overdue = sum(
        1 for t in tasks
        if t.get("due_date") and isinstance(t["due_date"], date) and 
           t["due_date"] < today and t.get("status") not in ("completed", "failed")
    )
    
    return {
        "total_applications": total_applications,
        "applications_migrated": applications_migrated,
        "applications_in_progress": applications_in_progress,
        "applications_not_started": applications_not_started,
        "applications_failed": applications_failed,
        "total_waves": total_waves,
        "active_waves": active_waves,
        "total_tasks": total_tasks,
        "tasks_completed": tasks_completed,
        "tasks_overdue": tasks_overdue,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[WAVES_COLLECTION][wave1_id] = {
        "id": wave1_id,
        "name": "Wave 1 - Foundation",
        "description": "Initial infrastructure and low-risk applications",
        "sequence_order": 1,
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=30),
        "status": "in_progress",
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave2_id] = {
        "id": wave2_id,
        "name": "Wave 2 - Core Systems",
        "description": "Business-critical applications migration",
        "sequence_order": 2,
        "start_date": today + timedelta(days=31),
        "end_date": today + timedelta(days=90),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave3_id] = {
        "id": wave3_id,
        "name": "Wave 3 - Legacy Systems",
        "description": "Complex legacy application modernization",
        "sequence_order": 3,
        "start_date": today + timedelta(days=91),
        "end_date": today + timedelta(days=180),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create applications
    app1_id = str(uuid.uuid4())
    app2_id = str(uuid.uuid4())
    app3_id = str(uuid.uuid4())
    app4_id = str(uuid.uuid4())
    app5_id = str(uuid.uuid4())
    
    store[APPLICATIONS_COLLECTION][app1_id] = {
        "id": app1_id,
        "name": "Customer Portal",
        "description": "Web-based customer self-service portal",
        "owner": "John Smith",
        "criticality": "high",
        "status": "in_progress",
        "wave_id": wave1_id,
        "source_environment": "On-premise DC1",
        "target_environment": "AWS us-east-1",
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app2_id] = {
        "id": app2_id,
        "name": "Inventory Management System",
        "description": "Real-time inventory tracking and management",
        "owner": "Sarah Johnson",
        "criticality": "critical",
        "status": "not_started",
        "wave_id": wave2_id,
        "source_environment": "On-premise DC2",
        "target_environment": "AWS us-west-2",
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app3_id] = {
        "id": app3_id,
        "name": "HR Management Platform",
        "description": "Employee management and payroll system",
        "owner": "Mike Chen",
        "criticality": "medium",
        "status": "migrated",
        "wave_id": wave1_id,
        "source_environment": "On-premise DC1",
        "target_environment": "AWS us-east-1",
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app4_id] = {
        "id": app4_id,
        "name": "Legacy ERP System",
        "description": "Core enterprise resource planning system",
        "owner": "Lisa Wang",
        "criticality": "critical",
        "status": "not_started",
        "wave_id": wave3_id,
        "source_environment": "Mainframe",
        "target_environment": "Azure East US",
        "created_at": now,
        "updated_at": now,
    }
    
    store[APPLICATIONS_COLLECTION][app5_id] = {
        "id": app5_id,
        "name": "Marketing Analytics Dashboard",
        "description": "Business intelligence and reporting platform",
        "owner": "David Brown",
        "criticality": "low",
        "status": "not_started",
        "wave_id": None,
        "source_environment": "On-premise DC1",
        "target_environment": "GCP us-central1",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create migration tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[TASKS_COLLECTION][task1_id] = {
        "id": task1_id,
        "title": "Database Schema Migration",
        "description": "Migrate PostgreSQL database schema to AWS RDS",
        "application_id": app1_id,
        "assigned_to": "Alex Turner",
        "status": "completed",
        "due_date": today - timedelta(days=5),
        "created_at": now,
        "updated_at": now,
    }
    
    store[TASKS_COLLECTION][task2_id] = {
        "id": task2_id,
        "title": "Application Server Setup",
        "description": "Configure EC2 instances and load balancers",
        "application_id": app1_id,
        "assigned_to": "Emily Davis",
        "status": "in_progress",
        "due_date": today + timedelta(days=7),
        "created_at": now,
        "updated_at": now,
    }
    
    store[TASKS_COLLECTION][task3_id] = {
        "id": task3_id,
        "title": "Data Migration Testing",
        "description": "Validate data integrity after migration",
        "application_id": app1_id,
        "assigned_to": "Alex Turner",
        "status": "pending",
        "due_date": today + timedelta(days=14),
        "created_at": now,
        "updated_at": now,
    }
    
    store[TASKS_COLLECTION][task4_id] = {
        "id": task4_id,
        "title": "Security Audit",
        "description": "Complete security assessment for cloud deployment",
        "application_id": app2_id,
        "assigned_to": "Chris Miller",
        "status": "blocked",
        "due_date": today - timedelta(days=2),
        "created_at": now,
        "updated_at": now,
    }
    
    store[TASKS_COLLECTION][task5_id] = {
        "id": task5_id,
        "title": "Network Configuration",
        "description": "Set up VPC peering and firewall rules",
        "application_id": app3_id,
        "assigned_to": "Jennifer Lee",
        "status": "completed",
        "due_date": today - timedelta(days=10),
        "created_at": now,
        "updated_at": now,
    }