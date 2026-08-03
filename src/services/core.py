import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestResultCreate,
    DefectCreate, DefectUpdate,
)
from src.database import get_store

_COMPONENTS = "components"
_TEST_RESULTS = "test_results"
_DEFECTS = "defects"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[_COMPONENTS].values():
        if existing.get("name", "").lower() == name_lower:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "react_path": None,
        "status": "pending",
        "notes": None,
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
    wave: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check for unique name if updating name
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for existing_id, existing in store[_COMPONENTS].items():
            if existing_id != component_id and existing.get("name", "").lower() == name_lower:
                return "duplicate"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> str:
    if component_id not in store[_COMPONENTS]:
        return "not_found"

    # Check for non-closed defects
    for defect in store[_DEFECTS].values():
        if defect.get("component_id") == component_id and defect.get("status") not in ["closed"]:
            return "has_defects"

    # Cascade delete test results
    test_results_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RESULTS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_results_to_delete:
        del store[_TEST_RESULTS][tr_id]

    del store[_COMPONENTS][component_id]
    return "deleted"


# Test Result Functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[dict]:
    # Verify component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component.get("name"),
        "executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    result = store[_TEST_RESULTS].get(test_result_id)
    if result:
        # Refresh component name
        component = store[_COMPONENTS].get(result.get("component_id"))
        if component:
            result["component_name"] = component.get("name")
    return result


