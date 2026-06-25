"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    ComponentCreate, ComponentUpdate,
    TestResultCreate
)
from src.database import get_store

_APPLICATIONS = "applications"
_COMPONENTS = "components"
_TEST_RESULTS = "test_results"


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    """Create a new application. Returns None if name already exists."""
    # Check for duplicate name
    for app in store[_APPLICATIONS].values():
        if app["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "tier": data.tier,
        "status": "not_started",
        "repository_url": data.repository_url,
        "progress_percent": 0,
        "target_bundle_size_kb": data.target_bundle_size_kb,
        "target_tti_ms": data.target_tti_ms,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return _enrich_application(store, record)


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    """Get an application by ID with computed fields."""
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    return _enrich_application(store, record)


def get_applications(
    store: dict[str, Any],
    tier: Optional[int] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List applications with filtering, sorting, and pagination."""
    items = list(store[_APPLICATIONS].values())
    
    # Filter by tier
    if tier is not None:
        items = [i for i in items if i.get("tier") == tier]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "progress":
        sort_by = "progress_percent"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_application(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_application(
    store: dict[str, Any],
    application_id: str,
    data: ApplicationUpdate,
) -> Optional[Any]:
    """Update an application. Returns None if not found, 'duplicate_name' if name conflict."""
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Check for duplicate name if name is being updated
    if data.name is not None:
        for app_id, app in store[_APPLICATIONS].items():
            if app_id != application_id and app["name"].lower() == data.name.lower():
                return "duplicate_name"
    
    # Apply updates (tier is immutable, so not in update schema)
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    """Delete an application and cascade to components and test results."""
    if application_id not in store[_APPLICATIONS]:
        return False
    
    # Find and delete related components (which cascades to test results)
    component_ids_to_delete = [
        c_id for c_id, c in store[_COMPONENTS].items()
        if c.get("application_id") == application_id
    ]
    for c_id in component_ids_to_delete:
        delete_component(store, c_id)
    
    del store[_APPLICATIONS][application_id]
    return True


def _enrich_application(store: dict[str, Any], record: dict) -> dict:
    """Add computed fields to application."""
    component_count = sum(
        1 for c in store[_COMPONENTS].values()
        if c.get("application_id") == record["id"]
    )
    return {**record, "component_count": component_count}


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    """Create a new component. Returns None if application not found."""
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "name": data.name,
        "angular_path": data.angular_path,
        "vue_path": data.vue_path,
        "migration_pattern": data.migration_pattern,
        "migration_status": "pending",
        "complexity": data.complexity or "medium",
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID with computed fields."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    return _enrich_component(store, record)


def get_components(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    migration_status: Optional[str] = None,
    pattern: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by migration_status
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    # Filter by pattern
    if pattern:
        items = [i for i in items if i.get("migration_pattern") == pattern]
    
    # Search in name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_component(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_component(
    store: dict[str, Any],
    component_id: str,
    data: ComponentUpdate,
) -> Optional[dict]:
    """Update a component. Returns None if not found."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    # Apply updates (application_id is immutable, not in update schema)
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade to test results."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Delete related test results
    test_result_ids_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RESULTS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_result_ids_to_delete:
        del store[_TEST_RESULTS][tr_id]
    
    del store[_COMPONENTS][component_id]
    return True


def _enrich_component(store: dict[str, Any], record: dict) -> dict:
    """Add computed fields to component."""
    # Get application name
    app = store[_APPLICATIONS].get(record["application_id"])
    application_name = app["name"] if app else "Unknown"
    
    # Get latest coverage percent (most recent test result by executed_at)
    test_results = [
        tr for tr in store[_TEST_RESULTS].values()
        if tr.get("component_id") == record["id"]
    ]
    latest_coverage_percent = None
    if test_results:
        test_results.sort(key=lambda x: x.get("executed_at", datetime.min), reverse=True)
        latest_coverage_percent = test_results[0].get("coverage_percent")
    
    return {
        **record,
        "application_name": application_name,
        "latest_coverage_percent": latest_coverage_percent,
    }


# Test Result functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[dict]:
    """Create a new test result. Returns None if component not found."""
    # Verify component exists
    if data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "component_id": data.component_id,
        "test_type": data.test_type,
        "tests_passed": data.tests_passed,
        "tests_failed": data.tests_failed,
        "coverage_percent": data.coverage_percent,
        "execution_time_ms": data.execution_time_ms,
        "error_log": data.error_log,
        "executed_at": now,
        "created_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return _enrich_test_result(store, record)


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    """Get a test result by ID with computed fields."""
    record = store[_TEST_RESULTS].get(test_result_id)
    if not record:
        return None
    return _enrich_test_result(store, record)


def get_test_results(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    passed: Optional[bool] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List test results with filtering, sorting, and pagination."""
    items = list(store[_TEST_RESULTS].values())
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by passed status
    if passed is not None:
        items = [i for i in items if (i.get("tests_failed", 0) == 0) == passed]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_test_result(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    """Delete a test result."""
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


def _enrich_test_result(store: dict[str, Any], record: dict) -> dict:
    """Add computed fields to test result."""
    # Get component name
    component = store[_COMPONENTS].get(record["component_id"])
    component_name = component["name"] if component else "Unknown"
    
    # Compute passed status
    passed = record.get("tests_failed", 0) == 0
    
    return {
        **record,
        "component_name": component_name,
        "passed": passed,
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get aggregated migration dashboard statistics."""
    applications = list(store[_APPLICATIONS].values())
    components = list(store[_COMPONENTS].values())
    test_results = list(store[_TEST_RESULTS].values())
    
    # Application counts
    total_applications = len(applications)
    applications_completed = sum(1 for a in applications if a.get("status") == "completed")
    applications_in_progress = sum(1 for a in applications if a.get("status") == "in_progress")
    applications_blocked = sum(1 for a in applications if a.get("status") == "blocked")
    
    # Component counts
    total_components = len(components)
    components_migrated = sum(1 for c in components if c.get("migration_status") == "migrated")
    components_validated = sum(1 for c in components if c.get("migration_status") == "validated")
    
    # Average coverage from latest test results per component
    coverage_values = []
    for component in components:
        component_tests = [
            tr for tr in test_results
            if tr.get("component_id") == component["id"]
        ]
        if component_tests:
            component_tests.sort(key=lambda x: x.get("executed_at", datetime.min), reverse=True)
            coverage_values.append(component_tests[0].get("coverage_percent", 0))
    
    average_coverage_percent = (
        sum(coverage_values) / len(coverage_values) if coverage_values else 0.0
    )
    
    # Tier progress
    tier_progress = []
    for tier in [1, 2, 3]:
        tier_apps = [a for a in applications if a.get("tier") == tier]
        tier_total = len(tier_apps)
        tier_completed = sum(1 for a in tier_apps if a.get("status") == "completed")
        tier_progress_percent = (tier_completed / tier_total * 100) if tier_total > 0 else 0.0
        tier_progress.append({
            "tier": tier,
            "total_apps": tier_total,
            "completed_apps": tier_completed,
            "progress_percent": round(tier_progress_percent, 2),
        })
    
    return {
        "total_applications": total_applications,
        "applications_completed": applications_completed,
        "applications_in_progress": applications_in_progress,
        "applications_blocked": applications_blocked,
        "total_components": total_components,
        "components_migrated": components_migrated,
        "components_validated": components_validated,
        "average_coverage_percent": round(average_coverage_percent, 2),
        "tier_progress": tier_progress,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[_APPLICATIONS]:
        return
    
    from src.schemas import ApplicationCreate, ComponentCreate, TestResultCreate
    
    # Create sample applications
    app1_data = ApplicationCreate(
        name="Customer Portal",
        description="Main customer-facing web application",
        tier=1,
        repository_url="https://github.com/company/customer-portal",
        target_bundle_size_kb=200,
        target_tti_ms=1500,
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        name="Admin Dashboard",
        description="Internal administration dashboard",
        tier=2,
        repository_url="https://github.com/company/admin-dashboard",
        target_bundle_size_kb=300,
        target_tti_ms=2000,
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        name="Analytics Platform",
        description="Data analytics and reporting platform",
        tier=1,
        repository_url="https://github.com/company/analytics-platform",
        target_bundle_size_kb=250,
        target_tti_ms=1800,
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        name="Legacy Support Tool",
        description="Internal support ticketing system",
        tier=3,
        repository_url="https://github.com/company/support-tool",
    )
    app4 = create_application(store, app4_data)
    
    # Update some applications to different statuses
    from src.schemas import ApplicationUpdate
    update_application(store, app1["id"], ApplicationUpdate(status="in_progress", progress_percent=45))
    update_application(store, app2["id"], ApplicationUpdate(status="in_progress", progress_percent=30))
    update_application(store, app3["id"], ApplicationUpdate(status="not_started"))
    
    # Create sample components
    comp1_data = ComponentCreate(
        application_id=app1["id"],
        name="UserProfileComponent",
        angular_path="src/app/user/profile.component.ts",
        vue_path="src/components/user/ProfileComponent.vue",
        migration_pattern="direct_port",
        complexity="medium",
        notes="Standard profile display with avatar and details",
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        application_id=app1["id"],
        name="DataTableComponent",
        angular_path="src/app/shared/data-table.component.ts",
        vue_path="src/components/shared/DataTable.vue",
        migration_pattern="smart_composable",
        complexity="high",
        notes="Complex table with sorting, filtering, and pagination",
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreate(
        application_id=app1["id"],
        name="NavigationComponent",
        angular_path="src/app/layout/nav.component.ts",
        vue_path="src/components/layout/Navigation.vue",
        migration_pattern="direct_port",
        complexity="low",
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        application_id=app2["id"],
        name="UserManagementComponent",
        angular_path="src/app/admin/users.component.ts",
        vue_path="src/components/admin/UserManagement.vue",
        migration_pattern="state_migration",
        complexity="high",
        notes="Requires Pinia store migration for state management",
    )
    comp4 = create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        application_id=app2["id"],
        name="SettingsFormComponent",
        angular_path="src/app/settings/form.component.ts",
        vue_path="src/components/settings/SettingsForm.vue",
        migration_pattern="incremental",
        complexity="medium",
    )
    comp5 = create_component(store, comp5_data)
    
    # Update component statuses
    from src.schemas import ComponentUpdate
    update_component(store, comp1["id"], ComponentUpdate(migration_status="migrated"))
    update_component(store, comp2["id"], ComponentUpdate(migration_status="in_progress"))
    update_component(store, comp3["id"], ComponentUpdate(migration_status="validated"))
    update_component(store, comp4["id"], ComponentUpdate(migration_status="in_progress"))
    
    # Create sample test results
    test1_data = TestResultCreate(
        component_id=comp1["id"],
        test_type="unit",
        tests_passed=45,
        tests_failed=0,
        coverage_percent=92.5,
        execution_time_ms=1250,
    )
    create_test_result(store, test1_data)
    
    test2_data = TestResultCreate(
        component_id=comp1["id"],
        test_type="component",
        tests_passed=12,
        tests_failed=0,
        coverage_percent=88.0,
        execution_time_ms=3500,
    )
    create_test_result(store, test2_data)
    
    test3_data = TestResultCreate(
        component_id=comp2["id"],
        test_type="unit",
        tests_passed=38,
        tests_failed=2,
        coverage_percent=78.5,
        execution_time_ms=2100,
        error_log="Assertion failed in sortColumn test: expected 'asc' but got 'desc'",
    )
    create_test_result(store, test3_data)
    
    test4_data = TestResultCreate(
        component_id=comp3["id"],
        test_type="e2e",
        tests_passed=8,
        tests_failed=0,
        coverage_percent=95.0,
        execution_time_ms=15000,
    )
    create_test_result(store, test4_data)
    
    test5_data = TestResultCreate(
        component_id=comp4["id"],
        test_type="integration",
        tests_passed=15,
        tests_failed=1,
        coverage_percent=72.0,
        execution_time_ms=8500,
        error_log="API mock timeout in user creation flow",
    )
    create_test_result(store, test5_data)