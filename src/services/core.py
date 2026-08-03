import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    MigrationTaskCreate, MigrationTaskUpdate,
    DeploymentCreate, DeploymentUpdate,
    QualityMetricCreate, QualityMetricUpdate
)

_MIGRATION_TASKS = "migration_tasks"
_DEPLOYMENTS = "deployments"
_QUALITY_METRICS = "quality_metrics"

_task_counter = 0
_deployment_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter = max(_task_counter, len(store[_MIGRATION_TASKS]))
    _task_counter += 1
    return f"MIG-{_task_counter:03d}"


def _next_deployment_number(store: dict[str, Any]) -> str:
    global _deployment_counter
    _deployment_counter = max(_deployment_counter, len(store[_DEPLOYMENTS]))
    _deployment_counter += 1
    return f"DEP-{_deployment_counter:03d}"


def _compute_is_passing(metric_type: str, current_value: float, target_value: float) -> bool:
    if metric_type in ["test_coverage", "lighthouse_score"]:
        return current_value >= target_value
    elif metric_type in ["bundle_size", "tti", "error_rate"]:
        return current_value <= target_value
    return False


# Migration Tasks CRUD
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record
    return record


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store[_MIGRATION_TASKS].get(task_id)


def get_migration_tasks(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sprint: int = None,
    priority: str = None,
    sort_by: str = "sprint",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MIGRATION_TASKS].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if sprint is not None:
        items = [i for i in items if i.get("sprint") == sprint]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "task_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    return True


# Deployments CRUD
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "deployment_number": _next_deployment_number(store),
        **data.model_dump(),
        "status": "scheduled",
        "error_rate": None,
        "api_latency_ms": None,
        "deployed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    if record.get("rollout_percentage") is None:
        record["rollout_percentage"] = 5
    store[_DEPLOYMENTS][record_id] = record
    return record


def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    return store[_DEPLOYMENTS].get(deployment_id)


def get_deployments(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    environment: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEPLOYMENTS].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("version", "")).lower()
            or search_lower in str(i.get("notes", "")).lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if environment:
        items = [i for i in items if i.get("environment") == environment]

    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_deployment(store: dict[str, Any], deployment_id: str, data: DeploymentUpdate) -> Optional[dict]:
    record = store[_DEPLOYMENTS].get(deployment_id)
    if not record:
        return None
    
    old_status = record.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "deployment_number":
            record[field] = value
    
    new_status = record.get("status")
    if new_status in ["in_progress", "completed"] and old_status != new_status:
        if record.get("deployed_at") is None:
            record["deployed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_deployment(store: dict[str, Any], deployment_id: str) -> bool:
    if deployment_id not in store[_DEPLOYMENTS]:
        return False
    del store[_DEPLOYMENTS][deployment_id]
    return True


# Quality Metrics CRUD
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    data_dict = data.model_dump()
    is_passing = _compute_is_passing(
        data_dict["metric_type"],
        data_dict["current_value"],
        data_dict["target_value"]
    )
    record = {
        "id": record_id,
        **data_dict,
        "is_passing": is_passing,
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_METRICS][record_id] = record
    return record


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    return store[_QUALITY_METRICS].get(metric_id)


def get_quality_metrics(
    store: dict[str, Any],
    metric_type: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_QUALITY_METRICS].values())

    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]

    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return val
    
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_quality_metric(store: dict[str, Any], metric_id: str, data: QualityMetricUpdate) -> Optional[dict]:
    record = store[_QUALITY_METRICS].get(metric_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "metric_type":
            record[field] = value
    
    record["is_passing"] = _compute_is_passing(
        record["metric_type"],
        record["current_value"],
        record["target_value"]
    )
    record["updated_at"] = datetime.utcnow()
    return record


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_QUALITY_METRICS]:
        return False
    del store[_QUALITY_METRICS][metric_id]
    return True


