"""Core business logic for the Migration Wave Planner API."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    TestResultCreate
)

_WAVES = "waves"
_COMPONENTS = "components"
_TEST_RESULTS = "test_results"


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    """Create a new wave."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    return _enrich_wave(store, record)


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get a wave by ID."""
    wave = store[_WAVES].get(wave_id)
    if not wave:
        return None
    return _enrich_wave(store, wave)


def get_waves(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "start_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List waves with filtering, sorting, and pagination."""
    items = list(store[_WAVES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_wave(store, w) for w in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    """Update a wave."""
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    """Delete a wave and unassign its components."""
    if wave_id not in store[_WAVES]:
        return False
    
    # Unassign components from this wave
    for component in store[_COMPONENTS].values():
        if component.get("wave_id") == wave_id:
            component["wave_id"] = None
            component["updated_at"] = datetime.utcnow()
    
    del store[_WAVES][wave_id]
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields to wave."""
    wave_id = wave["id"]
    components = [c for c in store[_COMPONENTS].values() if c.get("wave_id") == wave_id]
    completed = [c for c in components if c.get("status") == "completed"]
    
    return {
        **wave,
        "component_count": len(components),
        "completed_count": len(completed),
    }


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "test_coverage": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    component = store[_COMPONENTS].get(component_id)
    if not component:
        return None
    return _enrich_component(store, component)


def get_components(
    store: dict[str, Any],
    search: str = None,
    wave_id: str = None,
    status: str = None,
    complexity: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if sort_by in ["name", "complexity", "status"] else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_component(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    """Update a component."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and its test results."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Delete associated test results
    test_results_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RESULTS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_results_to_delete:
        del store[_TEST_RESULTS][tr_id]
    
    del store[_COMPONENTS][component_id]
    return True


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    """Add computed fields to component."""
    wave_name = None
    wave_id = component.get("wave_id")
    if wave_id:
        wave = store[_WAVES].get(wave_id)
        if wave:
            wave_name = wave.get("name")
    
    return {
        **component,
        "wave_name": wave_name,
    }


def _recalculate_test_coverage(store: dict[str, Any], component_id: str) -> None:
    """Recalculate test coverage for a component based on its test results."""
    component = store[_COMPONENTS].get(component_id)
    if not component:
        return
    
    # Get all test results for this component
    test_results = [
        tr for tr in store[_TEST_RESULTS].values()
        if tr.get("component_id") == component_id
    ]
    
    if not test_results:
        component["test_coverage"] = 0.0
        return
    
    # Get the latest test result per test_type
    latest_by_type: dict[str, dict] = {}
    for tr in test_results:
        test_type = tr.get("test_type")
        if test_type not in latest_by_type:
            latest_by_type[test_type] = tr
        else:
            if tr.get("executed_at", datetime.min) > latest_by_type[test_type].get("executed_at", datetime.min):
                latest_by_type[test_type] = tr
    
    # Calculate average of coverage_percent from latest results
    coverages = [
        tr.get("coverage_percent")
        for tr in latest_by_type.values()
        if tr.get("coverage_percent") is not None
    ]
    
    if coverages:
        component["test_coverage"] = round(sum(coverages) / len(coverages), 2)
    else:
        component["test_coverage"] = 0.0
    
    component["updated_at"] = datetime.utcnow()


# Test Result Functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    """Create a new test result."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[_TEST_RESULTS][record_id] = record
    
    # Recalculate component's test coverage
    _recalculate_test_coverage(store, data.component_id)
    
    return _enrich_test_result(store, record)


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    """Get a test result by ID."""
    result = store[_TEST_RESULTS].get(test_result_id)
    if not result:
        return None
    return _enrich_test_result(store, result)


def get_test_results(
    store: dict[str, Any],
    component_id: str = None,
    test_type: str = None,
    status: str = None,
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
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by in ["executed_at", "created_at"] else ""
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_test_result(store, tr) for tr in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    """Delete a test result."""
    result = store[_TEST_RESULTS].get(test_result_id)
    if not result:
        return False
    
    component_id = result.get("component_id")
    del store[_TEST_RESULTS][test_result_id]
    
    # Recalculate component's test coverage
    if component_id:
        _recalculate_test_coverage(store, component_id)
    
    return True


def _enrich_test_result(store: dict[str, Any], result: dict) -> dict:
    """Add computed fields to test result."""
    component_name = None
    component_id = result.get("component_id")
    if component_id:
        component = store[_COMPONENTS].get(component_id)
        if component:
            component_name = component.get("name")
    
    return {
        **result,
        "component_name": component_name or "Unknown",
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get aggregated statistics for the dashboard."""
    waves = list(store[_WAVES].values())
    components = list(store[_COMPONENTS].values())
    test_results = list(store[_TEST_RESULTS].values())
    
    # Wave stats
    total_waves = len(waves)
    active_waves = len([w for w in waves if w.get("status") == "in_progress"])
    
    # Component stats
    total_components = len(components)
    completed_components = len([c for c in components if c.get("status") == "completed"])
    in_progress_components = len([c for c in components if c.get("status") == "in_progress"])
    blocked_components = len([c for c in components if c.get("status") == "blocked"])
    
    # Average test coverage
    coverages = [c.get("test_coverage", 0) for c in components]
    average_test_coverage = round(sum(coverages) / len(coverages), 2) if coverages else 0.0
    
    # Test result stats
    total_tests_run = len(test_results)
    tests_passed = len([tr for tr in test_results if tr.get("status") == "passed"])
    tests_failed = len([tr for tr in test_results if tr.get("status") == "failed"])
    
    return {
        "total_waves": total_waves,
        "active_waves": active_waves,
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "blocked_components": blocked_components,
        "average_test_coverage": average_test_coverage,
        "total_tests_run": total_tests_run,
        "tests_passed": tests_passed,
        "tests_failed": tests_failed,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        name="Foundation Wave",
        description="Core infrastructure and shared components migration",
        start_date=today,
        end_date=today + timedelta(days=30),
        status="in_progress"
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Feature Wave A",
        description="User management and authentication components",
        start_date=today + timedelta(days=31),
        end_date=today + timedelta(days=60),
        status="planned"
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Feature Wave B",
        description="Dashboard and reporting components",
        start_date=today + timedelta(days=61),
        end_date=today + timedelta(days=90),
        status="planned"
    )
    wave3 = create_wave(store, wave3_data)
    
    # Create components
    comp1_data = ComponentCreate(
        name="Header Navigation",
        description="Main application header with navigation links",
        angular_path="src/app/shared/header/header.component.ts",
        react_path="src/components/Header/Header.tsx",
        complexity="medium",
        wave_id=wave1["id"],
        dependencies="AuthService, RouterModule",
        status="completed"
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        name="User Profile Card",
        description="Displays user profile information",
        angular_path="src/app/users/profile-card/profile-card.component.ts",
        react_path="src/components/UserProfileCard/UserProfileCard.tsx",
        complexity="low",
        wave_id=wave1["id"],
        dependencies="UserService",
        status="in_progress"
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreate(
        name="Data Table",
        description="Reusable data table with sorting and pagination",
        angular_path="src/app/shared/data-table/data-table.component.ts",
        complexity="high",
        wave_id=wave1["id"],
        dependencies="PaginationService, SortingService",
        status="testing"
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        name="Login Form",
        description="User authentication login form",
        angular_path="src/app/auth/login/login.component.ts",
        complexity="medium",
        wave_id=wave2["id"],
        dependencies="AuthService, FormValidation",
        status="pending"
    )
    comp4 = create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        name="Dashboard Widget",
        description="Customizable dashboard widget container",
        angular_path="src/app/dashboard/widget/widget.component.ts",
        complexity="high",
        wave_id=wave3["id"],
        dependencies="ChartService, DataService",
        status="blocked"
    )
    comp5 = create_component(store, comp5_data)
    
    # Create test results
    now = datetime.utcnow()
    
    tr1_data = TestResultCreate(
        component_id=comp1["id"],
        test_type="unit",
        status="passed",
        executed_at=now - timedelta(hours=2),
        duration_ms=1250,
        coverage_percent=92.5
    )
    create_test_result(store, tr1_data)
    
    tr2_data = TestResultCreate(
        component_id=comp1["id"],
        test_type="integration",
        status="passed",
        executed_at=now - timedelta(hours=1),
        duration_ms=3500,
        coverage_percent=85.0
    )
    create_test_result(store, tr2_data)
    
    tr3_data = TestResultCreate(
        component_id=comp2["id"],
        test_type="unit",
        status="passed",
        executed_at=now - timedelta(minutes=30),
        duration_ms=850,
        coverage_percent=78.5
    )
    create_test_result(store, tr3_data)
    
    tr4_data = TestResultCreate(
        component_id=comp3["id"],
        test_type="unit",
        status="failed",
        executed_at=now - timedelta(minutes=15),
        duration_ms=2100,
        error_message="Assertion error in sortByColumn test case",
        coverage_percent=65.0
    )
    create_test_result(store, tr4_data)
    
    tr5_data = TestResultCreate(
        component_id=comp3["id"],
        test_type="accessibility",
        status="passed",
        executed_at=now - timedelta(minutes=10),
        duration_ms=450,
        coverage_percent=100.0
    )
    create_test_result(store, tr5_data)