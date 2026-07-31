"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate,
)
from src.database import get_store

_MODULES = "modules"
_TASKS = "tasks"
_TEAM_MEMBERS = "team_members"

# Task number counter
_task_counter = {"count": 0}


def _next_task_number(store: dict[str, Any]) -> str:
    """Generate the next task number."""
    count = len(store[_TASKS]) + 1
    return f"TASK-{count:03d}"


def _is_module_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if module name is unique (case-insensitive)."""
    name_lower = name.lower()
    for mod_id, mod in store[_MODULES].items():
        if mod_id != exclude_id and mod.get("name", "").lower() == name_lower:
            return False
    return True


def _is_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is unique (case-insensitive)."""
    email_lower = email.lower()
    for member_id, member in store[_TEAM_MEMBERS].items():
        if member_id != exclude_id and member.get("email", "").lower() == email_lower:
            return False
    return True


def _get_module_name(store: dict[str, Any], module_id: str) -> str:
    """Get module name by ID."""
    module = store[_MODULES].get(module_id)
    return module.get("name", "") if module else ""


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    """Get assignee name by ID."""
    if not assignee_id:
        return None
    member = store[_TEAM_MEMBERS].get(assignee_id)
    return member.get("name") if member else None


def _is_task_overdue(task: dict) -> bool:
    """Check if task is overdue."""
    due_date = task.get("due_date")
    status = task.get("status")
    if not due_date or status == "completed":
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Enrich task with module_name, assignee_name, and is_overdue."""
    enriched = task.copy()
    enriched["module_name"] = _get_module_name(store, task.get("module_id", ""))
    enriched["assignee_name"] = _get_assignee_name(store, task.get("assignee_id"))
    enriched["is_overdue"] = _is_task_overdue(task)
    return enriched


def _get_task_counts(store: dict[str, Any], member_id: str) -> tuple[int, int]:
    """Get tasks_assigned and tasks_completed counts for a team member."""
    tasks_assigned = 0
    tasks_completed = 0
    for task in store[_TASKS].values():
        if task.get("assignee_id") == member_id:
            tasks_assigned += 1
            if task.get("status") == "completed":
                tasks_completed += 1
    return tasks_assigned, tasks_completed


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    """Enrich team member with task counts."""
    enriched = member.copy()
    tasks_assigned, tasks_completed = _get_task_counts(store, member.get("id", ""))
    enriched["tasks_assigned"] = tasks_assigned
    enriched["tasks_completed"] = tasks_completed
    return enriched


# Module functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new migration module."""
    if not _is_module_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "epic": data.epic,
        "description": data.description,
        "status": "not_started",
        "progress_percent": 0,
        "target_date": data.target_date,
        "rollout_percentage": data.rollout_percentage,
        "lighthouse_score": None,
        "code_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a single module by ID."""
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    epic: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List modules with filtering, sorting, and pagination."""
    items = list(store[_MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by epic
    if epic:
        items = [i for i in items if i.get("epic") == epic]
    
    # Sort
    reverse = order == "desc"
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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Union[dict, str, None]:
    """Update a module."""
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data and not _is_module_name_unique(store, update_data["name"], module_id):
        return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade delete related tasks."""
    if module_id not in store[_MODULES]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [
        task_id for task_id, task in store[_TASKS].items()
        if task.get("module_id") == module_id
    ]
    for task_id in tasks_to_delete:
        del store[_TASKS][task_id]
    
    del store[_MODULES][module_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Union[dict, str]:
    """Create a new task."""
    # Validate module exists
    if data.module_id not in store[_MODULES]:
        return "module_not_found"
    
    # Validate assignee exists if provided
    if data.assignee_id and data.assignee_id not in store[_TEAM_MEMBERS]:
        return "assignee_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        "title": data.title,
        "description": data.description,
        "module_id": data.module_id,
        "assignee_id": data.assignee_id,
        "status": "todo",
        "priority": data.priority,
        "story_points": data.story_points,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single task by ID."""
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List tasks with filtering, sorting, and pagination."""
    items = list(store[_TASKS].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Enrich items
    items = [_enrich_task(store, i) for i in items]
    
    # Sort
    reverse = order == "desc"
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


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Union[dict, str, None]:
    """Update a task."""
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate module exists if being updated
    if "module_id" in update_data and update_data["module_id"] not in store[_MODULES]:
        return "module_not_found"
    
    # Validate assignee exists if being updated
    if "assignee_id" in update_data and update_data["assignee_id"] and update_data["assignee_id"] not in store[_TEAM_MEMBERS]:
        return "assignee_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    """Create a new team member."""
    if not _is_email_unique(store, data.email):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "team": data.team,
        "skills": data.skills,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    return _enrich_team_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a single team member by ID."""
    member = store[_TEAM_MEMBERS].get(member_id)
    if not member:
        return None
    return _enrich_team_member(store, member)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    team: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List team members with filtering, sorting, and pagination."""
    items = list(store[_TEAM_MEMBERS].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by team
    if team:
        items = [i for i in items if i.get("team") == team]
    
    # Enrich items
    items = [_enrich_team_member(store, i) for i in items]
    
    # Sort
    reverse = order == "desc"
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


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Union[dict, str, None]:
    """Update a team member."""
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data and not _is_email_unique(store, update_data["email"], member_id):
        return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member and set assignee_id to NULL on related tasks."""
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    # Set assignee_id to NULL on related tasks
    for task in store[_TASKS].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    
    del store[_TEAM_MEMBERS][member_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    modules = list(store[_MODULES].values())
    tasks = list(store[_TASKS].values())
    team_members = list(store[_TEAM_MEMBERS].values())
    
    total_modules = len(modules)
    modules_deployed = sum(1 for m in modules if m.get("status") == "deployed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    
    # Overall progress percent (average of all modules)
    if total_modules > 0:
        overall_progress_percent = sum(m.get("progress_percent", 0) for m in modules) // total_modules
    else:
        overall_progress_percent = 0
    
    total_tasks = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "completed")
    tasks_blocked = sum(1 for t in tasks if t.get("status") == "blocked")
    
    # Overdue tasks
    overdue_tasks = sum(1 for t in tasks if _is_task_overdue(t))
    
    # Average lighthouse score
    lighthouse_scores = [m.get("lighthouse_score") for m in modules if m.get("lighthouse_score") is not None]
    average_lighthouse_score = sum(lighthouse_scores) / len(lighthouse_scores) if lighthouse_scores else None
    
    # Average code coverage
    code_coverages = [m.get("code_coverage") for m in modules if m.get("code_coverage") is not None]
    average_code_coverage = sum(code_coverages) / len(code_coverages) if code_coverages else None
    
    # Team velocity (sum of story points for tasks completed in last 2 weeks)
    two_weeks_ago = datetime.utcnow() - timedelta(days=14)
    team_velocity = 0
    for t in tasks:
        if t.get("status") == "completed" and t.get("story_points"):
            updated_at = t.get("updated_at")
            if isinstance(updated_at, datetime) and updated_at >= two_weeks_ago:
                team_velocity += t.get("story_points", 0)
    
    # Team counts
    migration_team_count = sum(1 for m in team_members if m.get("team") == "migration" and m.get("is_active", True))
    bau_team_count = sum(1 for m in team_members if m.get("team") == "bau" and m.get("is_active", True))
    
    return {
        "total_modules": total_modules,
        "modules_deployed": modules_deployed,
        "modules_in_progress": modules_in_progress,
        "overall_progress_percent": overall_progress_percent,
        "total_tasks": total_tasks,
        "tasks_completed": tasks_completed,
        "tasks_blocked": tasks_blocked,
        "overdue_tasks": overdue_tasks,
        "average_lighthouse_score": average_lighthouse_score,
        "average_code_coverage": average_code_coverage,
        "team_velocity": team_velocity,
        "migration_team_count": migration_team_count,
        "bau_team_count": bau_team_count,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_MODULES]:
        return  # Already seeded
    
    # Create team members first
    member1_id = str(uuid.uuid4())
    member2_id = str(uuid.uuid4())
    member3_id = str(uuid.uuid4())
    member4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_TEAM_MEMBERS][member1_id] = {
        "id": member1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "role": "tech_lead",
        "team": "migration",
        "skills": "React, TypeScript, Angular, Architecture",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "James Rodriguez",
        "email": "james.rodriguez@company.com",
        "role": "developer",
        "team": "migration",
        "skills": "React, JavaScript, CSS, Testing",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Emily Watson",
        "email": "emily.watson@company.com",
        "role": "qa_engineer",
        "team": "migration",
        "skills": "Test Automation, Cypress, Performance Testing",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member4_id] = {
        "id": member4_id,
        "name": "Michael Park",
        "email": "michael.park@company.com",
        "role": "developer",
        "team": "bau",
        "skills": "Angular, TypeScript, Node.js",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create modules
    module1_id = str(uuid.uuid4())
    module2_id = str(uuid.uuid4())
    module3_id = str(uuid.uuid4())
    module4_id = str(uuid.uuid4())
    
    store[_MODULES][module1_id] = {
        "id": module1_id,
        "name": "User Authentication",
        "epic": "M1",
        "description": "Migration of login, registration, and password reset flows from Angular to React",
        "status": "deployed",
        "progress_percent": 100,
        "target_date": date.today() - timedelta(days=30),
        "rollout_percentage": 100,
        "lighthouse_score": 92,
        "code_coverage": 87.5,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_MODULES][module2_id] = {
        "id": module2_id,
        "name": "Dashboard Components",
        "epic": "M1",
        "description": "Migration of main dashboard widgets, charts, and analytics components",
        "status": "in_progress",
        "progress_percent": 65,
        "target_date": date.today() + timedelta(days=14),
        "rollout_percentage": 25,
        "lighthouse_score": 78,
        "code_coverage": 72.3,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_MODULES][module3_id] = {
        "id": module3_id,
        "name": "User Profile Management",
        "epic": "M2",
        "description": "Migration of user profile, settings, and preferences pages",
        "status": "testing",
        "progress_percent": 85,
        "target_date": date.today() + timedelta(days=7),
        "rollout_percentage": 10,
        "lighthouse_score": 85,
        "code_coverage": 81.0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_MODULES][module4_id] = {
        "id": module4_id,
        "name": "Reporting Module",
        "epic": "M3",
        "description": "Migration of report generation, export, and scheduling features",
        "status": "not_started",
        "progress_percent": 0,
        "target_date": date.today() + timedelta(days=60),
        "rollout_percentage": 0,
        "lighthouse_score": None,
        "code_coverage": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[_TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Implement React chart components",
        "description": "Create reusable chart components using Chart.js with React wrapper",
        "module_id": module2_id,
        "assignee_id": member2_id,
        "status": "in_progress",
        "priority": "high",
        "story_points": 8,
        "due_date": date.today() + timedelta(days=3),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Write unit tests for profile components",
        "description": "Add comprehensive unit tests for all profile management React components",
        "module_id": module3_id,
        "assignee_id": member3_id,
        "status": "in_review",
        "priority": "medium",
        "story_points": 5,
        "due_date": date.today() + timedelta(days=2),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Fix dashboard widget alignment",
        "description": "Resolve CSS grid alignment issues in the analytics widgets",
        "module_id": module2_id,
        "assignee_id": member2_id,
        "status": "blocked",
        "priority": "high",
        "story_points": 3,
        "due_date": date.today() - timedelta(days=2),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    
    store[_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Design reporting module architecture",
        "description": "Create technical design document for the reporting module React migration",
        "module_id": module4_id,
        "assignee_id": member1_id,
        "status": "todo",
        "priority": "medium",
        "story_points": 5,
        "due_date": date.today() + timedelta(days=14),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    store[_TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Performance optimization for profile page",
        "description": "Optimize React rendering and reduce bundle size for profile components",
        "module_id": module3_id,
        "assignee_id": member1_id,
        "status": "completed",
        "priority": "critical",
        "story_points": 8,
        "due_date": date.today() - timedelta(days=5),
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=7),
    }