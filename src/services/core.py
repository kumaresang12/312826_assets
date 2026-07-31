import uuid
from datetime import datetime, date
from typing import Any, Optional, Union
from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate
)
from src.database import get_store

_MODULES = "modules"
_TASKS = "tasks"
_TEAM_MEMBERS = "team_members"

_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _check_module_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for module_id, module in store[_MODULES].items():
        if module_id != exclude_id and module["name"].lower() == name_lower:
            return False
    return True


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for member_id, member in store[_TEAM_MEMBERS].items():
        if member_id != exclude_id and member["email"].lower() == email_lower:
            return False
    return True


def _get_assigned_tasks_count(store: dict[str, Any], member_id: str) -> int:
    count = 0
    for task in store[_TASKS].values():
        if task.get("assignee_id") == member_id and task.get("status") != "done":
            count += 1
    return count


def _is_task_overdue(task: dict) -> bool:
    if task.get("status") in ["done", "blocked"]:
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    module = store[_MODULES].get(task.get("module_id"))
    module_name = module["name"] if module else "Unknown"
    
    assignee_name = None
    if task.get("assignee_id"):
        member = store[_TEAM_MEMBERS].get(task["assignee_id"])
        if member:
            assignee_name = member["name"]
    
    return {
        **task,
        "module_name": module_name,
        "assignee_name": assignee_name,
        "is_overdue": _is_task_overdue(task)
    }


# Module functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    if not _check_module_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress": 0,
        "react_loc": None,
        "test_coverage_actual": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    phase: Optional[int] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_MODULES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Sort with priority ordering
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"P0": 0, "P1": 1, "P2": 2, "P3": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "P3"), 3), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Union[dict, str]]:
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and not _check_module_name_unique(store, update_data["name"], module_id):
        return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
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


