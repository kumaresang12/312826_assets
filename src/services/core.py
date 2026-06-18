import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    MigrationCreate, MigrationUpdate,
    TestResultCreate, TestResultUpdate,
    IncidentCreate, IncidentUpdate
)

_MIGRATIONS = "migrations"
_TEST_RESULTS = "test_results"
_INCIDENTS = "incidents"


# Migration functions
def create_migration(store: dict[str, Any], data: MigrationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_cost_savings": None,
        "code_coverage_percentage": None,
        "performance_variance_percentage": None,
        "uptime_percentage": None,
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
    migration_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MIGRATIONS].values())

    # Search by application_name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("application_name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by migration_type
    if migration_type:
        items = [i for i in items if i.get("migration_type") == migration_type]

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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_migration(store: dict[str, Any], migration_id: str, data: MigrationUpdate) -> Optional[dict]:
    record = store[_MIGRATIONS].get(migration_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_migration(store: dict[str, Any], migration_id: str) -> bool:
    if migration_id not in store[_MIGRATIONS]:
        return False
    
    # Cascade delete test_results
    test_results_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RESULTS].items()
        if tr.get("migration_id") == migration_id
    ]
    for tr_id in test_results_to_delete:
        del store[_TEST_RESULTS][tr_id]
    
    # Cascade delete incidents
    incidents_to_delete = [
        inc_id for inc_id, inc in store[_INCIDENTS].items()
        if inc.get("migration_id") == migration_id
    ]
    for inc_id in incidents_to_delete:
        del store[_INCIDENTS][inc_id]
    
    del store[_MIGRATIONS][migration_id]
    return True


def get_migration_stats(store: dict[str, Any]) -> dict:
    items = list(store[_MIGRATIONS].values())
    total = len(items)

    by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "rolled_back": 0
    }
    for item in items:
        status = item.get("status")
        if status in by_status:
            by_status[status] += 1

    by_type = {
        "automated": 0,
        "manual": 0
    }
    for item in items:
        mtype = item.get("migration_type")
        if mtype in by_type:
            by_type[mtype] += 1

    # Average code coverage
    coverage_values = [
        item.get("code_coverage_percentage")
        for item in items
        if item.get("code_coverage_percentage") is not None
    ]
    avg_code_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else None

    # Total cost savings (sum of actual_cost_savings)
    cost_values = [
        item.get("actual_cost_savings")
        for item in items
        if item.get("actual_cost_savings") is not None
    ]
    total_cost_savings = sum(cost_values) if cost_values else None

    return {
        "total_migrations": total,
        "by_status": by_status,
        "by_type": by_type,
        "avg_code_coverage": avg_code_coverage,
        "total_cost_savings": total_cost_savings
    }


# TestResult functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    return store[_TEST_RESULTS].get(test_result_id)


