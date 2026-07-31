import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate,
    MetricCreate
)
from src.database import get_store

_COMPONENTS = "components"
_DEFECTS = "defects"
_METRICS = "metrics"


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
    if record.get("status") is None:
        record["status"] = "not_started"
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: str = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if phase:
        items = [i for i in items if i.get("phase") == phase]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
    for defect in store[_DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "open"
    
    component_name = None
    if record.get("component_id"):
        component = store[_COMPONENTS].get(record["component_id"])
        if component:
            component_name = component.get("name")
    record["component_name"] = component_name
    
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if not defect:
        return None
    component_name = None
    if defect.get("component_id"):
        component = store[_COMPONENTS].get(defect["component_id"])
        if component:
            component_name = component.get("name")
    defect["component_name"] = component_name
    return defect


def get_defects(
    store: dict[str, Any],
    search: str = None,
    priority: str = None,
    status: str = None,
    component_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DEFECTS].values())

    for item in items:
        comp_name = None
        if item.get("component_id"):
            component = store[_COMPONENTS].get(item["component_id"])
            if component:
                comp_name = component.get("name")
        item["component_name"] = comp_name

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    if status:
        items = [i for i in items if i.get("status") == status]

    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "defect_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    component_name = None
    if record.get("component_id"):
        component = store[_COMPONENTS].get(record["component_id"])
        if component:
            component_name = component.get("name")
    record["component_name"] = component_name
    
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Metric Functions
def create_metric(store: dict[str, Any], data: MetricCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
    }
    store[_METRICS][record_id] = record
    return record


def get_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    return store[_METRICS].get(metric_id)


