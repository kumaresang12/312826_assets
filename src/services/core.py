import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestRunCreate, TestRunUpdate,
    DefectCreate, DefectUpdate,
    ComponentsByStatus, ComponentsByWave
)


# Collection keys
COMPONENTS = "components"
TEST_RUNS = "test_runs"
DEFECTS = "defects"


# Helper to get next defect number
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[DEFECTS])
    return f"DEF-{count + 1:03d}"


# Helper to get component name by id
def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    if not component_id:
        return None
    component = store[COMPONENTS].get(component_id)
    return component.get("name") if component else None


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for comp in store[COMPONENTS].values():
        if comp.get("name", "").lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    # Set default status if not provided
    if record.get("status") is None:
        record["status"] = "pending"
    store[COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[str] = None,
    complexity: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPONENTS].values())
    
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
    
    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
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
        "page_size": page_size
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if name is being updated
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for comp_id, comp in store[COMPONENTS].items():
            if comp_id != component_id and comp.get("name", "").lower() == name_lower:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS]:
        return False
    
    # Cascade delete test runs
    test_runs_to_delete = [
        tr_id for tr_id, tr in store[TEST_RUNS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_runs_to_delete:
        del store[TEST_RUNS][tr_id]
    
    # Set defects component_id to null
    for defect in store[DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
    
    del store[COMPONENTS][component_id]
    return True


# TestRun functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": _get_component_name(store, data.component_id),
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_RUNS][record_id] = record
    return record


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    record = store[TEST_RUNS].get(test_run_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def get_test_runs(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEST_RUNS].values())
    
    # Add component_name to each item
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
    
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
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_test_run(store: dict[str, Any], test_run_id: str, data: TestRunUpdate) -> Optional[dict]:
    record = store[TEST_RUNS].get(test_run_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[TEST_RUNS]:
        return False
    del store[TEST_RUNS][test_run_id]
    return True


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "component_name": _get_component_name(store, data.component_id),
        "created_at": now,
        "updated_at": now,
    }
    # Set default status if not provided
    if record.get("status") is None:
        record["status"] = "open"
    store[DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[DEFECTS].get(defect_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id"))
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
    page_size: int = 20
) -> dict:
    items = list(store[DEFECTS].values())
    
    # Add component_name to each item
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
    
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
        "page_size": page_size
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[DEFECTS]:
        return False
    del store[DEFECTS][defect_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS].values())
    test_runs = list(store[TEST_RUNS].values())
    defects = list(store[DEFECTS].values())
    
    # Total components
    total_components = len(components)
    
    # Components by status
    status_counts = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "rolled_back": 0
    }
    for comp in components:
        status = comp.get("status")
        if status in status_counts:
            status_counts[status] += 1
    
    # Components by wave
    wave_counts = {
        "alpha": 0,
        "beta": 0,
        "gamma": 0,
        "delta": 0,
        "omega": 0
    }
    for comp in components:
        wave = comp.get("wave")
        if wave in wave_counts:
            wave_counts[wave] += 1
    
    # Total defects
    total_defects = len(defects)
    
    # Open defects (status in open or in_progress)
    open_defects = sum(1 for d in defects if d.get("status") in ["open", "in_progress"])
    
    # Critical defects (severity p0)
    critical_defects = sum(1 for d in defects if d.get("severity") == "p0")
    
    # Average coverage percent from latest test runs per component
    coverage_values = []
    component_latest_runs = {}
    for tr in test_runs:
        comp_id = tr.get("component_id")
        run_date = tr.get("run_date")
        if comp_id and run_date:
            if comp_id not in component_latest_runs or run_date > component_latest_runs[comp_id].get("run_date"):
                component_latest_runs[comp_id] = tr
    
    for tr in component_latest_runs.values():
        coverage = tr.get("coverage_percent")
        if coverage is not None:
            coverage_values.append(coverage)
    
    avg_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0
    
    # Tests today
    today = date.today()
    tests_today = 0
    for tr in test_runs:
        run_date = tr.get("run_date")
        if run_date:
            if isinstance(run_date, datetime):
                if run_date.date() == today:
                    tests_today += 1
            elif isinstance(run_date, date):
                if run_date == today:
                    tests_today += 1
    
    return {
        "total_components": total_components,
        "components_by_status": ComponentsByStatus(**status_counts),
        "components_by_wave": ComponentsByWave(**wave_counts),
        "total_defects": total_defects,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "avg_coverage_percent": round(avg_coverage, 2),
        "tests_today": tests_today
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    from datetime import timedelta
    
    store = get_store()
    
    if store[COMPONENTS]:
        return  # Already seeded
    
    # Create sample components
    comp1_data = ComponentCreate(
        name="UserDashboard",
        description="Main user dashboard component with analytics widgets",
        angular_path="src/app/components/user-dashboard",
        react_path="src/components/UserDashboard",
        status="completed",
        wave="alpha",
        complexity="high",
        assigned_developer="John Smith",
        estimated_hours=40.0,
        notes="Complex state management required"
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        name="NavigationBar",
        description="Top navigation bar with responsive menu",
        angular_path="src/app/components/nav-bar",
        react_path="src/components/NavigationBar",
        status="testing",
        wave="alpha",
        complexity="medium",
        assigned_developer="Jane Doe",
        estimated_hours=16.0,
        notes="Mobile responsiveness needs testing"
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreate(
        name="DataTable",
        description="Reusable data table with sorting and filtering",
        angular_path="src/app/components/data-table",
        status="in_progress",
        wave="beta",
        complexity="high",
        assigned_developer="Bob Wilson",
        estimated_hours=32.0
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        name="LoginForm",
        description="User authentication form",
        angular_path="src/app/components/login-form",
        react_path="src/components/LoginForm",
        status="completed",
        wave="alpha",
        complexity="low",
        assigned_developer="Alice Brown",
        estimated_hours=8.0
    )
    comp4 = create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        name="SettingsPanel",
        description="User settings and preferences panel",
        angular_path="src/app/components/settings-panel",
        status="pending",
        wave="gamma",
        complexity="medium",
        estimated_hours=24.0
    )
    comp5 = create_component(store, comp5_data)
    
    # Create sample test runs
    now = datetime.utcnow()
    
    if comp1:
        tr1_data = TestRunCreate(
            component_id=comp1["id"],
            test_type="unit",
            result="passed",
            coverage_percent=85.5,
            tests_passed=42,
            tests_failed=0,
            tests_skipped=3,
            duration_seconds=120,
            run_date=now
        )
        create_test_run(store, tr1_data)
        
        tr2_data = TestRunCreate(
            component_id=comp1["id"],
            test_type="integration",
            result="passed",
            coverage_percent=78.0,
            tests_passed=15,
            tests_failed=0,
            tests_skipped=1,
            duration_seconds=300,
            run_date=now - timedelta(days=1)
        )
        create_test_run(store, tr2_data)
    
    if comp2:
        tr3_data = TestRunCreate(
            component_id=comp2["id"],
            test_type="e2e",
            result="failed",
            coverage_percent=65.0,
            tests_passed=8,
            tests_failed=2,
            tests_skipped=0,
            duration_seconds=450,
            run_date=now,
            error_log="Timeout on mobile viewport test"
        )
        create_test_run(store, tr3_data)
    
    if comp3:
        tr4_data = TestRunCreate(
            component_id=comp3["id"],
            test_type="unit",
            result="running",
            tests_passed=20,
            tests_failed=0,
            tests_skipped=0,
            duration_seconds=60,
            run_date=now
        )
        create_test_run(store, tr4_data)
    
    if comp4:
        tr5_data = TestRunCreate(
            component_id=comp4["id"],
            test_type="accessibility",
            result="passed",
            coverage_percent=92.0,
            tests_passed=12,
            tests_failed=0,
            tests_skipped=0,
            duration_seconds=45,
            run_date=now - timedelta(days=2)
        )
        create_test_run(store, tr5_data)
    
    # Create sample defects
    if comp2:
        def1_data = DefectCreate(
            component_id=comp2["id"],
            title="Menu items overlap on tablet view",
            description="When viewport is between 768px and 1024px, menu items overlap with logo",
            severity="p2",
            status="open",
            assigned_to="Jane Doe"
        )
        create_defect(store, def1_data)
    
    if comp3:
        def2_data = DefectCreate(
            component_id=comp3["id"],
            title="Sort icons not displaying correctly",
            description="Sort direction icons appear inverted",
            severity="p3",
            status="in_progress",
            assigned_to="Bob Wilson",
            root_cause="CSS z-index issue"
        )
        create_defect(store, def2_data)
    
    def3_data = DefectCreate(
        title="Performance degradation on large datasets",
        description="Application becomes unresponsive when loading more than 10000 rows",
        severity="p0",
        status="open",
        assigned_to="Tech Lead"
    )
    create_defect(store, def3_data)
    
    if comp1:
        def4_data = DefectCreate(
            component_id=comp1["id"],
            title="Dashboard widgets not refreshing",
            description="Auto-refresh feature stopped working after React migration",
            severity="p1",
            status="resolved",
            assigned_to="John Smith",
            root_cause="Missing useEffect cleanup",
            resolution="Added proper cleanup function to useEffect hook"
        )
        create_defect(store, def4_data)