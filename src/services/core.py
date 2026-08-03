import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestRunCreate, TestRunUpdate,
    QualityMetricCreate
)
from src.database import get_store

_COMPONENTS = "components"
_TEST_RUNS = "test_runs"
_QUALITY_METRICS = "quality_metrics"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for duplicate name (case-insensitive)
    name_lower = data.name.lower()
    for existing in store[_COMPONENTS].values():
        if existing["name"].lower() == name_lower:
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
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: str = None,
    complexity: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Phase filter
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Complexity filter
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
        "page_size": page_size,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for existing_id, existing in store[_COMPONENTS].items():
            if existing_id != component_id and existing["name"].lower() == name_lower:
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
        tid for tid, tr in store[_TEST_RUNS].items()
        if tr.get("component_id") == component_id
    ]
    for tid in test_run_ids_to_delete:
        del store[_TEST_RUNS][tid]
    
    # Cascade delete quality metrics
    metric_ids_to_delete = [
        mid for mid, m in store[_QUALITY_METRICS].items()
        if m.get("component_id") == component_id
    ]
    for mid in metric_ids_to_delete:
        del store[_QUALITY_METRICS][mid]
    
    del store[_COMPONENTS][component_id]
    return True


# TestRun functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    data_dict = data.model_dump()
    
    # Auto-calculate failed_tests if not provided or if total and passed are provided
    total = data_dict.get("total_tests") or 0
    passed = data_dict.get("passed_tests") or 0
    failed = data_dict.get("failed_tests")
    if failed is None or failed == 0:
        data_dict["failed_tests"] = max(0, total - passed)
    
    # Get component name
    component = store[_COMPONENTS].get(data.component_id)
    component_name = component["name"] if component else None
    
    record = {
        "id": record_id,
        **data_dict,
        "component_name": component_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RUNS][record_id] = record
    return record


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    record = store[_TEST_RUNS].get(test_run_id)
    if record:
        # Update component name
        component = store[_COMPONENTS].get(record.get("component_id"))
        record["component_name"] = component["name"] if component else None
    return record


def get_test_runs(
    store: dict[str, Any],
    component_id: str = None,
    status: str = None,
    test_type: str = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_RUNS].values())
    
    # Add component names
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else None
    
    # Component filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Test type filter
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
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
    }


