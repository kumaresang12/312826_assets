import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    TaskCreate, TaskUpdate,
    ApplicationsByStatus, WavesByStatus, TasksByStatus, DashboardSummary
)

WAVES_COLLECTION = "waves"
APPLICATIONS_COLLECTION = "applications"
TASKS_COLLECTION = "tasks"


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> Optional[dict]:
    # Check wave_number uniqueness
    for wave in store[WAVES_COLLECTION].values():
        if wave["wave_number"] == data.wave_number:
            return None
    
    # Validate date constraints
    if data.start_date and data.end_date and data.end_date < data.start_date:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    
    # Add computed field
    record["application_count"] = _count_applications_for_wave(store, record_id)
    return record


def get_waves(store: dict[str, Any], status: str = None, sort_by: str = "wave_number", order: str = "asc") -> dict:
    items = list(store[WAVES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Add computed fields
    for item in items:
        item["application_count"] = _count_applications_for_wave(store, item["id"])
    
    return {
        "items": items,
        "total": len(items)
    }


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if record:
        record["application_count"] = _count_applications_for_wave(store, wave_id)
    return record


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[Any]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check date constraints
    start_date = update_data.get("start_date", record.get("start_date"))
    end_date = update_data.get("end_date", record.get("end_date"))
    if start_date and end_date and end_date < start_date:
        return "date_error"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    record["application_count"] = _count_applications_for_wave(store, wave_id)
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> str:
    if wave_id not in store[WAVES_COLLECTION]:
        return "not_found"
    
    # Check if any applications reference this wave
    for app in store[APPLICATIONS_COLLECTION].values():
        if app.get("wave_id") == wave_id:
            return "has_applications"
    
    del store[WAVES_COLLECTION][wave_id]
    return "deleted"


def _count_applications_for_wave(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for app in store[APPLICATIONS_COLLECTION].values() if app.get("wave_id") == wave_id)


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    # Verify wave exists
    if data.wave_id not in store[WAVES_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    
    # Add computed fields
    wave = store[WAVES_COLLECTION].get(data.wave_id)
    record["wave_name"] = wave.get("name", "") if wave else ""
    record["task_count"] = 0
    return record


def get_applications(
    store: dict[str, Any],
    search: str = None,
    wave_id: str = None,
    status: str = None,
    tier: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by tier
    if tier:
        items = [i for i in items if i.get("tier") == tier]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val).lower()
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Add computed fields
    for item in items:
        wave = store[WAVES_COLLECTION].get(item.get("wave_id"))
        item["wave_name"] = wave.get("name", "") if wave else ""
        item["task_count"] = _count_tasks_for_application(store, item["id"])
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if record:
        wave = store[WAVES_COLLECTION].get(record.get("wave_id"))
        record["wave_name"] = wave.get("name", "") if wave else ""
        record["task_count"] = _count_tasks_for_application(store, application_id)
    return record


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[Any]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If wave_id is being changed, verify new wave exists
    if "wave_id" in update_data and update_data["wave_id"] not in store[WAVES_COLLECTION]:
        return "wave_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    wave = store[WAVES_COLLECTION].get(record.get("wave_id"))
    record["wave_name"] = wave.get("name", "") if wave else ""
    record["task_count"] = _count_tasks_for_application(store, application_id)
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [tid for tid, task in store[TASKS_COLLECTION].items() if task.get("application_id") == application_id]
    for tid in tasks_to_delete:
        del store[TASKS_COLLECTION][tid]
    
    del store[APPLICATIONS_COLLECTION][application_id]
    return True


def _count_tasks_for_application(store: dict[str, Any], application_id: str) -> int:
    return sum(1 for task in store[TASKS_COLLECTION].values() if task.get("application_id") == application_id)


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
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
    
    # Add computed fields
    app = store[APPLICATIONS_COLLECTION].get(data.application_id)
    record["application_name"] = app.get("name", "") if app else ""
    record["is_overdue"] = _is_task_overdue(record)
    return record


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    application_id: str = None,
    status: str = None,
    priority: str = None,
    assignee: str = None,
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
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by assignee
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "due_date":
                return date.max if reverse else date.min
            return ""
        if isinstance(val, (datetime, date)):
            return val
        return str(val).lower()
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Add computed fields
    for item in items:
        app = store[APPLICATIONS_COLLECTION].get(item.get("application_id"))
        item["application_name"] = app.get("name", "") if app else ""
        item["is_overdue"] = _is_task_overdue(item)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if record:
        app = store[APPLICATIONS_COLLECTION].get(record.get("application_id"))
        record["application_name"] = app.get("name", "") if app else ""
        record["is_overdue"] = _is_task_overdue(record)
    return record


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Any]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # If application_id is being changed, verify new application exists
    if "application_id" in update_data and update_data["application_id"] not in store[APPLICATIONS_COLLECTION]:
        return "application_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    app = store[APPLICATIONS_COLLECTION].get(record.get("application_id"))
    record["application_name"] = app.get("name", "") if app else ""
    record["is_overdue"] = _is_task_overdue(record)
    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


def _is_task_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if not due_date:
        return False
    if status in ["completed", "failed"]:
        return False
    today = date.today()
    if isinstance(due_date, date):
        return due_date < today
    return False


# Dashboard Function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    
    total_applications = len(applications)
    total_waves = len(waves)
    total_tasks = len(tasks)
    
    # Applications by status
    apps_by_status = {
        "not_started": 0,
        "in_progress": 0,
        "migrated": 0,
        "validated": 0,
        "retired": 0
    }
    for app in applications:
        status = app.get("status", "not_started")
        if status in apps_by_status:
            apps_by_status[status] += 1
    
    # Waves by status
    waves_by_status = {
        "planned": 0,
        "in_progress": 0,
        "completed": 0,
        "on_hold": 0
    }
    for wave in waves:
        status = wave.get("status", "planned")
        if status in waves_by_status:
            waves_by_status[status] += 1
    
    # Tasks by status
    tasks_by_status = {
        "pending": 0,
        "in_progress": 0,
        "completed": 0,
        "blocked": 0,
        "failed": 0
    }
    overdue_count = 0
    today = date.today()
    for task in tasks:
        status = task.get("status", "pending")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        
        # Check overdue
        due_date = task.get("due_date")
        if due_date and status not in ["completed", "failed"]:
            if isinstance(due_date, date) and due_date < today:
                overdue_count += 1
    
    # Migration progress percent
    migrated_count = apps_by_status["migrated"] + apps_by_status["validated"] + apps_by_status["retired"]
    migration_progress = (migrated_count / total_applications * 100) if total_applications > 0 else 0.0
    
    return {
        "total_applications": total_applications,
        "applications_by_status": ApplicationsByStatus(**apps_by_status),
        "total_waves": total_waves,
        "waves_by_status": WavesByStatus(**waves_by_status),
        "total_tasks": total_tasks,
        "tasks_by_status": TasksByStatus(**tasks_by_status),
        "overdue_tasks": overdue_count,
        "migration_progress_percent": round(migration_progress, 2)
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    from datetime import timedelta
    
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return  # Already seeded
    
    # Create waves
    wave1_data = WaveCreate(
        name="Wave 1 - Foundation",
        wave_number=1,
        description="Core infrastructure and foundational applications",
        start_date=date.today(),
        end_date=date.today() + timedelta(days=90),
        status="in_progress"
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Wave 2 - Business Critical",
        wave_number=2,
        description="Business critical applications with high SLA requirements",
        start_date=date.today() + timedelta(days=91),
        end_date=date.today() + timedelta(days=180),
        status="planned"
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Wave 3 - Legacy Modernization",
        wave_number=3,
        description="Legacy application refactoring and modernization",
        start_date=date.today() + timedelta(days=181),
        end_date=date.today() + timedelta(days=270),
        status="planned"
    )
    wave3 = create_wave(store, wave3_data)
    
    # Create applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web portal",
        wave_id=wave1["id"],
        tier="tier_1",
        migration_strategy="replatform",
        owner="John Smith",
        tech_stack="Java, Spring Boot, PostgreSQL",
        dependencies="Authentication Service, Payment Gateway",
        status="in_progress"
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        name="Authentication Service",
        description="OAuth2 and SSO authentication service",
        wave_id=wave1["id"],
        tier="tier_1",
        migration_strategy="rehost",
        owner="Sarah Johnson",
        tech_stack="Node.js, Redis, PostgreSQL",
        dependencies="None",
        status="migrated"
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        name="Payment Gateway",
        description="Internal payment processing system",
        wave_id=wave2["id"],
        tier="tier_1",
        migration_strategy="refactor",
        owner="Mike Williams",
        tech_stack="Python, Django, MySQL",
        dependencies="Authentication Service",
        status="not_started"
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        name="Reporting Dashboard",
        description="Business intelligence and reporting tool",
        wave_id=wave2["id"],
        tier="tier_2",
        migration_strategy="replatform",
        owner="Emily Brown",
        tech_stack="React, Python, MongoDB",
        dependencies="Data Warehouse",
        status="not_started"
    )
    app4 = create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        name="Legacy CRM",
        description="Legacy customer relationship management system",
        wave_id=wave3["id"],
        tier="tier_3",
        migration_strategy="retire",
        owner="David Lee",
        tech_stack=".NET Framework, SQL Server",
        dependencies="Customer Portal",
        status="not_started"
    )
    app5 = create_application(store, app5_data)
    
    # Create tasks
    task1_data = TaskCreate(
        title="Configure ECS Fargate cluster",
        description="Set up ECS Fargate cluster for Customer Portal containerized deployment",
        application_id=app1["id"],
        priority="high",
        status="in_progress",
        assignee="John Smith",
        due_date=date.today() + timedelta(days=14),
        notes="Using Terraform for IaC"
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        title="Database migration planning",
        description="Plan and document database migration strategy for PostgreSQL",
        application_id=app1["id"],
        priority="critical",
        status="completed",
        assignee="Sarah Johnson",
        due_date=date.today() - timedelta(days=7),
        notes="DMS selected for migration"
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        title="Security audit and compliance check",
        description="Perform security audit for Authentication Service post-migration",
        application_id=app2["id"],
        priority="high",
        status="pending",
        assignee="Mike Williams",
        due_date=date.today() + timedelta(days=7),
        notes="Using AWS Security Hub"
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        title="Load testing",
        description="Perform load testing on migrated Authentication Service",
        application_id=app2["id"],
        priority="medium",
        status="pending",
        assignee="Emily Brown",
        due_date=date.today() + timedelta(days=21),
        notes="Target: 10k concurrent users"
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        title="Payment API refactoring",
        description="Refactor payment API for AWS Lambda compatibility",
        application_id=app3["id"],
        priority="critical",
        status="blocked",
        assignee="David Lee",
        due_date=date.today() - timedelta(days=3),
        notes="Blocked by PCI compliance approval"
    )
    create_task(store, task5_data)