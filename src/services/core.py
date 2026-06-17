"""Core business logic for Cloud Migration Tracker."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate,
    ApplicationUpdate,
    WaveCreate,
    WaveUpdate,
    ExecutionCreate,
    ExecutionUpdate,
)
from src.database import get_store

APPLICATIONS_COLLECTION = "applications"
WAVES_COLLECTION = "waves"
EXECUTIONS_COLLECTION = "executions"


# Helper functions
def _get_wave_name(store: dict[str, Any], wave_id: Optional[str]) -> Optional[str]:
    """Get wave name by ID."""
    if not wave_id:
        return None
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave["name"] if wave else None


def _get_application_name(store: dict[str, Any], application_id: str) -> str:
    """Get application name by ID."""
    app = store[APPLICATIONS_COLLECTION].get(application_id)
    return app["name"] if app else "Unknown"


def _get_application_count(store: dict[str, Any], wave_id: str) -> int:
    """Count applications assigned to a wave."""
    return sum(
        1 for app in store[APPLICATIONS_COLLECTION].values()
        if app.get("wave_id") == wave_id
    )


def _compute_duration_minutes(started_at: Optional[datetime], completed_at: Optional[datetime]) -> Optional[int]:
    """Compute duration in minutes between two timestamps."""
    if started_at and completed_at:
        delta = completed_at - started_at
        return int(delta.total_seconds() / 60)
    return None


def _next_execution_number(store: dict[str, Any]) -> str:
    """Generate next execution number."""
    count = len(store[EXECUTIONS_COLLECTION])
    return f"EXC-{count + 1:03d}"


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    """Add computed fields to application."""
    return {
        **app,
        "wave_name": _get_wave_name(store, app.get("wave_id")),
    }


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields to wave."""
    return {
        **wave,
        "application_count": _get_application_count(store, wave["id"]),
    }


def _enrich_execution(store: dict[str, Any], execution: dict) -> dict:
    """Add computed fields to execution."""
    return {
        **execution,
        "application_name": _get_application_name(store, execution["application_id"]),
        "wave_name": _get_wave_name(store, execution.get("wave_id")),
        "duration_minutes": _compute_duration_minutes(
            execution.get("started_at"),
            execution.get("completed_at")
        ),
    }