def get_test_results(
    store: dict[str, Any],
    component_id: str = None,
    test_type: str = None,
    result: str = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_RESULTS].values())

    # Refresh component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        if component:
            item["component_name"] = component.get("name")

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
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[_TEST_RESULTS]:
        return False
    del store[_TEST_RESULTS][test_result_id]
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Verify component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "component_name": component.get("name"),
        "status": "open",
        "resolution": None,
        "assigned_to": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if defect:
        # Refresh component name
        component = store[_COMPONENTS].get(defect.get("component_id"))
        if component:
            defect["component_name"] = component.get("name")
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
    page_size: int = 20,
) -> dict:
    items = list(store[_DEFECTS].values())

    # Refresh component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        if component:
            item["component_name"] = component.get("name")

    # Search by title (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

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
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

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

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    # Refresh component name
    component = store[_COMPONENTS].get(record.get("component_id"))
    if component:
        record["component_name"] = component.get("name")

    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    test_results = list(store[_TEST_RESULTS].values())
    defects = list(store[_DEFECTS].values())

    # Components by status
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "blocked": 0,
    }
    for comp in components:
        status = comp.get("status", "pending")
        if status in components_by_status:
            components_by_status[status] += 1

    # Components by wave
    components_by_wave = {
        "alpha": 0,
        "beta": 0,
        "rc": 0,
        "ga": 0,
    }
    for comp in components:
        wave = comp.get("wave")
        if wave in components_by_wave:
            components_by_wave[wave] += 1

    # Defect counts
    open_defects = sum(1 for d in defects if d.get("status") in ["open", "in_progress"])
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")

    # Average coverage from latest test results per component
    coverage_values = []
    component_latest_coverage = {}
    
    # Sort test results by executed_at to get latest per component
    sorted_results = sorted(test_results, key=lambda x: x.get("executed_at") or datetime.min, reverse=True)
    for tr in sorted_results:
        comp_id = tr.get("component_id")
        coverage = tr.get("coverage")
        if comp_id not in component_latest_coverage and coverage is not None:
            component_latest_coverage[comp_id] = coverage
    
    coverage_values = list(component_latest_coverage.values())
    average_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0

    # Recent test results (5 most recent)
    sorted_results_for_recent = sorted(test_results, key=lambda x: x.get("executed_at") or datetime.min, reverse=True)
    recent_test_results = sorted_results_for_recent[:5]

    # Refresh component names for recent results
    for tr in recent_test_results:
        component = store[_COMPONENTS].get(tr.get("component_id"))
        if component:
            tr["component_name"] = component.get("name")

    return {
        "total_components": len(components),
        "components_by_status": components_by_status,
        "components_by_wave": components_by_wave,
        "total_defects": len(defects),
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "average_coverage": round(average_coverage, 2),
        "recent_test_results": recent_test_results,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_COMPONENTS]:
        return  # Already seeded

    # Create sample components
    component1 = create_component(store, ComponentCreate(
        name="User Dashboard",
        description="Main user dashboard component with charts and metrics",
        angular_path="src/app/dashboard/user-dashboard.component.ts",
        wave="alpha",
        priority=1,
        assigned_to="John Smith"
    ))
    
    component2 = create_component(store, ComponentCreate(
        name="Navigation Menu",
        description="Primary navigation sidebar component",
        angular_path="src/app/shared/navigation-menu.component.ts",
        wave="alpha",
        priority=2,
        assigned_to="Jane Doe"
    ))
    
    component3 = create_component(store, ComponentCreate(
        name="Data Table",
        description="Reusable data table with sorting and filtering",
        angular_path="src/app/shared/data-table.component.ts",
        wave="beta",
        priority=2,
        assigned_to="Mike Johnson"
    ))
    
    component4 = create_component(store, ComponentCreate(
        name="Authentication Module",
        description="Login, logout, and session management",
        angular_path="src/app/auth/auth.module.ts",
        wave="alpha",
        priority=1,
        assigned_to="Sarah Williams"
    ))
    
    component5 = create_component(store, ComponentCreate(
        name="Report Generator",
        description="PDF and Excel report generation component",
        angular_path="src/app/reports/report-generator.component.ts",
        wave="rc",
        priority=3,
        assigned_to="Chris Brown"
    ))

    # Update some components to different statuses
    if component1:
        update_component(store, component1["id"], ComponentUpdate(
            status="in_progress",
            react_path="src/components/UserDashboard.tsx"
        ))
    
    if component2:
        update_component(store, component2["id"], ComponentUpdate(
            status="testing",
            react_path="src/components/NavigationMenu.tsx"
        ))

    if component4:
        update_component(store, component4["id"], ComponentUpdate(
            status="completed",
            react_path="src/features/auth/AuthModule.tsx"
        ))

    # Create sample test results
    if component1:
        create_test_result(store, TestResultCreate(
            component_id=component1["id"],
            test_type="unit",
            result="passed",
            tests_passed=45,
            tests_failed=3,
            tests_skipped=2,
            coverage=87.5,
            duration_seconds=12.34
        ))
        
        create_test_result(store, TestResultCreate(
            component_id=component1["id"],
            test_type="integration",
            result="failed",
            tests_passed=12,
            tests_failed=5,
            tests_skipped=1,
            coverage=72.0,
            duration_seconds=45.67,
            error_log="Integration test failed: API endpoint timeout"
        ))

    if component2:
        create_test_result(store, TestResultCreate(
            component_id=component2["id"],
            test_type="e2e",
            result="passed",
            tests_passed=20,
            tests_failed=0,
            tests_skipped=0,
            coverage=95.0,
            duration_seconds=120.5
        ))

    if component4:
        create_test_result(store, TestResultCreate(
            component_id=component4["id"],
            test_type="unit",
            result="passed",
            tests_passed=60,
            tests_failed=0,
            tests_skipped=3,
            coverage=92.0,
            duration_seconds=8.9
        ))
        
        create_test_result(store, TestResultCreate(
            component_id=component4["id"],
            test_type="accessibility",
            result="passed",
            tests_passed=15,
            tests_failed=0,
            tests_skipped=0,
            coverage=100.0,
            duration_seconds=5.2
        ))

    # Create sample defects
    if component1:
        create_defect(store, DefectCreate(
            title="Dashboard charts not rendering on mobile",
            description="Charts fail to render properly on devices with screen width below 768px",
            component_id=component1["id"],
            severity="high",
            steps_to_reproduce="1. Open dashboard on mobile device\n2. Navigate to charts section\n3. Observe blank area where charts should be",
            reported_by="QA Team"
        ))
        
        defect2 = create_defect(store, DefectCreate(
            title="Memory leak in real-time updates",
            description="Memory usage increases over time when dashboard is left open",
            component_id=component1["id"],
            severity="critical",
            steps_to_reproduce="1. Open dashboard\n2. Leave it running for 30+ minutes\n3. Check browser memory usage",
            reported_by="Performance Team"
        ))
        if defect2:
            update_defect(store, defect2["id"], DefectUpdate(
                status="in_progress",
                assigned_to="John Smith"
            ))

    if component2:
        create_defect(store, DefectCreate(
            title="Navigation dropdown not accessible via keyboard",
            description="Dropdown menus cannot be navigated using Tab and Enter keys",
            component_id=component2["id"],
            severity="medium",
            steps_to_reproduce="1. Focus on navigation menu\n2. Try to use Tab to navigate dropdown\n3. Dropdown items are not focusable",
            reported_by="Accessibility Audit"
        ))

    if component3:
        create_defect(store, DefectCreate(
            title="Sort order not persisted after page refresh",
            description="Column sort order resets to default when page is refreshed",
            component_id=component3["id"],
            severity="low",
            steps_to_reproduce="1. Sort any column\n2. Refresh the page\n3. Sort order is reset",
            reported_by="User Feedback"
        ))