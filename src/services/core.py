"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    MigrationTaskCreate,
    MigrationTaskUpdate,
    TestResultCreate,
)
from src.database import get_store

COMPONENTS_COLLECTION = "components"
TASKS_COLLECTION = "migration_tasks"
TEST_RESULTS_COLLECTION = "test_results"
COVERAGE_THRESHOLD = 85.0


# Helper functions
def _get_component_name(store: dict[str, Any], component_id: str) -> str:
    """Get component name by ID."""
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else "Unknown"


def _is_task_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    today = date.today()
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < today


def _next_task_number(store: dict[str, Any]) -> str:
    """Generate next task number."""
    count = len(store[TASKS_COLLECTION])
    return f"TASK-{count + 1:03d}"


def _is_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if component name is unique."""
    for comp_id, comp in store[COMPONENTS_COLLECTION].items():
        if comp["name"] == name and comp_id != exclude_id:
            return False
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    """Create a new component."""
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
    store[COMPONENTS_COLLECTION][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get component by ID."""
    return store[COMPONENTS_COLLECTION].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    migration_status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of components with filtering."""
    items = list(store[COMPONENTS_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]

    # Filter by migration status
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(
    store: dict[str, Any], component_id: str, data: ComponentUpdate
) -> Optional[Union[dict, str]]:
    """Update a component."""
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if being updated
    if "name" in update_data and not _is_name_unique(store, update_data["name"], component_id):
        return "duplicate"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade to related tasks and test results."""
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False

    # Cascade delete tasks
    tasks_to_delete = [
        tid for tid, task in store[TASKS_COLLECTION].items()
        if task.get("component_id") == component_id
    ]
    for tid in tasks_to_delete:
        del store[TASKS_COLLECTION][tid]

    # Cascade delete test results
    results_to_delete = [
        rid for rid, result in store[TEST_RESULTS_COLLECTION].items()
        if result.get("component_id") == component_id
    ]
    for rid in results_to_delete:
        del store[TEST_RESULTS_COLLECTION][rid]

    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Migration Task Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> Optional[dict]:
    """Create a new migration task."""
    # Validate component exists
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    component_name = _get_component_name(store, data.component_id)

    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record

    # Return with computed fields
    return {
        **record,
        "component_name": component_name,
        "is_overdue": _is_task_overdue(record),
    }


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get migration task by ID."""
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None

    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
        "is_overdue": _is_task_overdue(record),
    }


def get_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    component_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of migration tasks with filtering."""
    items = list(store[TASKS_COLLECTION].values())

    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Add computed fields
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "component_name": _get_component_name(store, item["component_id"]),
            "is_overdue": _is_task_overdue(item),
        })

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_task(
    store: dict[str, Any], task_id: str, data: MigrationTaskUpdate
) -> Optional[Union[dict, str]]:
    """Update a migration task."""
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate component_id if being updated
    if "component_id" in update_data:
        if update_data["component_id"] not in store[COMPONENTS_COLLECTION]:
            return "component_not_found"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
        "is_overdue": _is_task_overdue(record),
    }


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a migration task."""
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Test Result Functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[Union[dict, str]]:
    """Create a new test result."""
    # Validate component exists
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return None

    # Validate tests_passed <= tests_total
    if data.tests_passed > data.tests_total:
        return "validation_error"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    component_name = _get_component_name(store, data.component_id)

    # Auto-calculate tests_failed if not matching
    test_data = data.model_dump()
    expected_failed = test_data["tests_total"] - test_data["tests_passed"] - test_data["tests_skipped"]
    if test_data["tests_failed"] == 0 and expected_failed > 0:
        test_data["tests_failed"] = expected_failed

    record = {
        "id": record_id,
        **test_data,
        "run_date": now,
        "created_at": now,
    }
    store[TEST_RESULTS_COLLECTION][record_id] = record

    return {
        **record,
        "component_name": component_name,
        "meets_threshold": record["coverage_percent"] >= COVERAGE_THRESHOLD,
    }


def get_test_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    """Get test result by ID."""
    record = store[TEST_RESULTS_COLLECTION].get(result_id)
    if not record:
        return None

    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
        "meets_threshold": record["coverage_percent"] >= COVERAGE_THRESHOLD,
    }


def get_test_results(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of test results with filtering."""
    items = list(store[TEST_RESULTS_COLLECTION].values())

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Add computed fields
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "component_name": _get_component_name(store, item["component_id"]),
            "meets_threshold": item["coverage_percent"] >= COVERAGE_THRESHOLD,
        })

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_test_result(store: dict[str, Any], result_id: str) -> bool:
    """Delete a test result."""
    if result_id not in store[TEST_RESULTS_COLLECTION]:
        return False
    del store[TEST_RESULTS_COLLECTION][result_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get migration dashboard statistics."""
    components = list(store[COMPONENTS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    test_results = list(store[TEST_RESULTS_COLLECTION].values())

    # Components by status
    components_by_status = {"pending": 0, "in_progress": 0, "completed": 0, "verified": 0}
    for comp in components:
        status = comp.get("migration_status", "pending")
        if status in components_by_status:
            components_by_status[status] += 1

    # Components by category
    components_by_category = {"atom": 0, "molecule": 0, "organism": 0}
    for comp in components:
        category = comp.get("category")
        if category in components_by_category:
            components_by_category[category] += 1

    # Tasks by status
    tasks_by_status = {"todo": 0, "in_progress": 0, "review": 0, "done": 0}
    for task in tasks:
        status = task.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1

    # Overdue tasks count
    overdue_count = sum(1 for task in tasks if _is_task_overdue(task))

    # Average coverage percent
    coverage_values = [r.get("coverage_percent", 0) for r in test_results]
    avg_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0

    # Components meeting coverage threshold
    # Get latest test result per component
    latest_by_component: dict[str, dict] = {}
    for result in test_results:
        comp_id = result.get("component_id")
        if comp_id:
            existing = latest_by_component.get(comp_id)
            if not existing or result.get("run_date", "") > existing.get("run_date", ""):
                latest_by_component[comp_id] = result

    meeting_threshold = sum(
        1 for r in latest_by_component.values()
        if r.get("coverage_percent", 0) >= COVERAGE_THRESHOLD
    )

    return {
        "total_components": len(components),
        "components_by_status": components_by_status,
        "components_by_category": components_by_category,
        "total_tasks": len(tasks),
        "tasks_by_status": tasks_by_status,
        "overdue_tasks_count": overdue_count,
        "average_coverage_percent": round(avg_coverage, 2),
        "components_meeting_coverage_threshold": meeting_threshold,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[COMPONENTS_COLLECTION]:
        return  # Already seeded

    # Create sample components
    button_data = ComponentCreate(
        name="Button",
        description="Primary action button with multiple variants",
        category="atom",
        react_path="src/components/atoms/Button/Button.tsx",
        angular_path="src/app/components/atoms/button/button.component.ts",
        migration_status="completed",
        props_count=8,
        has_state=False,
        notes="Fully migrated with all variants"
    )
    button = create_component(store, button_data)

    input_data = ComponentCreate(
        name="TextInput",
        description="Form text input with validation support",
        category="atom",
        react_path="src/components/atoms/TextInput/TextInput.tsx",
        angular_path=None,
        migration_status="in_progress",
        props_count=12,
        has_state=True,
        notes="Working on validation logic migration"
    )
    text_input = create_component(store, input_data)

    card_data = ComponentCreate(
        name="Card",
        description="Content card container with header and footer slots",
        category="molecule",
        react_path="src/components/molecules/Card/Card.tsx",
        angular_path=None,
        migration_status="pending",
        props_count=6,
        has_state=False,
        notes=None
    )
    card = create_component(store, card_data)

    nav_data = ComponentCreate(
        name="NavigationMenu",
        description="Main navigation menu with dropdown support",
        category="organism",
        react_path="src/components/organisms/NavigationMenu/NavigationMenu.tsx",
        angular_path="src/app/components/organisms/navigation-menu/navigation-menu.component.ts",
        migration_status="verified",
        props_count=15,
        has_state=True,
        notes="Passed all integration tests"
    )
    nav = create_component(store, nav_data)

    modal_data = ComponentCreate(
        name="Modal",
        description="Accessible modal dialog with focus trap",
        category="molecule",
        react_path="src/components/molecules/Modal/Modal.tsx",
        angular_path=None,
        migration_status="pending",
        props_count=10,
        has_state=True,
        notes="Requires a11y review during migration"
    )
    modal = create_component(store, modal_data)

    # Create sample migration tasks
    if button:
        task1_data = MigrationTaskCreate(
            title="Write unit tests for Button component",
            description="Add comprehensive unit tests for all button variants and states",
            component_id=button["id"],
            status="done",
            priority="high",
            assignee="John Smith",
            due_date=date.today() - timedelta(days=5),
            estimated_hours=4.0
        )
        create_migration_task(store, task1_data)

    if text_input:
        task2_data = MigrationTaskCreate(
            title="Migrate TextInput validation logic",
            description="Convert React validation hooks to Angular reactive forms",
            component_id=text_input["id"],
            status="in_progress",
            priority="critical",
            assignee="Jane Doe",
            due_date=date.today() + timedelta(days=3),
            estimated_hours=8.0
        )
        create_migration_task(store, task2_data)

    if card:
        task3_data = MigrationTaskCreate(
            title="Create Angular Card component structure",
            description="Set up the basic component files and module",
            component_id=card["id"],
            status="todo",
            priority="medium",
            assignee=None,
            due_date=date.today() + timedelta(days=14),
            estimated_hours=2.0
        )
        create_migration_task(store, task3_data)

    if modal:
        task4_data = MigrationTaskCreate(
            title="Implement focus trap for Modal",
            description="Port the focus trap logic to Angular CDK",
            component_id=modal["id"],
            status="todo",
            priority="high",
            assignee="Bob Wilson",
            due_date=date.today() - timedelta(days=2),
            estimated_hours=6.0
        )
        create_migration_task(store, task4_data)

    # Create sample test results
    if button:
        test1_data = TestResultCreate(
            component_id=button["id"],
            test_suite_name="Button Unit Tests",
            status="passed",
            tests_total=25,
            tests_passed=25,
            tests_failed=0,
            tests_skipped=0,
            coverage_percent=92.5,
            duration_ms=1250,
            error_log=None
        )
        create_test_result(store, test1_data)

    if text_input:
        test2_data = TestResultCreate(
            component_id=text_input["id"],
            test_suite_name="TextInput Unit Tests",
            status="failed",
            tests_total=18,
            tests_passed=14,
            tests_failed=3,
            tests_skipped=1,
            coverage_percent=78.0,
            duration_ms=980,
            error_log="AssertionError: Expected validation message not displayed"
        )
        create_test_result(store, test2_data)

    if nav:
        test3_data = TestResultCreate(
            component_id=nav["id"],
            test_suite_name="NavigationMenu Integration Tests",
            status="passed",
            tests_total=32,
            tests_passed=32,
            tests_failed=0,
            tests_skipped=0,
            coverage_percent=95.0,
            duration_ms=3500,
            error_log=None
        )
        create_test_result(store, test3_data)