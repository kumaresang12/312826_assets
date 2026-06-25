"""Core business logic for Migration Tracker API."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    IssueCreate,
    IssueUpdate,
    TestResultCreate,
)

_COMPONENTS = "components"
_TEST_RESULTS = "test_results"
_ISSUES = "issues"

# Issue number counter
_issue_counter = {"value": 0}


def _next_issue_number(store: dict[str, Any]) -> str:
    """Generate the next sequential issue number."""
    existing_issues = store[_ISSUES].values()
    max_num = 0
    for issue in existing_issues:
        issue_num = issue.get("issue_number", "ISS-000")
        try:
            num = int(issue_num.split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            pass
    return f"ISS-{max_num + 1:03d}"


# Component CRUD functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new migration component."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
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
    migration_wave: Optional[str] = None,
    component_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())

    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by migration_wave
    if migration_wave:
        items = [i for i in items if i.get("migration_wave") == migration_wave]

    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_component(
    store: dict[str, Any], component_id: str, data: ComponentUpdate
) -> Optional[dict]:
    """Update a component."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        # vue_path is immutable after creation
        if field == "vue_path":
            continue
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade delete related test results."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete test results
    test_results_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RESULTS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_results_to_delete:
        del store[_TEST_RESULTS][tr_id]
    
    # Set issue component_id to None
    for issue in store[_ISSUES].values():
        if issue.get("component_id") == component_id:
            issue["component_id"] = None
            issue["updated_at"] = datetime.utcnow()
    
    del store[_COMPONENTS][component_id]
    return True


# TestResult CRUD functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    """Create a new test result."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Compute passed field
    passed = data.failed_tests == 0
    
    # Get component name
    component = store[_COMPONENTS].get(data.component_id)
    component_name = component.get("name") if component else None
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "passed": passed,
        "component_name": component_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    """Get a test result by ID."""
    result = store[_TEST_RESULTS].get(test_result_id)
    if result:
        # Update component name in case it changed
        component = store[_COMPONENTS].get(result.get("component_id"))
        result["component_name"] = component.get("name") if component else None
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
    """Get all test results with filtering, sorting, and pagination."""
    items = list(store[_TEST_RESULTS].values())

    # Update component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component.get("name") if component else None

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    # Filter by passed
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    """Delete a test result."""
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


