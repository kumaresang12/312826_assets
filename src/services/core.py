import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    MigrationTaskCreate, MigrationTaskUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    QualityMetricCreate
)
from src.database import get_store

_MIGRATION_TASKS = "migration_tasks"
_TEAM_MEMBERS = "team_members"
_QUALITY_METRICS = "quality_metrics"


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_MIGRATION_TASKS])
    return f"TASK-{count + 1:03d}"


def _compute_metric_status(metric_type: str, current_value: float) -> str:
    thresholds = {
        "test_coverage": {"passing": 80, "warning": 60},
        "lighthouse_score": {"passing": 90, "warning": 70},
        "bundle_size": {"passing": 500, "warning": 750, "inverse": True},
        "load_time": {"passing": 2, "warning": 3, "inverse": True},
        "error_rate": {"passing": 0.1, "warning": 0.5, "inverse": True},
        "uptime": {"passing": 99.9, "warning": 99},
    }
    
    config = thresholds.get(metric_type, {"passing": 80, "warning": 60})
    inverse = config.get("inverse", False)
    
    if inverse:
        if current_value <= config["passing"]:
            return "passing"
        elif current_value <= config["warning"]:
            return "warning"
        else:
            return "failing"
    else:
        if current_value >= config["passing"]:
            return "passing"
        elif current_value >= config["warning"]:
            return "warning"
        else:
            return "failing"


def _compute_is_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    if not assignee_id:
        return None
    member = store[_TEAM_MEMBERS].get(assignee_id)
    return member.get("name") if member else None


def _count_assigned_tasks(store: dict[str, Any], member_id: str) -> int:
    return sum(
        1 for task in store[_MIGRATION_TASKS].values()
        if task.get("assignee_id") == member_id
    )


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    enriched["is_overdue"] = _compute_is_overdue(task)
    enriched["assignee_name"] = _get_assignee_name(store, task.get("assignee_id"))
    return enriched


def _enrich_member(store: dict[str, Any], member: dict) -> dict:
    enriched = dict(member)
    enriched["assigned_tasks_count"] = _count_assigned_tasks(store, member["id"])
    return enriched


def _enrich_metric(metric: dict) -> dict:
    enriched = dict(metric)
    enriched["status"] = _compute_metric_status(metric["metric_type"], metric["current_value"])
    return enriched


# Migration Task CRUD
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_MIGRATION_TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_migration_tasks(
    store: dict[str, Any],
    search: str = None,
    phase: str = None,
    status: str = None,
    priority: str = None,
    assignee_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MIGRATION_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("component_name", "")).lower()
        ]
    
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    reverse = order == "desc"
    
    def sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return ""
        if isinstance(value, datetime):
            return value.isoformat()
        if isinstance(value, date):
            return value.isoformat()
        return str(value)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, task) for task in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field != "task_number":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    return True


# Team Member CRUD
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    return _enrich_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    member = store[_TEAM_MEMBERS].get(member_id)
    if not member:
        return None
    return _enrich_member(store, member)


def find_team_member_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for member in store[_TEAM_MEMBERS].values():
        if member.get("email") == email:
            return member
    return None


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEAM_MEMBERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    reverse = order == "desc"
    
    def sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return ""
        if isinstance(value, datetime):
            return value.isoformat()
        return str(value)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_member(store, member) for member in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    for task in store[_MIGRATION_TASKS].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[_TEAM_MEMBERS][member_id]
    return True


# Quality Metric CRUD
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_METRICS][record_id] = record
    return _enrich_metric(record)


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    metric = store[_QUALITY_METRICS].get(metric_id)
    if not metric:
        return None
    return _enrich_metric(metric)


