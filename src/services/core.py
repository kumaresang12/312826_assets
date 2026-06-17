"""Core business logic with in-memory CRUD operations."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreateRequest, ComponentUpdateRequest,
    TestSuiteCreateRequest, TestSuiteUpdateRequest,
    IncidentCreateRequest, IncidentUpdateRequest,
)
from src.database import get_store

COMPONENTS_COLLECTION = "components"
TEST_SUITES_COLLECTION = "test_suites"
INCIDENTS_COLLECTION = "incidents"

# Counter for incident numbers
_incident_counter = 0


def _next_incident_number(store: dict[str, Any]) -> str:
    """Generate the next sequential incident number."""
    global _incident_counter
    _incident_counter += 1
    return f"INC-{_incident_counter:03d}"


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    """Get component name by ID."""
    if not component_id:
        return None
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component.get("name") if component else None


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreateRequest) -> dict:
    """Create a new component."""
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
    store[COMPONENTS_COLLECTION][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a single component by ID."""
    return store[COMPONENTS_COLLECTION].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all components with filtering, sorting, and pagination."""
    items = list(store[COMPONENTS_COLLECTION].values())

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdateRequest) -> Optional[dict]:
    """Update a component."""
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade to associated test suites."""
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete test suites associated with this component
    test_suites_to_delete = [
        ts_id for ts_id, ts in store[TEST_SUITES_COLLECTION].items()
        if ts.get("component_id") == component_id
    ]
    for ts_id in test_suites_to_delete:
        del store[TEST_SUITES_COLLECTION][ts_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# TestSuite Functions
def create_test_suite(store: dict[str, Any], data: TestSuiteCreateRequest) -> dict:
    """Create a new test suite."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "not_started"
    if record.get("framework") is None:
        record["framework"] = "jasmine_karma"
    if record.get("test_count") is None:
        record["test_count"] = 0
    if record.get("passing_count") is None:
        record["passing_count"] = 0
    
    # Add component name
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    
    store[TEST_SUITES_COLLECTION][record_id] = record
    return record


def get_test_suite(store: dict[str, Any], test_suite_id: str) -> Optional[dict]:
    """Get a single test suite by ID."""
    test_suite = store[TEST_SUITES_COLLECTION].get(test_suite_id)
    if test_suite:
        test_suite["component_name"] = _get_component_name(store, test_suite.get("component_id"))
    return test_suite


def get_test_suites(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all test suites with filtering, sorting, and pagination."""
    items = list(store[TEST_SUITES_COLLECTION].values())

    # Add component names
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))

    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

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


