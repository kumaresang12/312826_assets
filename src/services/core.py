import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate,
    TestRunCreate, TestRunUpdate
)
from src.database import get_store

_COMPONENTS = "components"
_DEFECTS = "defects"
_TEST_RUNS = "test_runs"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check name uniqueness (case-insensitive)
    name_lower = data.name.lower()
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == name_lower:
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
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: str = None,
    component_type: str = None,
    migration_status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    # Filter by migration_status
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "test_coverage":
        items.sort(key=lambda i: i.get("test_coverage", 0), reverse=reverse)
    elif sort_by == "migration_status":
        status_order = {"pending": 0, "in_progress": 1, "testing": 2, "completed": 3}
        items.sort(key=lambda i: status_order.get(i.get("migration_status"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Union[dict, str]]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being changed
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for comp_id, comp in store[_COMPONENTS].items():
            if comp_id != component_id and comp["name"].lower() == name_lower:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete defects
    defects_to_delete = [d_id for d_id, d in store[_DEFECTS].items() if d.get("component_id") == component_id]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    # Cascade delete test runs
    test_runs_to_delete = [t_id for t_id, t in store[_TEST_RUNS].items() if t.get("component_id") == component_id]
    for t_id in test_runs_to_delete:
        del store[_TEST_RUNS][t_id]
    
    del store[_COMPONENTS][component_id]
    return True


# Defect functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Verify component exists
    if data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    component = store[_COMPONENTS][data.component_id]
    
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "component_name": component["name"],
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if defect:
        # Update component_name in case it changed
        component = store[_COMPONENTS].get(defect.get("component_id"))
        if component:
            defect["component_name"] = component["name"]
    return defect


def get_defects(
    store: dict[str, Any],
    search: str = None,
    component_id: str = None,
    severity: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())
    
    # Update component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        if component:
            item["component_name"] = component["name"]
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("title", "").lower() or 
                 search_lower in (i.get("description") or "").lower()]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "severity":
        severity_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
        items.sort(key=lambda i: severity_order.get(i.get("severity"), 4), reverse=reverse)
    elif sort_by == "status":
        status_order = {"open": 0, "in_progress": 1, "resolved": 2, "closed": 3}
        items.sort(key=lambda i: status_order.get(i.get("status"), 4), reverse=reverse)
    elif sort_by == "title":
        items.sort(key=lambda i: i.get("title", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check if status is being changed to resolved or closed
    if "status" in update_data and update_data["status"] in ["resolved", "closed"]:
        if record.get("status") not in ["resolved", "closed"]:
            record["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update component_name
    component = store[_COMPONENTS].get(record.get("component_id"))
    if component:
        record["component_name"] = component["name"]
    
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# TestRun functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> Optional[Union[dict, str]]:
    # Verify component exists
    if data.component_id not in store[_COMPONENTS]:
        return None
    
    # Validate test counts
    if data.tests_passed + data.tests_failed > data.tests_total:
        return "invalid_counts"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    component = store[_COMPONENTS][data.component_id]
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RUNS][record_id] = record
    return record


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    test_run = store[_TEST_RUNS].get(test_run_id)
    if test_run:
        component = store[_COMPONENTS].get(test_run.get("component_id"))
        if component:
            test_run["component_name"] = component["name"]
    return test_run


def get_test_runs(
    store: dict[str, Any],
    component_id: str = None,
    test_type: str = None,
    result: str = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_RUNS].values())
    
    # Update component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        if component:
            item["component_name"] = component["name"]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "coverage_percentage":
        items.sort(key=lambda i: i.get("coverage_percentage", 0), reverse=reverse)
    elif sort_by == "test_type":
        type_order = {"unit": 0, "integration": 1, "e2e": 2}
        items.sort(key=lambda i: type_order.get(i.get("test_type"), 3), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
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


def update_test_run(store: dict[str, Any], test_run_id: str, data: TestRunUpdate) -> Optional[Union[dict, str]]:
    record = store[_TEST_RUNS].get(test_run_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Calculate final values for validation
    tests_total = update_data.get("tests_total", record.get("tests_total"))
    tests_passed = update_data.get("tests_passed", record.get("tests_passed"))
    tests_failed = update_data.get("tests_failed", record.get("tests_failed"))
    
    if tests_passed + tests_failed > tests_total:
        return "invalid_counts"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update component_name
    component = store[_COMPONENTS].get(record.get("component_id"))
    if component:
        record["component_name"] = component["name"]
    
    return record


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[_TEST_RUNS]:
        return False
    del store[_TEST_RUNS][test_run_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    
    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("migration_status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("migration_status") == "in_progress")
    components_pending = sum(1 for c in components if c.get("migration_status") == "pending")
    
    # Calculate average coverage
    if total_components > 0:
        average_coverage = sum(c.get("test_coverage", 0) for c in components) / total_components
    else:
        average_coverage = 0.0
    
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    resolved_defects = sum(1 for d in defects if d.get("status") in ["resolved", "closed"])
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")
    
    return {
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_pending": components_pending,
        "average_coverage": round(average_coverage, 2),
        "total_defects": total_defects,
        "open_defects": open_defects,
        "resolved_defects": resolved_defects,
        "critical_defects": critical_defects
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_COMPONENTS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create components
    comp1_id = str(uuid.uuid4())
    comp1 = {
        "id": comp1_id,
        "name": "UserProfileCard",
        "component_type": "presentational",
        "migration_status": "completed",
        "test_coverage": 92.5,
        "angular_path": "src/app/components/user-profile-card",
        "react_path": "src/components/UserProfileCard",
        "description": "Displays user profile information with avatar and basic details",
        "complexity_score": 3,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store[_COMPONENTS][comp1_id] = comp1
    
    comp2_id = str(uuid.uuid4())
    comp2 = {
        "id": comp2_id,
        "name": "DashboardContainer",
        "component_type": "smart",
        "migration_status": "in_progress",
        "test_coverage": 45.0,
        "angular_path": "src/app/containers/dashboard",
        "react_path": "src/containers/Dashboard",
        "description": "Main dashboard container with data fetching and state management",
        "complexity_score": 8,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=1),
    }
    store[_COMPONENTS][comp2_id] = comp2
    
    comp3_id = str(uuid.uuid4())
    comp3 = {
        "id": comp3_id,
        "name": "DataTableComponent",
        "component_type": "smart",
        "migration_status": "testing",
        "test_coverage": 78.3,
        "angular_path": "src/app/components/data-table",
        "react_path": "src/components/DataTable",
        "description": "Reusable data table with sorting, filtering, and pagination",
        "complexity_score": 7,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    store[_COMPONENTS][comp3_id] = comp3
    
    comp4_id = str(uuid.uuid4())
    comp4 = {
        "id": comp4_id,
        "name": "NotificationBanner",
        "component_type": "presentational",
        "migration_status": "pending",
        "test_coverage": 0.0,
        "angular_path": "src/app/components/notification-banner",
        "react_path": "src/components/NotificationBanner",
        "description": "Alert banner for displaying system notifications",
        "complexity_score": 2,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    store[_COMPONENTS][comp4_id] = comp4
    
    comp5_id = str(uuid.uuid4())
    comp5 = {
        "id": comp5_id,
        "name": "FormBuilderContainer",
        "component_type": "smart",
        "migration_status": "pending",
        "test_coverage": 0.0,
        "angular_path": "src/app/containers/form-builder",
        "react_path": "src/containers/FormBuilder",
        "description": "Dynamic form builder with validation and field configuration",
        "complexity_score": 9,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    store[_COMPONENTS][comp5_id] = comp5
    
    # Create defects
    defect1_id = str(uuid.uuid4())
    defect1 = {
        "id": defect1_id,
        "defect_number": "DEF-001",
        "title": "Memory leak in DashboardContainer on unmount",
        "description": "Component does not properly clean up subscriptions when unmounting, causing memory leaks in long-running sessions.",
        "severity": "high",
        "status": "open",
        "component_id": comp2_id,
        "component_name": "DashboardContainer",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_DEFECTS][defect1_id] = defect1
    
    defect2_id = str(uuid.uuid4())
    defect2 = {
        "id": defect2_id,
        "defect_number": "DEF-002",
        "title": "DataTable sort order incorrect for dates",
        "description": "Sorting by date column produces incorrect results when dates span multiple years.",
        "severity": "medium",
        "status": "in_progress",
        "component_id": comp3_id,
        "component_name": "DataTableComponent",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=2),
    }
    store[_DEFECTS][defect2_id] = defect2
    
    defect3_id = str(uuid.uuid4())
    defect3 = {
        "id": defect3_id,
        "defect_number": "DEF-003",
        "title": "UserProfileCard avatar not displaying on Safari",
        "description": "Avatar image fails to load on Safari browser due to WebP format incompatibility.",
        "severity": "low",
        "status": "resolved",
        "component_id": comp1_id,
        "component_name": "UserProfileCard",
        "resolution_notes": "Added fallback to PNG format for Safari browsers",
        "resolved_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    store[_DEFECTS][defect3_id] = defect3
    
    defect4_id = str(uuid.uuid4())
    defect4 = {
        "id": defect4_id,
        "defect_number": "DEF-004",
        "title": "Critical: DataTable crashes with 10000+ rows",
        "description": "Application becomes unresponsive and eventually crashes when table contains more than 10000 rows.",
        "severity": "critical",
        "status": "open",
        "component_id": comp3_id,
        "component_name": "DataTableComponent",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[_DEFECTS][defect4_id] = defect4
    
    # Create test runs
    test_run1_id = str(uuid.uuid4())
    test_run1 = {
        "id": test_run1_id,
        "component_id": comp1_id,
        "component_name": "UserProfileCard",
        "test_type": "unit",
        "result": "passed",
        "tests_total": 25,
        "tests_passed": 25,
        "tests_failed": 0,
        "coverage_percentage": 92.5,
        "duration_seconds": 45,
        "executed_at": now - timedelta(days=5),
        "notes": "All unit tests passing after Safari fix",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_TEST_RUNS][test_run1_id] = test_run1
    
    test_run2_id = str(uuid.uuid4())
    test_run2 = {
        "id": test_run2_id,
        "component_id": comp2_id,
        "component_name": "DashboardContainer",
        "test_type": "integration",
        "result": "failed",
        "tests_total": 15,
        "tests_passed": 10,
        "tests_failed": 5,
        "coverage_percentage": 45.0,
        "duration_seconds": 120,
        "executed_at": now - timedelta(days=1),
        "notes": "Memory leak causing test failures",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[_TEST_RUNS][test_run2_id] = test_run2
    
    test_run3_id = str(uuid.uuid4())
    test_run3 = {
        "id": test_run3_id,
        "component_id": comp3_id,
        "component_name": "DataTableComponent",
        "test_type": "e2e",
        "result": "passed",
        "tests_total": 8,
        "tests_passed": 8,
        "tests_failed": 0,
        "coverage_percentage": 78.3,
        "duration_seconds": 300,
        "executed_at": now - timedelta(days=2),
        "notes": "E2E tests complete, ready for review",
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store[_TEST_RUNS][test_run3_id] = test_run3
    
    test_run4_id = str(uuid.uuid4())
    test_run4 = {
        "id": test_run4_id,
        "component_id": comp3_id,
        "component_name": "DataTableComponent",
        "test_type": "unit",
        "result": "running",
        "tests_total": 50,
        "tests_passed": 0,
        "tests_failed": 0,
        "coverage_percentage": 0.0,
        "duration_seconds": None,
        "executed_at": now,
        "notes": "Running after date sorting fix",
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RUNS][test_run4_id] = test_run4