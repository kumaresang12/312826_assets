import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    MigrationCreate, MigrationUpdate,
    TestExecutionCreate, TestExecutionUpdate,
    DefectCreate, DefectUpdate
)


_MIGRATIONS = "migrations"
_TEST_EXECUTIONS = "test_executions"
_DEFECTS = "defects"


# Migration Functions
def create_migration(store: dict[str, Any], data: MigrationCreate) -> dict:
    # Validate target_date >= start_date
    if data.target_date < data.start_date:
        return {"error": "target_date must be >= start_date"}
    
    # Validate components_migrated <= components_count
    if data.components_migrated > data.components_count:
        return {"error": "components_migrated cannot exceed components_count"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATIONS][record_id] = record
    return record


def get_migration(store: dict[str, Any], migration_id: str) -> Optional[dict]:
    return store[_MIGRATIONS].get(migration_id)


def get_migrations(
    store: dict[str, Any],
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MIGRATIONS].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "progress":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    else:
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
    }


def update_migration(store: dict[str, Any], migration_id: str, data: MigrationUpdate) -> Optional[dict]:
    record = store[_MIGRATIONS].get(migration_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Get effective dates for validation
    start_date = update_data.get("start_date", record.get("start_date"))
    target_date = update_data.get("target_date", record.get("target_date"))
    
    if target_date < start_date:
        return {"error": "target_date must be >= start_date"}
    
    # Get effective component counts for validation
    components_count = update_data.get("components_count", record.get("components_count"))
    components_migrated = update_data.get("components_migrated", record.get("components_migrated"))
    
    if components_migrated > components_count:
        return {"error": "components_migrated cannot exceed components_count"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_migration(store: dict[str, Any], migration_id: str) -> bool:
    if migration_id not in store[_MIGRATIONS]:
        return False
    
    # Cascade delete related test executions
    test_exec_ids_to_delete = [
        te_id for te_id, te in store[_TEST_EXECUTIONS].items()
        if te.get("migration_id") == migration_id
    ]
    for te_id in test_exec_ids_to_delete:
        del store[_TEST_EXECUTIONS][te_id]
    
    # Cascade delete related defects
    defect_ids_to_delete = [
        d_id for d_id, d in store[_DEFECTS].items()
        if d.get("migration_id") == migration_id
    ]
    for d_id in defect_ids_to_delete:
        del store[_DEFECTS][d_id]
    
    del store[_MIGRATIONS][migration_id]
    return True


# Test Execution Functions
def create_test_execution(store: dict[str, Any], data: TestExecutionCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    # Set executed_at to now if not provided
    if record.get("executed_at") is None:
        record["executed_at"] = now
    store[_TEST_EXECUTIONS][record_id] = record
    return record


def get_test_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    return store[_TEST_EXECUTIONS].get(execution_id)


def get_test_executions(
    store: dict[str, Any],
    migration_id: str = None,
    result: str = None,
    test_type: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_EXECUTIONS].values())
    
    # Filter by migration_id
    if migration_id:
        items = [i for i in items if i.get("migration_id") == migration_id]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Search in test_name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("test_name", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "duration_ms":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    else:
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
    }


def update_test_execution(store: dict[str, Any], execution_id: str, data: TestExecutionUpdate) -> Optional[dict]:
    record = store[_TEST_EXECUTIONS].get(execution_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_execution(store: dict[str, Any], execution_id: str) -> bool:
    if execution_id not in store[_TEST_EXECUTIONS]:
        return False
    del store[_TEST_EXECUTIONS][execution_id]
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    record = {
        "id": record_id,
        "defect_number": defect_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    return store[_DEFECTS].get(defect_id)


def get_defects(
    store: dict[str, Any],
    migration_id: str = None,
    severity: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())
    
    # Filter by migration_id
    if migration_id:
        items = [i for i in items if i.get("migration_id") == migration_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in title and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("title", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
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
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard Stats Function
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    migrations = list(store[_MIGRATIONS].values())
    test_executions = list(store[_TEST_EXECUTIONS].values())
    defects = list(store[_DEFECTS].values())
    
    return {
        "total_migrations": len(migrations),
        "migrations_in_progress": sum(1 for m in migrations if m.get("status") == "in_progress"),
        "migrations_completed": sum(1 for m in migrations if m.get("status") == "completed"),
        "total_tests": len(test_executions),
        "tests_passed": sum(1 for t in test_executions if t.get("result") == "passed"),
        "tests_failed": sum(1 for t in test_executions if t.get("result") == "failed"),
        "total_defects": len(defects),
        "open_defects": sum(1 for d in defects if d.get("status") == "open"),
        "critical_defects": sum(1 for d in defects if d.get("severity") == "critical"),
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_MIGRATIONS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create migrations
    migration1_data = MigrationCreate(
        name="Dashboard Components Migration",
        description="Migrate all dashboard React components to TypeScript including charts, widgets, and navigation",
        start_date=today - timedelta(days=30),
        target_date=today + timedelta(days=60),
        status="in_progress",
        progress=45,
        components_count=24,
        components_migrated=11
    )
    migration1 = create_migration(store, migration1_data)
    
    migration2_data = MigrationCreate(
        name="Authentication Module Migration",
        description="Convert authentication flows, login forms, and session management to TypeScript",
        start_date=today - timedelta(days=60),
        target_date=today - timedelta(days=10),
        status="completed",
        progress=100,
        components_count=12,
        components_migrated=12
    )
    migration2 = create_migration(store, migration2_data)
    
    migration3_data = MigrationCreate(
        name="Data Table Components Migration",
        description="Migrate reusable data table components with sorting, filtering, and pagination",
        start_date=today + timedelta(days=15),
        target_date=today + timedelta(days=90),
        status="planned",
        progress=0,
        components_count=8,
        components_migrated=0
    )
    migration3 = create_migration(store, migration3_data)
    
    migration4_data = MigrationCreate(
        name="Form Components Migration",
        description="Convert form inputs, validation logic, and form builders to TypeScript",
        start_date=today - timedelta(days=14),
        target_date=today + timedelta(days=45),
        status="testing",
        progress=85,
        components_count=18,
        components_migrated=15
    )
    migration4 = create_migration(store, migration4_data)
    
    # Create test executions
    test1_data = TestExecutionCreate(
        migration_id=migration1["id"],
        test_name="Dashboard Widget Rendering Test",
        test_type="unit",
        result="passed",
        duration_ms=1250,
        executed_at=datetime.utcnow() - timedelta(hours=2)
    )
    create_test_execution(store, test1_data)
    
    test2_data = TestExecutionCreate(
        migration_id=migration1["id"],
        test_name="Chart Data Binding Integration Test",
        test_type="integration",
        result="failed",
        duration_ms=3400,
        executed_at=datetime.utcnow() - timedelta(hours=1),
        error_message="TypeError: Cannot read property 'map' of undefined at ChartComponent.tsx:45"
    )
    create_test_execution(store, test2_data)
    
    test3_data = TestExecutionCreate(
        migration_id=migration2["id"],
        test_name="Login Flow E2E Test",
        test_type="e2e",
        result="passed",
        duration_ms=8500,
        executed_at=datetime.utcnow() - timedelta(days=5)
    )
    create_test_execution(store, test3_data)
    
    test4_data = TestExecutionCreate(
        migration_id=migration4["id"],
        test_name="Form Validation Regression Suite",
        test_type="regression",
        result="passed",
        duration_ms=12300,
        executed_at=datetime.utcnow() - timedelta(hours=6)
    )
    create_test_execution(store, test4_data)
    
    test5_data = TestExecutionCreate(
        migration_id=migration1["id"],
        test_name="Navigation State Management Test",
        test_type="unit",
        result="blocked",
        duration_ms=0,
        executed_at=datetime.utcnow() - timedelta(minutes=30),
        error_message="Test blocked due to missing mock data configuration"
    )
    create_test_execution(store, test5_data)
    
    # Create defects
    defect1_data = DefectCreate(
        migration_id=migration1["id"],
        title="Type inference failing for dynamic chart props",
        description="When passing dynamic configuration to chart components, TypeScript fails to infer the correct generic type, requiring explicit type annotations everywhere",
        severity="high",
        status="in_progress",
        assignee="John Smith"
    )
    create_defect(store, defect1_data)
    
    defect2_data = DefectCreate(
        migration_id=migration1["id"],
        title="Dashboard layout breaks on widget reorder",
        description="After migrating the grid layout component, reordering widgets causes rendering issues and state loss",
        severity="critical",
        status="open",
        assignee="Jane Doe"
    )
    create_defect(store, defect2_data)
    
    defect3_data = DefectCreate(
        migration_id=migration4["id"],
        title="Form field focus lost on validation",
        description="Input fields lose focus when validation errors are displayed, causing poor user experience",
        severity="medium",
        status="resolved",
        assignee="Mike Johnson",
        resolution_notes="Fixed by using refs to maintain focus state during re-renders"
    )
    create_defect(store, defect3_data)
    
    defect4_data = DefectCreate(
        migration_id=migration2["id"],
        title="Session token type mismatch",
        description="The session token type definition doesn't match the backend response format, causing type errors",
        severity="low",
        status="closed",
        assignee="Sarah Wilson",
        resolution_notes="Updated interface to match actual API response structure"
    )
    create_defect(store, defect4_data)