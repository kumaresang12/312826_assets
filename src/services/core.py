import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    BundleCreate, BundleUpdate,
    ExecutionCreate
)
from src.database import get_store

_WAVES = "waves"
_BUNDLES = "bundles"
_EXECUTIONS = "executions"


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate wave_number is unique
    for wave in store[_WAVES].values():
        if wave["wave_number"] == data.wave_number:
            return {"error": "duplicate_wave_number"}
    
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "invalid_dates"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "wave_number": data.wave_number,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    
    # Return with bundle_count
    return {**record, "bundle_count": 0}


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if record is None:
        return None
    
    # Compute bundle_count
    bundle_count = sum(1 for b in store[_BUNDLES].values() if b.get("wave_id") == wave_id)
    return {**record, "bundle_count": bundle_count}


def get_waves(
    store: dict[str, Any],
    status: str = None,
    sort_by: str = "wave_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_WAVES].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "wave_number":
        items.sort(key=lambda i: i.get("wave_number", 0), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda i: i.get("start_date") or date.min, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("wave_number", 0), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add bundle_count to each wave
    result_items = []
    for item in paginated:
        bundle_count = sum(1 for b in store[_BUNDLES].values() if b.get("wave_id") == item["id"])
        result_items.append({**item, "bundle_count": bundle_count})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Get effective dates for validation
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    
    if new_end < new_start:
        return {"error": "invalid_dates"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Return with bundle_count
    bundle_count = sum(1 for b in store[_BUNDLES].values() if b.get("wave_id") == wave_id)
    return {**record, "bundle_count": bundle_count}


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[_WAVES]:
        return False
    
    # Set wave_id to None for bundles with this wave_id (ON DELETE SET NULL)
    for bundle in store[_BUNDLES].values():
        if bundle.get("wave_id") == wave_id:
            bundle["wave_id"] = None
    
    del store[_WAVES][wave_id]
    return True


# Bundle functions
def create_bundle(store: dict[str, Any], data: BundleCreate) -> dict:
    # Validate wave_id if provided
    if data.wave_id and data.wave_id not in store[_WAVES]:
        return {"error": "wave_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "wave_id": data.wave_id,
        "name": data.name,
        "source_service": data.source_service,
        "description": data.description,
        "complexity": data.complexity,
        "status": "pending",
        "endpoint_count": data.endpoint_count,
        "estimated_hours": data.estimated_hours,
        "migration_approach": data.migration_approach,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_BUNDLES][record_id] = record
    
    # Add wave_name
    wave_name = None
    if data.wave_id and data.wave_id in store[_WAVES]:
        wave_name = store[_WAVES][data.wave_id].get("name")
    
    return {**record, "wave_name": wave_name}


def get_bundle(store: dict[str, Any], bundle_id: str) -> Optional[dict]:
    record = store[_BUNDLES].get(bundle_id)
    if record is None:
        return None
    
    # Add wave_name
    wave_name = None
    if record.get("wave_id") and record["wave_id"] in store[_WAVES]:
        wave_name = store[_WAVES][record["wave_id"]].get("name")
    
    return {**record, "wave_name": wave_name}


def get_bundles(
    store: dict[str, Any],
    wave_id: str = None,
    status: str = None,
    complexity: str = None,
    search: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_BUNDLES].values())
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Search (case-insensitive on name or source_service)
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or 
                 search_lower in str(i.get("source_service", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "complexity":
        complexity_order = {"low": 1, "medium": 2, "high": 3, "critical": 4}
        items.sort(key=lambda i: complexity_order.get(i.get("complexity"), 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add wave_name to each bundle
    result_items = []
    for item in paginated:
        wave_name = None
        if item.get("wave_id") and item["wave_id"] in store[_WAVES]:
            wave_name = store[_WAVES][item["wave_id"]].get("name")
        result_items.append({**item, "wave_name": wave_name})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_bundle(store: dict[str, Any], bundle_id: str, data: BundleUpdate) -> Optional[dict]:
    record = store[_BUNDLES].get(bundle_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new wave_id if provided
    if "wave_id" in update_data and update_data["wave_id"] is not None:
        if update_data["wave_id"] not in store[_WAVES]:
            return {"error": "wave_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add wave_name
    wave_name = None
    if record.get("wave_id") and record["wave_id"] in store[_WAVES]:
        wave_name = store[_WAVES][record["wave_id"]].get("name")
    
    return {**record, "wave_name": wave_name}


def delete_bundle(store: dict[str, Any], bundle_id: str) -> bool:
    if bundle_id not in store[_BUNDLES]:
        return False
    
    # Delete all related executions (CASCADE)
    execution_ids_to_delete = [
        exec_id for exec_id, exec_data in store[_EXECUTIONS].items()
        if exec_data.get("bundle_id") == bundle_id
    ]
    for exec_id in execution_ids_to_delete:
        del store[_EXECUTIONS][exec_id]
    
    del store[_BUNDLES][bundle_id]
    return True


# Execution functions
def _next_execution_number(store: dict[str, Any]) -> str:
    count = len(store[_EXECUTIONS])
    return f"EXE-{count + 1:04d}"


def create_execution(store: dict[str, Any], data: ExecutionCreate) -> dict:
    # Validate bundle_id exists
    if data.bundle_id not in store[_BUNDLES]:
        return {"error": "bundle_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    execution_number = _next_execution_number(store)
    
    record = {
        "id": record_id,
        "execution_number": execution_number,
        "bundle_id": data.bundle_id,
        "execution_type": data.execution_type,
        "status": "queued",
        "canary_percentage": data.canary_percentage,
        "started_at": None,
        "completed_at": None,
        "test_passed": 0,
        "test_failed": 0,
        "error_message": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXECUTIONS][record_id] = record
    
    # Add bundle_name
    bundle_name = store[_BUNDLES][data.bundle_id].get("name", "")
    
    return {**record, "bundle_name": bundle_name, "duration_seconds": None}


def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    record = store[_EXECUTIONS].get(execution_id)
    if record is None:
        return None
    
    # Add bundle_name
    bundle_name = ""
    if record.get("bundle_id") and record["bundle_id"] in store[_BUNDLES]:
        bundle_name = store[_BUNDLES][record["bundle_id"]].get("name", "")
    
    # Compute duration_seconds
    duration_seconds = None
    if record.get("started_at") and record.get("completed_at"):
        delta = record["completed_at"] - record["started_at"]
        duration_seconds = int(delta.total_seconds())
    
    return {**record, "bundle_name": bundle_name, "duration_seconds": duration_seconds}


def get_executions(
    store: dict[str, Any],
    bundle_id: str = None,
    status: str = None,
    execution_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_EXECUTIONS].values())
    
    # Filter by bundle_id
    if bundle_id:
        items = [i for i in items if i.get("bundle_id") == bundle_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by execution_type
    if execution_type:
        items = [i for i in items if i.get("execution_type") == execution_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "started_at":
        items.sort(key=lambda i: i.get("started_at") or datetime.min, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add bundle_name and duration_seconds to each execution
    result_items = []
    for item in paginated:
        bundle_name = ""
        if item.get("bundle_id") and item["bundle_id"] in store[_BUNDLES]:
            bundle_name = store[_BUNDLES][item["bundle_id"]].get("name", "")
        
        duration_seconds = None
        if item.get("started_at") and item.get("completed_at"):
            delta = item["completed_at"] - item["started_at"]
            duration_seconds = int(delta.total_seconds())
        
        result_items.append({**item, "bundle_name": bundle_name, "duration_seconds": duration_seconds})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def cancel_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    record = store[_EXECUTIONS].get(execution_id)
    if record is None:
        return None
    
    # Can only cancel if status is "queued" or "running"
    if record["status"] not in ["queued", "running"]:
        return {"error": "cannot_cancel"}
    
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    
    return {"success": True}


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store[_WAVES].values())
    bundles = list(store[_BUNDLES].values())
    executions = list(store[_EXECUTIONS].values())
    
    total_waves = len(waves)
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    
    total_bundles = len(bundles)
    bundles_deployed = sum(1 for b in bundles if b.get("status") == "deployed")
    bundles_pending = sum(1 for b in bundles if b.get("status") == "pending")
    
    total_executions = len(executions)
    executions_passed = sum(1 for e in executions if e.get("status") == "passed")
    executions_failed = sum(1 for e in executions if e.get("status") == "failed")
    
    # Compute overall progress
    overall_progress_percent = 0.0
    if total_bundles > 0:
        overall_progress_percent = round((bundles_deployed / total_bundles) * 100, 2)
    
    return {
        "total_waves": total_waves,
        "waves_in_progress": waves_in_progress,
        "waves_completed": waves_completed,
        "total_bundles": total_bundles,
        "bundles_deployed": bundles_deployed,
        "bundles_pending": bundles_pending,
        "total_executions": total_executions,
        "executions_passed": executions_passed,
        "executions_failed": executions_failed,
        "overall_progress_percent": overall_progress_percent,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[_WAVES][wave1_id] = {
        "id": wave1_id,
        "wave_number": 1,
        "name": "Foundation Services",
        "description": "Initial wave covering core authentication and user services",
        "start_date": today - timedelta(days=60),
        "end_date": today - timedelta(days=30),
        "status": "completed",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    
    store[_WAVES][wave2_id] = {
        "id": wave2_id,
        "wave_number": 2,
        "name": "Customer Portal Services",
        "description": "Migration of customer-facing portal microservices",
        "start_date": today - timedelta(days=14),
        "end_date": today + timedelta(days=45),
        "status": "in_progress",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=7),
    }
    
    store[_WAVES][wave3_id] = {
        "id": wave3_id,
        "wave_number": 3,
        "name": "Analytics Platform",
        "description": "Data analytics and reporting services migration",
        "start_date": today + timedelta(days=60),
        "end_date": today + timedelta(days=120),
        "status": "planned",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    # Create bundles
    bundle1_id = str(uuid.uuid4())
    bundle2_id = str(uuid.uuid4())
    bundle3_id = str(uuid.uuid4())
    bundle4_id = str(uuid.uuid4())
    bundle5_id = str(uuid.uuid4())
    
    store[_BUNDLES][bundle1_id] = {
        "id": bundle1_id,
        "wave_id": wave1_id,
        "name": "User Authentication Service",
        "source_service": "legacy-auth-php",
        "description": "OAuth2 and JWT token management service",
        "complexity": "high",
        "status": "deployed",
        "endpoint_count": 15,
        "estimated_hours": 120,
        "migration_approach": "strangler",
        "notes": "Successfully migrated with zero downtime",
        "created_at": now - timedelta(days=85),
        "updated_at": now - timedelta(days=32),
    }
    
    store[_BUNDLES][bundle2_id] = {
        "id": bundle2_id,
        "wave_id": wave1_id,
        "name": "User Profile Management",
        "source_service": "legacy-profile-php",
        "description": "User profile CRUD operations and preferences",
        "complexity": "medium",
        "status": "deployed",
        "endpoint_count": 8,
        "estimated_hours": 60,
        "migration_approach": "parallel_run",
        "notes": None,
        "created_at": now - timedelta(days=80),
        "updated_at": now - timedelta(days=35),
    }
    
    store[_BUNDLES][bundle3_id] = {
        "id": bundle3_id,
        "wave_id": wave2_id,
        "name": "Product Catalog API",
        "source_service": "legacy-catalog-php",
        "description": "Product listing and search functionality",
        "complexity": "high",
        "status": "migrating",
        "endpoint_count": 25,
        "estimated_hours": 180,
        "migration_approach": "strangler",
        "notes": "Currently at 60% completion",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_BUNDLES][bundle4_id] = {
        "id": bundle4_id,
        "wave_id": wave2_id,
        "name": "Shopping Cart Service",
        "source_service": "legacy-cart-php",
        "description": "Cart management and checkout flow",
        "complexity": "critical",
        "status": "pending",
        "endpoint_count": 12,
        "estimated_hours": 150,
        "migration_approach": "big_bang",
        "notes": "Requires careful coordination with payment team",
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=40),
    }
    
    store[_BUNDLES][bundle5_id] = {
        "id": bundle5_id,
        "wave_id": wave3_id,
        "name": "Reporting Dashboard API",
        "source_service": "legacy-reports-php",
        "description": "Business analytics and report generation",
        "complexity": "medium",
        "status": "pending",
        "endpoint_count": 10,
        "estimated_hours": 80,
        "migration_approach": "strangler",
        "notes": None,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    
    # Create executions
    exec1_id = str(uuid.uuid4())
    exec2_id = str(uuid.uuid4())
    exec3_id = str(uuid.uuid4())
    exec4_id = str(uuid.uuid4())
    
    store[_EXECUTIONS][exec1_id] = {
        "id": exec1_id,
        "execution_number": "EXE-0001",
        "bundle_id": bundle1_id,
        "execution_type": "full_migration",
        "status": "passed",
        "canary_percentage": 10,
        "started_at": now - timedelta(days=40),
        "completed_at": now - timedelta(days=40) + timedelta(hours=4),
        "test_passed": 150,
        "test_failed": 0,
        "error_message": None,
        "notes": "Initial full migration run",
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=40) + timedelta(hours=4),
    }
    
    store[_EXECUTIONS][exec2_id] = {
        "id": exec2_id,
        "execution_number": "EXE-0002",
        "bundle_id": bundle2_id,
        "execution_type": "validation",
        "status": "passed",
        "canary_percentage": 5,
        "started_at": now - timedelta(days=38),
        "completed_at": now - timedelta(days=38) + timedelta(hours=1),
        "test_passed": 80,
        "test_failed": 2,
        "error_message": None,
        "notes": "Minor test failures in edge cases - resolved",
        "created_at": now - timedelta(days=38),
        "updated_at": now - timedelta(days=38) + timedelta(hours=1),
    }
    
    store[_EXECUTIONS][exec3_id] = {
        "id": exec3_id,
        "execution_number": "EXE-0003",
        "bundle_id": bundle3_id,
        "execution_type": "schema_only",
        "status": "running",
        "canary_percentage": 5,
        "started_at": now - timedelta(hours=2),
        "completed_at": None,
        "test_passed": 45,
        "test_failed": 0,
        "error_message": None,
        "notes": "Schema migration in progress",
        "created_at": now - timedelta(hours=3),
        "updated_at": now - timedelta(hours=2),
    }
    
    store[_EXECUTIONS][exec4_id] = {
        "id": exec4_id,
        "execution_number": "EXE-0004",
        "bundle_id": bundle3_id,
        "execution_type": "validation",
        "status": "queued",
        "canary_percentage": 10,
        "started_at": None,
        "completed_at": None,
        "test_passed": 0,
        "test_failed": 0,
        "error_message": None,
        "notes": "Queued validation after schema migration",
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(hours=1),
    }