def get_metrics(
    store: dict[str, Any],
    metric_type: str = None,
    start_date: str = None,
    end_date: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_METRICS].values())

    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]

    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] >= start_dt]
        except ValueError:
            pass

    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d")
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            items = [i for i in items if i.get("recorded_at") and i["recorded_at"] <= end_dt]
        except ValueError:
            pass

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def delete_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_METRICS]:
        return False
    del store[_METRICS][metric_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    metrics = list(store[_METRICS].values())

    total_components = len(components)
    completed_components = sum(1 for c in components if c.get("status") == "completed")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")

    open_defects = sum(1 for d in defects if d.get("status") == "open")
    p0_p1_defects = sum(1 for d in defects if d.get("priority") in ("P0", "P1"))

    test_coverage_metrics = [m for m in metrics if m.get("metric_type") == "test_coverage"]
    test_coverage_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
    latest_test_coverage = test_coverage_metrics[0].get("value") if test_coverage_metrics else None

    performance_metrics = [m for m in metrics if m.get("metric_type") == "performance"]
    performance_metrics.sort(key=lambda m: m.get("recorded_at") or datetime.min, reverse=True)
    latest_performance_score = performance_metrics[0].get("value") if performance_metrics else None

    migration_progress_percent = 0.0
    if total_components > 0:
        migration_progress_percent = (completed_components / total_components) * 100

    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "open_defects": open_defects,
        "p0_p1_defects": p0_p1_defects,
        "latest_test_coverage": latest_test_coverage,
        "latest_performance_score": latest_performance_score,
        "migration_progress_percent": migration_progress_percent,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_COMPONENTS]:
        return

    # Seed Components
    create_component(store, ComponentCreate(
        name="UserAuthModule",
        description="Authentication and authorization module handling login, logout, and session management",
        angular_path="src/app/auth",
        react_path="src/components/auth",
        phase="pilot",
        status="completed",
        complexity="high",
        assignee="Sarah Chen",
        estimated_hours=80,
        actual_hours=95,
        notes="Completed migration with OAuth2 integration"
    ))

    create_component(store, ComponentCreate(
        name="DashboardComponent",
        description="Main dashboard with analytics widgets and charts",
        angular_path="src/app/dashboard",
        react_path="src/components/dashboard",
        phase="core_features",
        status="in_progress",
        complexity="high",
        assignee="Mike Johnson",
        estimated_hours=120,
        actual_hours=45,
        notes="Chart library migration in progress"
    ))

    create_component(store, ComponentCreate(
        name="NavigationBar",
        description="Top navigation bar with menu items and user profile",
        angular_path="src/app/shared/navbar",
        react_path="src/components/shared/navbar",
        phase="foundation",
        status="completed",
        complexity="low",
        assignee="Emily Davis",
        estimated_hours=16,
        actual_hours=12,
        notes="Migrated successfully with responsive design"
    ))

    create_component(store, ComponentCreate(
        name="DataTableComponent",
        description="Reusable data table with sorting, filtering, and pagination",
        angular_path="src/app/shared/data-table",
        react_path="src/components/shared/data-table",
        phase="core_features",
        status="testing",
        complexity="medium",
        assignee="Alex Turner",
        estimated_hours=60,
        actual_hours=55,
        notes="Testing pagination edge cases"
    ))

    create_component(store, ComponentCreate(
        name="ReportGenerator",
        description="PDF and Excel report generation module",
        angular_path="src/app/reports",
        react_path="src/components/reports",
        phase="complex_features",
        status="not_started",
        complexity="high",
        assignee="Chris Wilson",
        estimated_hours=100,
        notes="Scheduled for Q2"
    ))

    # Get component IDs for defects
    comp_ids = list(store[_COMPONENTS].keys())

    # Seed Defects
    create_defect(store, DefectCreate(
        title="Session timeout not working correctly",
        description="User sessions are not timing out after the configured 30-minute idle period",
        priority="P1",
        status="in_progress",
        component_id=comp_ids[0] if comp_ids else None,
        assignee="Sarah Chen",
        steps_to_reproduce="1. Login to application\n2. Wait 30+ minutes\n3. Attempt action",
        expected_behavior="Session should expire and redirect to login",
        actual_behavior="Session remains active indefinitely"
    ))

    create_defect(store, DefectCreate(
        title="Chart tooltips not rendering on mobile",
        description="Tooltips in dashboard charts are not visible on mobile devices",
        priority="P2",
        status="open",
        component_id=comp_ids[1] if len(comp_ids) > 1 else None,
        assignee="Mike Johnson",
        steps_to_reproduce="1. Open dashboard on mobile device\n2. Tap on chart data point",
        expected_behavior="Tooltip should appear with data details",
        actual_behavior="No tooltip displayed"
    ))

    create_defect(store, DefectCreate(
        title="Memory leak in navigation component",
        description="Navigation component causes memory leak when switching between routes",
        priority="P0",
        status="resolved",
        component_id=comp_ids[2] if len(comp_ids) > 2 else None,
        assignee="Emily Davis",
        steps_to_reproduce="1. Navigate between pages rapidly\n2. Monitor memory usage",
        expected_behavior="Memory should remain stable",
        actual_behavior="Memory usage increases continuously",
        resolution_notes="Fixed event listener cleanup in useEffect"
    ))

    create_defect(store, DefectCreate(
        title="Table sorting resets on pagination",
        description="When changing pages, the current sort order is lost",
        priority="P2",
        status="open",
        component_id=comp_ids[3] if len(comp_ids) > 3 else None,
        assignee="Alex Turner",
        steps_to_reproduce="1. Sort table by column\n2. Navigate to next page",
        expected_behavior="Sort order should persist",
        actual_behavior="Table reverts to default sorting"
    ))

    # Seed Metrics
    from datetime import timedelta
    base_date = datetime.utcnow()

    create_metric(store, MetricCreate(
        metric_type="test_coverage",
        value=78.5,
        target_value=85.0,
        unit="percent",
        notes="Coverage improved after auth module tests"
    ))
    store[_METRICS][list(store[_METRICS].keys())[-1]]["recorded_at"] = base_date - timedelta(days=7)

    create_metric(store, MetricCreate(
        metric_type="test_coverage",
        value=82.3,
        target_value=85.0,
        unit="percent",
        notes="Added integration tests for dashboard"
    ))

    create_metric(store, MetricCreate(
        metric_type="performance",
        value=89.0,
        target_value=90.0,
        unit="score",
        notes="Lighthouse performance score"
    ))

    create_metric(store, MetricCreate(
        metric_type="build_time",
        value=45.2,
        target_value=30.0,
        unit="seconds",
        notes="Build time after adding new dependencies"
    ))

    create_metric(store, MetricCreate(
        metric_type="error_rate",
        value=0.5,
        target_value=1.0,
        unit="percent",
        notes="Error rate in production"
    ))