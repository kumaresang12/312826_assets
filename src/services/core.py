import uuid
import random
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    MigrationCreate, MigrationUpdate,
    ValidationCreate, ValidationUpdate,
    SignoffCreate, SignoffUpdate
)

_MIGRATIONS = "migrations"
_VALIDATIONS = "validations"
_SIGNOFFS = "signoffs"


# Migration functions
def create_migration(store: dict[str, Any], data: MigrationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "source_database": data.source_database,
        "target_database": data.target_database,
        "status": "pending",
        "schema_conversion_rate": data.schema_conversion_rate,
        "performance_variance_target": data.performance_variance_target if data.performance_variance_target is not None else 10,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATIONS][record_id] = record
    return record


def get_migration(store: dict[str, Any], migration_id: str) -> Optional[dict]:
    return store[_MIGRATIONS].get(migration_id)


def get_migrations(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MIGRATIONS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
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
        "page_size": page_size
    }


def update_migration(store: dict[str, Any], migration_id: str, data: MigrationUpdate) -> Optional[dict]:
    record = store[_MIGRATIONS].get(migration_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_migration(store: dict[str, Any], migration_id: str) -> bool:
    if migration_id not in store[_MIGRATIONS]:
        return False
    
    # Cascade delete validations
    validation_ids_to_delete = [
        v_id for v_id, v in store[_VALIDATIONS].items()
        if v.get("migration_id") == migration_id
    ]
    for v_id in validation_ids_to_delete:
        del store[_VALIDATIONS][v_id]
    
    # Cascade delete signoffs
    signoff_ids_to_delete = [
        s_id for s_id, s in store[_SIGNOFFS].items()
        if s.get("migration_id") == migration_id
    ]
    for s_id in signoff_ids_to_delete:
        del store[_SIGNOFFS][s_id]
    
    del store[_MIGRATIONS][migration_id]
    return True


def get_migration_summary(store: dict[str, Any], migration_id: str) -> Optional[dict]:
    migration = store[_MIGRATIONS].get(migration_id)
    if not migration:
        return None
    
    # Get validations for this migration
    validations = [
        v for v in store[_VALIDATIONS].values()
        if v.get("migration_id") == migration_id
    ]
    
    total_validations = len(validations)
    passed_validations = len([v for v in validations if v.get("status") == "passed"])
    failed_validations = len([v for v in validations if v.get("status") == "failed"])
    pending_validations = len([v for v in validations if v.get("status") in ["pending", "running"]])
    
    # Get signoffs for this migration
    signoffs = [
        s for s in store[_SIGNOFFS].values()
        if s.get("migration_id") == migration_id
    ]
    
    total_signoffs = len(signoffs)
    approved_signoffs = len([s for s in signoffs if s.get("decision") == "approved"])
    pending_signoffs = len([s for s in signoffs if s.get("decision") == "pending"])
    rejected_signoffs = len([s for s in signoffs if s.get("decision") == "rejected"])
    
    # Compute is_ready_for_go
    all_validations_passed = total_validations > 0 and passed_validations == total_validations
    no_rejected_signoffs = rejected_signoffs == 0
    
    # Check all required signoffs are approved
    required_types = {"technical", "qa", "uat", "go_nogo"}
    approved_types = {s.get("signoff_type") for s in signoffs if s.get("decision") == "approved"}
    all_required_approved = required_types.issubset(approved_types)
    
    is_ready_for_go = all_validations_passed and no_rejected_signoffs and all_required_approved
    
    return {
        "migration_id": migration_id,
        "migration_name": migration.get("name", ""),
        "total_validations": total_validations,
        "passed_validations": passed_validations,
        "failed_validations": failed_validations,
        "pending_validations": pending_validations,
        "total_signoffs": total_signoffs,
        "approved_signoffs": approved_signoffs,
        "pending_signoffs": pending_signoffs,
        "rejected_signoffs": rejected_signoffs,
        "is_ready_for_go": is_ready_for_go
    }


# Validation functions
def create_validation(store: dict[str, Any], data: ValidationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "migration_id": data.migration_id,
        "table_name": data.table_name,
        "test_type": data.test_type,
        "status": "pending",
        "oracle_value": data.oracle_value,
        "postgres_value": None,
        "variance_percent": None,
        "expected_threshold": data.expected_threshold,
        "error_message": None,
        "executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATIONS][record_id] = record
    
    # Auto-transition migration status to in_progress
    migration = store[_MIGRATIONS].get(data.migration_id)
    if migration and migration.get("status") == "pending":
        migration["status"] = "in_progress"
        migration["updated_at"] = now
    
    return record


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    return store[_VALIDATIONS].get(validation_id)


def get_validations(
    store: dict[str, Any],
    migration_id: str = None,
    test_type: str = None,
    status: str = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_VALIDATIONS].values())
    
    # Filter by migration_id
    if migration_id:
        items = [i for i in items if i.get("migration_id") == migration_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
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
        "page_size": page_size
    }


def update_validation(store: dict[str, Any], validation_id: str, data: ValidationUpdate) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Track status change for executed_at
    old_status = record.get("status")
    new_status = update_data.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set executed_at when status changes to running
    if new_status == "running" and old_status != "running":
        record["executed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Check and update migration status
    _update_migration_status_on_validation_change(store, record.get("migration_id"))
    
    return record


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store[_VALIDATIONS]:
        return False
    del store[_VALIDATIONS][validation_id]
    return True


def execute_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["status"] = "running"
    record["executed_at"] = now
    record["updated_at"] = now
    
    # Simulate test execution
    oracle_value = record.get("oracle_value")
    threshold = record.get("expected_threshold") or 0
    
    # Generate simulated postgres_value
    if oracle_value:
        try:
            oracle_numeric = float(oracle_value)
            # Simulate variance between -15% and +15%
            variance = random.uniform(-0.15, 0.15)
            postgres_numeric = oracle_numeric * (1 + variance)
            record["postgres_value"] = str(round(postgres_numeric, 2))
            
            # Calculate variance percent
            if oracle_numeric != 0:
                variance_percent = abs(oracle_numeric - postgres_numeric) / oracle_numeric * 100
            else:
                variance_percent = 0 if postgres_numeric == 0 else 100
            
            record["variance_percent"] = round(variance_percent, 4)
            
            # Determine pass/fail
            if variance_percent <= threshold:
                record["status"] = "passed"
                record["error_message"] = None
            else:
                record["status"] = "failed"
                record["error_message"] = f"Variance {variance_percent:.2f}% exceeds threshold {threshold}%"
        except (ValueError, TypeError):
            # Non-numeric comparison (checksum)
            record["postgres_value"] = oracle_value  # Simulate exact match
            record["variance_percent"] = 0
            record["status"] = "passed"
            record["error_message"] = None
    else:
        # No oracle_value provided, simulate success
        record["postgres_value"] = "N/A"
        record["variance_percent"] = 0
        record["status"] = "passed"
        record["error_message"] = None
    
    record["updated_at"] = datetime.utcnow()
    
    # Check and update migration status
    _update_migration_status_on_validation_change(store, record.get("migration_id"))
    
    return record


def _update_migration_status_on_validation_change(store: dict[str, Any], migration_id: str) -> None:
    """Update migration status based on validation results."""
    if not migration_id:
        return
    
    migration = store[_MIGRATIONS].get(migration_id)
    if not migration:
        return
    
    validations = [
        v for v in store[_VALIDATIONS].values()
        if v.get("migration_id") == migration_id
    ]
    
    if not validations:
        return
    
    # Check if any validation failed
    failed = any(v.get("status") == "failed" for v in validations)
    if failed:
        migration["status"] = "failed"
        migration["updated_at"] = datetime.utcnow()
        return
    
    # Check if all validations passed
    all_passed = all(v.get("status") == "passed" for v in validations)
    if all_passed:
        # Check if go_nogo is approved
        signoffs = [
            s for s in store[_SIGNOFFS].values()
            if s.get("migration_id") == migration_id
        ]
        go_nogo_approved = any(
            s.get("signoff_type") == "go_nogo" and s.get("decision") == "approved"
            for s in signoffs
        )
        if go_nogo_approved:
            migration["status"] = "completed"
            migration["updated_at"] = datetime.utcnow()


# Signoff functions
def create_signoff(store: dict[str, Any], data: SignoffCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "migration_id": data.migration_id,
        "signoff_type": data.signoff_type,
        "decision": "pending",
        "approver_name": data.approver_name,
        "approver_email": data.approver_email,
        "comments": data.comments,
        "signed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SIGNOFFS][record_id] = record
    return record


def get_signoff(store: dict[str, Any], signoff_id: str) -> Optional[dict]:
    return store[_SIGNOFFS].get(signoff_id)


def get_signoffs(
    store: dict[str, Any],
    migration_id: str = None,
    signoff_type: str = None,
    decision: str = None,
    sort_by: str = "signed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_SIGNOFFS].values())
    
    # Filter by migration_id
    if migration_id:
        items = [i for i in items if i.get("migration_id") == migration_id]
    
    # Filter by signoff_type
    if signoff_type:
        items = [i for i in items if i.get("signoff_type") == signoff_type]
    
    # Filter by decision
    if decision:
        items = [i for i in items if i.get("decision") == decision]
    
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
        "page_size": page_size
    }


def update_signoff(store: dict[str, Any], signoff_id: str, data: SignoffUpdate) -> Optional[dict]:
    record = store[_SIGNOFFS].get(signoff_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Track decision change for signed_at
    old_decision = record.get("decision")
    new_decision = update_data.get("decision")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set signed_at when decision changes from pending
    if old_decision == "pending" and new_decision in ["approved", "rejected"]:
        record["signed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Check and update migration status if go_nogo is approved
    if new_decision == "approved" and record.get("signoff_type") == "go_nogo":
        _update_migration_status_on_validation_change(store, record.get("migration_id"))
    
    return record


def delete_signoff(store: dict[str, Any], signoff_id: str) -> bool:
    if signoff_id not in store[_SIGNOFFS]:
        return False
    del store[_SIGNOFFS][signoff_id]
    return True


def find_signoff_by_migration_and_type(store: dict[str, Any], migration_id: str, signoff_type: str) -> Optional[dict]:
    """Find existing signoff by migration_id and signoff_type."""
    for signoff in store[_SIGNOFFS].values():
        if signoff.get("migration_id") == migration_id and signoff.get("signoff_type") == signoff_type:
            return signoff
    return None


def can_approve_go_nogo(store: dict[str, Any], migration_id: str) -> bool:
    """Check if go_nogo signoff can be approved (technical, qa, uat must be approved first)."""
    signoffs = [
        s for s in store[_SIGNOFFS].values()
        if s.get("migration_id") == migration_id
    ]
    
    required_types = {"technical", "qa", "uat"}
    approved_types = {
        s.get("signoff_type") for s in signoffs
        if s.get("decision") == "approved"
    }
    
    return required_types.issubset(approved_types)


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_MIGRATIONS]:
        return  # Already seeded
    
    # Create sample migrations
    migration1 = create_migration(store, MigrationCreate(
        name="ERP System Migration",
        description="Migration of core ERP system from Oracle 19c to PostgreSQL 15",
        source_database="oracle-erp-prod",
        target_database="postgres-erp-prod",
        schema_conversion_rate=95.5,
        performance_variance_target=10
    ))
    
    migration2 = create_migration(store, MigrationCreate(
        name="CRM Database Migration",
        description="Customer relationship management database migration",
        source_database="oracle-crm-prod",
        target_database="postgres-crm-prod",
        schema_conversion_rate=92.0,
        performance_variance_target=15
    ))
    
    migration3 = create_migration(store, MigrationCreate(
        name="Inventory Management Migration",
        description="Warehouse and inventory system database migration",
        source_database="oracle-inventory-prod",
        target_database="postgres-inventory-prod",
        schema_conversion_rate=98.0,
        performance_variance_target=5
    ))
    
    # Update migration statuses
    store[_MIGRATIONS][migration1["id"]]["status"] = "in_progress"
    store[_MIGRATIONS][migration2["id"]]["status"] = "pending"
    store[_MIGRATIONS][migration3["id"]]["status"] = "completed"
    
    # Create sample validations for migration1
    validation1 = create_validation(store, ValidationCreate(
        migration_id=migration1["id"],
        table_name="CUSTOMERS",
        test_type="row_count",
        oracle_value="150000",
        expected_threshold=0.1
    ))
    store[_VALIDATIONS][validation1["id"]]["status"] = "passed"
    store[_VALIDATIONS][validation1["id"]]["postgres_value"] = "150000"
    store[_VALIDATIONS][validation1["id"]]["variance_percent"] = 0
    store[_VALIDATIONS][validation1["id"]]["executed_at"] = datetime.utcnow()
    
    validation2 = create_validation(store, ValidationCreate(
        migration_id=migration1["id"],
        table_name="ORDERS",
        test_type="checksum",
        oracle_value="a1b2c3d4e5f6",
        expected_threshold=0
    ))
    store[_VALIDATIONS][validation2["id"]]["status"] = "passed"
    store[_VALIDATIONS][validation2["id"]]["postgres_value"] = "a1b2c3d4e5f6"
    store[_VALIDATIONS][validation2["id"]]["variance_percent"] = 0
    store[_VALIDATIONS][validation2["id"]]["executed_at"] = datetime.utcnow()
    
    validation3 = create_validation(store, ValidationCreate(
        migration_id=migration1["id"],
        table_name="PRODUCTS",
        test_type="performance",
        oracle_value="250",
        expected_threshold=10
    ))
    store[_VALIDATIONS][validation3["id"]]["status"] = "running"
    store[_VALIDATIONS][validation3["id"]]["executed_at"] = datetime.utcnow()
    
    validation4 = create_validation(store, ValidationCreate(
        migration_id=migration1["id"],
        table_name="TRANSACTIONS",
        test_type="referential_integrity",
        oracle_value="100",
        expected_threshold=0
    ))
    
    # Create sample validations for migration3
    validation5 = create_validation(store, ValidationCreate(
        migration_id=migration3["id"],
        table_name="INVENTORY_ITEMS",
        test_type="row_count",
        oracle_value="500000",
        expected_threshold=0.1
    ))
    store[_VALIDATIONS][validation5["id"]]["status"] = "passed"
    store[_VALIDATIONS][validation5["id"]]["postgres_value"] = "500000"
    store[_VALIDATIONS][validation5["id"]]["variance_percent"] = 0
    store[_VALIDATIONS][validation5["id"]]["executed_at"] = datetime.utcnow()
    
    # Create sample signoffs
    signoff1 = create_signoff(store, SignoffCreate(
        migration_id=migration1["id"],
        signoff_type="technical",
        approver_name="John Smith",
        approver_email="john.smith@company.com",
        comments="Technical review complete, all schema conversions verified"
    ))
    store[_SIGNOFFS][signoff1["id"]]["decision"] = "approved"
    store[_SIGNOFFS][signoff1["id"]]["signed_at"] = datetime.utcnow()
    
    signoff2 = create_signoff(store, SignoffCreate(
        migration_id=migration1["id"],
        signoff_type="qa",
        approver_name="Jane Doe",
        approver_email="jane.doe@company.com",
        comments="QA testing in progress"
    ))
    
    signoff3 = create_signoff(store, SignoffCreate(
        migration_id=migration3["id"],
        signoff_type="technical",
        approver_name="Mike Johnson",
        approver_email="mike.johnson@company.com",
        comments="Technical review approved"
    ))
    store[_SIGNOFFS][signoff3["id"]]["decision"] = "approved"
    store[_SIGNOFFS][signoff3["id"]]["signed_at"] = datetime.utcnow()
    
    signoff4 = create_signoff(store, SignoffCreate(
        migration_id=migration3["id"],
        signoff_type="qa",
        approver_name="Sarah Williams",
        approver_email="sarah.williams@company.com",
        comments="QA approved"
    ))
    store[_SIGNOFFS][signoff4["id"]]["decision"] = "approved"
    store[_SIGNOFFS][signoff4["id"]]["signed_at"] = datetime.utcnow()
    
    signoff5 = create_signoff(store, SignoffCreate(
        migration_id=migration3["id"],
        signoff_type="uat",
        approver_name="Robert Brown",
        approver_email="robert.brown@company.com",
        comments="UAT approved by business users"
    ))
    store[_SIGNOFFS][signoff5["id"]]["decision"] = "approved"
    store[_SIGNOFFS][signoff5["id"]]["signed_at"] = datetime.utcnow()
    
    signoff6 = create_signoff(store, SignoffCreate(
        migration_id=migration3["id"],
        signoff_type="go_nogo",
        approver_name="Executive Committee",
        approver_email="exec@company.com",
        comments="Go decision approved for production deployment"
    ))
    store[_SIGNOFFS][signoff6["id"]]["decision"] = "approved"
    store[_SIGNOFFS][signoff6["id"]]["signed_at"] = datetime.utcnow()