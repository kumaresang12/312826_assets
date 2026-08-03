import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestRunCreate,
    DefectCreate, DefectUpdate,
)

_COMPONENTS = "components"
_TEST_RUNS = "test_runs"
_DEFECTS = "defects"


# Helper functions
def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def _is_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    for comp_id, comp in store[_COMPONENTS].items():
        if comp["name"].lower() == name.lower() and comp_id != exclude_id:
            return False
    return True


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    if not _is_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "pending"
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[int] = None,
    component_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_component(
    store: dict[str, Any],
    component_id: str,
    data: ComponentUpdate,
) -> Optional[Union[dict, str]]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record["name"]:
        if not _is_name_unique(store, update_data["name"], exclude_id=component_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete test runs
    test_runs_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RUNS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_runs_to_delete:
        del store[_TEST_RUNS][tr_id]
    
    # Set defect component_id to None
    for defect in store[_DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
            defect["component_name"] = None
    
    del store[_COMPONENTS][component_id]
    return True


# TestRun functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> Optional[dict]:
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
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
    record = store[_TEST_RUNS].get(test_run_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id", ""))
    return record


def get_test_runs(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_RUNS].values())
    
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id", ""))
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    if result:
        items = [i for i in items if i.get("result") == result]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[_TEST_RUNS]:
        return False
    del store[_TEST_RUNS][test_run_id]
    return True


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    component_name = None
    if data.component_id:
        component = store[_COMPONENTS].get(data.component_id)
        if not component:
            return None
        component_name = component["name"]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "component_name": component_name,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "open"
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id", "")) if record.get("component_id") else None
    return record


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
    items = list(store[_DEFECTS].values())
    
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id", "")) if item.get("component_id") else None
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_defect(
    store: dict[str, Any],
    defect_id: str,
    data: DefectUpdate,
) -> Optional[Union[dict, str]]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data and update_data["component_id"]:
        component = store[_COMPONENTS].get(update_data["component_id"])
        if not component:
            return "component_not_found"
        record["component_name"] = component["name"]
    elif "component_id" in update_data and update_data["component_id"] is None:
        record["component_name"] = None
    
    old_status = record.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    new_status = record.get("status")
    if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
        record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    test_runs = list(store[_TEST_RUNS].values())
    defects = list(store[_DEFECTS].values())
    
    total_components = len(components)
    
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "tested": 0,
        "deployed": 0,
    }
    for comp in components:
        status = comp.get("status")
        if status in components_by_status:
            components_by_status[status] += 1
    
    components_by_phase = {
        "phase_1": 0,
        "phase_2": 0,
        "phase_3": 0,
        "phase_4": 0,
    }
    for comp in components:
        phase = comp.get("phase")
        if phase in (1, 2, 3, 4):
            components_by_phase[f"phase_{phase}"] += 1
    
    total_test_runs = len(test_runs)
    passed_runs = sum(1 for tr in test_runs if tr.get("result") == "passed")
    test_pass_rate = (passed_runs / total_test_runs * 100) if total_test_runs > 0 else 0.0
    
    open_defects = sum(1 for d in defects if d.get("status") in ("open", "in_progress"))
    
    defects_by_severity = {
        "critical": 0,
        "high": 0,
        "medium": 0,
        "low": 0,
    }
    for defect in defects:
        severity = defect.get("severity")
        if severity in defects_by_severity:
            defects_by_severity[severity] += 1
    
    coverage_values = [
        comp.get("test_coverage")
        for comp in components
        if comp.get("test_coverage") is not None
    ]
    average_test_coverage = (
        sum(coverage_values) / len(coverage_values) if coverage_values else None
    )
    
    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_phase": components_by_phase,
        "total_test_runs": total_test_runs,
        "test_pass_rate": round(test_pass_rate, 2),
        "open_defects": open_defects,
        "defects_by_severity": defects_by_severity,
        "average_test_coverage": round(average_test_coverage, 2) if average_test_coverage is not None else None,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_COMPONENTS]:
        return
    
    now = datetime.utcnow()
    
    # Create sample components
    comp1_id = str(uuid.uuid4())
    store[_COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "UserProfileCard",
        "description": "Displays user profile information with avatar and basic details",
        "component_type": "presentational",
        "phase": 1,
        "status": "migrated",
        "angular_path": "src/app/components/user-profile-card",
        "react_path": "src/components/UserProfileCard",
        "test_coverage": 85.5,
        "assignee": "Sarah Chen",
        "notes": "Migration completed, pending final review",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    comp2_id = str(uuid.uuid4())
    store[_COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "DataGrid",
        "description": "Reusable data table with sorting, filtering, and pagination",
        "component_type": "data_table",
        "phase": 2,
        "status": "in_progress",
        "angular_path": "src/app/components/data-grid",
        "react_path": "src/components/DataGrid",
        "test_coverage": 62.0,
        "assignee": "Michael Rodriguez",
        "notes": "Complex component, requires careful testing of all features",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=2),
    }
    
    comp3_id = str(uuid.uuid4())
    store[_COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "LoginForm",
        "description": "Authentication form with validation",
        "component_type": "simple_form",
        "phase": 1,
        "status": "deployed",
        "angular_path": "src/app/auth/login-form",
        "react_path": "src/features/auth/LoginForm",
        "test_coverage": 95.0,
        "assignee": "Emily Watson",
        "notes": "Successfully deployed to production",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=15),
    }
    
    comp4_id = str(uuid.uuid4())
    store[_COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "DashboardWidget",
        "description": "Interactive dashboard widget with charts and metrics",
        "component_type": "complex_widget",
        "phase": 3,
        "status": "pending",
        "angular_path": "src/app/dashboard/widget",
        "react_path": None,
        "test_coverage": None,
        "assignee": None,
        "notes": "Scheduled for Phase 3 migration",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    
    comp5_id = str(uuid.uuid4())
    store[_COMPONENTS][comp5_id] = {
        "id": comp5_id,
        "name": "AppShell",
        "description": "Main application container with navigation and layout",
        "component_type": "container",
        "phase": 4,
        "status": "pending",
        "angular_path": "src/app/shell",
        "react_path": None,
        "test_coverage": None,
        "assignee": None,
        "notes": "Final phase - depends on all other components",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create sample test runs
    tr1_id = str(uuid.uuid4())
    store[_TEST_RUNS][tr1_id] = {
        "id": tr1_id,
        "component_id": comp1_id,
        "component_name": "UserProfileCard",
        "test_type": "unit",
        "result": "passed",
        "tests_passed": 24,
        "tests_failed": 0,
        "tests_skipped": 2,
        "duration_ms": 1250,
        "coverage_percent": 85.5,
        "error_log": None,
        "executed_at": now - timedelta(days=6),
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=6),
    }
    
    tr2_id = str(uuid.uuid4())
    store[_TEST_RUNS][tr2_id] = {
        "id": tr2_id,
        "component_id": comp2_id,
        "component_name": "DataGrid",
        "test_type": "component",
        "result": "failed",
        "tests_passed": 15,
        "tests_failed": 3,
        "tests_skipped": 0,
        "duration_ms": 3500,
        "coverage_percent": 62.0,
        "error_log": "AssertionError: Expected column sort to be ascending",
        "executed_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    tr3_id = str(uuid.uuid4())
    store[_TEST_RUNS][tr3_id] = {
        "id": tr3_id,
        "component_id": comp3_id,
        "component_name": "LoginForm",
        "test_type": "e2e",
        "result": "passed",
        "tests_passed": 12,
        "tests_failed": 0,
        "tests_skipped": 0,
        "duration_ms": 8500,
        "coverage_percent": 95.0,
        "error_log": None,
        "executed_at": now - timedelta(days=16),
        "created_at": now - timedelta(days=16),
        "updated_at": now - timedelta(days=16),
    }
    
    tr4_id = str(uuid.uuid4())
    store[_TEST_RUNS][tr4_id] = {
        "id": tr4_id,
        "component_id": comp1_id,
        "component_name": "UserProfileCard",
        "test_type": "visual",
        "result": "passed",
        "tests_passed": 8,
        "tests_failed": 0,
        "tests_skipped": 1,
        "duration_ms": 4200,
        "coverage_percent": None,
        "error_log": None,
        "executed_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create sample defects
    def1_id = str(uuid.uuid4())
    store[_DEFECTS][def1_id] = {
        "id": def1_id,
        "defect_number": "DEF-001",
        "component_id": comp2_id,
        "component_name": "DataGrid",
        "title": "Column sorting not working for date fields",
        "description": "When clicking on date column header, sorting does not apply correctly. Dates appear in random order.",
        "severity": "high",
        "status": "in_progress",
        "reported_by": "QA Team",
        "assigned_to": "Michael Rodriguez",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=2),
    }
    
    def2_id = str(uuid.uuid4())
    store[_DEFECTS][def2_id] = {
        "id": def2_id,
        "defect_number": "DEF-002",
        "component_id": comp1_id,
        "component_name": "UserProfileCard",
        "title": "Avatar image not loading on slow connections",
        "description": "Profile avatar shows broken image icon when network is slow",
        "severity": "medium",
        "status": "open",
        "reported_by": "User Feedback",
        "assigned_to": "Sarah Chen",
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    
    def3_id = str(uuid.uuid4())
    store[_DEFECTS][def3_id] = {
        "id": def3_id,
        "defect_number": "DEF-003",
        "component_id": comp3_id,
        "component_name": "LoginForm",
        "title": "Form validation message not accessible",
        "description": "Screen readers do not announce validation errors properly",
        "severity": "medium",
        "status": "resolved",
        "reported_by": "Accessibility Audit",
        "assigned_to": "Emily Watson",
        "resolution_notes": "Added aria-live region for error messages",
        "resolved_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=10),
    }
    
    def4_id = str(uuid.uuid4())
    store[_DEFECTS][def4_id] = {
        "id": def4_id,
        "defect_number": "DEF-004",
        "component_id": None,
        "component_name": None,
        "title": "Memory leak in router transitions",
        "description": "Application memory usage increases over time during navigation",
        "severity": "critical",
        "status": "open",
        "reported_by": "Performance Team",
        "assigned_to": None,
        "resolution_notes": None,
        "resolved_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }