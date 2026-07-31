import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TaskCreate, TaskUpdate,
    MetricCreate
)

COMPONENTS_COLLECTION = "components"
TASKS_COLLECTION = "tasks"
METRICS_COLLECTION = "metrics"

# Task number counter
_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _compute_meets_target(metric_type: str, value: float, target_value: Optional[float]) -> Optional[bool]:
    if target_value is None:
        return None
    if metric_type in ["page_load", "bundle_size"]:
        return value <= target_value
    else:  # lighthouse, test_coverage
        return value >= target_value


def _get_task_count(store: dict[str, Any], component_id: str) -> int:
    count = 0
    for task in store[TASKS_COLLECTION].values():
        if task.get("component_id") == component_id:
            count += 1
    return count


def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component.get("name") if component else None


def _compute_is_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if not due_date or status == "done":
        return False
    if isinstance(due_date, date) and not isinstance(due_date, datetime):
        return due_date < date.today()
    return False


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    result = dict(record)
    result["task_count"] = 0
    return result


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    result = dict(record)
    result["task_count"] = _get_task_count(store, component_id)
    return result


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    complexity: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]

    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]

    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["priority", "progress"]:
                return 0
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Add task_count to each item
    result_items = []
    for item in paginated:
        result_item = dict(item)
        result_item["task_count"] = _get_task_count(store, item["id"])
        result_items.append(result_item)

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["task_count"] = _get_task_count(store, component_id)
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    del store[COMPONENTS_COLLECTION][component_id]
    
    # Cascade delete tasks
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("component_id") == component_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, data.component_id)
    result["is_overdue"] = _compute_is_overdue(record)
    return result


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["is_overdue"] = _compute_is_overdue(record)
    return result


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TASKS_COLLECTION].values())

    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Filter by assignee
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]

    # Sort
    reverse = order == "desc"
    
    priority_order = {"critical": 4, "high": 3, "medium": 2, "low": 1}
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 0)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Add computed fields to each item
    result_items = []
    for item in paginated:
        result_item = dict(item)
        result_item["component_name"] = _get_component_name(store, item.get("component_id"))
        result_item["is_overdue"] = _compute_is_overdue(item)
        result_items.append(result_item)

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["is_overdue"] = _compute_is_overdue(record)
    return result


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Metric functions
def create_metric(store: dict[str, Any], data: MetricCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
    }
    store[METRICS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["meets_target"] = _compute_meets_target(
        data.metric_type, data.value, data.target_value
    )
    return result


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    record = store[METRICS_COLLECTION].get(metric_id)
    if not record:
        return None
    result = dict(record)
    result["meets_target"] = _compute_meets_target(
        record.get("metric_type"), record.get("value"), record.get("target_value")
    )
    return result


def get_metrics(
    store: dict[str, Any],
    metric_type: Optional[str] = None,
    environment: Optional[str] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[METRICS_COLLECTION].values())

    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]

    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]

    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Add computed fields
    result_items = []
    for item in paginated:
        result_item = dict(item)
        result_item["meets_target"] = _compute_meets_target(
            item.get("metric_type"), item.get("value"), item.get("target_value")
        )
        result_items.append(result_item)

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[METRICS_COLLECTION]:
        return False
    del store[METRICS_COLLECTION][metric_id]
    return True