def get_test_results(
    store: dict[str, Any],
    migration_id: str = None,
    test_type: str = None,
    status: str = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_RESULTS].values())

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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_test_result(store: dict[str, Any], test_result_id: str, data: TestResultUpdate) -> Optional[dict]:
    record = store[_TEST_RESULTS].get(test_result_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


# Incident functions
def _next_incident_number(store: dict[str, Any]) -> str:
    existing = store[_INCIDENTS].values()
    max_num = 0
    for inc in existing:
        inc_num = inc.get("incident_number", "INC-0000")
        try:
            num = int(inc_num.replace("INC-", ""))
            if num > max_num:
                max_num = num
        except ValueError:
            pass
    return f"INC-{max_num + 1:04d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "reported_at": now,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_INCIDENTS][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    return store[_INCIDENTS].get(incident_id)


def get_incidents(
    store: dict[str, Any],
    migration_id: str = None,
    severity: str = None,
    status: str = None,
    sort_by: str = "reported_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_INCIDENTS].values())

    # Filter by migration_id
    if migration_id:
        items = [i for i in items if i.get("migration_id") == migration_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Auto-set resolved_at when status changes to resolved or closed
    new_status = update_data.get("status")
    if new_status in ["resolved", "closed"] and record.get("resolved_at") is None:
        if "resolved_at" not in update_data or update_data.get("resolved_at") is None:
            update_data["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[_INCIDENTS]:
        return False
    del store[_INCIDENTS][incident_id]
    return True


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_MIGRATIONS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample migrations
    migration1 = create_migration(store, MigrationCreate(
        application_name="Payment Gateway Service",
        description="Legacy Java payment processing service migration to Python FastAPI",
        migration_type="automated",
        source_framework="Spring Boot 2.7",
        target_framework="FastAPI 0.104",
        target_completion_date=today + timedelta(days=60),
        estimated_cost_savings=150000.00
    ))
    migration1_id = migration1["id"]
    
    # Update migration1 with more data
    update_migration(store, migration1_id, MigrationUpdate(
        status="in_progress",
        code_coverage_percentage=72.5,
        actual_cost_savings=45000.00
    ))
    
    migration2 = create_migration(store, MigrationCreate(
        application_name="User Authentication Module",
        description="OAuth2 authentication service rewrite",
        migration_type="manual",
        source_framework="Java EE 8",
        target_framework="FastAPI 0.104",
        target_completion_date=today + timedelta(days=30),
        estimated_cost_savings=75000.00
    ))
    migration2_id = migration2["id"]
    
    update_migration(store, migration2_id, MigrationUpdate(
        status="testing",
        code_coverage_percentage=89.2,
        performance_variance_percentage=-12.5,
        actual_cost_savings=68000.00
    ))
    
    migration3 = create_migration(store, MigrationCreate(
        application_name="Inventory Management API",
        description="Warehouse inventory tracking system migration",
        migration_type="automated",
        source_framework="Spring Boot 3.0",
        target_framework="FastAPI 0.104",
        target_completion_date=today + timedelta(days=90),
        estimated_cost_savings=200000.00
    ))
    migration3_id = migration3["id"]
    
    update_migration(store, migration3_id, MigrationUpdate(
        status="deployed",
        code_coverage_percentage=95.0,
        performance_variance_percentage=-8.3,
        uptime_percentage=99.95,
        actual_cost_savings=185000.00
    ))
    
    migration4 = create_migration(store, MigrationCreate(
        application_name="Report Generation Service",
        description="PDF and Excel report generation service",
        migration_type="manual",
        source_framework="Java 11 + Apache POI",
        target_framework="FastAPI + ReportLab",
        target_completion_date=today + timedelta(days=45),
        estimated_cost_savings=50000.00
    ))
    migration4_id = migration4["id"]
    
    # Create test results
    create_test_result(store, TestResultCreate(
        migration_id=migration1_id,
        test_type="unit",
        status="passed",
        tests_passed=245,
        tests_failed=12,
        tests_total=257,
        coverage_percentage=72.5,
        execution_time_seconds=45.3,
        notes="12 edge cases need review"
    ))
    
    create_test_result(store, TestResultCreate(
        migration_id=migration1_id,
        test_type="integration",
        status="running",
        tests_passed=0,
        tests_failed=0,
        tests_total=89,
        notes="Integration tests in progress"
    ))
    
    create_test_result(store, TestResultCreate(
        migration_id=migration2_id,
        test_type="unit",
        status="passed",
        tests_passed=156,
        tests_failed=0,
        tests_total=156,
        coverage_percentage=89.2,
        execution_time_seconds=23.1
    ))
    
    create_test_result(store, TestResultCreate(
        migration_id=migration2_id,
        test_type="security",
        status="passed",
        tests_passed=42,
        tests_failed=0,
        tests_total=42,
        execution_time_seconds=120.5,
        notes="All OWASP Top 10 checks passed"
    ))
    
    create_test_result(store, TestResultCreate(
        migration_id=migration3_id,
        test_type="performance",
        status="passed",
        tests_passed=18,
        tests_failed=0,
        tests_total=18,
        execution_time_seconds=600.0,
        notes="8.3% faster than Java baseline"
    ))
    
    create_test_result(store, TestResultCreate(
        migration_id=migration3_id,
        test_type="data_validation",
        status="passed",
        tests_passed=500,
        tests_failed=0,
        tests_total=500,
        coverage_percentage=100.0,
        notes="Full data migration validation complete"
    ))
    
    # Create incidents
    create_incident(store, IncidentCreate(
        migration_id=migration1_id,
        title="Memory leak in batch processing",
        description="Identified memory leak when processing large transaction batches over 10,000 records",
        severity="high",
        affected_component="BatchProcessor"
    ))
    
    inc2 = create_incident(store, IncidentCreate(
        migration_id=migration2_id,
        title="Token refresh race condition",
        description="Concurrent token refresh requests causing duplicate tokens",
        severity="critical",
        affected_component="TokenService"
    ))
    
    update_incident(store, inc2["id"], IncidentUpdate(
        status="resolved",
        resolution_notes="Implemented distributed lock using Redis"
    ))
    
    create_incident(store, IncidentCreate(
        migration_id=migration3_id,
        title="Slow query on inventory lookup",
        description="Inventory lookup by SKU taking 3+ seconds under load",
        severity="medium",
        affected_component="InventoryRepository"
    ))
    
    inc4 = create_incident(store, IncidentCreate(
        migration_id=migration3_id,
        title="Date format mismatch in reports",
        description="European date formats not parsing correctly from legacy data",
        severity="low",
        affected_component="DateParser"
    ))
    
    update_incident(store, inc4["id"], IncidentUpdate(
        status="closed",
        resolution_notes="Added locale-aware date parsing"
    ))