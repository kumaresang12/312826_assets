import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    MigrationTaskCreate,
    MigrationTaskUpdate,
    TeamMemberCreate,
    TeamMemberUpdate,
    QualityMetricCreate,
)

_MIGRATION_TASKS = "migration_tasks"
_TEAM_MEMBERS = "team_members"
_QUALITY_METRICS = "quality_metrics"


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_MIGRATION_TASKS])
    return f"TASK-{count + 1:03d}"


def _compute_is_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _compute_is_target_met(metric_type: str, value: float, target_value: float) -> bool:
    if metric_type in ["test_coverage", "lighthouse_score"]:
        return value >= target_value
    else:
        return value <= target_value


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    if not assignee_id:
        return None
    member = store[_TEAM_MEMBERS].get(assignee_id)
    return member["name"] if member else None


def _count_assigned_tasks(store: dict[str, Any], member_id: str) -> int:
    return sum(
        1 for task in store[_MIGRATION_TASKS].values()
        if task.get("assignee_id") == member_id
    )


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "is_overdue": _compute_is_overdue(task),
        "assignee_name": _get_assignee_name(store, task.get("assignee_id")),
    }


def _enrich_member(store: dict[str, Any], member: dict) -> dict:
    return {
        **member,
        "assigned_task_count": _count_assigned_tasks(store, member["id"]),
    }


def _enrich_metric(metric: dict) -> dict:
    return {
        **metric,
        "is_target_met": _compute_is_target_met(
            metric["metric_type"],
            metric["value"],
            metric["target_value"]
        ),
    }


