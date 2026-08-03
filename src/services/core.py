import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    IssueCreate, IssueUpdate
)

_TASKS = "tasks"
_TEAM_MEMBERS = "team_members"
_ISSUES = "issues"


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_TASKS])
    return f"TASK-{count + 1:03d}"


def _next_issue_number(store: dict[str, Any]) -> str:
    count = len(store[_ISSUES])
    return f"ISS-{count + 1:03d}"


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    if not assignee_id:
        return None
    member = store[_TEAM_MEMBERS].get(assignee_id)
    return member["name"] if member else None


def _get_task_title(store: dict[str, Any], task_id: Optional[str]) -> Optional[str]:
    if not task_id:
        return None
    task = store[_TASKS].get(task_id)
    return task["title"] if task else None


def _is_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < date.today()


def _get_assigned_tasks_count(store: dict[str, Any], member_id: str) -> int:
    return sum(1 for t in store[_TASKS].values() if t.get("assignee_id") == member_id)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    enriched["assignee_name"] = _get_assignee_name(store, task.get("assignee_id"))
    enriched["is_overdue"] = _is_overdue(task)
    return enriched


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    enriched = dict(member)
    enriched["assigned_tasks_count"] = _get_assigned_tasks_count(store, member["id"])
    return enriched


def _enrich_issue(store: dict[str, Any], issue: dict) -> dict:
    enriched = dict(issue)
    enriched["task_title"] = _get_task_title(store, issue.get("task_id"))
    return enriched


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "not_started"
    store[_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    phase: Optional[str] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("title", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    for issue in store[_ISSUES].values():
        if issue.get("task_id") == task_id:
            issue["task_id"] = None
    return True


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("is_active") is None:
        record["is_active"] = True
    store[_TEAM_MEMBERS][record_id] = record
    return _enrich_team_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    member = store[_TEAM_MEMBERS].get(member_id)
    if not member:
        return None
    return _enrich_team_member(store, member)


def get_team_member_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for member in store[_TEAM_MEMBERS].values():
        if member.get("email") == email:
            return member
    return None


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEAM_MEMBERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_team_member(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    del store[_TEAM_MEMBERS][member_id]
    for task in store[_TASKS].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    return True


# Issue Functions
def create_issue(store: dict[str, Any], data: IssueCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "open"
    store[_ISSUES][record_id] = record
    return _enrich_issue(store, record)


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    issue = store[_ISSUES].get(issue_id)
    if not issue:
        return None
    return _enrich_issue(store, issue)


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    task_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_ISSUES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("title", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if task_id:
        items = [i for i in items if i.get("task_id") == task_id]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_issue(store, issue) for issue in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[dict]:
    record = store[_ISSUES].get(issue_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_issue(store, record)


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store[_ISSUES]:
        return False
    del store[_ISSUES][issue_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[_TASKS].values())
    issues = list(store[_ISSUES].values())
    members = list(store[_TEAM_MEMBERS].values())
    
    total_tasks = len(tasks)
    
    tasks_by_status = {
        "not_started": 0,
        "in_progress": 0,
        "blocked": 0,
        "completed": 0
    }
    for task in tasks:
        status = task.get("status", "not_started")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    tasks_by_phase = {
        "core_migration": 0,
        "feature_completion": 0,
        "cutover": 0,
        "stabilization": 0
    }
    for task in tasks:
        phase = task.get("phase")
        if phase in tasks_by_phase:
            tasks_by_phase[phase] += 1
    
    open_issues_count = sum(1 for i in issues if i.get("status") in ("open", "investigating"))
    
    critical_issues_count = sum(1 for i in issues 
                                 if i.get("severity") == "critical" and i.get("status") != "closed")
    
    overdue_tasks_count = sum(1 for t in tasks if _is_overdue(t))
    
    completed_count = tasks_by_status["completed"]
    completion_percentage = (completed_count / total_tasks * 100) if total_tasks > 0 else 0.0
    
    active_team_members = sum(1 for m in members if m.get("is_active", True))
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_phase": tasks_by_phase,
        "open_issues_count": open_issues_count,
        "critical_issues_count": critical_issues_count,
        "overdue_tasks_count": overdue_tasks_count,
        "completion_percentage": round(completion_percentage, 2),
        "active_team_members": active_team_members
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
        "role": "react_champion",
        "skills": "React, TypeScript, Redux, Testing Library",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[_TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "Marcus Rodriguez",
        "email": "marcus.rodriguez@company.com",
        "role": "senior_dev",
        "skills": "Angular, React, Node.js, PostgreSQL",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[_TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Emily Thompson",
        "email": "emily.thompson@company.com",
        "role": "mid_dev",
        "skills": "React, CSS, HTML, JavaScript",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store[_TEAM_MEMBERS][member4_id] = {
        "id": member4_id,
        "name": "Jake Wilson",
        "email": "jake.wilson@company.com",
        "role": "learner",
        "skills": "JavaScript, HTML, CSS",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[_TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Set up React project structure",
        "description": "Initialize React app with TypeScript, configure build tools, and set up folder structure",
        "phase": "core_migration",
        "priority": "P0",
        "status": "completed",
        "assignee_id": member1_id,
        "due_date": today - timedelta(days=7),
        "estimated_hours": 16.0,
        "actual_hours": 14.5,
        "component_name": "project-setup",
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=5)
    }
    
    store[_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Migrate user authentication module",
        "description": "Convert Angular auth service and guards to React context and hooks",
        "phase": "core_migration",
        "priority": "P0",
        "status": "in_progress",
        "assignee_id": member2_id,
        "due_date": today + timedelta(days=3),
        "estimated_hours": 24.0,
        "actual_hours": 12.0,
        "component_name": "auth-module",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1)
    }
    
    store[_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Convert dashboard components",
        "description": "Migrate main dashboard UI components from Angular to React",
        "phase": "feature_completion",
        "priority": "P1",
        "status": "not_started",
        "assignee_id": member3_id,
        "due_date": today + timedelta(days=14),
        "estimated_hours": 40.0,
        "actual_hours": None,
        "component_name": "dashboard",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }
    
    store[_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Migrate API service layer",
        "description": "Convert Angular HTTP interceptors and services to React Query",
        "phase": "core_migration",
        "priority": "P1",
        "status": "blocked",
        "assignee_id": member2_id,
        "due_date": today - timedelta(days=2),
        "estimated_hours": 20.0,
        "actual_hours": 8.0,
        "component_name": "api-services",
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=1)
    }
    
    store[_TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Update unit tests for migrated components",
        "description": "Write Jest and Testing Library tests for all migrated React components",
        "phase": "stabilization",
        "priority": "P2",
        "status": "not_started",
        "assignee_id": member4_id,
        "due_date": today + timedelta(days=21),
        "estimated_hours": 32.0,
        "actual_hours": None,
        "component_name": "testing",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }
    
    issue1_id = str(uuid.uuid4())
    issue2_id = str(uuid.uuid4())
    issue3_id = str(uuid.uuid4())
    
    store[_ISSUES][issue1_id] = {
        "id": issue1_id,
        "issue_number": "ISS-001",
        "title": "API endpoint incompatibility with React Query",
        "description": "Some legacy API endpoints return data in a format incompatible with React Query caching",
        "severity": "high",
        "status": "investigating",
        "task_id": task4_id,
        "resolution_notes": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1)
    }
    
    store[_ISSUES][issue2_id] = {
        "id": issue2_id,
        "issue_number": "ISS-002",
        "title": "TypeScript type definitions missing for shared models",
        "description": "Need to create TypeScript interfaces for all domain models used across components",
        "severity": "medium",
        "status": "open",
        "task_id": task2_id,
        "resolution_notes": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4)
    }
    
    store[_ISSUES][issue3_id] = {
        "id": issue3_id,
        "issue_number": "ISS-003",
        "title": "Critical: Production build failing on CI/CD",
        "description": "The production build is failing due to memory issues in the CI/CD pipeline",
        "severity": "critical",
        "status": "open",
        "task_id": task1_id,
        "resolution_notes": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1)
    }