def get_module_stats(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    total = len(modules)
    
    by_status = {
        "not_started": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "blocked": 0
    }
    by_priority = {"P0": 0, "P1": 0, "P2": 0, "P3": 0}
    
    total_progress = 0
    for module in modules:
        status = module.get("status", "not_started")
        priority = module.get("priority", "P3")
        by_status[status] = by_status.get(status, 0) + 1
        by_priority[priority] = by_priority.get(priority, 0) + 1
        total_progress += module.get("progress", 0)
    
    return {
        "total_modules": total,
        "completed_modules": by_status["completed"],
        "in_progress_modules": by_status["in_progress"],
        "blocked_modules": by_status["blocked"],
        "average_progress": round(total_progress / total, 2) if total > 0 else 0.0,
        "by_priority": by_priority,
        "by_status": by_status
    }


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    task_data = data.model_dump()
    due_date = task_data.get("due_date")
    
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **task_data,
        "status": "todo",
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if task is None:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[str] = None,
    task_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, task) for task in paginated]
    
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
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    if not _check_email_unique(store, data.email):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    return {**record, "assigned_tasks_count": 0}


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    member = store[_TEAM_MEMBERS].get(member_id)
    if member is None:
        return None
    return {
        **member,
        "assigned_tasks_count": _get_assigned_tasks_count(store, member_id)
    }


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEAM_MEMBERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [
        {**member, "assigned_tasks_count": _get_assigned_tasks_count(store, member["id"])}
        for member in paginated
    ]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[Union[dict, str]]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and not _check_email_unique(store, update_data["email"], member_id):
        return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return {
        **record,
        "assigned_tasks_count": _get_assigned_tasks_count(store, member_id)
    }


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    # Set assignee_id to NULL on related tasks
    for task in store[_TASKS].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    
    del store[_TEAM_MEMBERS][member_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    tasks = list(store[_TASKS].values())
    members = list(store[_TEAM_MEMBERS].values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    
    total_progress = sum(m.get("progress", 0) for m in modules)
    overall_progress = round(total_progress / total_modules, 2) if total_modules > 0 else 0.0
    
    total_tasks = len(tasks)
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_blocked = sum(1 for t in tasks if t.get("status") == "blocked")
    overdue_tasks = sum(1 for t in tasks if _is_task_overdue(t))
    
    total_story_points = sum(t.get("story_points", 0) for t in tasks)
    completed_story_points = sum(t.get("story_points", 0) for t in tasks if t.get("status") == "done")
    
    total_angular_loc = sum(m.get("angular_loc", 0) or 0 for m in modules)
    total_react_loc = sum(m.get("react_loc", 0) or 0 for m in modules)
    react_angular_ratio = round(total_react_loc / total_angular_loc, 2) if total_angular_loc > 0 else 0.0
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "overall_progress": overall_progress,
        "total_tasks": total_tasks,
        "tasks_done": tasks_done,
        "tasks_in_progress": tasks_in_progress,
        "tasks_blocked": tasks_blocked,
        "overdue_tasks": overdue_tasks,
        "total_story_points": total_story_points,
        "completed_story_points": completed_story_points,
        "team_size": len(members),
        "react_angular_ratio": react_angular_ratio
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    global _task_counter
    store = get_store()
    
    if store[_MODULES]:
        return
    
    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="architect",
        capacity_hours=40
    ))
    member2 = create_team_member(store, TeamMemberCreate(
        name="Marcus Johnson",
        email="marcus.johnson@company.com",
        role="senior_dev",
        capacity_hours=40
    ))
    member3 = create_team_member(store, TeamMemberCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@company.com",
        role="fullstack_dev",
        capacity_hours=32
    ))
    member4 = create_team_member(store, TeamMemberCreate(
        name="David Kim",
        email="david.kim@company.com",
        role="qa",
        capacity_hours=40
    ))
    member5 = create_team_member(store, TeamMemberCreate(
        name="Alex Thompson",
        email="alex.thompson@company.com",
        role="devops",
        capacity_hours=40
    ))
    
    # Create modules
    module1 = create_module(store, ModuleCreate(
        name="User Authentication",
        description="Login, registration, password reset, and session management",
        priority="P0",
        phase=1,
        estimated_weeks=4,
        angular_loc=5200,
        test_coverage_target=90.0
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="Dashboard Analytics",
        description="Main dashboard with charts, KPIs, and real-time metrics",
        priority="P1",
        phase=2,
        estimated_weeks=6,
        angular_loc=8500,
        test_coverage_target=85.0
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="User Management",
        description="CRUD operations for user accounts, roles, and permissions",
        priority="P0",
        phase=1,
        estimated_weeks=5,
        angular_loc=6800,
        test_coverage_target=90.0
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="Report Generator",
        description="PDF and Excel report generation with templates",
        priority="P2",
        phase=3,
        estimated_weeks=8,
        angular_loc=12000,
        test_coverage_target=80.0
    ))
    
    module5 = create_module(store, ModuleCreate(
        name="Settings Panel",
        description="Application configuration and user preferences",
        priority="P3",
        phase=4,
        estimated_weeks=3,
        angular_loc=2500,
        test_coverage_target=75.0
    ))
    
    # Update some modules to show progress
    update_module(store, module1["id"], ModuleUpdate(
        status="in_progress",
        progress=65,
        react_loc=3800,
        test_coverage_actual=72.0
    ))
    
    update_module(store, module3["id"], ModuleUpdate(
        status="testing",
        progress=85,
        react_loc=6200,
        test_coverage_actual=88.0
    ))
    
    # Create tasks
    create_task(store, TaskCreate(
        title="Migrate login component to React",
        description="Convert AngularJS login form to React with hooks and form validation",
        module_id=module1["id"],
        assignee_id=member2["id"],
        task_type="migration",
        story_points=5,
        due_date=date(2024, 2, 15)
    ))
    
    create_task(store, TaskCreate(
        title="Write unit tests for auth service",
        description="Create comprehensive unit tests for authentication service layer",
        module_id=module1["id"],
        assignee_id=member4["id"],
        task_type="testing",
        story_points=3,
        due_date=date(2024, 2, 20)
    ))
    
    create_task(store, TaskCreate(
        title="Implement JWT token refresh",
        description="Add automatic token refresh mechanism with retry logic",
        module_id=module1["id"],
        assignee_id=member2["id"],
        task_type="migration",
        story_points=8,
        due_date=date(2024, 2, 28)
    ))
    
    create_task(store, TaskCreate(
        title="Migrate chart components",
        description="Convert D3.js Angular charts to React with Recharts library",
        module_id=module2["id"],
        assignee_id=member3["id"],
        task_type="migration",
        story_points=13,
        due_date=date(2024, 3, 15)
    ))
    
    create_task(store, TaskCreate(
        title="Document user management API",
        description="Create API documentation for all user management endpoints",
        module_id=module3["id"],
        assignee_id=member1["id"],
        task_type="documentation",
        story_points=2,
        due_date=date(2024, 2, 10)
    ))
    
    create_task(store, TaskCreate(
        title="Fix role validation bug",
        description="Resolve issue where admin role validation fails on edge cases",
        module_id=module3["id"],
        assignee_id=member3["id"],
        task_type="bug_fix",
        story_points=3,
        due_date=date(2024, 2, 5)
    ))
    
    create_task(store, TaskCreate(
        title="Optimize bundle size",
        description="Reduce React bundle size through code splitting and lazy loading",
        module_id=module2["id"],
        assignee_id=member5["id"],
        task_type="optimization",
        story_points=5
    ))
    
    # Update some tasks to show different statuses
    tasks = list(store[_TASKS].values())
    if len(tasks) >= 5:
        update_task(store, tasks[0]["id"], TaskUpdate(status="in_progress"))
        update_task(store, tasks[1]["id"], TaskUpdate(status="review"))
        update_task(store, tasks[4]["id"], TaskUpdate(status="done"))
        update_task(store, tasks[5]["id"], TaskUpdate(status="blocked"))