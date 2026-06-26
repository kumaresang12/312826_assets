import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TaskCreate, TaskUpdate,
    MetricCreate,
)
from src.database import get_store

COMPONENTS_COLLECTION = "components"
TASKS_COLLECTION = "tasks"
METRICS_COLLECTION = "metrics"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for duplicate name (case-insensitive)
    name_lower = data.name.lower()
    for comp in store[COMPONENTS_COLLECTION].values():
        if comp["name"].lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    return _enrich_component(store, record)


def get_components(
    store: dict[str, Any],
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: str(i.get("name", "")).lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: str(i.get("status", "")), reverse=reverse)
    elif sort_by == "priority":
        items.sort(key=lambda i: i.get("priority") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with task counts
    enriched = [_enrich_component(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for comp_id, comp in store[COMPONENTS_COLLECTION].items():
            if comp_id != component_id and comp["name"].lower() == name_lower:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("component_id") == component_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    # Cascade delete metrics
    metrics_to_delete = [
        metric_id for metric_id, metric in store[METRICS_COLLECTION].items()
        if metric.get("component_id") == component_id
    ]
    for metric_id in metrics_to_delete:
        del store[METRICS_COLLECTION][metric_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    component_id = component["id"]
    tasks = [t for t in store[TASKS_COLLECTION].values() if t.get("component_id") == component_id]
    task_count = len(tasks)
    completed_task_count = sum(1 for t in tasks if t.get("status") == "done")
    
    return {
        **component,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify component exists
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    component_id: str = None,
    status: str = None,
    assignee: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by assignee
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    # Search in title and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "title":
        items.sort(key=lambda i: str(i.get("title", "")).lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: str(i.get("status", "")), reverse=reverse)
    elif sort_by == "priority":
        items.sort(key=lambda i: i.get("priority") or 0, reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with component name and is_overdue
    enriched = [_enrich_task(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    component_id = task.get("component_id")
    component = store[COMPONENTS_COLLECTION].get(component_id) if component_id else None
    component_name = component["name"] if component else None
    
    # Calculate is_overdue
    due_date = task.get("due_date")
    status = task.get("status")
    is_overdue = False
    if due_date and status != "done":
        today = date.today()
        if isinstance(due_date, date):
            is_overdue = due_date < today
    
    return {
        **task,
        "component_name": component_name,
        "is_overdue": is_overdue,
    }


# Metric Functions
def create_metric(store: dict[str, Any], data: MetricCreate) -> Optional[dict]:
    # Verify component exists
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
    }
    store[METRICS_COLLECTION][record_id] = record
    return _enrich_metric(store, record)


def get_metrics(
    store: dict[str, Any],
    component_id: str = None,
    metric_type: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[METRICS_COLLECTION].values())
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by metric_type
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "recorded_at":
        items.sort(key=lambda i: i.get("recorded_at") or datetime.min, reverse=reverse)
    elif sort_by == "metric_type":
        items.sort(key=lambda i: str(i.get("metric_type", "")), reverse=reverse)
    elif sort_by == "value":
        items.sort(key=lambda i: i.get("value") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("recorded_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    enriched = [_enrich_metric(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[METRICS_COLLECTION]:
        return False
    del store[METRICS_COLLECTION][metric_id]
    return True


def _enrich_metric(store: dict[str, Any], metric: dict) -> dict:
    component_id = metric.get("component_id")
    component = store[COMPONENTS_COLLECTION].get(component_id) if component_id else None
    component_name = component["name"] if component else None
    
    # Calculate meets_target
    value = metric.get("value")
    target_value = metric.get("target_value")
    metric_type = metric.get("metric_type")
    meets_target = None
    
    if target_value is not None and value is not None:
        # For test_coverage, higher is better
        if metric_type == "test_coverage":
            meets_target = value >= target_value
        else:
            # For performance metrics (lcp, fid, cls, tti, bundle_size), lower is better
            meets_target = value <= target_value
    
    return {
        **metric,
        "component_name": component_name,
        "meets_target": meets_target,
    }


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    metrics = list(store[METRICS_COLLECTION].values())
    
    total_components = len(components)
    completed_components = sum(1 for c in components if c.get("status") == "completed")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "done")
    
    # Calculate overdue tasks
    today = date.today()
    overdue_tasks = 0
    for task in tasks:
        due_date = task.get("due_date")
        status = task.get("status")
        if due_date and status != "done":
            if isinstance(due_date, date) and due_date < today:
                overdue_tasks += 1
    
    # Calculate average test coverage
    test_coverage_metrics = [m for m in metrics if m.get("metric_type") == "test_coverage"]
    avg_test_coverage = None
    if test_coverage_metrics:
        total_coverage = sum(m.get("value", 0) for m in test_coverage_metrics)
        avg_test_coverage = total_coverage / len(test_coverage_metrics)
    
    # Calculate metrics meeting targets
    total_metrics = len(metrics)
    metrics_meeting_targets = 0
    for metric in metrics:
        value = metric.get("value")
        target_value = metric.get("target_value")
        metric_type = metric.get("metric_type")
        
        if target_value is not None and value is not None:
            if metric_type == "test_coverage":
                if value >= target_value:
                    metrics_meeting_targets += 1
            else:
                if value <= target_value:
                    metrics_meeting_targets += 1
    
    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "avg_test_coverage": avg_test_coverage,
        "metrics_meeting_targets": metrics_meeting_targets,
        "total_metrics": total_metrics,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[COMPONENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample components
    comp1_data = ComponentCreate(
        name="UserDashboard",
        description="Main user dashboard component with widgets and stats",
        angular_path="src/app/components/user-dashboard",
        react_path="src/components/UserDashboard",
        priority=1,
        status="in_progress",
        estimated_hours=40.0,
        target_week=2,
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        name="NavigationHeader",
        description="Global navigation header with menu and search",
        angular_path="src/app/components/navigation-header",
        react_path="src/components/NavigationHeader",
        priority=1,
        status="completed",
        estimated_hours=20.0,
        target_week=1,
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreate(
        name="DataTable",
        description="Reusable data table component with sorting and pagination",
        angular_path="src/app/shared/data-table",
        react_path=None,
        priority=2,
        status="pending",
        estimated_hours=30.0,
        target_week=3,
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        name="FormBuilder",
        description="Dynamic form generation component",
        angular_path="src/app/shared/form-builder",
        react_path=None,
        priority=3,
        status="testing",
        estimated_hours=35.0,
        target_week=4,
    )
    comp4 = create_component(store, comp4_data)
    
    # Create sample tasks
    task1_data = TaskCreate(
        component_id=comp1["id"],
        title="Convert component to functional React",
        description="Migrate UserDashboard from Angular class component to React functional component with hooks",
        task_type="development",
        status="in_progress",
        priority=1,
        assignee="john.doe",
        due_date=date.today() + timedelta(days=7),
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        component_id=comp1["id"],
        title="Write unit tests",
        description="Create comprehensive unit tests for UserDashboard component",
        task_type="testing",
        status="todo",
        priority=2,
        assignee="jane.smith",
        due_date=date.today() + timedelta(days=10),
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        component_id=comp2["id"],
        title="Code review",
        description="Final code review for NavigationHeader migration",
        task_type="review",
        status="done",
        priority=1,
        assignee="mike.wilson",
        due_date=date.today() - timedelta(days=2),
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        component_id=comp3["id"],
        title="Create migration plan",
        description="Document the migration strategy for DataTable component",
        task_type="documentation",
        status="todo",
        priority=2,
        assignee="sarah.jones",
        due_date=date.today() - timedelta(days=1),
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        component_id=comp4["id"],
        title="Integration testing",
        description="Run integration tests for FormBuilder in React environment",
        task_type="testing",
        status="review",
        priority=1,
        assignee="john.doe",
        due_date=date.today() + timedelta(days=3),
    )
    create_task(store, task5_data)
    
    # Create sample metrics
    metric1_data = MetricCreate(
        component_id=comp2["id"],
        metric_type="lcp",
        value=1.8,
        target_value=2.5,
        unit="seconds",
        notes="Excellent LCP after React migration",
    )
    create_metric(store, metric1_data)
    
    metric2_data = MetricCreate(
        component_id=comp2["id"],
        metric_type="test_coverage",
        value=92.5,
        target_value=80.0,
        unit="percent",
        notes="Good test coverage achieved",
    )
    create_metric(store, metric2_data)
    
    metric3_data = MetricCreate(
        component_id=comp2["id"],
        metric_type="bundle_size",
        value=45.2,
        target_value=50.0,
        unit="KB",
        notes="Bundle size reduced from Angular version",
    )
    create_metric(store, metric3_data)
    
    metric4_data = MetricCreate(
        component_id=comp1["id"],
        metric_type="fid",
        value=85.0,
        target_value=100.0,
        unit="ms",
        notes="First input delay measurement",
    )
    create_metric(store, metric4_data)
    
    metric5_data = MetricCreate(
        component_id=comp4["id"],
        metric_type="test_coverage",
        value=75.0,
        target_value=80.0,
        unit="percent",
        notes="Coverage needs improvement before release",
    )
    create_metric(store, metric5_data)