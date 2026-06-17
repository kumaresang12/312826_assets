"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    ExecutionCreate, ExecutionUpdate,
)
from src.database import get_store

_WAVES = "waves"
_APPLICATIONS = "applications"
_EXECUTIONS = "executions"


# Helper function to get wave name
def _get_wave_name(store: dict[str, Any], wave_id: Optional[str]) -> Optional[str]:
    if wave_id is None:
        return None
    wave = store[_WAVES].get(wave_id)
    return wave["name"] if wave else None


# Helper function to count applications for a wave
def _get_application_count(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for app in store[_APPLICATIONS].values() if app.get("wave_id") == wave_id)


# Helper function to generate execution number
def _next_execution_number(store: dict[str, Any]) -> str:
    count = len(store[_EXECUTIONS])
    return f"EXE-{count + 1:03d}"


# Wave CRUD operations
def create_wave(store: dict[str, Any], data: WaveCreate) -> Optional[dict]:
    """Create a new migration wave."""
    # Check for unique sequence_number and name
    for wave in store[_WAVES].values():
        if wave["sequence_number"] == data.sequence_number:
            return None
        if wave["name"] == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "application_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    return record


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get wave by ID."""
    wave = store[_WAVES].get(wave_id)
    if wave:
        wave_copy = wave.copy()
        wave_copy["application_count"] = _get_application_count(store, wave_id)
        return wave_copy
    return None


def get_waves(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "sequence_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List waves with filtering, sorting, and pagination."""
    items = list(store[_WAVES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add application_count to each wave
    for item in items:
        item["application_count"] = _get_application_count(store, item["id"])
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    """Update a wave."""
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate end_date >= start_date
    new_start = update_data.get("start_date", record.get("start_date"))
    new_end = update_data.get("end_date", record.get("end_date"))
    if new_start and new_end and new_end < new_start:
        return "invalid_dates"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["application_count"] = _get_application_count(store, wave_id)
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    """Delete a wave and nullify wave_id on associated applications."""
    if wave_id not in store[_WAVES]:
        return False
    
    # Nullify wave_id on associated applications
    for app in store[_APPLICATIONS].values():
        if app.get("wave_id") == wave_id:
            app["wave_id"] = None
            app["updated_at"] = datetime.utcnow()
    
    del store[_WAVES][wave_id]
    return True


# Application CRUD operations
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Any:
    """Create a new application."""
    # Validate wave_id if provided
    if data.wave_id and data.wave_id not in store[_WAVES]:
        return "wave_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "wave_name": _get_wave_name(store, data.wave_id),
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get application by ID."""
    app = store[_APPLICATIONS].get(application_id)
    if app:
        app_copy = app.copy()
        app_copy["wave_name"] = _get_wave_name(store, app.get("wave_id"))
        return app_copy
    return None


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave_id: Optional[str] = None,
    environment: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List applications with filtering, sorting, and pagination."""
    items = list(store[_APPLICATIONS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]
    
    # Add wave_name to each application
    for item in items:
        item["wave_name"] = _get_wave_name(store, item.get("wave_id"))
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Any:
    """Update an application."""
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate wave_id if being changed
    if "wave_id" in update_data and update_data["wave_id"]:
        if update_data["wave_id"] not in store[_WAVES]:
            return "wave_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["wave_name"] = _get_wave_name(store, record.get("wave_id"))
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    """Delete an application and its associated executions."""
    if application_id not in store[_APPLICATIONS]:
        return False
    
    # Cascade delete executions
    execution_ids_to_delete = [
        exec_id for exec_id, exec_data in store[_EXECUTIONS].items()
        if exec_data.get("application_id") == application_id
    ]
    for exec_id in execution_ids_to_delete:
        del store[_EXECUTIONS][exec_id]
    
    del store[_APPLICATIONS][application_id]
    return True


# Execution CRUD operations
def create_execution(store: dict[str, Any], data: ExecutionCreate) -> Any:
    """Create a new execution."""
    # Validate application_id
    app = store[_APPLICATIONS].get(data.application_id)
    if not app:
        return "application_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "execution_number": _next_execution_number(store),
        "application_id": data.application_id,
        "application_name": app["name"],
        "wave_id": app.get("wave_id"),
        "wave_name": _get_wave_name(store, app.get("wave_id")),
        "status": "pending",
        "started_at": now,
        "completed_at": None,
        "notes": data.notes,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXECUTIONS][record_id] = record
    return record


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    """Get execution by ID."""
    execution = store[_EXECUTIONS].get(execution_id)
    if execution:
        exec_copy = execution.copy()
        app = store[_APPLICATIONS].get(execution.get("application_id"))
        if app:
            exec_copy["application_name"] = app["name"]
            exec_copy["wave_id"] = app.get("wave_id")
            exec_copy["wave_name"] = _get_wave_name(store, app.get("wave_id"))
        return exec_copy
    return None


def get_executions(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List executions with filtering, sorting, and pagination."""
    items = list(store[_EXECUTIONS].values())
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Update application_name and wave_name for each execution
    for item in items:
        app = store[_APPLICATIONS].get(item.get("application_id"))
        if app:
            item["application_name"] = app["name"]
            item["wave_id"] = app.get("wave_id")
            item["wave_name"] = _get_wave_name(store, app.get("wave_id"))
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_execution(store: dict[str, Any], execution_id: str, data: ExecutionUpdate) -> Optional[dict]:
    """Update an execution and potentially update parent application status."""
    record = store[_EXECUTIONS].get(execution_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    
    # Handle status changes
    if "status" in update_data:
        new_status = update_data["status"]
        
        # Set started_at when status changes to running
        if new_status == "running" and not record.get("started_at"):
            record["started_at"] = now
        
        # Set completed_at and update application status for terminal statuses
        if new_status in ["success", "failed", "rolled_back"]:
            record["completed_at"] = now
            
            # Update parent application status
            app = store[_APPLICATIONS].get(record.get("application_id"))
            if app:
                if new_status == "success":
                    app["status"] = "migrated"
                elif new_status == "failed":
                    app["status"] = "failed"
                elif new_status == "rolled_back":
                    app["status"] = "rolled_back"
                app["updated_at"] = now
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = now
    
    # Refresh application and wave names
    app = store[_APPLICATIONS].get(record.get("application_id"))
    if app:
        record["application_name"] = app["name"]
        record["wave_id"] = app.get("wave_id")
        record["wave_name"] = _get_wave_name(store, app.get("wave_id"))
    
    return record


def delete_execution(store: dict[str, Any], execution_id: str) -> bool:
    """Delete an execution record."""
    if execution_id not in store[_EXECUTIONS]:
        return False
    del store[_EXECUTIONS][execution_id]
    return True


# Dashboard operations
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary."""
    applications = list(store[_APPLICATIONS].values())
    waves = list(store[_WAVES].values())
    executions = list(store[_EXECUTIONS].values())
    
    # Application counts by status
    total_applications = len(applications)
    migrated_applications = sum(1 for app in applications if app.get("status") == "migrated")
    in_progress_applications = sum(1 for app in applications if app.get("status") == "in_progress")
    failed_applications = sum(1 for app in applications if app.get("status") == "failed")
    not_started_applications = sum(1 for app in applications if app.get("status") == "not_started")
    
    # Wave counts
    total_waves = len(waves)
    active_waves = sum(1 for wave in waves if wave.get("status") == "in_progress")
    completed_waves = sum(1 for wave in waves if wave.get("status") == "completed")
    
    # Recent executions (5 most recent by started_at)
    sorted_executions = sorted(
        executions,
        key=lambda e: e.get("started_at") or datetime.min,
        reverse=True
    )[:5]
    
    # Enrich execution data with application and wave names
    recent_executions = []
    for exec_data in sorted_executions:
        exec_copy = exec_data.copy()
        app = store[_APPLICATIONS].get(exec_data.get("application_id"))
        if app:
            exec_copy["application_name"] = app["name"]
            exec_copy["wave_id"] = app.get("wave_id")
            exec_copy["wave_name"] = _get_wave_name(store, app.get("wave_id"))
        recent_executions.append(exec_copy)
    
    return {
        "total_applications": total_applications,
        "migrated_applications": migrated_applications,
        "in_progress_applications": in_progress_applications,
        "failed_applications": failed_applications,
        "not_started_applications": not_started_applications,
        "total_waves": total_waves,
        "active_waves": active_waves,
        "completed_waves": completed_waves,
        "recent_executions": recent_executions,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    # Create sample waves
    wave1_data = WaveCreate(
        name="Wave 1 - Core Infrastructure",
        description="Migration of core infrastructure components and shared services",
        sequence_number=1,
        start_date=date.today(),
        end_date=date.today() + timedelta(days=30),
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Wave 2 - Business Applications",
        description="Migration of primary business applications",
        sequence_number=2,
        start_date=date.today() + timedelta(days=31),
        end_date=date.today() + timedelta(days=60),
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Wave 3 - Data Analytics",
        description="Migration of data warehouse and analytics platforms",
        sequence_number=3,
        start_date=date.today() + timedelta(days=61),
        end_date=date.today() + timedelta(days=90),
    )
    wave3 = create_wave(store, wave3_data)
    
    # Update wave1 to in_progress
    update_wave(store, wave1["id"], WaveUpdate(status="in_progress"))
    
    # Create sample applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application",
        environment="production",
        wave_id=wave1["id"],
        owner="John Smith",
        source_infrastructure="On-premise VMware",
        target_infrastructure="AWS EC2",
        scheduled_date=date.today() + timedelta(days=5),
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        name="Internal HR System",
        description="Human resources management system",
        environment="production",
        wave_id=wave1["id"],
        owner="Jane Doe",
        source_infrastructure="On-premise Physical",
        target_infrastructure="AWS ECS",
        scheduled_date=date.today() + timedelta(days=10),
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        name="Sales Dashboard",
        description="Real-time sales analytics dashboard",
        environment="staging",
        wave_id=wave2["id"],
        owner="Mike Johnson",
        source_infrastructure="Azure VMs",
        target_infrastructure="AWS Lambda",
        scheduled_date=date.today() + timedelta(days=35),
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        name="Inventory Management",
        description="Warehouse inventory tracking system",
        environment="production",
        wave_id=wave2["id"],
        owner="Sarah Wilson",
        source_infrastructure="On-premise VMware",
        target_infrastructure="AWS EKS",
        scheduled_date=date.today() + timedelta(days=40),
    )
    create_application(store, app4_data)
    
    app5_data = ApplicationCreate(
        name="Data Warehouse ETL",
        description="ETL pipelines for data warehouse",
        environment="development",
        wave_id=wave3["id"],
        owner="David Lee",
        source_infrastructure="On-premise Hadoop",
        target_infrastructure="AWS Glue",
        scheduled_date=date.today() + timedelta(days=65),
    )
    create_application(store, app5_data)
    
    # Update some applications to different statuses
    update_application(store, app1["id"], ApplicationUpdate(status="in_progress"))
    
    # Create sample executions
    exec1_data = ExecutionCreate(
        application_id=app1["id"],
        notes="Initial migration attempt for Customer Portal",
    )
    exec1 = create_execution(store, exec1_data)
    update_execution(store, exec1["id"], ExecutionUpdate(status="running"))
    
    exec2_data = ExecutionCreate(
        application_id=app2["id"],
        notes="HR System migration preparation",
    )
    create_execution(store, exec2_data)
    
    exec3_data = ExecutionCreate(
        application_id=app3["id"],
        notes="Staging environment test migration",
    )
    exec3 = create_execution(store, exec3_data)
    update_execution(store, exec3["id"], ExecutionUpdate(status="success"))