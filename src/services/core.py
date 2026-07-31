"""Core business logic for Migration Tracker using in-memory storage."""
import uuid
from datetime import datetime
from typing import Any, Optional, Union

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestSuiteCreate, TestSuiteUpdate,
    DefectCreate, DefectUpdate,
)
from src.database import get_store

COMPONENTS = "components"
TEST_SUITES = "test_suites"
DEFECTS = "defects"


def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate the next defect number in DEF-NNN format."""
    count = len(store[DEFECTS])
    return f"DEF-{count + 1:03d}"


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    """Get component name by ID."""
    if not component_id:
        return None
    component = store[COMPONENTS].get(component_id)
    return component.get("name") if component else None


def _check_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if component name is unique."""
    for comp_id, comp in store[COMPONENTS].items():
        if comp.get("name") == name and comp_id != exclude_id:
            return False
    return True


def _validate_test_counts(test_count: int, passed_count: int, failed_count: int) -> bool:
    """Validate that passed + failed doesn't exceed total test count."""
    return passed_count + failed_count <= test_count


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    """Create a new component."""
    if not _check_name_unique(store, data.name):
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
    store[COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    return store[COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    module: Optional[str] = None,
    wave: Optional[int] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[COMPONENTS].values())
    
    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by module
    if module:
        items = [i for i in items if i.get("module") == module]
    
    # Filter by wave
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Union[dict, str]]:
    """Update a component."""
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if being updated
    if "name" in update_data and update_data["name"] != record.get("name"):
        if not _check_name_unique(store, update_data["name"], component_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and set NULL on related records."""
    if component_id not in store[COMPONENTS]:
        return False
    
    # Set component_id to NULL on related test suites
    for ts in store[TEST_SUITES].values():
        if ts.get("component_id") == component_id:
            ts["component_id"] = None
    
    # Set component_id to NULL on related defects
    for defect in store[DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
    
    del store[COMPONENTS][component_id]
    return True


# TestSuite functions
def create_test_suite(store: dict[str, Any], data: TestSuiteCreate) -> Union[dict, str]:
    """Create a new test suite."""
    # Verify component exists if provided
    if data.component_id and data.component_id not in store[COMPONENTS]:
        return "component_not_found"
    
    # Get values with defaults
    test_count = data.test_count if data.test_count is not None else 0
    passed_count = data.passed_count if data.passed_count is not None else 0
    failed_count = data.failed_count if data.failed_count is not None else 0
    
    # Validate counts
    if not _validate_test_counts(test_count, passed_count, failed_count):
        return "invalid_counts"
    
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
    if record.get("test_count") is None:
        record["test_count"] = 0
    if record.get("passed_count") is None:
        record["passed_count"] = 0
    if record.get("failed_count") is None:
        record["failed_count"] = 0
    if record.get("coverage_percent") is None:
        record["coverage_percent"] = 0.0
    
    # Add component_name
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    
    store[TEST_SUITES][record_id] = record
    return record


def get_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    """Get a test suite by ID with component_name."""
    record = store[TEST_SUITES].get(test_suite_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def get_test_suites(
    store: dict[str, Any],
    search: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List test suites with filtering, sorting, and pagination."""
    items = list(store[TEST_SUITES].values())
    
    # Add component_name to each item
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
    
    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by type
    if test_type:
        items = [i for i in items if i.get("type") == test_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_test_suite(store: dict[str, Any], test_suite_id: str, data: TestSuiteUpdate) -> Optional[Union[dict, str]]:
    """Update a test suite."""
    record = store[TEST_SUITES].get(test_suite_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify component exists if being updated
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[COMPONENTS]:
            return "component_not_found"
    
    # Get current values for validation
    test_count = update_data.get("test_count", record.get("test_count", 0))
    passed_count = update_data.get("passed_count", record.get("passed_count", 0))
    failed_count = update_data.get("failed_count", record.get("failed_count", 0))
    
    # Validate counts
    if not _validate_test_counts(test_count, passed_count, failed_count):
        return "invalid_counts"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def delete_test_suite(store: dict[str, Any], test_suite_id: str) -> bool:
    """Delete a test suite."""
    if test_suite_id not in store[TEST_SUITES]:
        return False
    del store[TEST_SUITES][test_suite_id]
    return True


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> Union[dict, str]:
    """Create a new defect."""
    # Verify component exists if provided
    if data.component_id and data.component_id not in store[COMPONENTS]:
        return "component_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "open"
    
    # Add component_name
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    
    store[DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get a defect by ID with component_name."""
    record = store[DEFECTS].get(defect_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    priority: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List defects with filtering, sorting, and pagination."""
    items = list(store[DEFECTS].values())
    
    # Add component_name to each item
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
    
    # Search by title or description (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[Union[dict, str]]:
    """Update a defect."""
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify component exists if being updated
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[COMPONENTS]:
            return "component_not_found"
    
    # Handle resolved_at timestamp based on status change
    old_status = record.get("status")
    new_status = update_data.get("status")
    
    if new_status:
        if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
            record["resolved_at"] = datetime.utcnow()
        elif new_status in ("open", "in_progress") and old_status in ("resolved", "closed"):
            record["resolved_at"] = None
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[DEFECTS]:
        return False
    del store[DEFECTS][defect_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get migration dashboard statistics."""
    components = list(store[COMPONENTS].values())
    test_suites = list(store[TEST_SUITES].values())
    defects = list(store[DEFECTS].values())
    
    # Component stats
    total_components = len(components)
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "verified": 0,
    }
    components_by_wave = {
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0,
    }
    
    for comp in components:
        status = comp.get("status", "pending")
        if status in components_by_status:
            components_by_status[status] += 1
        
        wave = comp.get("wave")
        if wave == 1:
            components_by_wave["wave_1"] += 1
        elif wave == 2:
            components_by_wave["wave_2"] += 1
        elif wave == 3:
            components_by_wave["wave_3"] += 1
    
    # Migration progress: (migrated + verified) / total * 100
    completed = components_by_status["migrated"] + components_by_status["verified"]
    migration_progress_percent = (completed / total_components * 100) if total_components > 0 else 0.0
    
    # Test suite stats
    total_test_suites = len(test_suites)
    tests_by_status = {
        "pending": 0,
        "passing": 0,
        "failing": 0,
        "skipped": 0,
    }
    total_coverage = 0.0
    
    for ts in test_suites:
        status = ts.get("status", "pending")
        if status in tests_by_status:
            tests_by_status[status] += 1
        total_coverage += ts.get("coverage_percent", 0.0)
    
    average_coverage = (total_coverage / total_test_suites) if total_test_suites > 0 else 0.0
    
    # Defect stats
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    defects_by_priority = {
        "p1": 0,
        "p2": 0,
        "p3": 0,
        "p4": 0,
    }
    
    for defect in defects:
        priority = defect.get("priority")
        if priority in defects_by_priority:
            defects_by_priority[priority] += 1
    
    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_wave": components_by_wave,
        "migration_progress_percent": round(migration_progress_percent, 2),
        "total_test_suites": total_test_suites,
        "average_coverage": round(average_coverage, 2),
        "tests_by_status": tests_by_status,
        "total_defects": total_defects,
        "open_defects": open_defects,
        "defects_by_priority": defects_by_priority,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[COMPONENTS]:
        return  # Already seeded
    
    # Create sample components
    comp1_data = ComponentCreate(
        name="UserProfileComponent",
        description="Displays user profile information with avatar and bio",
        module="feature",
        status="migrated",
        wave=1,
        angular_path="src/app/features/user/user-profile.component.ts",
        react_path="src/components/features/UserProfile.tsx",
        complexity="medium",
        assignee="Alice Chen",
        estimated_hours=16.0,
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        name="DataTableComponent",
        description="Reusable data table with sorting and pagination",
        module="shared",
        status="in_progress",
        wave=1,
        angular_path="src/app/shared/data-table/data-table.component.ts",
        complexity="high",
        assignee="Bob Smith",
        estimated_hours=24.0,
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreate(
        name="AuthGuard",
        description="Route guard for authentication",
        module="core",
        status="verified",
        wave=1,
        angular_path="src/app/core/guards/auth.guard.ts",
        react_path="src/guards/AuthGuard.tsx",
        complexity="low",
        assignee="Carol Davis",
        estimated_hours=8.0,
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        name="DashboardRoutes",
        description="Dashboard module routing configuration",
        module="routing",
        status="pending",
        wave=2,
        angular_path="src/app/dashboard/dashboard-routing.module.ts",
        complexity="medium",
        estimated_hours=12.0,
    )
    comp4 = create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        name="DateFormatPipe",
        description="Custom pipe for date formatting",
        module="pipes",
        status="pending",
        wave=3,
        angular_path="src/app/shared/pipes/date-format.pipe.ts",
        complexity="low",
        estimated_hours=4.0,
    )
    comp5 = create_component(store, comp5_data)
    
    # Create sample test suites
    ts1_data = TestSuiteCreate(
        name="UserProfile Unit Tests",
        description="Unit tests for UserProfileComponent",
        type="unit",
        status="passing",
        component_id=comp1["id"],
        test_count=15,
        passed_count=15,
        failed_count=0,
        coverage_percent=92.5,
        file_path="src/components/features/__tests__/UserProfile.test.tsx",
    )
    create_test_suite(store, ts1_data)
    
    ts2_data = TestSuiteCreate(
        name="DataTable Integration Tests",
        description="Integration tests for DataTableComponent",
        type="integration",
        status="failing",
        component_id=comp2["id"],
        test_count=20,
        passed_count=16,
        failed_count=4,
        coverage_percent=78.0,
        file_path="src/components/shared/__tests__/DataTable.integration.test.tsx",
    )
    create_test_suite(store, ts2_data)
    
    ts3_data = TestSuiteCreate(
        name="Auth E2E Tests",
        description="End-to-end tests for authentication flow",
        type="e2e",
        status="passing",
        component_id=comp3["id"],
        test_count=10,
        passed_count=10,
        failed_count=0,
        coverage_percent=100.0,
        file_path="cypress/e2e/auth.cy.ts",
    )
    create_test_suite(store, ts3_data)
    
    ts4_data = TestSuiteCreate(
        name="Core Services Unit Tests",
        description="Unit tests for core service layer",
        type="unit",
        status="pending",
        test_count=0,
        passed_count=0,
        failed_count=0,
        coverage_percent=0.0,
        file_path="src/services/__tests__/core.test.ts",
    )
    create_test_suite(store, ts4_data)
    
    # Create sample defects
    def1_data = DefectCreate(
        title="DataTable pagination breaks with empty dataset",
        description="When the DataTable component receives an empty array, the pagination controls crash with a division by zero error. This occurs in the calculatePages utility function.",
        priority="p2",
        status="open",
        component_id=comp2["id"],
        reporter="QA Team",
        assignee="Bob Smith",
    )
    create_defect(store, def1_data)
    
    def2_data = DefectCreate(
        title="UserProfile avatar not loading from CDN",
        description="Avatar images fail to load when served from the new CDN. CORS headers appear to be missing. This affects all user profile views.",
        priority="p1",
        status="in_progress",
        component_id=comp1["id"],
        reporter="Support Team",
        assignee="Alice Chen",
    )
    create_defect(store, def2_data)
    
    def3_data = DefectCreate(
        title="Auth token refresh race condition",
        description="Under heavy load, the token refresh logic can trigger multiple simultaneous refresh requests, causing auth state inconsistency.",
        priority="p2",
        status="resolved",
        component_id=comp3["id"],
        reporter="DevOps",
        assignee="Carol Davis",
    )
    create_defect(store, def3_data)
    
    def4_data = DefectCreate(
        title="Minor styling issue in dark mode",
        description="The DataTable header text is slightly too dark when dark mode is enabled. Low contrast but still readable.",
        priority="p4",
        status="open",
        component_id=comp2["id"],
        reporter="Design Team",
    )
    create_defect(store, def4_data)