def update_test_suite(store: dict[str, Any], test_suite_id: str, data: TestSuiteUpdateRequest) -> Optional[dict]:
    """Update a test suite."""
    record = store[TEST_SUITES_COLLECTION].get(test_suite_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate passing_count <= test_count
    new_test_count = update_data.get("test_count", record.get("test_count", 0))
    new_passing_count = update_data.get("passing_count", record.get("passing_count", 0))
    if new_passing_count > new_test_count:
        # Clamp passing_count to test_count
        update_data["passing_count"] = new_test_count
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update component name if component_id changed
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    
    return record


def delete_test_suite(store: dict[str, Any], test_suite_id: str) -> bool:
    """Delete a test suite."""
    if test_suite_id not in store[TEST_SUITES_COLLECTION]:
        return False
    del store[TEST_SUITES_COLLECTION][test_suite_id]
    return True


# Incident Functions
def create_incident(store: dict[str, Any], data: IncidentCreateRequest) -> dict:
    """Create a new incident."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    incident_number = _next_incident_number(store)
    record = {
        "id": record_id,
        "incident_number": incident_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "open"
    
    # Add component name
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    
    store[INCIDENTS_COLLECTION][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    """Get a single incident by ID."""
    incident = store[INCIDENTS_COLLECTION].get(incident_id)
    if incident:
        incident["component_name"] = _get_component_name(store, incident.get("component_id"))
    return incident


def get_incidents(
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
    """Get all incidents with filtering, sorting, and pagination."""
    items = list(store[INCIDENTS_COLLECTION].values())

    # Add component names
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))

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
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdateRequest) -> Optional[dict]:
    """Update an incident."""
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update component name if component_id changed
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    """Delete an incident."""
    if incident_id not in store[INCIDENTS_COLLECTION]:
        return False
    del store[INCIDENTS_COLLECTION][incident_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    components = list(store[COMPONENTS_COLLECTION].values())
    test_suites = list(store[TEST_SUITES_COLLECTION].values())
    incidents = list(store[INCIDENTS_COLLECTION].values())

    # Components by status
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "tested": 0,
        "deployed": 0,
    }
    for component in components:
        status = component.get("status")
        if status in components_by_status:
            components_by_status[status] += 1

    # Test suites by status
    test_suites_by_status = {
        "not_started": 0,
        "writing": 0,
        "passing": 0,
        "failing": 0,
    }
    for test_suite in test_suites:
        status = test_suite.get("status")
        if status in test_suites_by_status:
            test_suites_by_status[status] += 1

    # Incident counts
    open_incidents = sum(1 for i in incidents if i.get("status") in ["open", "investigating"])
    critical_incidents = sum(1 for i in incidents if i.get("severity") == "critical")

    return {
        "total_components": len(components),
        "components_by_status": components_by_status,
        "total_test_suites": len(test_suites),
        "test_suites_by_status": test_suites_by_status,
        "total_incidents": len(incidents),
        "open_incidents": open_incidents,
        "critical_incidents": critical_incidents,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[COMPONENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample components
    component1 = create_component(store, ComponentCreateRequest(
        name="UserProfileComponent",
        description="User profile display and edit functionality",
        original_path="src/app/legacy/user/profile.component.ts",
        target_path="src/app/features/user/profile/profile.component.ts",
        priority="high",
        status="in_progress",
        assignee="John Smith",
        notes="Requires refactoring of legacy user service dependency"
    ))
    
    component2 = create_component(store, ComponentCreateRequest(
        name="DashboardWidgetComponent",
        description="Main dashboard widget container",
        original_path="src/app/legacy/dashboard/widget.component.ts",
        target_path="src/app/features/dashboard/widget/widget.component.ts",
        priority="critical",
        status="migrated",
        assignee="Jane Doe",
        notes="Performance optimization needed"
    ))
    
    component3 = create_component(store, ComponentCreateRequest(
        name="NavigationMenuComponent",
        description="Main navigation menu with nested submenus",
        original_path="src/app/legacy/nav/menu.component.ts",
        target_path="src/app/core/nav/menu/menu.component.ts",
        priority="medium",
        status="pending",
        assignee="Mike Johnson"
    ))
    
    component4 = create_component(store, ComponentCreateRequest(
        name="DataTableComponent",
        description="Reusable data table with sorting and filtering",
        original_path="src/app/legacy/shared/table.component.ts",
        target_path="src/app/shared/components/table/table.component.ts",
        priority="high",
        status="tested",
        assignee="Sarah Williams",
        notes="All unit tests passing, ready for deployment"
    ))
    
    component5 = create_component(store, ComponentCreateRequest(
        name="AuthGuardService",
        description="Authentication guard for protected routes",
        original_path="src/app/legacy/auth/guard.service.ts",
        target_path="src/app/core/auth/guards/auth.guard.ts",
        priority="critical",
        status="deployed",
        assignee="John Smith"
    ))
    
    # Create sample test suites
    create_test_suite(store, TestSuiteCreateRequest(
        name="UserProfileComponent Unit Tests",
        description="Unit tests for user profile component",
        component_id=component1["id"],
        test_type="unit",
        framework="jasmine_karma",
        status="writing",
        test_count=15,
        passing_count=10,
        file_path="src/app/features/user/profile/profile.component.spec.ts"
    ))
    
    create_test_suite(store, TestSuiteCreateRequest(
        name="DashboardWidget Integration Tests",
        description="Integration tests for dashboard widget",
        component_id=component2["id"],
        test_type="integration",
        framework="cypress",
        status="passing",
        test_count=8,
        passing_count=8,
        file_path="cypress/integration/dashboard-widget.spec.ts"
    ))
    
    create_test_suite(store, TestSuiteCreateRequest(
        name="Navigation E2E Tests",
        description="End-to-end tests for navigation menu",
        component_id=component3["id"],
        test_type="e2e",
        framework="cypress",
        status="not_started",
        test_count=0,
        passing_count=0,
        file_path="cypress/e2e/navigation.spec.ts"
    ))
    
    create_test_suite(store, TestSuiteCreateRequest(
        name="DataTable Unit Tests",
        description="Unit tests for data table component",
        component_id=component4["id"],
        test_type="unit",
        framework="jest",
        status="passing",
        test_count=25,
        passing_count=25,
        file_path="src/app/shared/components/table/table.component.spec.ts"
    ))
    
    create_test_suite(store, TestSuiteCreateRequest(
        name="AuthGuard Unit Tests",
        description="Unit tests for authentication guard",
        component_id=component5["id"],
        test_type="unit",
        framework="jasmine_karma",
        status="passing",
        test_count=12,
        passing_count=12,
        file_path="src/app/core/auth/guards/auth.guard.spec.ts"
    ))
    
    # Create sample incidents
    create_incident(store, IncidentCreateRequest(
        title="UserProfile component fails to load user data",
        description="After migration, the user profile component throws a null reference exception when trying to load user data from the legacy API endpoint.",
        component_id=component1["id"],
        severity="high",
        status="investigating",
        reporter="QA Team",
        assignee="John Smith"
    ))
    
    create_incident(store, IncidentCreateRequest(
        title="Dashboard widgets not rendering on mobile",
        description="Dashboard widgets are not properly rendered on mobile devices. CSS styling appears to be broken after migration.",
        component_id=component2["id"],
        severity="medium",
        status="open",
        reporter="Support Team",
        assignee="Jane Doe"
    ))
    
    create_incident(store, IncidentCreateRequest(
        title="Critical: Authentication bypass vulnerability",
        description="Security audit discovered potential authentication bypass in the migrated auth guard service.",
        component_id=component5["id"],
        severity="critical",
        status="investigating",
        reporter="Security Team",
        assignee="John Smith"
    ))
    
    create_incident(store, IncidentCreateRequest(
        title="Data table sorting performance degradation",
        description="Sorting large datasets in the data table component is significantly slower after migration.",
        component_id=component4["id"],
        severity="low",
        status="resolved",
        reporter="Performance Team",
        assignee="Sarah Williams",
        resolution="Implemented virtual scrolling to improve performance"
    ))
    
    create_incident(store, IncidentCreateRequest(
        title="Navigation menu accessibility issues",
        description="Screen readers are not properly announcing navigation menu items after migration.",
        severity="medium",
        status="open",
        reporter="Accessibility Team"
    ))