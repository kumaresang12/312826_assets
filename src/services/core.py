import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    MigrationCreate, MigrationUpdate,
    TestExecutionCreate, TestExecutionUpdate,
    ValidationCreate, ValidationUpdate
)
from src.database import get_store

_MIGRATIONS = "migrations"
_TEST_EXECUTIONS = "test_executions"
_VALIDATIONS = "validations"


# Migration Functions
def create_migration(store: dict[str, Any], data: MigrationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "source_database": data.source_database,
        "target_database": data.target_database,
        "status": "planning",
        "target_go_live": data.target_go_live,
        "owner": data.owner,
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
            return "" if isinstance(sort_by, str) else datetime.min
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
    
    # Cascade delete related test executions
    test_exec_to_delete = [
        tid for tid, te in store[_TEST_EXECUTIONS].items()
        if te.get("migration_id") == migration_id
    ]
    for tid in test_exec_to_delete:
        del store[_TEST_EXECUTIONS][tid]
    
    # Cascade delete related validations
    val_to_delete = [
        vid for vid, v in store[_VALIDATIONS].items()
        if v.get("migration_id") == migration_id
    ]
    for vid in val_to_delete:
        del store[_VALIDATIONS][vid]
    
    del store[_MIGRATIONS][migration_id]
    return True


# Test Execution Functions
def create_test_execution(store: dict[str, Any], data: TestExecutionCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "migration_id": data.migration_id,
        "test_type": data.test_type,
        "name": data.name,
        "description": data.description,
        "status": "pending",
        "test_script": data.test_script,
        "expected_result": data.expected_result,
        "actual_result": None,
        "error_message": None,
        "executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_EXECUTIONS][record_id] = record
    return record


def get_test_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store[_TEST_EXECUTIONS].get(execution_id)


def get_test_executions(
    store: dict[str, Any],
    migration_id: str = None,
    test_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_EXECUTIONS].values())
    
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
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else datetime.min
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
        "page_size": page_size
    }