def get_quality_metrics(
    store: dict[str, Any],
    metric_type: str = None,
    status: str = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_QUALITY_METRICS].values())
    
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    if status:
        items = [i for i in items if _compute_metric_status(i["metric_type"], i["current_value"]) == status]
    
    reverse = order == "desc"
    
    def sort_key(item):
        if sort_by == "status":
            return _compute_metric_status(item["metric_type"], item["current_value"])
        value = item.get(sort_by)
        if value is None:
            return ""
        if isinstance(value, datetime):
            return value.isoformat()
        return str(value)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_metric(metric) for metric in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_QUALITY_METRICS]:
        return False
    del store[_QUALITY_METRICS][metric_id]
    return True


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    tasks = list(store[_MIGRATION_TASKS].values())
    members = list(store[_TEAM_MEMBERS].values())
    metrics = list(store[_QUALITY_METRICS].values())
    
    total_tasks = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "completed")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_blocked = sum(1 for t in tasks if t.get("status") == "blocked")
    tasks_not_started = sum(1 for t in tasks if t.get("status") == "not_started")
    
    completion_percentage = (tasks_completed / total_tasks * 100) if total_tasks > 0 else 0.0
    
    tasks_by_phase = {}
    for task in tasks:
        phase = task.get("phase", "unknown")
        tasks_by_phase[phase] = tasks_by_phase.get(phase, 0) + 1
    
    overdue_tasks_count = sum(1 for t in tasks if _compute_is_overdue(t))
    
    quality_metrics_passing = sum(
        1 for m in metrics
        if _compute_metric_status(m["metric_type"], m["current_value"]) == "passing"
    )
    quality_metrics_failing = sum(
        1 for m in metrics
        if _compute_metric_status(m["metric_type"], m["current_value"]) == "failing"
    )
    
    return {
        "total_tasks": total_tasks,
        "tasks_completed": tasks_completed,
        "tasks_in_progress": tasks_in_progress,
        "tasks_blocked": tasks_blocked,
        "tasks_not_started": tasks_not_started,
        "completion_percentage": round(completion_percentage, 2),
        "tasks_by_phase": tasks_by_phase,
        "team_members_count": len(members),
        "overdue_tasks_count": overdue_tasks_count,
        "quality_metrics_passing": quality_metrics_passing,
        "quality_metrics_failing": quality_metrics_failing,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_TEAM_MEMBERS]:
        return
    
    today = date.today()
    
    member1_id = str(uuid.uuid4())
    member2_id = str(uuid.uuid4())
    member3_id = str(uuid.uuid4())
    member4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_TEAM_MEMBERS][member1_id] = {
        "id": member1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "role": "senior_developer",
        "allocation_percentage": 100,
        "start_week": 1,
        "end_week": 26,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "Marcus Johnson",
        "email": "marcus.johnson@company.com",
        "role": "mid_developer",
        "allocation_percentage": 80,
        "start_week": 2,
        "end_week": 20,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Emily Rodriguez",
        "email": "emily.rodriguez@company.com",
        "role": "junior_developer",
        "allocation_percentage": 100,
        "start_week": 3,
        "end_week": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member4_id] = {
        "id": member4_id,
        "name": "David Kim",
        "email": "david.kim@company.com",
        "role": "qa_lead",
        "allocation_percentage": 50,
        "start_week": 1,
        "end_week": 26,
        "created_at": now,
        "updated_at": now,
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[_MIGRATION_TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Setup React Project Structure",
        "description": "Initialize React project with TypeScript, configure build tools, and establish folder structure",
        "component_name": "ProjectSetup",
        "phase": "foundation",
        "status": "completed",
        "priority": "p0",
        "assignee_id": member1_id,
        "estimated_hours": 16.0,
        "actual_hours": 14.0,
        "due_date": today - timedelta(days=14),
        "blockers": None,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=14),
    }
    
    store[_MIGRATION_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Migrate Authentication Module",
        "description": "Convert Angular authentication service to React hooks and context",
        "component_name": "AuthModule",
        "phase": "critical_path",
        "status": "in_progress",
        "priority": "p0",
        "assignee_id": member1_id,
        "estimated_hours": 40.0,
        "actual_hours": 24.0,
        "due_date": today + timedelta(days=7),
        "blockers": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_MIGRATION_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Convert Dashboard Components",
        "description": "Migrate main dashboard Angular components to React functional components",
        "component_name": "Dashboard",
        "phase": "core_features",
        "status": "blocked",
        "priority": "p1",
        "assignee_id": member2_id,
        "estimated_hours": 32.0,
        "actual_hours": 8.0,
        "due_date": today - timedelta(days=3),
        "blockers": "Waiting for design system components to be finalized",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_MIGRATION_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Implement State Management",
        "description": "Setup Redux Toolkit and migrate Angular services to Redux slices",
        "component_name": "StateManagement",
        "phase": "foundation",
        "status": "completed",
        "priority": "p0",
        "assignee_id": member1_id,
        "estimated_hours": 24.0,
        "actual_hours": 28.0,
        "due_date": today - timedelta(days=10),
        "blockers": None,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=10),
    }
    
    store[_MIGRATION_TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Migrate User Settings Page",
        "description": "Convert user settings Angular component to React with form validation",
        "component_name": "UserSettings",
        "phase": "advanced_features",
        "status": "not_started",
        "priority": "p2",
        "assignee_id": member3_id,
        "estimated_hours": 20.0,
        "actual_hours": None,
        "due_date": today + timedelta(days=21),
        "blockers": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    metric1_id = str(uuid.uuid4())
    metric2_id = str(uuid.uuid4())
    metric3_id = str(uuid.uuid4())
    metric4_id = str(uuid.uuid4())
    metric5_id = str(uuid.uuid4())
    
    store[_QUALITY_METRICS][metric1_id] = {
        "id": metric1_id,
        "metric_type": "test_coverage",
        "current_value": 78.5,
        "target_value": 80.0,
        "unit": "%",
        "notes": "Coverage improving steadily, need more integration tests",
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_QUALITY_METRICS][metric2_id] = {
        "id": metric2_id,
        "metric_type": "lighthouse_score",
        "current_value": 92.0,
        "target_value": 90.0,
        "unit": "points",
        "notes": "Performance optimization complete",
        "recorded_at": now - timedelta(hours=6),
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=6),
    }
    
    store[_QUALITY_METRICS][metric3_id] = {
        "id": metric3_id,
        "metric_type": "bundle_size",
        "current_value": 420.0,
        "target_value": 500.0,
        "unit": "KB",
        "notes": "Bundle size within target after tree shaking",
        "recorded_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_QUALITY_METRICS][metric4_id] = {
        "id": metric4_id,
        "metric_type": "error_rate",
        "current_value": 0.8,
        "target_value": 0.5,
        "unit": "%",
        "notes": "Error rate slightly elevated, investigating root cause",
        "recorded_at": now - timedelta(hours=12),
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=12),
    }
    
    store[_QUALITY_METRICS][metric5_id] = {
        "id": metric5_id,
        "metric_type": "uptime",
        "current_value": 99.95,
        "target_value": 99.9,
        "unit": "%",
        "notes": "Excellent uptime maintained",
        "recorded_at": now - timedelta(hours=3),
        "created_at": now - timedelta(hours=3),
        "updated_at": now - timedelta(hours=3),
    }