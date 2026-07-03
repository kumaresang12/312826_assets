import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
    ComponentsByStatus, ComponentsByType, TasksByStatus
)
from src.database import get_store

_COMPONENTS = "components"
_MIGRATION_TASKS = "migration_tasks"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_type: Optional[str] = None,
    migration_status: Optional[str] = None,
    priority: Optional[str] = None,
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

    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    # Filter by migration_status
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    del store[_COMPONENTS][component_id]
    # Cascade delete associated migration tasks
    tasks_to_delete = [
        task_id for task_id, task in store[_MIGRATION_TASKS].items()
        if task.get("component_id") == component_id
    ]
    for task_id in tasks_to_delete:
        del store[_MIGRATION_TASKS][task_id]
    return True


# Migration Task Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get component name
    component = store[_COMPONENTS].get(data.component_id)
    component_name = component.get("name", "") if component else ""
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": component_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record
    return record


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_MIGRATION_TASKS].get(task_id)
    if task:
        # Update component_name in case it changed
        component = store[_COMPONENTS].get(task.get("component_id"))
        if component:
            task["component_name"] = component.get("name", "")
    return task


def get_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_id: Optional[str] = None,
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MIGRATION_TASKS].values())

    # Update component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        if component:
            item["component_name"] = component.get("name", "")

    # Search by title (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by task_type
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]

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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update component_name
    component = store[_COMPONENTS].get(record.get("component_id"))
    if component:
        record["component_name"] = component.get("name", "")
    
    return record


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    tasks = list(store[_MIGRATION_TASKS].values())

    total_components = len(components)
    total_tasks = len(tasks)

    # Components by status
    components_by_status = {"pending": 0, "in_progress": 0, "review": 0, "completed": 0}
    for comp in components:
        status = comp.get("migration_status")
        if status in components_by_status:
            components_by_status[status] += 1

    # Components by type
    components_by_type = {"atom": 0, "molecule": 0, "organism": 0, "page": 0}
    for comp in components:
        comp_type = comp.get("component_type")
        if comp_type in components_by_type:
            components_by_type[comp_type] += 1

    # Tasks by status
    tasks_by_status = {"todo": 0, "in_progress": 0, "blocked": 0, "done": 0}
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1

    # Total estimated and actual hours
    total_estimated_hours = sum(
        task.get("estimated_hours", 0) or 0 for task in tasks
    )
    total_actual_hours = sum(
        task.get("actual_hours", 0) or 0 for task in tasks
    )

    # Completion percentage
    completion_percentage = 0.0
    if total_components > 0:
        completed_count = components_by_status.get("completed", 0)
        completion_percentage = (completed_count / total_components) * 100

    return {
        "total_components": total_components,
        "components_by_status": ComponentsByStatus(**components_by_status),
        "components_by_type": ComponentsByType(**components_by_type),
        "total_tasks": total_tasks,
        "tasks_by_status": TasksByStatus(**tasks_by_status),
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
        "completion_percentage": round(completion_percentage, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_COMPONENTS]:
        return  # Already seeded

    # Create sample components
    comp1 = create_component(store, ComponentCreate(
        name="Button",
        component_type="atom",
        angular_path="src/app/components/button/button.component.ts",
        react_path="src/components/Button/Button.tsx",
        description="Primary button component with multiple variants",
        priority="high",
        migration_status="completed",
        has_rxjs=False,
        has_ngrx=False,
        complexity_score=2
    ))

    comp2 = create_component(store, ComponentCreate(
        name="DataTable",
        component_type="organism",
        angular_path="src/app/components/data-table/data-table.component.ts",
        react_path=None,
        description="Complex data table with sorting, filtering, and pagination",
        priority="critical",
        migration_status="in_progress",
        has_rxjs=True,
        has_ngrx=True,
        complexity_score=9
    ))

    comp3 = create_component(store, ComponentCreate(
        name="SearchInput",
        component_type="molecule",
        angular_path="src/app/components/search-input/search-input.component.ts",
        react_path=None,
        description="Search input with autocomplete and debounce",
        priority="medium",
        migration_status="pending",
        has_rxjs=True,
        has_ngrx=False,
        complexity_score=5
    ))

    comp4 = create_component(store, ComponentCreate(
        name="UserDashboard",
        component_type="page",
        angular_path="src/app/pages/user-dashboard/user-dashboard.component.ts",
        react_path=None,
        description="Main user dashboard page with widgets and charts",
        priority="high",
        migration_status="review",
        has_rxjs=True,
        has_ngrx=True,
        complexity_score=8
    ))

    comp5 = create_component(store, ComponentCreate(
        name="IconButton",
        component_type="atom",
        angular_path="src/app/components/icon-button/icon-button.component.ts",
        react_path="src/components/IconButton/IconButton.tsx",
        description="Button with icon support",
        priority="low",
        migration_status="completed",
        has_rxjs=False,
        has_ngrx=False,
        complexity_score=1
    ))

    # Create sample migration tasks
    create_migration_task(store, MigrationTaskCreate(
        title="Convert DataTable to React functional component",
        component_id=comp2["id"],
        task_type="conversion",
        description="Convert the Angular DataTable component to React using hooks",
        status="in_progress",
        estimated_hours=24.0,
        actual_hours=8.0,
        assignee="John Smith",
        notes="Started working on the basic structure. Need to handle RxJS observables."
    ))

    create_migration_task(store, MigrationTaskCreate(
        title="Write unit tests for DataTable",
        component_id=comp2["id"],
        task_type="testing",
        description="Write comprehensive unit tests for the migrated DataTable component",
        status="todo",
        estimated_hours=16.0,
        actual_hours=None,
        assignee="Jane Doe",
        notes=None
    ))

    create_migration_task(store, MigrationTaskCreate(
        title="Document SearchInput migration",
        component_id=comp3["id"],
        task_type="documentation",
        description="Document the migration process and any breaking changes",
        status="todo",
        estimated_hours=4.0,
        actual_hours=None,
        assignee=None,
        notes=None
    ))

    create_migration_task(store, MigrationTaskCreate(
        title="Code review for UserDashboard",
        component_id=comp4["id"],
        task_type="review",
        description="Perform final code review before merging",
        status="in_progress",
        estimated_hours=8.0,
        actual_hours=3.0,
        assignee="Mike Johnson",
        notes="Found a few issues with state management, addressing them now."
    ))

    create_migration_task(store, MigrationTaskCreate(
        title="Convert SearchInput to React",
        component_id=comp3["id"],
        task_type="conversion",
        description="Migrate SearchInput from Angular to React",
        status="blocked",
        estimated_hours=12.0,
        actual_hours=2.0,
        assignee="Sarah Williams",
        notes="Blocked waiting for design team to finalize new search UI specs."
    ))