# Dashboard function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    metrics = list(store[METRICS_COLLECTION].values())

    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_blocked = sum(1 for c in components if c.get("status") == "blocked")

    total_tasks = len(tasks)
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    tasks_overdue = sum(1 for t in tasks if _compute_is_overdue(t))

    # Calculate overall progress
    if total_components > 0:
        overall_progress = sum(c.get("progress", 0) for c in components) // total_components
    else:
        overall_progress = 0

    # Determine current phase from active components (in_progress)
    current_phase = None
    active_components = [c for c in components if c.get("status") == "in_progress"]
    if active_components:
        # Get the earliest phase among active components
        phase_order = ["phase_1", "phase_2", "phase_3", "phase_4"]
        for phase in phase_order:
            if any(c.get("phase") == phase for c in active_components):
                current_phase = phase
                break

    # Get latest metrics per type for production environment
    latest_metrics = {
        "page_load": None,
        "bundle_size": None,
        "lighthouse": None,
        "test_coverage": None,
    }
    
    production_metrics = [m for m in metrics if m.get("environment") == "production"]
    for metric_type in latest_metrics.keys():
        type_metrics = [m for m in production_metrics if m.get("metric_type") == metric_type]
        if type_metrics:
            type_metrics.sort(key=lambda x: x.get("recorded_at", ""), reverse=True)
            latest_metrics[metric_type] = type_metrics[0].get("value")

    return {
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_blocked": components_blocked,
        "total_tasks": total_tasks,
        "tasks_done": tasks_done,
        "tasks_overdue": tasks_overdue,
        "overall_progress": overall_progress,
        "current_phase": current_phase,
        "latest_metrics": latest_metrics,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[COMPONENTS_COLLECTION]:
        return  # Already seeded

    # Create sample components
    from src.schemas import ComponentCreate, TaskCreate, MetricCreate
    from datetime import timedelta

    component1 = create_component(store, ComponentCreate(
        name="User Authentication Module",
        description="Migrate user authentication from Angular to React, including login, logout, and session management",
        phase="phase_1",
        complexity="high",
        status="in_progress",
        progress=65,
        priority=5,
        estimated_hours=120.0,
        angular_path="src/app/auth",
        react_path="src/features/auth",
        owner="John Smith"
    ))

    component2 = create_component(store, ComponentCreate(
        name="Dashboard Components",
        description="Migrate main dashboard widgets and charts",
        phase="phase_2",
        complexity="medium",
        status="pending",
        progress=0,
        priority=4,
        estimated_hours=80.0,
        angular_path="src/app/dashboard",
        react_path="src/features/dashboard",
        owner="Jane Doe"
    ))

    component3 = create_component(store, ComponentCreate(
        name="Settings Panel",
        description="User settings and preferences panel migration",
        phase="phase_1",
        complexity="low",
        status="completed",
        progress=100,
        priority=3,
        estimated_hours=40.0,
        angular_path="src/app/settings",
        react_path="src/features/settings",
        owner="Bob Wilson"
    ))

    component4 = create_component(store, ComponentCreate(
        name="Data Grid Component",
        description="Complex data grid with sorting, filtering, and pagination",
        phase="phase_2",
        complexity="high",
        status="blocked",
        progress=30,
        priority=4,
        estimated_hours=160.0,
        angular_path="src/app/shared/data-grid",
        react_path="src/components/DataGrid",
        owner="Alice Johnson"
    ))

    # Create sample tasks
    today = date.today()

    create_task(store, TaskCreate(
        title="Set up React authentication context",
        description="Create authentication context and providers for React application",
        component_id=component1["id"],
        status="done",
        priority="high",
        assignee="John Smith",
        estimated_hours=16.0,
        due_date=today - timedelta(days=5),
        tags=["react", "context", "auth"]
    ))

    create_task(store, TaskCreate(
        title="Implement login form component",
        description="Create React login form with validation and error handling",
        component_id=component1["id"],
        status="in_progress",
        priority="high",
        assignee="John Smith",
        estimated_hours=12.0,
        due_date=today + timedelta(days=3),
        tags=["react", "forms", "validation"]
    ))

    create_task(store, TaskCreate(
        title="Migrate session management",
        description="Port Angular session service to React hooks",
        component_id=component1["id"],
        status="todo",
        priority="medium",
        assignee="John Smith",
        estimated_hours=8.0,
        due_date=today + timedelta(days=7),
        tags=["hooks", "session"]
    ))

    create_task(store, TaskCreate(
        title="Design dashboard layout",
        description="Create responsive dashboard layout in React",
        component_id=component2["id"],
        status="todo",
        priority="medium",
        assignee="Jane Doe",
        estimated_hours=24.0,
        due_date=today + timedelta(days=14),
        tags=["design", "layout", "responsive"]
    ))

    create_task(store, TaskCreate(
        title="Resolve dependency conflict",
        description="Fix conflicting npm package versions blocking data grid migration",
        component_id=component4["id"],
        status="review",
        priority="critical",
        assignee="Alice Johnson",
        estimated_hours=4.0,
        due_date=today - timedelta(days=2),
        tags=["dependencies", "blocker"]
    ))

    # Create sample metrics
    create_metric(store, MetricCreate(
        metric_type="page_load",
        value=2.3,
        unit="seconds",
        environment="production",
        target_value=2.0,
        notes="Initial baseline measurement"
    ))

    create_metric(store, MetricCreate(
        metric_type="bundle_size",
        value=450.5,
        unit="KB",
        environment="production",
        target_value=400.0,
        notes="After code splitting implementation"
    ))

    create_metric(store, MetricCreate(
        metric_type="lighthouse",
        value=85.0,
        unit="score",
        environment="production",
        target_value=90.0,
        notes="Performance score needs improvement"
    ))

    create_metric(store, MetricCreate(
        metric_type="test_coverage",
        value=72.5,
        unit="percent",
        environment="development",
        target_value=80.0,
        notes="Coverage for auth module"
    ))

    create_metric(store, MetricCreate(
        metric_type="page_load",
        value=1.8,
        unit="seconds",
        environment="staging",
        target_value=2.0,
        notes="Staging environment with optimizations"
    ))