# Migration Task Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    if data.assignee_id and data.assignee_id not in store[_TEAM_MEMBERS]:
        return {"error": "Assignee not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_MIGRATION_TASKS].get(task_id)
    if task is None:
        return None
    return _enrich_task(store, task)


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    task = store[_MIGRATION_TASKS].get(task_id)
    if task is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assignee_id" in update_data and update_data["assignee_id"] is not None:
        if update_data["assignee_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "Assignee not found"}
    
    for field, value in update_data.items():
        task[field] = value
    
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    return True


def list_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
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
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("component_name", "")).lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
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


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    for member in store[_TEAM_MEMBERS].values():
        if member["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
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
    if member is None:
        return None
    return _enrich_member(store, member)


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    member = store[_TEAM_MEMBERS].get(member_id)
    if member is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        for other_id, other_member in store[_TEAM_MEMBERS].items():
            if other_id != member_id and other_member["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        member[field] = value
    
    member["updated_at"] = datetime.utcnow()
    return _enrich_member(store, member)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    for task in store[_MIGRATION_TASKS].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[_TEAM_MEMBERS][member_id]
    return True


def list_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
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
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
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


# Quality Metric Functions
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
    if metric is None:
        return None
    return _enrich_metric(metric)


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store[_QUALITY_METRICS]:
        return False
    del store[_QUALITY_METRICS][metric_id]
    return True


def list_quality_metrics(
    store: dict[str, Any],
    phase: Optional[str] = None,
    metric_type: Optional[str] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_QUALITY_METRICS].values())
    
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]
    
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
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


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    tasks = list(store[_MIGRATION_TASKS].values())
    members = list(store[_TEAM_MEMBERS].values())
    metrics = list(store[_QUALITY_METRICS].values())
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    in_progress_tasks = sum(1 for t in tasks if t.get("status") == "in_progress")
    blocked_tasks = sum(1 for t in tasks if t.get("status") == "blocked")
    overdue_tasks = sum(1 for t in tasks if _compute_is_overdue(t))
    
    completion_percentage = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0.0
    
    total_team_members = len(members)
    total_fte = sum(m.get("fte_allocation", 0) for m in members)
    
    tasks_by_phase = {
        "phase_1": sum(1 for t in tasks if t.get("phase") == "phase_1"),
        "phase_2": sum(1 for t in tasks if t.get("phase") == "phase_2"),
        "phase_3": sum(1 for t in tasks if t.get("phase") == "phase_3"),
        "phase_4": sum(1 for t in tasks if t.get("phase") == "phase_4"),
    }
    
    latest_metrics = {
        "test_coverage": None,
        "bundle_size": None,
        "load_time": None,
        "lighthouse_score": None,
    }
    
    for metric_type_key in latest_metrics.keys():
        type_metrics = [m for m in metrics if m.get("metric_type") == metric_type_key]
        if type_metrics:
            type_metrics.sort(key=lambda m: m.get("recorded_at", ""), reverse=True)
            latest_metrics[metric_type_key] = type_metrics[0]["value"]
    
    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "in_progress_tasks": in_progress_tasks,
        "blocked_tasks": blocked_tasks,
        "overdue_tasks": overdue_tasks,
        "completion_percentage": round(completion_percentage, 2),
        "total_team_members": total_team_members,
        "total_fte": round(total_fte, 2),
        "tasks_by_phase": tasks_by_phase,
        "latest_metrics": latest_metrics,
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[_TEAM_MEMBERS]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    member1_id = str(uuid.uuid4())
    member2_id = str(uuid.uuid4())
    member3_id = str(uuid.uuid4())
    member4_id = str(uuid.uuid4())
    
    store[_TEAM_MEMBERS][member1_id] = {
        "id": member1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "role": "architect",
        "fte_allocation": 1.0,
        "skills": "React, TypeScript, System Design, Angular",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "Michael Rodriguez",
        "email": "michael.rodriguez@company.com",
        "role": "frontend_engineer",
        "fte_allocation": 0.8,
        "skills": "React, Redux, CSS-in-JS, Jest",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Emily Watson",
        "email": "emily.watson@company.com",
        "role": "qa_engineer",
        "fte_allocation": 0.5,
        "skills": "Cypress, Playwright, API Testing",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member4_id] = {
        "id": member4_id,
        "name": "David Kim",
        "email": "david.kim@company.com",
        "role": "devops_engineer",
        "fte_allocation": 0.3,
        "skills": "CI/CD, Docker, AWS, Terraform",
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
        "name": "Migrate Navigation Component",
        "description": "Convert the main navigation bar from Angular to React with proper routing integration",
        "component_name": "NavigationBar",
        "phase": "phase_1",
        "priority": "critical",
        "status": "completed",
        "estimated_hours": 24.0,
        "actual_hours": 20.0,
        "due_date": today + timedelta(days=-5),
        "assignee_id": member1_id,
        "created_at": now + timedelta(days=-14),
        "updated_at": now + timedelta(days=-3),
    }
    
    store[_MIGRATION_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "name": "Migrate User Dashboard",
        "description": "Convert user dashboard component including charts and data tables",
        "component_name": "UserDashboard",
        "phase": "phase_2",
        "priority": "high",
        "status": "in_progress",
        "estimated_hours": 40.0,
        "actual_hours": 16.0,
        "due_date": today + timedelta(days=7),
        "assignee_id": member2_id,
        "created_at": now + timedelta(days=-10),
        "updated_at": now + timedelta(days=-1),
    }
    
    store[_MIGRATION_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "name": "Migrate Authentication Flow",
        "description": "Convert login, logout, and password reset components",
        "component_name": "AuthModule",
        "phase": "phase_1",
        "priority": "critical",
        "status": "testing",
        "estimated_hours": 32.0,
        "actual_hours": 28.0,
        "due_date": today + timedelta(days=2),
        "assignee_id": member1_id,
        "created_at": now + timedelta(days=-12),
        "updated_at": now,
    }
    
    store[_MIGRATION_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "name": "Migrate Settings Page",
        "description": "Convert user settings and preferences components",
        "component_name": "SettingsPage",
        "phase": "phase_3",
        "priority": "medium",
        "status": "not_started",
        "estimated_hours": 16.0,
        "actual_hours": None,
        "due_date": today + timedelta(days=21),
        "assignee_id": None,
        "created_at": now + timedelta(days=-5),
        "updated_at": now + timedelta(days=-5),
    }
    
    store[_MIGRATION_TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "name": "Migrate Notification System",
        "description": "Convert toast notifications and alert components",
        "component_name": "NotificationSystem",
        "phase": "phase_2",
        "priority": "low",
        "status": "blocked",
        "estimated_hours": 12.0,
        "actual_hours": 4.0,
        "due_date": today + timedelta(days=-2),
        "assignee_id": member2_id,
        "created_at": now + timedelta(days=-8),
        "updated_at": now + timedelta(days=-2),
    }
    
    metric1_id = str(uuid.uuid4())
    metric2_id = str(uuid.uuid4())
    metric3_id = str(uuid.uuid4())
    metric4_id = str(uuid.uuid4())
    
    store[_QUALITY_METRICS][metric1_id] = {
        "id": metric1_id,
        "phase": "phase_1",
        "metric_type": "test_coverage",
        "value": 78.5,
        "target_value": 80.0,
        "notes": "Need to add more unit tests for edge cases",
        "recorded_at": now + timedelta(days=-2),
        "created_at": now + timedelta(days=-2),
        "updated_at": now + timedelta(days=-2),
    }
    
    store[_QUALITY_METRICS][metric2_id] = {
        "id": metric2_id,
        "phase": "phase_1",
        "metric_type": "bundle_size",
        "value": 245.0,
        "target_value": 300.0,
        "notes": "Bundle size within target after tree shaking optimization",
        "recorded_at": now + timedelta(days=-1),
        "created_at": now + timedelta(days=-1),
        "updated_at": now + timedelta(days=-1),
    }
    
    store[_QUALITY_METRICS][metric3_id] = {
        "id": metric3_id,
        "phase": "phase_1",
        "metric_type": "load_time",
        "value": 2.3,
        "target_value": 3.0,
        "notes": "Initial load time improved with code splitting",
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_QUALITY_METRICS][metric4_id] = {
        "id": metric4_id,
        "phase": "phase_1",
        "metric_type": "lighthouse_score",
        "value": 92.0,
        "target_value": 90.0,
        "notes": "Performance score exceeds target",
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }