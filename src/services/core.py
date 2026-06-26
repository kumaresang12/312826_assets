import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestResultCreate,
    IncidentCreate, IncidentUpdate
)
from src.database import get_store

COMPONENTS_COLLECTION = "components"
TEST_RESULTS_COLLECTION = "test_results"
INCIDENTS_COLLECTION = "incidents"


# Helper functions
def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else None


def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[INCIDENTS_COLLECTION])
    return f"INC-{count + 1:04d}"


def _check_component_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    for comp_id, comp in store[COMPONENTS_COLLECTION].items():
        if comp["name"].lower() == name.lower() and comp_id != exclude_id:
            return False
    return True


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    if not _check_component_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "pending"
    store[COMPONENTS_COLLECTION][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[COMPONENTS_COLLECTION].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record["name"]:
        if not _check_component_name_unique(store, update_data["name"], component_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete test results
    test_results_to_delete = [
        tr_id for tr_id, tr in store[TEST_RESULTS_COLLECTION].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_results_to_delete:
        del store[TEST_RESULTS_COLLECTION][tr_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# TestResult functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[dict]:
    component = store[COMPONENTS_COLLECTION].get(data.component_id)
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
    store[TEST_RESULTS_COLLECTION][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    record = store[TEST_RESULTS_COLLECTION].get(test_result_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id", ""))
    return record


def get_test_results(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEST_RESULTS_COLLECTION].values())
    
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id", ""))
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[TEST_RESULTS_COLLECTION]:
        return False
    del store[TEST_RESULTS_COLLECTION][test_result_id]
    return True


# Incident functions
def create_incident(store: dict[str, Any], data: IncidentCreate) -> Optional[dict]:
    if data.component_id:
        component = store[COMPONENTS_COLLECTION].get(data.component_id)
        if not component:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    incident_number = _next_incident_number(store)
    
    record = {
        "id": record_id,
        "incident_number": incident_number,
        **data.model_dump(),
        "root_cause": None,
        "resolution": None,
        "resolved_at": None,
        "component_name": _get_component_name(store, data.component_id) if data.component_id else None,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "open"
    store[INCIDENTS_COLLECTION][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id")) if record.get("component_id") else None
    return record


def get_incidents(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    sort_by: str = "reported_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())
    
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id")) if item.get("component_id") else None
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("title", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[Any]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data and update_data["component_id"]:
        component = store[COMPONENTS_COLLECTION].get(update_data["component_id"])
        if not component:
            return "component_not_found"
    
    old_status = record.get("status")
    new_status = update_data.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
        if not record.get("resolved_at"):
            record["resolved_at"] = datetime.utcnow()
    
    record["component_name"] = _get_component_name(store, record.get("component_id")) if record.get("component_id") else None
    record["updated_at"] = datetime.utcnow()
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[INCIDENTS_COLLECTION]:
        return False
    del store[INCIDENTS_COLLECTION][incident_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    test_results = list(store[TEST_RESULTS_COLLECTION].values())
    incidents = list(store[INCIDENTS_COLLECTION].values())
    
    total_components = len(components)
    
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "tested": 0,
        "deployed": 0
    }
    for comp in components:
        status = comp.get("status")
        if status in components_by_status:
            components_by_status[status] += 1
    
    components_by_wave = {
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0,
        "wave_4": 0
    }
    for comp in components:
        wave = comp.get("wave")
        if wave:
            wave_key = f"wave_{wave}"
            if wave_key in components_by_wave:
                components_by_wave[wave_key] += 1
    
    def calc_avg_coverage(test_type: str) -> float:
        latest_by_component = {}
        for tr in test_results:
            if tr.get("test_type") == test_type and tr.get("coverage_percent") is not None:
                comp_id = tr.get("component_id")
                run_date = tr.get("run_date")
                if comp_id not in latest_by_component or run_date > latest_by_component[comp_id]["run_date"]:
                    latest_by_component[comp_id] = tr
        
        if not latest_by_component:
            return 0.0
        
        coverages = [tr["coverage_percent"] for tr in latest_by_component.values()]
        return round(sum(coverages) / len(coverages), 2)
    
    avg_unit_coverage = calc_avg_coverage("unit")
    avg_integration_coverage = calc_avg_coverage("integration")
    avg_e2e_coverage = calc_avg_coverage("e2e")
    
    open_incidents = sum(1 for inc in incidents if inc.get("status") in ("open", "investigating"))
    critical_incidents = sum(1 for inc in incidents if inc.get("severity") == "critical" and inc.get("status") in ("open", "investigating"))
    
    deployed_count = components_by_status["deployed"]
    migration_progress_percent = round((deployed_count / total_components * 100), 2) if total_components > 0 else 0.0
    
    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_wave": components_by_wave,
        "avg_unit_coverage": avg_unit_coverage,
        "avg_integration_coverage": avg_integration_coverage,
        "avg_e2e_coverage": avg_e2e_coverage,
        "open_incidents": open_incidents,
        "critical_incidents": critical_incidents,
        "migration_progress_percent": migration_progress_percent
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[COMPONENTS_COLLECTION]:
        return
    
    now = datetime.utcnow()
    
    # Create components
    comp1_id = str(uuid.uuid4())
    store[COMPONENTS_COLLECTION][comp1_id] = {
        "id": comp1_id,
        "name": "UserDashboard",
        "description": "Main user dashboard component with analytics widgets",
        "angular_path": "src/app/dashboard/user-dashboard",
        "react_path": "src/components/UserDashboard",
        "wave": 1,
        "priority": "critical",
        "status": "deployed",
        "complexity": "complex",
        "estimated_hours": 40.0,
        "actual_hours": 45.5,
        "assignee": "John Smith",
        "notes": "Successfully migrated with all features intact",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5)
    }
    
    comp2_id = str(uuid.uuid4())
    store[COMPONENTS_COLLECTION][comp2_id] = {
        "id": comp2_id,
        "name": "NavigationBar",
        "description": "Primary navigation component with responsive menu",
        "angular_path": "src/app/shared/navigation-bar",
        "react_path": "src/components/NavigationBar",
        "wave": 1,
        "priority": "high",
        "status": "tested",
        "complexity": "moderate",
        "estimated_hours": 16.0,
        "actual_hours": 18.0,
        "assignee": "Jane Doe",
        "notes": "Testing complete, pending deployment",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=2)
    }
    
    comp3_id = str(uuid.uuid4())
    store[COMPONENTS_COLLECTION][comp3_id] = {
        "id": comp3_id,
        "name": "DataGrid",
        "description": "Reusable data grid with sorting, filtering, and pagination",
        "angular_path": "src/app/shared/data-grid",
        "react_path": None,
        "wave": 2,
        "priority": "high",
        "status": "in_progress",
        "complexity": "complex",
        "estimated_hours": 60.0,
        "actual_hours": 30.0,
        "assignee": "Mike Johnson",
        "notes": "Migration 50% complete",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1)
    }
    
    comp4_id = str(uuid.uuid4())
    store[COMPONENTS_COLLECTION][comp4_id] = {
        "id": comp4_id,
        "name": "UserProfileCard",
        "description": "User profile display card with avatar and details",
        "angular_path": "src/app/users/profile-card",
        "react_path": None,
        "wave": 3,
        "priority": "medium",
        "status": "pending",
        "complexity": "simple",
        "estimated_hours": 8.0,
        "actual_hours": None,
        "assignee": None,
        "notes": None,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15)
    }
    
    comp5_id = str(uuid.uuid4())
    store[COMPONENTS_COLLECTION][comp5_id] = {
        "id": comp5_id,
        "name": "ReportGenerator",
        "description": "PDF and Excel report generation component",
        "angular_path": "src/app/reports/report-generator",
        "react_path": None,
        "wave": 4,
        "priority": "low",
        "status": "pending",
        "complexity": "complex",
        "estimated_hours": 48.0,
        "actual_hours": None,
        "assignee": None,
        "notes": "Scheduled for Wave 4",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10)
    }
    
    # Create test results
    tr1_id = str(uuid.uuid4())
    store[TEST_RESULTS_COLLECTION][tr1_id] = {
        "id": tr1_id,
        "component_id": comp1_id,
        "component_name": "UserDashboard",
        "test_type": "unit",
        "status": "passed",
        "coverage_percent": 92.5,
        "tests_passed": 145,
        "tests_failed": 0,
        "tests_skipped": 3,
        "duration_seconds": 12.5,
        "lighthouse_score": None,
        "error_details": None,
        "run_date": now - timedelta(days=6),
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=6)
    }
    
    tr2_id = str(uuid.uuid4())
    store[TEST_RESULTS_COLLECTION][tr2_id] = {
        "id": tr2_id,
        "component_id": comp1_id,
        "component_name": "UserDashboard",
        "test_type": "integration",
        "status": "passed",
        "coverage_percent": 85.0,
        "tests_passed": 28,
        "tests_failed": 0,
        "tests_skipped": 2,
        "duration_seconds": 45.3,
        "lighthouse_score": None,
        "error_details": None,
        "run_date": now - timedelta(days=6),
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=6)
    }
    
    tr3_id = str(uuid.uuid4())
    store[TEST_RESULTS_COLLECTION][tr3_id] = {
        "id": tr3_id,
        "component_id": comp2_id,
        "component_name": "NavigationBar",
        "test_type": "unit",
        "status": "passed",
        "coverage_percent": 88.0,
        "tests_passed": 56,
        "tests_failed": 0,
        "tests_skipped": 1,
        "duration_seconds": 5.2,
        "lighthouse_score": None,
        "error_details": None,
        "run_date": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }
    
    tr4_id = str(uuid.uuid4())
    store[TEST_RESULTS_COLLECTION][tr4_id] = {
        "id": tr4_id,
        "component_id": comp2_id,
        "component_name": "NavigationBar",
        "test_type": "e2e",
        "status": "passed",
        "coverage_percent": 75.0,
        "tests_passed": 12,
        "tests_failed": 0,
        "tests_skipped": 0,
        "duration_seconds": 120.0,
        "lighthouse_score": 95,
        "error_details": None,
        "run_date": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2)
    }
    
    tr5_id = str(uuid.uuid4())
    store[TEST_RESULTS_COLLECTION][tr5_id] = {
        "id": tr5_id,
        "component_id": comp3_id,
        "component_name": "DataGrid",
        "test_type": "unit",
        "status": "failed",
        "coverage_percent": 45.0,
        "tests_passed": 32,
        "tests_failed": 5,
        "tests_skipped": 8,
        "duration_seconds": 8.1,
        "lighthouse_score": None,
        "error_details": "5 tests failed: sorting edge cases not handled properly",
        "run_date": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1)
    }
    
    # Create incidents
    inc1_id = str(uuid.uuid4())
    store[INCIDENTS_COLLECTION][inc1_id] = {
        "id": inc1_id,
        "incident_number": "INC-0001",
        "title": "DataGrid sorting causes memory leak",
        "description": "When sorting large datasets (>10k rows), the DataGrid component causes a memory leak due to improper cleanup of event listeners",
        "severity": "major",
        "status": "investigating",
        "component_id": comp3_id,
        "component_name": "DataGrid",
        "reported_by": "QA Team",
        "assigned_to": "Mike Johnson",
        "root_cause": None,
        "resolution": None,
        "reported_at": now - timedelta(days=2),
        "resolved_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1)
    }
    
    inc2_id = str(uuid.uuid4())
    store[INCIDENTS_COLLECTION][inc2_id] = {
        "id": inc2_id,
        "incident_number": "INC-0002",
        "title": "Navigation dropdown not accessible on mobile",
        "description": "The dropdown menu in NavigationBar is not accessible via keyboard navigation on mobile devices",
        "severity": "minor",
        "status": "resolved",
        "component_id": comp2_id,
        "component_name": "NavigationBar",
        "reported_by": "Accessibility Audit",
        "assigned_to": "Jane Doe",
        "root_cause": "Missing ARIA attributes and focus trap",
        "resolution": "Added proper ARIA labels and implemented focus trap for mobile menu",
        "reported_at": now - timedelta(days=5),
        "resolved_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3)
    }
    
    inc3_id = str(uuid.uuid4())
    store[INCIDENTS_COLLECTION][inc3_id] = {
        "id": inc3_id,
        "incident_number": "INC-0003",
        "title": "Dashboard widget layout breaks on IE11",
        "description": "The UserDashboard widgets overlap and layout is broken when viewed in Internet Explorer 11",
        "severity": "trivial",
        "status": "closed",
        "component_id": comp1_id,
        "component_name": "UserDashboard",
        "reported_by": "Support Team",
        "assigned_to": "John Smith",
        "root_cause": "CSS Grid not fully supported in IE11",
        "resolution": "Added fallback flexbox layout for IE11, documented as known limitation",
        "reported_at": now - timedelta(days=20),
        "resolved_at": now - timedelta(days=18),
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=18)
    }
    
    inc4_id = str(uuid.uuid4())
    store[INCIDENTS_COLLECTION][inc4_id] = {
        "id": inc4_id,
        "incident_number": "INC-0004",
        "title": "Critical: Production build fails after React 18 upgrade",
        "description": "The production build process fails with TypeScript errors after upgrading to React 18. Blocking deployment pipeline.",
        "severity": "critical",
        "status": "open",
        "component_id": None,
        "component_name": None,
        "reported_by": "DevOps Team",
        "assigned_to": None,
        "root_cause": None,
        "resolution": None,
        "reported_at": now - timedelta(hours=4),
        "resolved_at": None,
        "created_at": now - timedelta(hours=4),
        "updated_at": now - timedelta(hours=4)
    }