import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    MigrationCreate, MigrationUpdate,
    ValidationCreate, ValidationUpdate,
)
from src.database import get_store

APPLICATIONS_COLLECTION = "applications"
MIGRATIONS_COLLECTION = "migrations"
VALIDATIONS_COLLECTION = "validations"


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for app in store[APPLICATIONS_COLLECTION].values():
        if app["name"].lower() == name_lower:
            return None
    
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
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS_COLLECTION].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    tier: Optional[int] = None,
    migration_strategy: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Filter by tier
    if tier is not None:
        items = [i for i in items if i.get("tier") == tier]
    
    # Filter by migration_strategy
    if migration_strategy:
        items = [i for i in items if i.get("migration_strategy") == migration_strategy]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    # Sort
    reverse = (order == "desc")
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


def update_application(
    store: dict[str, Any],
    application_id: str,
    data: ApplicationUpdate,
) -> Optional[Any]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if name is being updated
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for app_id, app in store[APPLICATIONS_COLLECTION].items():
            if app_id != application_id and app["name"].lower() == name_lower:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False
    
    # Cascade delete migrations
    migrations_to_delete = [
        mid for mid, m in store[MIGRATIONS_COLLECTION].items()
        if m.get("application_id") == application_id
    ]
    for mid in migrations_to_delete:
        del store[MIGRATIONS_COLLECTION][mid]
    
    # Cascade delete validations
    validations_to_delete = [
        vid for vid, v in store[VALIDATIONS_COLLECTION].items()
        if v.get("application_id") == application_id
    ]
    for vid in validations_to_delete:
        del store[VALIDATIONS_COLLECTION][vid]
    
    del store[APPLICATIONS_COLLECTION][application_id]
    return True


# Migration Functions
def create_migration(store: dict[str, Any], data: MigrationCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "progress_percent": 0,
        "started_at": None,
        "completed_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[MIGRATIONS_COLLECTION][record_id] = record
    return record


def get_migration(store: dict[str, Any], migration_id: str) -> Optional[dict]:
    return store[MIGRATIONS_COLLECTION].get(migration_id)


def get_migrations(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[MIGRATIONS_COLLECTION].values())
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by task_type
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort - handle None values for started_at
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return datetime.min if reverse else datetime.max
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def update_migration(
    store: dict[str, Any],
    migration_id: str,
    data: MigrationUpdate,
) -> Optional[dict]:
    record = store[MIGRATIONS_COLLECTION].get(migration_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")
    new_status = update_data.get("status", old_status)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set started_at when status changes to in_progress
    if new_status == "in_progress" and old_status != "in_progress":
        if record.get("started_at") is None:
            record["started_at"] = datetime.utcnow()
    
    # Auto-set completed_at when status changes to completed or failed
    if new_status in ("completed", "failed") and old_status not in ("completed", "failed"):
        if record.get("completed_at") is None:
            record["completed_at"] = datetime.utcnow()
    
    # Auto-set progress_percent to 100 when completed
    if new_status == "completed":
        record["progress_percent"] = 100
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_migration(store: dict[str, Any], migration_id: str) -> bool:
    if migration_id not in store[MIGRATIONS_COLLECTION]:
        return False
    del store[MIGRATIONS_COLLECTION][migration_id]
    return True


# Validation Functions
def create_validation(store: dict[str, Any], data: ValidationCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[APPLICATIONS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "result": "pending",
        "executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[VALIDATIONS_COLLECTION][record_id] = record
    return record


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    return store[VALIDATIONS_COLLECTION].get(validation_id)


def get_validations(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    validation_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[VALIDATIONS_COLLECTION].values())
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by validation_type
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort - handle None values for executed_at
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return datetime.min if reverse else datetime.max
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def update_validation(
    store: dict[str, Any],
    validation_id: str,
    data: ValidationUpdate,
) -> Optional[dict]:
    record = store[VALIDATIONS_COLLECTION].get(validation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_result = record.get("result")
    new_result = update_data.get("result", old_result)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set executed_at when result changes from pending
    if old_result == "pending" and new_result != "pending":
        if record.get("executed_at") is None:
            record["executed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store[VALIDATIONS_COLLECTION]:
        return False
    del store[VALIDATIONS_COLLECTION][validation_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    migrations = list(store[MIGRATIONS_COLLECTION].values())
    validations = list(store[VALIDATIONS_COLLECTION].values())
    
    total_applications = len(applications)
    
    # Applications by status
    applications_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "validated": 0,
        "failed": 0,
    }
    for app in applications:
        status = app.get("status", "pending")
        if status in applications_by_status:
            applications_by_status[status] += 1
    
    # Applications by tier
    applications_by_tier = {
        "tier_1": 0,
        "tier_2": 0,
        "tier_3": 0,
        "tier_4": 0,
        "tier_5": 0,
    }
    for app in applications:
        tier = app.get("tier")
        if tier and 1 <= tier <= 5:
            applications_by_tier[f"tier_{tier}"] += 1
    
    # Total data size
    total_data_size_gb = sum(
        float(app.get("data_size_gb") or 0) for app in applications
    )
    
    # Data migrated (from completed migrations)
    data_migrated_gb = sum(
        float(m.get("data_transferred_gb") or 0)
        for m in migrations
        if m.get("status") == "completed"
    )
    
    # Active migrations (in_progress status)
    active_migrations = sum(
        1 for m in migrations if m.get("status") == "in_progress"
    )
    
    # Validations passed/failed
    validations_passed = sum(
        1 for v in validations if v.get("result") == "pass"
    )
    validations_failed = sum(
        1 for v in validations if v.get("result") == "fail"
    )
    
    return {
        "total_applications": total_applications,
        "applications_by_status": applications_by_status,
        "applications_by_tier": applications_by_tier,
        "total_data_size_gb": total_data_size_gb,
        "data_migrated_gb": data_migrated_gb,
        "active_migrations": active_migrations,
        "validations_passed": validations_passed,
        "validations_failed": validations_failed,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[APPLICATIONS_COLLECTION]:
        return  # Already seeded
    
    # Create sample applications
    from src.schemas import ApplicationCreate, MigrationCreate, ValidationCreate
    
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application",
        tier=1,
        migration_strategy="refactor",
        wave=3,
        data_size_gb=250.5,
        target_service="Amazon ECS",
        owner="John Smith",
        notes="Critical application - revenue impacting",
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        name="Inventory Management System",
        description="Backend system for inventory tracking and management",
        tier=2,
        migration_strategy="replatform",
        wave=3,
        data_size_gb=180.0,
        target_service="AWS Lambda",
        owner="Sarah Johnson",
        notes="Requires database migration to RDS",
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        name="Analytics Dashboard",
        description="Internal business intelligence and reporting platform",
        tier=3,
        migration_strategy="rehost",
        wave=4,
        data_size_gb=500.0,
        target_service="Amazon EC2",
        owner="Michael Chen",
        notes="Large dataset migration required",
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        name="Legacy CRM",
        description="Customer relationship management system",
        tier=2,
        migration_strategy="refactor",
        wave=5,
        data_size_gb=75.0,
        target_service="Amazon ECS",
        owner="Emily Davis",
        notes="Modernization opportunity",
    )
    app4 = create_application(store, app4_data)
    
    # Create sample migrations
    if app1:
        mig1_data = MigrationCreate(
            application_id=app1["id"],
            task_name="Database Migration - PostgreSQL to RDS",
            task_type="database",
            source_system="On-premise PostgreSQL",
            target_system="Amazon RDS PostgreSQL",
            data_transferred_gb=125.0,
        )
        mig1 = create_migration(store, mig1_data)
        if mig1:
            from src.schemas import MigrationUpdate
            update_migration(store, mig1["id"], MigrationUpdate(
                status="in_progress",
                progress_percent=65,
            ))
    
    if app2:
        mig2_data = MigrationCreate(
            application_id=app2["id"],
            task_name="Cache Migration - Redis to ElastiCache",
            task_type="cache",
            source_system="Self-managed Redis",
            target_system="Amazon ElastiCache",
            data_transferred_gb=10.0,
        )
        mig2 = create_migration(store, mig2_data)
        if mig2:
            from src.schemas import MigrationUpdate
            update_migration(store, mig2["id"], MigrationUpdate(
                status="completed",
                progress_percent=100,
            ))
    
    if app3:
        mig3_data = MigrationCreate(
            application_id=app3["id"],
            task_name="Storage Migration - NFS to EFS",
            task_type="storage",
            source_system="NFS File Server",
            target_system="Amazon EFS",
            data_transferred_gb=0,
        )
        create_migration(store, mig3_data)
    
    # Create sample validations
    if app1:
        val1_data = ValidationCreate(
            application_id=app1["id"],
            validation_name="Data Consistency Check - Users Table",
            validation_type="data_consistency",
            source_row_count=150000,
            target_row_count=150000,
            checksum_match=True,
            execution_time_ms=45000,
            details="All rows migrated successfully with matching checksums",
        )
        val1 = create_validation(store, val1_data)
        if val1:
            from src.schemas import ValidationUpdate
            update_validation(store, val1["id"], ValidationUpdate(result="pass"))
    
    if app2:
        val2_data = ValidationCreate(
            application_id=app2["id"],
            validation_name="Performance Benchmark - API Latency",
            validation_type="performance",
            execution_time_ms=12000,
            details="API response times within acceptable thresholds",
        )
        val2 = create_validation(store, val2_data)
        if val2:
            from src.schemas import ValidationUpdate
            update_validation(store, val2["id"], ValidationUpdate(result="pass"))
    
    if app2:
        val3_data = ValidationCreate(
            application_id=app2["id"],
            validation_name="Security Scan - Vulnerability Assessment",
            validation_type="security",
            execution_time_ms=180000,
            details="Two medium severity issues found in dependencies",
        )
        val3 = create_validation(store, val3_data)
        if val3:
            from src.schemas import ValidationUpdate
            update_validation(store, val3["id"], ValidationUpdate(result="warning"))
    
    if app3:
        val4_data = ValidationCreate(
            application_id=app3["id"],
            validation_name="Functional Test - Report Generation",
            validation_type="functional",
            details="Pending execution - scheduled for next migration phase",
        )
        create_validation(store, val4_data)
    
    # Update some application statuses
    from src.schemas import ApplicationUpdate
    if app1:
        update_application(store, app1["id"], ApplicationUpdate(status="in_progress"))
    if app2:
        update_application(store, app2["id"], ApplicationUpdate(status="migrated"))