# Application CRUD
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    """Create a new application."""
    # Validate wave_id if provided
    if data.wave_id and data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get application by ID."""
    app = store[APPLICATIONS_COLLECTION].get(application_id)
    if app:
        return _enrich_application(store, app)
    return None


def list_applications(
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
    items = list(store[APPLICATIONS_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    # Filter by environment
    if environment:
        items = [i for i in items if i.get("target_environment") == environment]

    # Sort
    reverse = order == "desc"
    if sort_by == "priority":
        items.sort(key=lambda i: i.get(sort_by, 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_application(store, app) for app in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    """Update an application."""
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate wave_id if changing
    if "wave_id" in update_data and update_data["wave_id"]:
        if update_data["wave_id"] not in store[WAVES_COLLECTION]:
            return {"error": "Wave not found", "status_code": 404}

    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    """Delete an application and cascade to executions."""
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False

    # Cascade delete executions
    execution_ids_to_delete = [
        eid for eid, ex in store[EXECUTIONS_COLLECTION].items()
        if ex.get("application_id") == application_id
    ]
    for eid in execution_ids_to_delete:
        del store[EXECUTIONS_COLLECTION][eid]

    del store[APPLICATIONS_COLLECTION][application_id]
    return True


# Wave CRUD
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    """Create a new migration wave."""
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "end_date must be >= start_date", "status_code": 400}

    # Validate sequence_order uniqueness
    existing_orders = [w["sequence_order"] for w in store[WAVES_COLLECTION].values()]
    if data.sequence_order in existing_orders:
        return {"error": "sequence_order must be unique", "status_code": 400}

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
    """Get wave by ID."""
    wave = store[WAVES_COLLECTION].get(wave_id)
    if wave:
        return _enrich_wave(store, wave)
    return None


def list_waves(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "sequence_order",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List waves with filtering, sorting, and pagination."""
    items = list(store[WAVES_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by == "sequence_order":
        items.sort(key=lambda i: i.get(sort_by, 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_wave(store, wave) for wave in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    """Update a migration wave."""
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate sequence_order uniqueness if changing
    if "sequence_order" in update_data:
        existing_orders = [
            w["sequence_order"] for wid, w in store[WAVES_COLLECTION].items()
            if wid != wave_id
        ]
        if update_data["sequence_order"] in existing_orders:
            return {"error": "sequence_order must be unique", "status_code": 400}

    # Validate end_date >= start_date if changing dates
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end < new_start:
        return {"error": "end_date must be >= start_date", "status_code": 400}

    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[Any]:
    """Delete a migration wave."""
    if wave_id not in store[WAVES_COLLECTION]:
        return None

    # Check for assigned applications
    app_count = _get_application_count(store, wave_id)
    if app_count > 0:
        return {"error": f"Cannot delete wave with {app_count} assigned applications", "status_code": 422}

    del store[WAVES_COLLECTION][wave_id]
    return True


# Execution CRUD
def create_execution(store: dict[str, Any], data: ExecutionCreate) -> dict:
    """Create a new migration execution."""
    # Verify application exists
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        return {"error": "Application not found", "status_code": 404}

    # Verify wave exists if provided
    if data.wave_id and data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found", "status_code": 404}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "execution_number": _next_execution_number(store),
        "application_id": data.application_id,
        "wave_id": data.wave_id,
        "notes": data.notes,
        "status": "queued",
        "started_at": now,
        "completed_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[EXECUTIONS_COLLECTION][record_id] = record
    return _enrich_execution(store, record)


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    """Get execution by ID."""
    execution = store[EXECUTIONS_COLLECTION].get(execution_id)
    if execution:
        return _enrich_execution(store, execution)
    return None


def list_executions(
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
    items = list(store[EXECUTIONS_COLLECTION].values())

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich with computed fields
    enriched = [_enrich_execution(store, ex) for ex in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_execution(store: dict[str, Any], execution_id: str, data: ExecutionUpdate) -> Optional[dict]:
    """Update execution status."""
    record = store[EXECUTIONS_COLLECTION].get(execution_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()

    # Handle status transitions
    if "status" in update_data:
        new_status = update_data["status"]

        # Set started_at when transitioning to running
        if new_status == "running" and record.get("status") == "queued":
            record["started_at"] = now

        # Set completed_at when transitioning to terminal state
        if new_status in ("completed", "failed", "cancelled"):
            record["completed_at"] = now

            # Update parent application status
            app_id = record.get("application_id")
            if app_id and app_id in store[APPLICATIONS_COLLECTION]:
                app = store[APPLICATIONS_COLLECTION][app_id]
                if new_status == "completed":
                    app["status"] = "migrated"
                elif new_status == "failed":
                    app["status"] = "failed"
                app["updated_at"] = now

    for field, value in update_data.items():
        if field not in ("id", "created_at", "execution_number", "application_id"):
            record[field] = value

    record["updated_at"] = now
    return _enrich_execution(store, record)


def delete_execution(store: dict[str, Any], execution_id: str) -> Optional[Any]:
    """Delete an execution."""
    if execution_id not in store[EXECUTIONS_COLLECTION]:
        return None

    execution = store[EXECUTIONS_COLLECTION][execution_id]

    # Cannot delete running execution
    if execution.get("status") == "running":
        return {"error": "Cannot delete running execution", "status_code": 422}

    del store[EXECUTIONS_COLLECTION][execution_id]
    return True


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary."""
    applications = list(store[APPLICATIONS_COLLECTION].values())
    waves = list(store[WAVES_COLLECTION].values())
    executions = list(store[EXECUTIONS_COLLECTION].values())

    # Count applications by status
    status_counts = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "failed": 0,
        "rollback": 0,
    }
    for app in applications:
        status = app.get("status", "pending")
        if status in status_counts:
            status_counts[status] += 1

    # Count active waves
    active_waves = sum(1 for w in waves if w.get("status") == "active")

    # Get recent executions (last 5 by started_at desc)
    sorted_executions = sorted(
        executions,
        key=lambda e: e.get("started_at") or datetime.min,
        reverse=True
    )[:5]
    recent_executions = [_enrich_execution(store, ex) for ex in sorted_executions]

    return {
        "total_applications": len(applications),
        "applications_by_status": status_counts,
        "total_waves": len(waves),
        "active_waves": active_waves,
        "recent_executions": recent_executions,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    # Check if already seeded
    if store[APPLICATIONS_COLLECTION]:
        return

    today = date.today()

    # Create waves first
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    now = datetime.utcnow()

    store[WAVES_COLLECTION][wave1_id] = {
        "id": wave1_id,
        "name": "Wave 1 - Core Infrastructure",
        "description": "Migration of core infrastructure components",
        "sequence_order": 1,
        "start_date": today,
        "end_date": today + timedelta(days=30),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }

    store[WAVES_COLLECTION][wave2_id] = {
        "id": wave2_id,
        "name": "Wave 2 - Business Applications",
        "description": "Migration of business-critical applications",
        "sequence_order": 2,
        "start_date": today + timedelta(days=31),
        "end_date": today + timedelta(days=60),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }

    store[WAVES_COLLECTION][wave3_id] = {
        "id": wave3_id,
        "name": "Wave 3 - Legacy Systems",
        "description": "Migration of legacy systems and final cleanup",
        "sequence_order": 3,
        "start_date": today + timedelta(days=61),
        "end_date": today + timedelta(days=90),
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
        "description": "Main customer-facing web application",
        "owner": "John Smith",
        "target_environment": "production",
        "status": "in_progress",
        "priority": 1,
        "wave_id": wave1_id,
        "dependencies": "Database Server, Auth Service",
        "notes": "Critical application - requires zero downtime migration",
        "created_at": now,
        "updated_at": now,
    }

    store[APPLICATIONS_COLLECTION][app2_id] = {
        "id": app2_id,
        "name": "Inventory Management System",
        "description": "Internal inventory tracking and management",
        "owner": "Sarah Johnson",
        "target_environment": "production",
        "status": "pending",
        "priority": 2,
        "wave_id": wave2_id,
        "dependencies": "Database Server",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }

    store[APPLICATIONS_COLLECTION][app3_id] = {
        "id": app3_id,
        "name": "HR Portal",
        "description": "Human resources management portal",
        "owner": "Mike Davis",
        "target_environment": "staging",
        "status": "pending",
        "priority": 3,
        "wave_id": wave2_id,
        "dependencies": None,
        "notes": "Low priority - can have maintenance window",
        "created_at": now,
        "updated_at": now,
    }

    store[APPLICATIONS_COLLECTION][app4_id] = {
        "id": app4_id,
        "name": "Legacy Reporting Tool",
        "description": "Old reporting system scheduled for replacement",
        "owner": "Lisa Wong",
        "target_environment": "development",
        "status": "pending",
        "priority": 5,
        "wave_id": wave3_id,
        "dependencies": "Data Warehouse",
        "notes": "Will be deprecated after migration",
        "created_at": now,
        "updated_at": now,
    }

    store[APPLICATIONS_COLLECTION][app5_id] = {
        "id": app5_id,
        "name": "Email Gateway",
        "description": "Corporate email routing and filtering service",
        "owner": "Tom Brown",
        "target_environment": "production",
        "status": "migrated",
        "priority": 1,
        "wave_id": wave1_id,
        "dependencies": "DNS Service",
        "notes": "Successfully migrated",
        "created_at": now,
        "updated_at": now,
    }

    # Create executions
    exec1_id = str(uuid.uuid4())
    exec2_id = str(uuid.uuid4())
    exec3_id = str(uuid.uuid4())

    store[EXECUTIONS_COLLECTION][exec1_id] = {
        "id": exec1_id,
        "execution_number": "EXC-001",
        "application_id": app5_id,
        "wave_id": wave1_id,
        "status": "completed",
        "started_at": now - timedelta(hours=48),
        "completed_at": now - timedelta(hours=46),
        "error_message": None,
        "notes": "Migration completed successfully",
        "created_at": now - timedelta(hours=48),
        "updated_at": now - timedelta(hours=46),
    }

    store[EXECUTIONS_COLLECTION][exec2_id] = {
        "id": exec2_id,
        "execution_number": "EXC-002",
        "application_id": app1_id,
        "wave_id": wave1_id,
        "status": "running",
        "started_at": now - timedelta(hours=2),
        "completed_at": None,
        "error_message": None,
        "notes": "Migration in progress",
        "created_at": now - timedelta(hours=2),
        "updated_at": now,
    }

    store[EXECUTIONS_COLLECTION][exec3_id] = {
        "id": exec3_id,
        "execution_number": "EXC-003",
        "application_id": app2_id,
        "wave_id": wave2_id,
        "status": "queued",
        "started_at": now,
        "completed_at": None,
        "error_message": None,
        "notes": "Scheduled for next wave",
        "created_at": now,
        "updated_at": now,
    }