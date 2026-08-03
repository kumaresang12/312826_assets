import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestResultCreate,
    IncidentCreate, IncidentUpdate
)

_COMPONENTS = "components"
_TEST_RESULTS = "test_results"
_INCIDENTS = "incidents"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "phase": data.phase,
        "status": "pending",
        "priority": data.priority,
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "assigned_developer": data.assigned_developer,
        "rollout_percentage": 0,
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
    status: str = None,
    phase: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if phase:
        items = [i for i in items if i.get("phase") == phase]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None

    current_status = record.get("status", "pending")
    immutable_statuses = ["in_progress", "testing", "completed", "rolled_back"]

    update_data = data.model_dump(exclude_unset=True)

    if current_status in immutable_statuses:
        if "name" in update_data or "phase" in update_data:
            return {"error": "Cannot modify name or phase once status is in_progress or later"}

    if "rollout_percentage" in update_data:
        if current_status not in ["testing", "completed"]:
            return {"error": "Rollout percentage can only be updated when status is testing or completed"}

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False

    del store[_COMPONENTS][component_id]

    test_results_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RESULTS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_results_to_delete:
        del store[_TEST_RESULTS][tr_id]

    incidents_to_delete = [
        inc_id for inc_id, inc in store[_INCIDENTS].items()
        if inc.get("component_id") == component_id
    ]
    for inc_id in incidents_to_delete:
        del store[_INCIDENTS][inc_id]

    return True


# TestResult Functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return {"error": "Component not found", "status_code": 404}

    skipped = data.skipped_tests or 0
    if data.passed_tests + data.failed_tests + skipped != data.total_tests:
        return {"error": "passed_tests + failed_tests + skipped_tests must equal total_tests", "status_code": 422}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    passed = data.failed_tests == 0

    record = {
        "id": record_id,
        "component_id": data.component_id,
        "component_name": component["name"],
        "test_type": data.test_type,
        "total_tests": data.total_tests,
        "passed_tests": data.passed_tests,
        "failed_tests": data.failed_tests,
        "skipped_tests": skipped,
        "coverage_percent": data.coverage_percent,
        "duration_seconds": data.duration_seconds,
        "passed": passed,
        "notes": data.notes,
        "run_date": now,
        "created_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    result = store[_TEST_RESULTS].get(test_result_id)
    if result:
        component = store[_COMPONENTS].get(result.get("component_id"))
        if component:
            result["component_name"] = component["name"]
    return result


def get_test_results(
    store: dict[str, Any],
    component_id: str = None,
    test_type: str = None,
    passed: bool = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_RESULTS].values())

    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else "Unknown"

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