def update_test_execution(store: dict[str, Any], execution_id: str, data: TestExecutionUpdate) -> Optional[dict]:
    record = store[_TEST_EXECUTIONS].get(execution_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Set executed_at if status changes to passed or failed
    if "status" in update_data and update_data["status"] in ("passed", "failed"):
        if record.get("status") != update_data["status"]:
            update_data["executed_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        if field != "migration_id":  # migration_id is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_execution(store: dict[str, Any], execution_id: str) -> bool:
    if execution_id not in store[_TEST_EXECUTIONS]:
        return False
    del store[_TEST_EXECUTIONS][execution_id]
    return True


# Validation Functions
def create_validation(store: dict[str, Any], data: ValidationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "migration_id": data.migration_id,
        "validation_type": data.validation_type,
        "table_name": data.table_name,
        "description": data.description,
        "status": "pending",
        "source_value": data.source_value,
        "target_value": None,
        "threshold_percentage": data.threshold_percentage if data.threshold_percentage is not None else 0.0,
        "variance_percentage": None,
        "error_message": None,
        "executed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATIONS][record_id] = record
    return record


def get_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    return store[_VALIDATIONS].get(validation_id)


def get_validations(
    store: dict[str, Any],
    migration_id: str = None,
    validation_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_VALIDATIONS].values())
    
    # Filter by migration_id
    if migration_id:
        items = [i for i in items if i.get("migration_id") == migration_id]
    
    # Filter by validation_type
    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else datetime.min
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
        "page_size": page_size
    }


def update_validation(store: dict[str, Any], validation_id: str, data: ValidationUpdate) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field != "migration_id":  # migration_id is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_validation(store: dict[str, Any], validation_id: str) -> bool:
    if validation_id not in store[_VALIDATIONS]:
        return False
    del store[_VALIDATIONS][validation_id]
    return True


def run_validation(store: dict[str, Any], validation_id: str) -> Optional[dict]:
    record = store[_VALIDATIONS].get(validation_id)
    if not record:
        return None
    
    # Set status to running
    record["status"] = "running"
    record["updated_at"] = datetime.utcnow()
    
    # Simulate validation - generate a target value if not set
    if record.get("target_value") is None:
        # Simulate by generating a value close to source
        source_val = record.get("source_value")
        if source_val:
            try:
                source_num = float(source_val)
                # Simulate a small variance (0-5%)
                import random
                variance_factor = random.uniform(0.95, 1.05)
                target_num = source_num * variance_factor
                record["target_value"] = str(int(target_num)) if target_num == int(target_num) else str(round(target_num, 2))
            except (ValueError, TypeError):
                record["target_value"] = source_val
    
    # Calculate variance percentage
    source_val = record.get("source_value")
    target_val = record.get("target_value")
    
    variance_percentage = None
    if source_val and target_val:
        try:
            source_num = float(source_val)
            target_num = float(target_val)
            if source_num != 0:
                variance_percentage = abs((source_num - target_num) / source_num) * 100
            else:
                variance_percentage = 0.0 if target_num == 0 else 100.0
        except (ValueError, TypeError):
            # If non-numeric, check exact match
            variance_percentage = 0.0 if source_val == target_val else 100.0
    
    record["variance_percentage"] = round(variance_percentage, 2) if variance_percentage is not None else None
    
    # Determine pass/fail based on threshold
    threshold = record.get("threshold_percentage", 0.0) or 0.0
    
    if variance_percentage is not None:
        if variance_percentage <= threshold:
            record["status"] = "passed"
            record["error_message"] = None
        else:
            record["status"] = "failed"
            record["error_message"] = f"Variance {variance_percentage:.2f}% exceeds threshold {threshold:.2f}%"
    else:
        record["status"] = "failed"
        record["error_message"] = "Unable to calculate variance"
    
    record["executed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return record


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    migrations = list(store[_MIGRATIONS].values())
    test_executions = list(store[_TEST_EXECUTIONS].values())
    validations = list(store[_VALIDATIONS].values())
    
    # Migration counts
    total_migrations = len(migrations)
    active_migrations = sum(1 for m in migrations if m.get("status") in ("planning", "in_progress", "testing"))
    completed_migrations = sum(1 for m in migrations if m.get("status") == "completed")
    
    # Test execution counts
    total_tests = len(test_executions)
    tests_passed = sum(1 for t in test_executions if t.get("status") == "passed")
    tests_failed = sum(1 for t in test_executions if t.get("status") == "failed")
    
    # Validation counts
    total_validations = len(validations)
    validations_passed = sum(1 for v in validations if v.get("status") == "passed")
    validations_failed = sum(1 for v in validations if v.get("status") == "failed")
    
    return {
        "total_migrations": total_migrations,
        "active_migrations": active_migrations,
        "completed_migrations": completed_migrations,
        "total_tests": total_tests,
        "tests_passed": tests_passed,
        "tests_failed": tests_failed,
        "total_validations": total_validations,
        "validations_passed": validations_passed,
        "validations_failed": validations_failed
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_MIGRATIONS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create migrations
    mig1_data = MigrationCreate(
        name="Oracle to PostgreSQL - Customer Data",
        description="Migration of customer master data from Oracle 19c to PostgreSQL 15",
        source_database="Oracle 19c",
        target_database="PostgreSQL 15",
        target_go_live=today + timedelta(days=60),
        owner="John Smith"
    )
    mig1 = create_migration(store, mig1_data)
    
    mig2_data = MigrationCreate(
        name="SQL Server to Aurora - Order Processing",
        description="Migration of order processing system from SQL Server 2019 to Aurora MySQL",
        source_database="SQL Server 2019",
        target_database="Aurora MySQL 8.0",
        target_go_live=today + timedelta(days=90),
        owner="Jane Doe"
    )
    mig2 = create_migration(store, mig2_data)
    update_migration(store, mig2["id"], MigrationUpdate(status="in_progress"))
    
    mig3_data = MigrationCreate(
        name="DB2 to Snowflake - Analytics Warehouse",
        description="Migration of legacy DB2 analytics warehouse to Snowflake",
        source_database="IBM DB2 11.5",
        target_database="Snowflake",
        target_go_live=today + timedelta(days=120),
        owner="Mike Johnson"
    )
    mig3 = create_migration(store, mig3_data)
    update_migration(store, mig3["id"], MigrationUpdate(status="testing"))
    
    mig4_data = MigrationCreate(
        name="MySQL to CockroachDB - Inventory System",
        description="Migration of inventory management system to distributed CockroachDB",
        source_database="MySQL 8.0",
        target_database="CockroachDB 23.1",
        target_go_live=today - timedelta(days=30),
        owner="Sarah Wilson"
    )
    mig4 = create_migration(store, mig4_data)
    update_migration(store, mig4["id"], MigrationUpdate(status="completed"))
    
    # Create test executions
    te1_data = TestExecutionCreate(
        migration_id=mig1["id"],
        test_type="unit",
        name="Customer Table Schema Validation",
        description="Validate that all columns in customer table are correctly migrated",
        test_script="SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'customers'",
        expected_result="All 25 columns present with correct data types"
    )
    te1 = create_test_execution(store, te1_data)
    
    te2_data = TestExecutionCreate(
        migration_id=mig2["id"],
        test_type="functional",
        name="Order Creation Workflow Test",
        description="Test end-to-end order creation process",
        test_script="EXEC sp_create_order @customer_id=1, @product_id=100",
        expected_result="Order created successfully with correct status"
    )
    te2 = create_test_execution(store, te2_data)
    update_test_execution(store, te2["id"], TestExecutionUpdate(status="running"))
    
    te3_data = TestExecutionCreate(
        migration_id=mig3["id"],
        test_type="performance",
        name="Analytics Query Performance Benchmark",
        description="Benchmark complex analytics queries against target system",
        test_script="SELECT region, SUM(sales) FROM fact_sales GROUP BY region ORDER BY SUM(sales) DESC",
        expected_result="Query execution under 5 seconds"
    )
    te3 = create_test_execution(store, te3_data)
    update_test_execution(store, te3["id"], TestExecutionUpdate(
        status="passed",
        actual_result="Query executed in 2.3 seconds"
    ))
    
    te4_data = TestExecutionCreate(
        migration_id=mig4["id"],
        test_type="acceptance",
        name="Inventory Reconciliation Test",
        description="Verify inventory counts match between source and target",
        test_script="Compare inventory_summary views",
        expected_result="100% match on all SKUs"
    )
    te4 = create_test_execution(store, te4_data)
    update_test_execution(store, te4["id"], TestExecutionUpdate(
        status="passed",
        actual_result="All 15,432 SKUs matched perfectly"
    ))
    
    te5_data = TestExecutionCreate(
        migration_id=mig2["id"],
        test_type="technology",
        name="Connection Pool Stress Test",
        description="Test database connection handling under load",
        test_script="Simulate 500 concurrent connections",
        expected_result="All connections handled without errors"
    )
    te5 = create_test_execution(store, te5_data)
    update_test_execution(store, te5["id"], TestExecutionUpdate(
        status="failed",
        actual_result="Connection timeout at 423 connections",
        error_message="MaxPoolSize exceeded - needs configuration adjustment"
    ))
    
    # Create validations
    val1_data = ValidationCreate(
        migration_id=mig1["id"],
        validation_type="row_count",
        table_name="customers",
        description="Verify row count matches between Oracle and PostgreSQL",
        source_value="1250000",
        threshold_percentage=0.0
    )
    create_validation(store, val1_data)
    
    val2_data = ValidationCreate(
        migration_id=mig2["id"],
        validation_type="checksum",
        table_name="orders",
        description="Checksum validation for orders table",
        source_value="A7F3B2C1D4E5",
        threshold_percentage=0.0
    )
    val2 = create_validation(store, val2_data)
    update_validation(store, val2["id"], ValidationUpdate(
        status="running"
    ))
    
    val3_data = ValidationCreate(
        migration_id=mig3["id"],
        validation_type="null_audit",
        table_name="fact_sales",
        description="Check for unexpected NULL values in fact table",
        source_value="0",
        threshold_percentage=0.1
    )
    val3 = create_validation(store, val3_data)
    update_validation(store, val3["id"], ValidationUpdate(
        status="passed",
        target_value="0",
        variance_percentage=0.0
    ))
    
    val4_data = ValidationCreate(
        migration_id=mig4["id"],
        validation_type="fk_integrity",
        table_name="inventory_transactions",
        description="Foreign key integrity check for product references",
        source_value="0",
        threshold_percentage=0.0
    )
    val4 = create_validation(store, val4_data)
    update_validation(store, val4["id"], ValidationUpdate(
        status="passed",
        target_value="0",
        variance_percentage=0.0
    ))
    
    val5_data = ValidationCreate(
        migration_id=mig1["id"],
        validation_type="pk_integrity",
        table_name="customer_addresses",
        description="Primary key uniqueness validation",
        source_value="875000",
        threshold_percentage=0.0
    )
    val5 = create_validation(store, val5_data)
    update_validation(store, val5["id"], ValidationUpdate(
        status="failed",
        target_value="874998",
        variance_percentage=0.0002,
        error_message="2 duplicate primary keys detected"
    ))