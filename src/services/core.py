import uuid
from datetime import datetime
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestRunCreate,
    QualityMetricCreate,
)

_COMPONENTS = "components"
_TEST_RUNS = "test_runs"
_QUALITY_METRICS = "quality_metrics"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check name uniqueness
    for existing in store[_COMPONENTS].values():
        if existing["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "wave": data.wave,
        "status": data.status or "pending",
        "story_points": data.story_points,
        "priority": data.priority or "medium",
        "assignee": data.assignee,
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "rollout_percentage": data.rollout_percentage if data.rollout_percentage is not None else 0,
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
    status: Optional[str] = None,
    wave: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search filter (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Wave filter
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Sort
    reverse = (order == "desc")
    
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
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        for existing_id, existing in store[_COMPONENTS].items():
            if existing_id != component_id and existing["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete test runs
    test_run_ids_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RUNS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_run_ids_to_delete:
        del store[_TEST_RUNS][tr_id]
    
    # Cascade delete quality metrics
    metric_ids_to_delete = [
        m_id for m_id, m in store[_QUALITY_METRICS].items()
        if m.get("component_id") == component_id
    ]
    for m_id in metric_ids_to_delete:
        del store[_QUALITY_METRICS][m_id]
    
    del store[_COMPONENTS][component_id]
    return True


# TestRun Functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Compute result
    if data.total_tests == data.skipped_tests:
        result = "skipped"
    elif data.failed_tests > 0:
        result = "failed"
    else:
        result = "passed"
    
    # Get component name
    component = store[_COMPONENTS].get(data.component_id)
    component_name = component["name"] if component else None
    
    record = {
        "id": record_id,
        "component_id": data.component_id,
        "component_name": component_name,
        "test_type": data.test_type,
        "result": result,
        "total_tests": data.total_tests,
        "passed_tests": data.passed_tests,
        "failed_tests": data.failed_tests,
        "skipped_tests": data.skipped_tests,
        "coverage_percentage": data.coverage_percentage,
        "duration_seconds": data.duration_seconds,
        "error_log": data.error_log,
        "executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RUNS][record_id] = record
    return record


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    record = store[_TEST_RUNS].get(test_run_id)
    if record:
        # Refresh component name
        component = store[_COMPONENTS].get(record.get("component_id"))
        record["component_name"] = component["name"] if component else None
    return record


def get_test_runs(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEST_RUNS].values())
    
    # Refresh component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else None
    
    # Component ID filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Test type filter
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Result filter
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return 0 if sort_by in ["coverage_percentage", "duration_seconds"] else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[_TEST_RUNS]:
        return False
    del store[_TEST_RUNS][test_run_id]
    return True


# QualityMetric Functions
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Compute meets_target
    meets_target = None
    if data.target_score is not None:
        meets_target = data.score >= data.target_score
    
    # Get component name
    component = store[_COMPONENTS].get(data.component_id)
    component_name = component["name"] if component else None
    
    record = {
        "id": record_id,
        "component_id": data.component_id,
        "component_name": component_name,
        "metric_type": data.metric_type,
        "score": data.score,
        "target_score": data.target_score,
        "meets_target": meets_target,
        "bundle_size_kb": data.bundle_size_kb,
        "time_to_interactive_ms": data.time_to_interactive_ms,
        "accessibility_violations": data.accessibility_violations,
        "notes": data.notes,
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_METRICS][record_id] = record
    return record


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    record = store[_QUALITY_METRICS].get(metric_id)
    if record:
        # Refresh component name
        component = store[_COMPONENTS].get(record.get("component_id"))
        record["component_name"] = component["name"] if component else None
    return record


def get_quality_metrics(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    metric_type: Optional[str] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_QUALITY_METRICS].values())
    
    # Refresh component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else None
    
    # Component ID filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Metric type filter
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return 0 if sort_by == "score" else ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_QUALITY_METRICS]:
        return False
    del store[_QUALITY_METRICS][metric_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    test_runs = list(store[_TEST_RUNS].values())
    quality_metrics = list(store[_QUALITY_METRICS].values())
    
    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_blocked = sum(1 for c in components if c.get("status") == "blocked")
    
    total_story_points = sum(c.get("story_points", 0) for c in components)
    completed_story_points = sum(
        c.get("story_points", 0) for c in components if c.get("status") == "completed"
    )
    
    # Average test coverage (from latest test run per component)
    latest_coverage_by_component = {}
    for tr in test_runs:
        comp_id = tr.get("component_id")
        if tr.get("coverage_percentage") is not None:
            existing = latest_coverage_by_component.get(comp_id)
            if existing is None or tr.get("executed_at") > existing.get("executed_at"):
                latest_coverage_by_component[comp_id] = tr
    
    coverage_values = [
        tr.get("coverage_percentage") for tr in latest_coverage_by_component.values()
        if tr.get("coverage_percentage") is not None
    ]
    average_test_coverage = (
        sum(coverage_values) / len(coverage_values) if coverage_values else None
    )
    
    # Average lighthouse score (from latest lighthouse metric per component)
    latest_lighthouse_by_component = {}
    for m in quality_metrics:
        if m.get("metric_type") == "lighthouse":
            comp_id = m.get("component_id")
            existing = latest_lighthouse_by_component.get(comp_id)
            if existing is None or m.get("recorded_at") > existing.get("recorded_at"):
                latest_lighthouse_by_component[comp_id] = m
    
    lighthouse_scores = [
        m.get("score") for m in latest_lighthouse_by_component.values()
        if m.get("score") is not None
    ]
    average_lighthouse_score = (
        sum(lighthouse_scores) / len(lighthouse_scores) if lighthouse_scores else None
    )
    
    # Rollout progress (average of component rollout_percentage)
    rollout_values = [c.get("rollout_percentage", 0) for c in components]
    rollout_progress = (
        sum(rollout_values) / len(rollout_values) if rollout_values else None
    )
    
    return {
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_blocked": components_blocked,
        "total_story_points": total_story_points,
        "completed_story_points": completed_story_points,
        "average_test_coverage": round(average_test_coverage, 2) if average_test_coverage is not None else None,
        "average_lighthouse_score": round(average_lighthouse_score, 2) if average_lighthouse_score is not None else None,
        "rollout_progress": round(rollout_progress, 2) if rollout_progress is not None else None,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_COMPONENTS]:
        return  # Already seeded
    
    # Create sample components
    comp1 = create_component(store, ComponentCreate(
        name="UserProfileComponent",
        description="User profile page with avatar, settings, and preferences",
        wave="wave_1",
        status="completed",
        story_points=8,
        priority="high",
        assignee="Sarah Chen",
        angular_path="src/app/user/profile/profile.component.ts",
        react_path="src/components/user/Profile.tsx",
        rollout_percentage=100,
    ))
    
    comp2 = create_component(store, ComponentCreate(
        name="DashboardComponent",
        description="Main dashboard with analytics widgets and charts",
        wave="wave_1",
        status="in_progress",
        story_points=13,
        priority="critical",
        assignee="Mike Rodriguez",
        angular_path="src/app/dashboard/dashboard.component.ts",
        react_path="src/components/dashboard/Dashboard.tsx",
        rollout_percentage=50,
    ))
    
    comp3 = create_component(store, ComponentCreate(
        name="NotificationCenter",
        description="Real-time notification system with push support",
        wave="wave_2",
        status="pending",
        story_points=5,
        priority="medium",
        assignee="Emily Watson",
        angular_path="src/app/notifications/notification-center.component.ts",
        react_path="src/components/notifications/NotificationCenter.tsx",
        rollout_percentage=0,
    ))
    
    comp4 = create_component(store, ComponentCreate(
        name="DataTableComponent",
        description="Reusable data table with sorting, filtering, and pagination",
        wave="wave_2",
        status="blocked",
        story_points=21,
        priority="high",
        assignee="James Kim",
        angular_path="src/app/shared/data-table/data-table.component.ts",
        react_path="src/components/shared/DataTable.tsx",
        rollout_percentage=0,
    ))
    
    comp5 = create_component(store, ComponentCreate(
        name="AuthenticationModule",
        description="Login, registration, and OAuth integration",
        wave="wave_3",
        status="pending",
        story_points=13,
        priority="critical",
        assignee="Lisa Park",
        angular_path="src/app/auth/auth.module.ts",
        react_path="src/features/auth/",
        rollout_percentage=0,
    ))
    
    # Create sample test runs
    if comp1:
        create_test_run(store, TestRunCreate(
            component_id=comp1["id"],
            test_type="unit",
            total_tests=45,
            passed_tests=44,
            failed_tests=1,
            skipped_tests=0,
            coverage_percentage=92.5,
            duration_seconds=12,
            error_log="AssertionError: Expected avatar URL to match pattern",
        ))
        
        create_test_run(store, TestRunCreate(
            component_id=comp1["id"],
            test_type="e2e",
            total_tests=12,
            passed_tests=12,
            failed_tests=0,
            skipped_tests=0,
            coverage_percentage=85.0,
            duration_seconds=120,
        ))
    
    if comp2:
        create_test_run(store, TestRunCreate(
            component_id=comp2["id"],
            test_type="unit",
            total_tests=78,
            passed_tests=70,
            failed_tests=5,
            skipped_tests=3,
            coverage_percentage=78.3,
            duration_seconds=25,
            error_log="Multiple chart rendering failures in widget tests",
        ))
        
        create_test_run(store, TestRunCreate(
            component_id=comp2["id"],
            test_type="integration",
            total_tests=20,
            passed_tests=18,
            failed_tests=2,
            skipped_tests=0,
            coverage_percentage=65.0,
            duration_seconds=90,
        ))
    
    if comp3:
        create_test_run(store, TestRunCreate(
            component_id=comp3["id"],
            test_type="unit",
            total_tests=30,
            passed_tests=30,
            failed_tests=0,
            skipped_tests=0,
            coverage_percentage=95.0,
            duration_seconds=8,
        ))
    
    # Create sample quality metrics
    if comp1:
        create_quality_metric(store, QualityMetricCreate(
            component_id=comp1["id"],
            metric_type="lighthouse",
            score=94.0,
            target_score=90.0,
            bundle_size_kb=45,
            time_to_interactive_ms=1200,
        ))
        
        create_quality_metric(store, QualityMetricCreate(
            component_id=comp1["id"],
            metric_type="accessibility",
            score=98.0,
            target_score=95.0,
            accessibility_violations=2,
            notes="Minor contrast issues on secondary text",
        ))
    
    if comp2:
        create_quality_metric(store, QualityMetricCreate(
            component_id=comp2["id"],
            metric_type="lighthouse",
            score=72.0,
            target_score=85.0,
            bundle_size_kb=180,
            time_to_interactive_ms=3500,
            notes="Large bundle size due to chart library - investigating tree shaking",
        ))
        
        create_quality_metric(store, QualityMetricCreate(
            component_id=comp2["id"],
            metric_type="bundle_size",
            score=60.0,
            target_score=80.0,
            bundle_size_kb=180,
            notes="Need to lazy load chart components",
        ))
    
    if comp4:
        create_quality_metric(store, QualityMetricCreate(
            component_id=comp4["id"],
            metric_type="coverage",
            score=45.0,
            target_score=80.0,
            notes="Blocked - waiting for design system update",
        ))