# Incident Functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[_INCIDENTS])
    return f"INC-{count + 1:03d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    if data.component_id:
        component = store[_COMPONENTS].get(data.component_id)
        if not component:
            return {"error": "Component not found", "status_code": 404}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    incident_number = _next_incident_number(store)

    component_name = None
    if data.component_id:
        component = store[_COMPONENTS].get(data.component_id)
        component_name = component["name"] if component else None

    record = {
        "id": record_id,
        "incident_number": incident_number,
        "title": data.title,
        "description": data.description,
        "component_id": data.component_id,
        "component_name": component_name,
        "severity": data.severity,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": None,
        "resolution_notes": None,
        "reported_at": now,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_INCIDENTS][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    result = store[_INCIDENTS].get(incident_id)
    if result:
        if result.get("component_id"):
            component = store[_COMPONENTS].get(result.get("component_id"))
            result["component_name"] = component["name"] if component else None
    return result


def get_incidents(
    store: dict[str, Any],
    search: str = None,
    component_id: str = None,
    severity: str = None,
    status: str = None,
    sort_by: str = "reported_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_INCIDENTS].values())

    for item in items:
        if item.get("component_id"):
            component = store[_COMPONENTS].get(item.get("component_id"))
            item["component_name"] = component["name"] if component else None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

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
        "page_size": page_size
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "component_id" in update_data and update_data["component_id"]:
        component = store[_COMPONENTS].get(update_data["component_id"])
        if not component:
            return {"error": "Component not found", "status_code": 404}
        update_data["component_name"] = component["name"]

    old_status = record.get("status")
    new_status = update_data.get("status", old_status)

    for field, value in update_data.items():
        record[field] = value

    if new_status in ["resolved", "closed"] and old_status not in ["resolved", "closed"]:
        record["resolved_at"] = datetime.utcnow()

    record["updated_at"] = datetime.utcnow()
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[_INCIDENTS]:
        return False
    del store[_INCIDENTS][incident_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    test_results = list(store[_TEST_RESULTS].values())
    incidents = list(store[_INCIDENTS].values())

    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_pending = sum(1 for c in components if c.get("status") == "pending")

    overall_progress_percent = 0.0
    if total_components > 0:
        overall_progress_percent = round((components_completed / total_components) * 100, 2)

    coverage_values = [tr.get("coverage_percent") for tr in test_results if tr.get("coverage_percent") is not None]
    avg_coverage_percent = 0.0
    if coverage_values:
        avg_coverage_percent = round(sum(coverage_values) / len(coverage_values), 2)

    open_incidents = sum(1 for i in incidents if i.get("status") in ["open", "investigating"])
    p0_incidents = sum(1 for i in incidents if i.get("severity") == "P0" and i.get("status") in ["open", "investigating"])

    total_test_runs = len(test_results)

    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_tests = [tr for tr in test_results if tr.get("run_date") and tr["run_date"] >= seven_days_ago]
    recent_test_pass_rate = 0.0
    if recent_tests:
        passed_count = sum(1 for tr in recent_tests if tr.get("passed"))
        recent_test_pass_rate = round((passed_count / len(recent_tests)) * 100, 2)

    return {
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_pending": components_pending,
        "overall_progress_percent": overall_progress_percent,
        "avg_coverage_percent": avg_coverage_percent,
        "open_incidents": open_incidents,
        "p0_incidents": p0_incidents,
        "total_test_runs": total_test_runs,
        "recent_test_pass_rate": recent_test_pass_rate
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()

    if store[_COMPONENTS]:
        return

    now = datetime.utcnow()

    # Create components
    comp1_id = str(uuid.uuid4())
    store[_COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "Navigation Header",
        "description": "Main navigation header component with responsive menu",
        "angular_path": "src/app/components/navigation/header",
        "react_path": "src/components/Navigation/Header",
        "phase": "pilot",
        "status": "testing",
        "priority": 1,
        "estimated_hours": 40,
        "actual_hours": 35,
        "assigned_developer": "Alice Chen",
        "rollout_percentage": 25,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }

    comp2_id = str(uuid.uuid4())
    store[_COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "User Dashboard",
        "description": "Main user dashboard with widgets and analytics",
        "angular_path": "src/app/pages/dashboard",
        "react_path": "src/pages/Dashboard",
        "phase": "parallel_runtime",
        "status": "in_progress",
        "priority": 2,
        "estimated_hours": 80,
        "actual_hours": 45,
        "assigned_developer": "Bob Martinez",
        "rollout_percentage": 0,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }

    comp3_id = str(uuid.uuid4())
    store[_COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "Authentication Module",
        "description": "Login, logout, and session management",
        "angular_path": "src/app/auth",
        "react_path": "src/auth",
        "phase": "foundation",
        "status": "completed",
        "priority": 1,
        "estimated_hours": 60,
        "actual_hours": 55,
        "assigned_developer": "Charlie Kim",
        "rollout_percentage": 100,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }

    comp4_id = str(uuid.uuid4())
    store[_COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "Settings Panel",
        "description": "User settings and preferences management",
        "angular_path": "src/app/pages/settings",
        "react_path": "src/pages/Settings",
        "phase": "cutover",
        "status": "pending",
        "priority": 3,
        "estimated_hours": 30,
        "actual_hours": None,
        "assigned_developer": None,
        "rollout_percentage": 0,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }

    # Create test results
    tr1_id = str(uuid.uuid4())
    store[_TEST_RESULTS][tr1_id] = {
        "id": tr1_id,
        "component_id": comp1_id,
        "component_name": "Navigation Header",
        "test_type": "unit",
        "total_tests": 50,
        "passed_tests": 48,
        "failed_tests": 2,
        "skipped_tests": 0,
        "coverage_percent": 85.5,
        "duration_seconds": 120,
        "passed": False,
        "notes": "Two edge cases failing on mobile viewport",
        "run_date": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
    }

    tr2_id = str(uuid.uuid4())
    store[_TEST_RESULTS][tr2_id] = {
        "id": tr2_id,
        "component_id": comp1_id,
        "component_name": "Navigation Header",
        "test_type": "e2e",
        "total_tests": 20,
        "passed_tests": 20,
        "failed_tests": 0,
        "skipped_tests": 0,
        "coverage_percent": None,
        "duration_seconds": 300,
        "passed": True,
        "notes": "All E2E tests passing",
        "run_date": now - timedelta(hours=12),
        "created_at": now - timedelta(hours=12),
    }

    tr3_id = str(uuid.uuid4())
    store[_TEST_RESULTS][tr3_id] = {
        "id": tr3_id,
        "component_id": comp3_id,
        "component_name": "Authentication Module",
        "test_type": "integration",
        "total_tests": 35,
        "passed_tests": 35,
        "failed_tests": 0,
        "skipped_tests": 0,
        "coverage_percent": 92.0,
        "duration_seconds": 180,
        "passed": True,
        "notes": None,
        "run_date": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
    }

    tr4_id = str(uuid.uuid4())
    store[_TEST_RESULTS][tr4_id] = {
        "id": tr4_id,
        "component_id": comp2_id,
        "component_name": "User Dashboard",
        "test_type": "visual",
        "total_tests": 15,
        "passed_tests": 12,
        "failed_tests": 3,
        "skipped_tests": 0,
        "coverage_percent": None,
        "duration_seconds": 90,
        "passed": False,
        "notes": "Minor visual regressions in dark mode",
        "run_date": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
    }

    # Create incidents
    inc1_id = str(uuid.uuid4())
    store[_INCIDENTS][inc1_id] = {
        "id": inc1_id,
        "incident_number": "INC-001",
        "title": "Navigation dropdown not closing on mobile",
        "description": "When tapping outside the dropdown menu on mobile devices, the menu remains open",
        "component_id": comp1_id,
        "component_name": "Navigation Header",
        "severity": "P2",
        "status": "investigating",
        "reported_by": "QA Team",
        "assigned_to": "Alice Chen",
        "resolution_notes": None,
        "reported_at": now - timedelta(days=3),
        "resolved_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=6),
    }

    inc2_id = str(uuid.uuid4())
    store[_INCIDENTS][inc2_id] = {
        "id": inc2_id,
        "incident_number": "INC-002",
        "title": "Dashboard widget data not refreshing",
        "description": "Real-time widgets on the dashboard are not updating after initial load",
        "component_id": comp2_id,
        "component_name": "User Dashboard",
        "severity": "P1",
        "status": "open",
        "reported_by": "Product Team",
        "assigned_to": None,
        "resolution_notes": None,
        "reported_at": now - timedelta(hours=8),
        "resolved_at": None,
        "created_at": now - timedelta(hours=8),
        "updated_at": now - timedelta(hours=8),
    }

    inc3_id = str(uuid.uuid4())
    store[_INCIDENTS][inc3_id] = {
        "id": inc3_id,
        "incident_number": "INC-003",
        "title": "Session timeout not redirecting properly",
        "description": "After session expires, users are not redirected to login page",
        "component_id": comp3_id,
        "component_name": "Authentication Module",
        "severity": "P0",
        "status": "resolved",
        "reported_by": "Security Team",
        "assigned_to": "Charlie Kim",
        "resolution_notes": "Fixed redirect logic in session handler. Added proper cleanup of local storage.",
        "reported_at": now - timedelta(days=15),
        "resolved_at": now - timedelta(days=14),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=14),
    }

    inc4_id = str(uuid.uuid4())
    store[_INCIDENTS][inc4_id] = {
        "id": inc4_id,
        "incident_number": "INC-004",
        "title": "Memory leak in React dashboard component",
        "description": "Memory usage increases over time when dashboard is open for extended periods",
        "component_id": comp2_id,
        "component_name": "User Dashboard",
        "severity": "P0",
        "status": "open",
        "reported_by": "Performance Team",
        "assigned_to": "Bob Martinez",
        "resolution_notes": None,
        "reported_at": now - timedelta(hours=2),
        "resolved_at": None,
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=2),
    }