# Issue CRUD functions
def create_issue(store: dict[str, Any], data: IssueCreate) -> dict:
    """Create a new migration issue."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate issue number
    issue_number = _next_issue_number(store)
    
    # Get component name if component_id provided
    component_name = None
    if data.component_id:
        component = store[_COMPONENTS].get(data.component_id)
        component_name = component.get("name") if component else None
    
    record = {
        "id": record_id,
        "issue_number": issue_number,
        **data.model_dump(),
        "component_name": component_name,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ISSUES][record_id] = record
    return record


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    """Get an issue by ID."""
    result = store[_ISSUES].get(issue_id)
    if result:
        # Update component name in case it changed
        if result.get("component_id"):
            component = store[_COMPONENTS].get(result.get("component_id"))
            result["component_name"] = component.get("name") if component else None
        else:
            result["component_name"] = None
    return result


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_id: Optional[str] = None,
    severity: Optional[str] = None,
    issue_status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all issues with filtering, sorting, and pagination."""
    items = list(store[_ISSUES].values())

    # Update component names
    for item in items:
        if item.get("component_id"):
            component = store[_COMPONENTS].get(item.get("component_id"))
            item["component_name"] = component.get("name") if component else None
        else:
            item["component_name"] = None

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by issue_status
    if issue_status:
        items = [i for i in items if i.get("issue_status") == issue_status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_issue(
    store: dict[str, Any], issue_id: str, data: IssueUpdate
) -> Optional[dict]:
    """Update an issue."""
    record = store[_ISSUES].get(issue_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        # issue_number is immutable
        if field == "issue_number":
            continue
        record[field] = value
    
    # Update component name if component_id changed
    if record.get("component_id"):
        component = store[_COMPONENTS].get(record.get("component_id"))
        record["component_name"] = component.get("name") if component else None
    else:
        record["component_name"] = None
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    """Delete an issue."""
    if issue_id not in store[_ISSUES]:
        return False
    del store[_ISSUES][issue_id]
    return True


# Dashboard stats function
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get migration dashboard statistics."""
    components = list(store[_COMPONENTS].values())
    test_results = list(store[_TEST_RESULTS].values())
    issues = list(store[_ISSUES].values())

    total_components = len(components)

    # Components by status
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "validated": 0,
    }
    for comp in components:
        status = comp.get("status")
        if status in components_by_status:
            components_by_status[status] += 1

    # Components by wave
    components_by_wave = {
        "foundation": 0,
        "core_services": 0,
        "critical_features": 0,
        "secondary_features": 0,
        "optimization": 0,
    }
    for comp in components:
        wave = comp.get("migration_wave")
        if wave in components_by_wave:
            components_by_wave[wave] += 1

    # Average coverage percent from latest test results per component
    latest_coverage_by_component: dict[str, float] = {}
    for tr in test_results:
        comp_id = tr.get("component_id")
        run_at = tr.get("run_at")
        coverage = tr.get("coverage_percent", 0)
        
        if comp_id not in latest_coverage_by_component:
            latest_coverage_by_component[comp_id] = {"run_at": run_at, "coverage": coverage}
        else:
            existing_run_at = latest_coverage_by_component[comp_id]["run_at"]
            if run_at and (not existing_run_at or run_at > existing_run_at):
                latest_coverage_by_component[comp_id] = {"run_at": run_at, "coverage": coverage}

    if latest_coverage_by_component:
        avg_coverage = sum(v["coverage"] for v in latest_coverage_by_component.values()) / len(latest_coverage_by_component)
    else:
        avg_coverage = 0.0

    # Issue stats
    total_issues = len(issues)
    open_issues = sum(1 for i in issues if i.get("issue_status") == "open")
    critical_issues = sum(1 for i in issues if i.get("severity") == "critical")

    # Hours stats
    total_estimated_hours = sum(comp.get("estimated_hours", 0) or 0 for comp in components)
    total_actual_hours = sum(comp.get("actual_hours", 0) or 0 for comp in components)

    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_wave": components_by_wave,
        "average_coverage_percent": round(avg_coverage, 2),
        "total_issues": total_issues,
        "open_issues": open_issues,
        "critical_issues": critical_issues,
        "total_estimated_hours": round(total_estimated_hours, 2),
        "total_actual_hours": round(total_actual_hours, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[_COMPONENTS]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create sample components
    component1_id = str(uuid.uuid4())
    component1 = {
        "id": component1_id,
        "name": "UserAuthModule",
        "description": "Handles user authentication and session management",
        "vue_path": "src/components/auth/UserAuth.vue",
        "angularjs_path": "app/components/auth/userAuth.component.js",
        "component_type": "vue_component",
        "migration_wave": "foundation",
        "status": "migrated",
        "priority": 1,
        "estimated_hours": 40.0,
        "actual_hours": 38.5,
        "notes": "Core authentication component - migrated successfully",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store[_COMPONENTS][component1_id] = component1

    component2_id = str(uuid.uuid4())
    component2 = {
        "id": component2_id,
        "name": "GlobalStateStore",
        "description": "Vuex store for global application state",
        "vue_path": "src/store/index.js",
        "angularjs_path": "app/services/globalState.service.js",
        "component_type": "vuex_store",
        "migration_wave": "core_services",
        "status": "in_progress",
        "priority": 1,
        "estimated_hours": 60.0,
        "actual_hours": 25.0,
        "notes": "Complex state management migration in progress",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=1),
    }
    store[_COMPONENTS][component2_id] = component2

    component3_id = str(uuid.uuid4())
    component3 = {
        "id": component3_id,
        "name": "DashboardWidget",
        "description": "Main dashboard analytics widget",
        "vue_path": "src/components/dashboard/DashboardWidget.vue",
        "angularjs_path": None,
        "component_type": "vue_component",
        "migration_wave": "critical_features",
        "status": "pending",
        "priority": 2,
        "estimated_hours": 24.0,
        "actual_hours": None,
        "notes": "Depends on GlobalStateStore migration",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    store[_COMPONENTS][component3_id] = component3

    component4_id = str(uuid.uuid4())
    component4 = {
        "id": component4_id,
        "name": "AppRouter",
        "description": "Vue Router configuration",
        "vue_path": "src/router/index.js",
        "angularjs_path": "app/config/routes.config.js",
        "component_type": "router",
        "migration_wave": "foundation",
        "status": "validated",
        "priority": 1,
        "estimated_hours": 16.0,
        "actual_hours": 14.0,
        "notes": "Router migration completed and validated",
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=10),
    }
    store[_COMPONENTS][component4_id] = component4

    component5_id = str(uuid.uuid4())
    component5 = {
        "id": component5_id,
        "name": "TooltipDirective",
        "description": "Custom tooltip directive for enhanced UI",
        "vue_path": "src/directives/tooltip.js",
        "angularjs_path": None,
        "component_type": "directive",
        "migration_wave": "secondary_features",
        "status": "pending",
        "priority": 4,
        "estimated_hours": 8.0,
        "actual_hours": None,
        "notes": "Low priority, can be migrated later",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    store[_COMPONENTS][component5_id] = component5

    # Create sample test results
    test1_id = str(uuid.uuid4())
    test1 = {
        "id": test1_id,
        "component_id": component1_id,
        "component_name": "UserAuthModule",
        "test_type": "unit",
        "total_tests": 45,
        "passed_tests": 45,
        "failed_tests": 0,
        "coverage_percent": 92.5,
        "passed": True,
        "run_at": now - timedelta(days=5),
        "execution_time_seconds": 12.34,
        "error_log": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_TEST_RESULTS][test1_id] = test1

    test2_id = str(uuid.uuid4())
    test2 = {
        "id": test2_id,
        "component_id": component1_id,
        "component_name": "UserAuthModule",
        "test_type": "integration",
        "total_tests": 20,
        "passed_tests": 19,
        "failed_tests": 1,
        "coverage_percent": 85.0,
        "passed": False,
        "run_at": now - timedelta(days=4),
        "execution_time_seconds": 45.67,
        "error_log": "AssertionError: Session token validation failed for edge case",
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4),
    }
    store[_TEST_RESULTS][test2_id] = test2

    test3_id = str(uuid.uuid4())
    test3 = {
        "id": test3_id,
        "component_id": component4_id,
        "component_name": "AppRouter",
        "test_type": "e2e",
        "total_tests": 15,
        "passed_tests": 15,
        "failed_tests": 0,
        "coverage_percent": 88.0,
        "passed": True,
        "run_at": now - timedelta(days=10),
        "execution_time_seconds": 120.5,
        "error_log": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    store[_TEST_RESULTS][test3_id] = test3

    test4_id = str(uuid.uuid4())
    test4 = {
        "id": test4_id,
        "component_id": component2_id,
        "component_name": "GlobalStateStore",
        "test_type": "unit",
        "total_tests": 60,
        "passed_tests": 52,
        "failed_tests": 8,
        "coverage_percent": 68.5,
        "passed": False,
        "run_at": now - timedelta(days=1),
        "execution_time_seconds": 18.9,
        "error_log": "Multiple state mutation tests failing due to async timing issues",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[_TEST_RESULTS][test4_id] = test4

    # Create sample issues
    issue1_id = str(uuid.uuid4())
    issue1 = {
        "id": issue1_id,
        "issue_number": "ISS-001",
        "component_id": component2_id,
        "component_name": "GlobalStateStore",
        "title": "State mutation race condition",
        "description": "Race condition detected when multiple components update global state simultaneously. Need to implement proper locking mechanism.",
        "severity": "high",
        "issue_status": "in_progress",
        "resolution_notes": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    store[_ISSUES][issue1_id] = issue1

    issue2_id = str(uuid.uuid4())
    issue2 = {
        "id": issue2_id,
        "issue_number": "ISS-002",
        "component_id": component1_id,
        "component_name": "UserAuthModule",
        "title": "Session token edge case failure",
        "description": "Integration test revealed session token validation fails when token contains special characters.",
        "severity": "medium",
        "issue_status": "open",
        "resolution_notes": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4),
    }
    store[_ISSUES][issue2_id] = issue2

    issue3_id = str(uuid.uuid4())
    issue3 = {
        "id": issue3_id,
        "issue_number": "ISS-003",
        "component_id": None,
        "component_name": None,
        "title": "Documentation update needed",
        "description": "Migration documentation needs to be updated with new patterns discovered during foundation wave.",
        "severity": "low",
        "issue_status": "resolved",
        "resolution_notes": "Documentation updated in wiki",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=15),
    }
    store[_ISSUES][issue3_id] = issue3

    issue4_id = str(uuid.uuid4())
    issue4 = {
        "id": issue4_id,
        "issue_number": "ISS-004",
        "component_id": component2_id,
        "component_name": "GlobalStateStore",
        "title": "Memory leak in state watchers",
        "description": "Critical memory leak detected in production-like environment. State watchers are not being properly cleaned up.",
        "severity": "critical",
        "issue_status": "open",
        "resolution_notes": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[_ISSUES][issue4_id] = issue4