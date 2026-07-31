"""Core business logic for the Migration Tracker API."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    TestResultCreate,
    DefectCreate,
    DefectUpdate,
    ComponentsByStatus,
    ComponentsByWave,
)
from src.database import get_store

_COMPONENTS = "components"
_TEST_RESULTS = "test_results"
_DEFECTS = "defects"


# Helper to generate defect number
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    """Create a new component."""
    # Check for unique name
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == data.name.lower():
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering and pagination."""
    items = list(store[_COMPONENTS].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Wave filter
    if wave:
        items = [i for i in items if i.get("wave") == wave]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(
    store: dict[str, Any], component_id: str, data: ComponentUpdate
) -> Optional[dict]:
    """Update a component."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check for unique name if being changed
    if "name" in update_data and update_data["name"] != record["name"]:
        for comp in store[_COMPONENTS].values():
            if comp["id"] != component_id and comp["name"].lower() == update_data["name"].lower():
                return "duplicate"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade to related entities."""
    if component_id not in store[_COMPONENTS]:
        return False

    # Cascade delete test results
    test_results_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RESULTS].items() 
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_results_to_delete:
        del store[_TEST_RESULTS][tr_id]

    # Set component_id to None for related defects
    for defect in store[_DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
            defect["updated_at"] = datetime.utcnow()

    del store[_COMPONENTS][component_id]
    return True


# TestResult functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[dict]:
    """Create a new test result."""
    # Verify component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None

    # Validate tests_passed <= tests_total
    if data.tests_passed > data.tests_total:
        return "validation_error"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    tests_failed = data.tests_total - data.tests_passed
    passed = tests_failed == 0

    record = {
        "id": record_id,
        **data.model_dump(),
        "tests_failed": tests_failed,
        "passed": passed,
        "run_at": data.run_at if data.run_at else now,
        "component_name": component["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    """Get a test result by ID."""
    result = store[_TEST_RESULTS].get(test_result_id)
    if not result:
        return None

    # Get component name
    component = store[_COMPONENTS].get(result.get("component_id"))
    result["component_name"] = component["name"] if component else "Unknown"
    return result


def get_test_results(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    passed: Optional[bool] = None,
    sort_by: str = "run_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List test results with filtering and pagination."""
    items = list(store[_TEST_RESULTS].values())

    # Enrich with component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else "Unknown"

    # Component filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Test type filter
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    # Passed filter
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    """Delete a test result."""
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    """Create a new defect."""
    # Verify component exists if provided
    component_name = None
    if data.component_id:
        component = store[_COMPONENTS].get(data.component_id)
        if not component:
            return None
        component_name = component["name"]

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)

    record = {
        "id": record_id,
        "defect_number": defect_number,
        **data.model_dump(),
        "component_name": component_name,
        "resolution": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get a defect by ID."""
    result = store[_DEFECTS].get(defect_id)
    if not result:
        return None

    # Get component name
    if result.get("component_id"):
        component = store[_COMPONENTS].get(result["component_id"])
        result["component_name"] = component["name"] if component else None
    else:
        result["component_name"] = None
    return result


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List defects with filtering and pagination."""
    items = list(store[_DEFECTS].values())

    # Enrich with component names
    for item in items:
        if item.get("component_id"):
            component = store[_COMPONENTS].get(item["component_id"])
            item["component_name"] = component["name"] if component else None
        else:
            item["component_name"] = None

    # Search filter (title and description)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Component filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Severity filter
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_defect(
    store: dict[str, Any], defect_id: str, data: DefectUpdate
) -> Optional[dict]:
    """Update a defect."""
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Verify component exists if being changed
    if "component_id" in update_data and update_data["component_id"]:
        component = store[_COMPONENTS].get(update_data["component_id"])
        if not component:
            return "component_not_found"
        record["component_name"] = component["name"]
    elif "component_id" in update_data and update_data["component_id"] is None:
        record["component_name"] = None

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    test_results = list(store[_TEST_RESULTS].values())

    total_components = len(components)

    # Components by status
    by_status = {"pending": 0, "in_progress": 0, "migrated": 0, "tested": 0, "deployed": 0}
    for comp in components:
        status = comp.get("status")
        if status in by_status:
            by_status[status] += 1

    # Components by wave
    by_wave = {"foundation": 0, "core_migration": 0, "feature_parity": 0, "optimization": 0, "launch_prep": 0}
    for comp in components:
        wave = comp.get("wave")
        if wave in by_wave:
            by_wave[wave] += 1

    # Defect stats
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")

    # Coverage stats
    unit_coverages = [tr.get("coverage") for tr in test_results if tr.get("test_type") == "unit" and tr.get("coverage") is not None]
    integration_coverages = [tr.get("coverage") for tr in test_results if tr.get("test_type") == "integration" and tr.get("coverage") is not None]

    average_unit_coverage = sum(unit_coverages) / len(unit_coverages) if unit_coverages else None
    average_integration_coverage = sum(integration_coverages) / len(integration_coverages) if integration_coverages else None

    # Migration progress
    migrated_statuses = {"migrated", "tested", "deployed"}
    migrated_count = sum(1 for comp in components if comp.get("status") in migrated_statuses)
    migration_progress_percent = (migrated_count / total_components * 100) if total_components > 0 else 0.0

    return {
        "total_components": total_components,
        "components_by_status": ComponentsByStatus(**by_status),
        "components_by_wave": ComponentsByWave(**by_wave),
        "total_defects": total_defects,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "average_unit_coverage": round(average_unit_coverage, 2) if average_unit_coverage is not None else None,
        "average_integration_coverage": round(average_integration_coverage, 2) if average_integration_coverage is not None else None,
        "migration_progress_percent": round(migration_progress_percent, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_COMPONENTS]:
        return  # Already seeded

    # Seed components
    comp1 = create_component(store, ComponentCreate(
        name="Navigation Header",
        description="Main navigation header component with routing",
        angular_path="src/app/components/navigation/header",
        react_path="src/components/Navigation/Header",
        wave="foundation",
        status="deployed",
        complexity="medium",
        assignee="Alice Chen",
        notes="Core navigation component, migrated early"
    ))

    comp2 = create_component(store, ComponentCreate(
        name="User Profile Card",
        description="Displays user profile information and avatar",
        angular_path="src/app/components/user/profile-card",
        react_path="src/components/User/ProfileCard",
        wave="core_migration",
        status="tested",
        complexity="low",
        assignee="Bob Martinez",
        notes="Waiting for QA sign-off"
    ))

    comp3 = create_component(store, ComponentCreate(
        name="Data Table",
        description="Reusable data table with sorting and pagination",
        angular_path="src/app/shared/data-table",
        react_path="src/components/DataTable",
        wave="core_migration",
        status="in_progress",
        complexity="high",
        assignee="Carol Johnson",
        notes="Complex component with many features"
    ))

    comp4 = create_component(store, ComponentCreate(
        name="Dashboard Charts",
        description="Analytics dashboard with various chart types",
        angular_path="src/app/features/dashboard/charts",
        wave="feature_parity",
        status="pending",
        complexity="high",
        assignee="David Kim",
        notes="Depends on chart library migration"
    ))

    comp5 = create_component(store, ComponentCreate(
        name="Form Validation",
        description="Form validation utilities and error display",
        angular_path="src/app/shared/forms/validation",
        react_path="src/components/Forms/Validation",
        wave="foundation",
        status="migrated",
        complexity="medium",
        assignee="Eve Williams",
        notes="Using react-hook-form"
    ))

    # Seed test results
    if comp1:
        create_test_result(store, TestResultCreate(
            component_id=comp1["id"],
            test_type="unit",
            tests_total=45,
            tests_passed=45,
            coverage=92.5,
            notes="All unit tests passing"
        ))

        create_test_result(store, TestResultCreate(
            component_id=comp1["id"],
            test_type="integration",
            tests_total=12,
            tests_passed=12,
            coverage=88.0,
            notes="Integration tests complete"
        ))

    if comp2:
        create_test_result(store, TestResultCreate(
            component_id=comp2["id"],
            test_type="unit",
            tests_total=28,
            tests_passed=27,
            coverage=85.0,
            notes="One flaky test to investigate"
        ))

        create_test_result(store, TestResultCreate(
            component_id=comp2["id"],
            test_type="visual",
            tests_total=8,
            tests_passed=8,
            notes="Visual regression tests passing"
        ))

    if comp3:
        create_test_result(store, TestResultCreate(
            component_id=comp3["id"],
            test_type="unit",
            tests_total=65,
            tests_passed=52,
            coverage=72.0,
            notes="Work in progress"
        ))

    # Seed defects
    if comp3:
        create_defect(store, DefectCreate(
            title="Table sorting not working for date columns",
            description="When clicking on date column header, the sorting order is incorrect",
            component_id=comp3["id"],
            severity="major",
            status="in_progress",
            assignee="Carol Johnson",
            steps_to_reproduce="1. Navigate to any page with data table\n2. Click on date column header\n3. Observe incorrect order",
            expected_behavior="Dates should sort chronologically",
            actual_behavior="Dates are sorted alphabetically"
        ))

    if comp2:
        create_defect(store, DefectCreate(
            title="Avatar image not loading on slow connections",
            description="User avatar shows broken image icon when network is slow",
            component_id=comp2["id"],
            severity="minor",
            status="open",
            assignee="Bob Martinez",
            steps_to_reproduce="1. Throttle network to 3G\n2. Load profile card\n3. Observe avatar state",
            expected_behavior="Should show placeholder while loading",
            actual_behavior="Shows broken image icon"
        ))

    create_defect(store, DefectCreate(
        title="Memory leak in unmounted components",
        description="General issue with event listeners not being cleaned up",
        severity="critical",
        status="open",
        steps_to_reproduce="1. Navigate between pages rapidly\n2. Monitor memory in DevTools\n3. Observe increasing memory usage",
        expected_behavior="Memory should be stable",
        actual_behavior="Memory grows over time"
    ))

    create_defect(store, DefectCreate(
        title="Inconsistent button styles across pages",
        description="Button styling varies between migrated and non-migrated components",
        severity="trivial",
        status="resolved",
        resolution="Updated to use design system tokens consistently"
    ))