def update_test_run(store: dict[str, Any], test_run_id: str, data: TestRunUpdate) -> Optional[dict]:
    record = store[_TEST_RUNS].get(test_run_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update component name
    component = store[_COMPONENTS].get(record.get("component_id"))
    record["component_name"] = component["name"] if component else None
    
    return record


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[_TEST_RUNS]:
        return False
    del store[_TEST_RUNS][test_run_id]
    return True


# QualityMetric functions
def _calculate_passes_threshold(metric_type: str, value: float, target_value: Optional[float]) -> Optional[bool]:
    if target_value is None:
        return None
    if metric_type == "bundle_size":
        return value <= target_value
    return value >= target_value


def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    data_dict = data.model_dump()
    
    # Get component name
    component = store[_COMPONENTS].get(data.component_id)
    component_name = component["name"] if component else None
    
    # Calculate passes_threshold
    passes_threshold = _calculate_passes_threshold(
        data_dict["metric_type"],
        data_dict["value"],
        data_dict.get("target_value")
    )
    
    record = {
        "id": record_id,
        **data_dict,
        "component_name": component_name,
        "passes_threshold": passes_threshold,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_METRICS][record_id] = record
    return record


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    record = store[_QUALITY_METRICS].get(metric_id)
    if record:
        # Update component name
        component = store[_COMPONENTS].get(record.get("component_id"))
        record["component_name"] = component["name"] if component else None
        # Recalculate passes_threshold
        record["passes_threshold"] = _calculate_passes_threshold(
            record["metric_type"],
            record["value"],
            record.get("target_value")
        )
    return record


def get_quality_metrics(
    store: dict[str, Any],
    component_id: str = None,
    metric_type: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_QUALITY_METRICS].values())
    
    # Add component names and recalculate passes_threshold
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = component["name"] if component else None
        item["passes_threshold"] = _calculate_passes_threshold(
            item["metric_type"],
            item["value"],
            item.get("target_value")
        )
    
    # Component filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Metric type filter
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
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
    }


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_QUALITY_METRICS]:
        return False
    del store[_QUALITY_METRICS][metric_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    test_runs = list(store[_TEST_RUNS].values())
    quality_metrics = list(store[_QUALITY_METRICS].values())
    
    total_components = len(components)
    
    # Components by status
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "verified": 0,
    }
    for comp in components:
        status = comp.get("status")
        if status in components_by_status:
            components_by_status[status] += 1
    
    # Components by phase
    components_by_phase = {
        "phase_1": 0,
        "phase_2": 0,
        "phase_3": 0,
        "phase_4": 0,
    }
    for comp in components:
        phase = comp.get("phase")
        if phase in components_by_phase:
            components_by_phase[phase] += 1
    
    # Average coverage from test runs
    coverage_values = [
        tr.get("coverage_percent") for tr in test_runs
        if tr.get("coverage_percent") is not None
    ]
    avg_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0
    
    # Average lighthouse score from quality metrics
    lighthouse_values = [
        qm.get("value") for qm in quality_metrics
        if qm.get("metric_type") == "lighthouse"
    ]
    avg_lighthouse_score = sum(lighthouse_values) / len(lighthouse_values) if lighthouse_values else 0.0
    
    # Test run counts
    total_test_runs = len(test_runs)
    passed_test_runs = sum(1 for tr in test_runs if tr.get("status") == "passed")
    failed_test_runs = sum(1 for tr in test_runs if tr.get("status") == "failed")
    
    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_phase": components_by_phase,
        "avg_coverage": round(avg_coverage, 2),
        "avg_lighthouse_score": round(avg_lighthouse_score, 2),
        "total_test_runs": total_test_runs,
        "passed_test_runs": passed_test_runs,
        "failed_test_runs": failed_test_runs,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_COMPONENTS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample components
    component1_id = str(uuid.uuid4())
    component1 = {
        "id": component1_id,
        "name": "UserDashboard",
        "description": "Main user dashboard component with analytics widgets",
        "angular_path": "src/app/components/user-dashboard/user-dashboard.component.ts",
        "react_path": "src/components/UserDashboard/UserDashboard.tsx",
        "status": "migrated",
        "phase": "phase_2",
        "complexity": "high",
        "estimated_hours": 40.0,
        "actual_hours": 45.5,
        "assignee": "John Smith",
        "notes": "Complex state management required migration to Redux",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store[_COMPONENTS][component1_id] = component1
    
    component2_id = str(uuid.uuid4())
    component2 = {
        "id": component2_id,
        "name": "NavigationHeader",
        "description": "Top navigation header with responsive menu",
        "angular_path": "src/app/components/navigation-header/navigation-header.component.ts",
        "react_path": "src/components/NavigationHeader/NavigationHeader.tsx",
        "status": "verified",
        "phase": "phase_1",
        "complexity": "medium",
        "estimated_hours": 16.0,
        "actual_hours": 14.0,
        "assignee": "Jane Doe",
        "notes": "Successfully migrated with all tests passing",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=10),
    }
    store[_COMPONENTS][component2_id] = component2
    
    component3_id = str(uuid.uuid4())
    component3 = {
        "id": component3_id,
        "name": "DataGrid",
        "description": "Advanced data grid with sorting, filtering and pagination",
        "angular_path": "src/app/components/data-grid/data-grid.component.ts",
        "react_path": None,
        "status": "in_progress",
        "phase": "phase_3",
        "complexity": "high",
        "estimated_hours": 60.0,
        "actual_hours": 25.0,
        "assignee": "Mike Johnson",
        "notes": "Working on virtual scrolling implementation",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    store[_COMPONENTS][component3_id] = component3
    
    component4_id = str(uuid.uuid4())
    component4 = {
        "id": component4_id,
        "name": "LoginForm",
        "description": "User authentication login form",
        "angular_path": "src/app/components/login-form/login-form.component.ts",
        "react_path": None,
        "status": "pending",
        "phase": "phase_4",
        "complexity": "low",
        "estimated_hours": 8.0,
        "actual_hours": None,
        "assignee": None,
        "notes": "Scheduled for next sprint",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_COMPONENTS][component4_id] = component4
    
    component5_id = str(uuid.uuid4())
    component5 = {
        "id": component5_id,
        "name": "NotificationPanel",
        "description": "Real-time notification panel with WebSocket integration",
        "angular_path": "src/app/components/notification-panel/notification-panel.component.ts",
        "react_path": "src/components/NotificationPanel/NotificationPanel.tsx",
        "status": "migrated",
        "phase": "phase_2",
        "complexity": "medium",
        "estimated_hours": 24.0,
        "actual_hours": 28.0,
        "assignee": "Sarah Wilson",
        "notes": "WebSocket integration completed, pending QA verification",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }
    store[_COMPONENTS][component5_id] = component5
    
    # Create sample test runs
    test_run1_id = str(uuid.uuid4())
    test_run1 = {
        "id": test_run1_id,
        "component_id": component1_id,
        "component_name": "UserDashboard",
        "test_type": "unit",
        "status": "passed",
        "total_tests": 45,
        "passed_tests": 45,
        "failed_tests": 0,
        "coverage_percent": 92.5,
        "duration_seconds": 120,
        "run_date": now - timedelta(days=5),
        "error_log": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_TEST_RUNS][test_run1_id] = test_run1
    
    test_run2_id = str(uuid.uuid4())
    test_run2 = {
        "id": test_run2_id,
        "component_id": component2_id,
        "component_name": "NavigationHeader",
        "test_type": "integration",
        "status": "passed",
        "total_tests": 20,
        "passed_tests": 20,
        "failed_tests": 0,
        "coverage_percent": 88.0,
        "duration_seconds": 95,
        "run_date": now - timedelta(days=10),
        "error_log": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    store[_TEST_RUNS][test_run2_id] = test_run2
    
    test_run3_id = str(uuid.uuid4())
    test_run3 = {
        "id": test_run3_id,
        "component_id": component3_id,
        "component_name": "DataGrid",
        "test_type": "unit",
        "status": "failed",
        "total_tests": 30,
        "passed_tests": 25,
        "failed_tests": 5,
        "coverage_percent": 75.0,
        "duration_seconds": 85,
        "run_date": now - timedelta(days=1),
        "error_log": "AssertionError: Expected virtual scroll to render 50 items but got 48",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[_TEST_RUNS][test_run3_id] = test_run3
    
    test_run4_id = str(uuid.uuid4())
    test_run4 = {
        "id": test_run4_id,
        "component_id": component5_id,
        "component_name": "NotificationPanel",
        "test_type": "e2e",
        "status": "passed",
        "total_tests": 15,
        "passed_tests": 15,
        "failed_tests": 0,
        "coverage_percent": 85.0,
        "duration_seconds": 300,
        "run_date": now - timedelta(days=3),
        "error_log": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    store[_TEST_RUNS][test_run4_id] = test_run4
    
    # Create sample quality metrics
    metric1_id = str(uuid.uuid4())
    metric1 = {
        "id": metric1_id,
        "component_id": component1_id,
        "component_name": "UserDashboard",
        "metric_type": "lighthouse",
        "value": 94.0,
        "target_value": 90.0,
        "unit": "score",
        "passes_threshold": True,
        "recorded_at": now - timedelta(days=5),
        "notes": "Excellent performance score after optimization",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_QUALITY_METRICS][metric1_id] = metric1
    
    metric2_id = str(uuid.uuid4())
    metric2 = {
        "id": metric2_id,
        "component_id": component1_id,
        "component_name": "UserDashboard",
        "metric_type": "bundle_size",
        "value": 245.5,
        "target_value": 300.0,
        "unit": "KB",
        "passes_threshold": True,
        "recorded_at": now - timedelta(days=5),
        "notes": "Bundle size within acceptable limits",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store[_QUALITY_METRICS][metric2_id] = metric2
    
    metric3_id = str(uuid.uuid4())
    metric3 = {
        "id": metric3_id,
        "component_id": component2_id,
        "component_name": "NavigationHeader",
        "metric_type": "lighthouse",
        "value": 98.0,
        "target_value": 90.0,
        "unit": "score",
        "passes_threshold": True,
        "recorded_at": now - timedelta(days=10),
        "notes": "Near perfect lighthouse score",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    store[_QUALITY_METRICS][metric3_id] = metric3
    
    metric4_id = str(uuid.uuid4())
    metric4 = {
        "id": metric4_id,
        "component_id": component3_id,
        "component_name": "DataGrid",
        "metric_type": "coverage",
        "value": 75.0,
        "target_value": 80.0,
        "unit": "percent",
        "passes_threshold": False,
        "recorded_at": now - timedelta(days=1),
        "notes": "Need to improve test coverage before verification",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store[_QUALITY_METRICS][metric4_id] = metric4
    
    metric5_id = str(uuid.uuid4())
    metric5 = {
        "id": metric5_id,
        "component_id": component5_id,
        "component_name": "NotificationPanel",
        "metric_type": "performance",
        "value": 87.0,
        "target_value": 85.0,
        "unit": "score",
        "passes_threshold": True,
        "recorded_at": now - timedelta(days=3),
        "notes": "Good performance metrics achieved",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    store[_QUALITY_METRICS][metric5_id] = metric5