# Dashboard Summary
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    tasks = list(store[_MIGRATION_TASKS].values())
    deployments = list(store[_DEPLOYMENTS].values())
    metrics = list(store[_QUALITY_METRICS].values())

    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    in_progress_tasks = sum(1 for t in tasks if t.get("status") == "in_progress")
    blocked_tasks = sum(1 for t in tasks if t.get("status") == "blocked")
    
    completion_percentage = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0.0

    sprints = [t.get("sprint", 0) for t in tasks if t.get("status") in ["in_progress", "pending"]]
    current_sprint = min(sprints) if sprints else 1

    latest_deployment = None
    if deployments:
        sorted_deployments = sorted(
            deployments,
            key=lambda d: d.get("created_at", datetime.min),
            reverse=True
        )
        latest_deployment = sorted_deployments[0]

    latest_deployment_version = latest_deployment.get("version") if latest_deployment else None
    latest_deployment_status = latest_deployment.get("status") if latest_deployment else None

    production_rollout = None
    production_deployments = [
        d for d in deployments
        if d.get("environment") == "production" and d.get("status") in ["in_progress", "completed"]
    ]
    if production_deployments:
        sorted_prod = sorted(
            production_deployments,
            key=lambda d: d.get("created_at", datetime.min),
            reverse=True
        )
        production_rollout = sorted_prod[0].get("rollout_percentage")

    test_coverage = None
    lighthouse_score = None
    bundle_size_kb = None

    for metric in metrics:
        mt = metric.get("metric_type")
        if mt == "test_coverage" and test_coverage is None:
            test_coverage = metric.get("current_value")
        elif mt == "lighthouse_score" and lighthouse_score is None:
            lighthouse_score = int(metric.get("current_value", 0))
        elif mt == "bundle_size" and bundle_size_kb is None:
            bundle_size_kb = int(metric.get("current_value", 0))

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "in_progress_tasks": in_progress_tasks,
        "blocked_tasks": blocked_tasks,
        "completion_percentage": round(completion_percentage, 2),
        "current_sprint": current_sprint,
        "latest_deployment_version": latest_deployment_version,
        "latest_deployment_status": latest_deployment_status,
        "production_rollout_percentage": production_rollout,
        "test_coverage": test_coverage,
        "lighthouse_score": lighthouse_score,
        "bundle_size_kb": bundle_size_kb
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_MIGRATION_TASKS]:
        return

    from src.schemas import MigrationTaskCreate, DeploymentCreate, QualityMetricCreate

    # Seed Migration Tasks
    tasks_data = [
        MigrationTaskCreate(
            name="Migrate Dashboard Components",
            description="Convert Angular dashboard components to React with TypeScript",
            module="dashboard",
            sprint=1,
            priority="high",
            estimated_hours=40.0,
            assignee="John Smith"
        ),
        MigrationTaskCreate(
            name="User Authentication Module",
            description="Migrate user login, registration, and session management to React",
            module="user_management",
            sprint=2,
            priority="critical",
            estimated_hours=60.0,
            assignee="Jane Doe"
        ),
        MigrationTaskCreate(
            name="Report Generation Views",
            description="Convert all reporting views and charts to React components",
            module="reporting",
            sprint=3,
            priority="medium",
            estimated_hours=35.0,
            assignee="Bob Wilson"
        ),
        MigrationTaskCreate(
            name="Settings Panel Migration",
            description="Migrate user and system settings panels to React",
            module="settings",
            sprint=4,
            priority="low",
            estimated_hours=20.0,
            assignee="Alice Johnson"
        ),
        MigrationTaskCreate(
            name="Global Search Implementation",
            description="Implement React-based global search with autocomplete",
            module="search",
            sprint=2,
            priority="high",
            estimated_hours=30.0,
            assignee="John Smith"
        ),
    ]

    for task_data in tasks_data:
        create_migration_task(store, task_data)

    # Update some tasks to different statuses
    task_ids = list(store[_MIGRATION_TASKS].keys())
    if len(task_ids) >= 2:
        store[_MIGRATION_TASKS][task_ids[0]]["status"] = "completed"
        store[_MIGRATION_TASKS][task_ids[0]]["actual_hours"] = 38.0
        store[_MIGRATION_TASKS][task_ids[1]]["status"] = "in_progress"
        store[_MIGRATION_TASKS][task_ids[1]]["actual_hours"] = 25.0

    # Seed Deployments
    deployments_data = [
        DeploymentCreate(
            version="v1.0.0-alpha",
            environment="development",
            rollout_percentage=100,
            notes="Initial development deployment with dashboard components"
        ),
        DeploymentCreate(
            version="v1.0.0-beta.1",
            environment="staging",
            rollout_percentage=100,
            notes="First staging deployment for QA testing"
        ),
        DeploymentCreate(
            version="v1.0.0-rc.1",
            environment="production",
            rollout_percentage=5,
            notes="Canary deployment to 5% of production users"
        ),
    ]

    for deploy_data in deployments_data:
        create_deployment(store, deploy_data)

    # Update deployment statuses
    deploy_ids = list(store[_DEPLOYMENTS].keys())
    if len(deploy_ids) >= 3:
        store[_DEPLOYMENTS][deploy_ids[0]]["status"] = "completed"
        store[_DEPLOYMENTS][deploy_ids[0]]["deployed_at"] = datetime.utcnow()
        store[_DEPLOYMENTS][deploy_ids[1]]["status"] = "completed"
        store[_DEPLOYMENTS][deploy_ids[1]]["deployed_at"] = datetime.utcnow()
        store[_DEPLOYMENTS][deploy_ids[2]]["status"] = "in_progress"
        store[_DEPLOYMENTS][deploy_ids[2]]["deployed_at"] = datetime.utcnow()
        store[_DEPLOYMENTS][deploy_ids[2]]["error_rate"] = 0.15
        store[_DEPLOYMENTS][deploy_ids[2]]["api_latency_ms"] = 120

    # Seed Quality Metrics
    metrics_data = [
        QualityMetricCreate(
            metric_type="test_coverage",
            current_value=78.5,
            target_value=80.0,
            unit="%",
            notes="Coverage increased after adding unit tests for dashboard"
        ),
        QualityMetricCreate(
            metric_type="lighthouse_score",
            current_value=85,
            target_value=90,
            unit="points",
            notes="Performance score improved after lazy loading implementation"
        ),
        QualityMetricCreate(
            metric_type="bundle_size",
            current_value=245,
            target_value=300,
            unit="KB",
            notes="Bundle size within acceptable limits"
        ),
        QualityMetricCreate(
            metric_type="tti",
            current_value=2.1,
            target_value=3.0,
            unit="seconds",
            notes="Time to Interactive meeting target"
        ),
        QualityMetricCreate(
            metric_type="error_rate",
            current_value=0.15,
            target_value=1.0,
            unit="%",
            notes="Error rate well below threshold"
        ),
    ]

    for metric_data in metrics_data:
        create_quality_metric(store, metric_data)