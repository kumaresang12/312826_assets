import uuid
from datetime import datetime, date
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    TaskCreate, TaskUpdate
)

MODULES_COLLECTION = "modules"
TEAM_MEMBERS_COLLECTION = "team_members"
TASKS_COLLECTION = "tasks"

_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _check_module_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for module_id, module in store[MODULES_COLLECTION].items():
        if module_id != exclude_id and module["name"].lower() == name_lower:
            return False
    return True


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for member_id, member in store[TEAM_MEMBERS_COLLECTION].items():
        if member_id != exclude_id and member["email"].lower() == email_lower:
            return False
    return True


def _compute_is_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date is None:
        return False
    if status == "done":
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _get_module_name(store: dict[str, Any], module_id: str) -> str:
    module = store[MODULES_COLLECTION].get(module_id)
    return module["name"] if module else ""


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    if not assignee_id:
        return None
    member = store[TEAM_MEMBERS_COLLECTION].get(assignee_id)
    return member["name"] if member else None


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    enriched["module_name"] = _get_module_name(store, task["module_id"])
    enriched["assignee_name"] = _get_assignee_name(store, task.get("assignee_id"))
    enriched["is_overdue"] = _compute_is_overdue(task)
    return enriched


# Module CRUD
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    if not _check_module_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    if record["status"] == "completed":
        record["progress"] = 100
    
    store[MODULES_COLLECTION][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[MODULES_COLLECTION].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[int] = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MODULES_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    reverse = (order == "desc")
    
    def get_sort_key(item: dict):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Union[dict, str]]:
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record["name"]:
        if not _check_module_name_unique(store, update_data["name"], module_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    if record.get("status") == "completed":
        record["progress"] = 100
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[MODULES_COLLECTION]:
        return False
    
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("module_id") == module_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[MODULES_COLLECTION][module_id]
    return True


# TeamMember CRUD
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
    
    if record.get("skills") is None:
        record["skills"] = []
    
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store[TEAM_MEMBERS_COLLECTION].get(member_id)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    availability: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if availability:
        items = [i for i in items if i.get("availability") == availability]
    
    reverse = (order == "desc")
    
    def get_sort_key(item: dict):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[Union[dict, str]]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        if not _check_email_unique(store, update_data["email"], member_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    for task in store[TASKS_COLLECTION].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Task CRUD
def create_task(store: dict[str, Any], data: TaskCreate) -> Union[dict, str]:
    if data.module_id not in store[MODULES_COLLECTION]:
        return "module_not_found"
    
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
        return "assignee_not_found"
    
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
    
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    module_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    reverse = (order == "desc")
    
    priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"blocked": 0, "in_progress": 1, "review": 2, "todo": 3, "done": 4}
    
    def get_sort_key(item: dict):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 999)
        if sort_by == "status":
            return status_order.get(val, 999)
        if val is None:
            return "" if isinstance(val, str) else datetime.min
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched_items = [_enrich_task(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Union[dict, str]]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "module_id" in update_data:
        if update_data["module_id"] not in store[MODULES_COLLECTION]:
            return "module_not_found"
    
    if "assignee_id" in update_data and update_data["assignee_id"] is not None:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return "assignee_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    modules = list(store[MODULES_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    in_progress_modules = sum(1 for m in modules if m.get("status") == "in_progress")
    blocked_modules = sum(1 for m in modules if m.get("status") == "blocked")
    
    if total_modules > 0:
        overall_progress = sum(m.get("progress", 0) for m in modules) // total_modules
    else:
        overall_progress = 0
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "done")
    overdue_tasks = sum(1 for t in tasks if _compute_is_overdue(t))
    
    team_members_count = len(members)
    available_members = sum(1 for m in members if m.get("availability") == "available")
    
    current_week = 12
    
    if current_week <= 8:
        current_phase = 1
    elif current_week <= 16:
        current_phase = 2
    elif current_week <= 22:
        current_phase = 3
    else:
        current_phase = 4
    
    coverage_values = [m.get("test_coverage") for m in modules if m.get("test_coverage") is not None]
    if coverage_values:
        average_test_coverage = sum(coverage_values) / len(coverage_values)
    else:
        average_test_coverage = 0.0
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "blocked_modules": blocked_modules,
        "overall_progress": overall_progress,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "team_members_count": team_members_count,
        "available_members": available_members,
        "current_week": current_week,
        "current_phase": current_phase,
        "average_test_coverage": round(average_test_coverage, 2)
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[MODULES_COLLECTION]:
        return
    
    global _task_counter
    _task_counter = 0
    
    # Create team members first
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="architect",
        availability="available",
        skills=["React", "TypeScript", "System Design"],
        allocation_percent=100
    ))
    
    member2 = create_team_member(store, TeamMemberCreate(
        name="Michael Rodriguez",
        email="michael.rodriguez@company.com",
        role="tech_lead",
        availability="busy",
        skills=["Angular", "React", "Node.js"],
        allocation_percent=80
    ))
    
    member3 = create_team_member(store, TeamMemberCreate(
        name="Emily Watson",
        email="emily.watson@company.com",
        role="frontend_engineer",
        availability="available",
        skills=["React", "CSS", "Testing"],
        allocation_percent=100
    ))
    
    member4 = create_team_member(store, TeamMemberCreate(
        name="David Park",
        email="david.park@company.com",
        role="qa_lead",
        availability="available",
        skills=["Jest", "Cypress", "Test Automation"],
        allocation_percent=100
    ))
    
    member5 = create_team_member(store, TeamMemberCreate(
        name="Lisa Thompson",
        email="lisa.thompson@company.com",
        role="consultant",
        availability="on_leave",
        skills=["React", "Performance Optimization"],
        allocation_percent=50
    ))
    
    # Create modules
    module1 = create_module(store, ModuleCreate(
        name="Authentication Module",
        description="User authentication and authorization components including login, logout, and session management",
        phase=1,
        priority=1,
        start_week=1,
        end_week=4,
        status="completed",
        progress=100,
        test_coverage=92.5,
        notes="Migration completed ahead of schedule"
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="Dashboard Components",
        description="Main dashboard widgets and data visualization components",
        phase=1,
        priority=2,
        start_week=3,
        end_week=8,
        status="in_progress",
        progress=65,
        test_coverage=78.0,
        notes="Chart library migration in progress"
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="User Management",
        description="User profile, settings, and admin management features",
        phase=2,
        priority=3,
        start_week=7,
        end_week=12,
        status="in_progress",
        progress=40,
        test_coverage=55.0
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="Report Generator",
        description="PDF and Excel report generation module",
        phase=2,
        priority=4,
        start_week=10,
        end_week=14,
        status="not_started",
        progress=0
    ))
    
    module5 = create_module(store, ModuleCreate(
        name="Notification System",
        description="Push notifications, email alerts, and in-app messaging",
        phase=3,
        priority=5,
        start_week=14,
        end_week=18,
        status="blocked",
        progress=10,
        notes="Blocked waiting for backend API updates"
    ))
    
    # Create tasks
    if module1:
        create_task(store, TaskCreate(
            title="Migrate login component to React",
            description="Convert Angular login form to React with validation",
            module_id=module1["id"],
            assignee_id=member3["id"] if member3 else None,
            status="done",
            priority="high",
            due_date=date(2024, 2, 15),
            estimated_hours=16.0
        ))
        
        create_task(store, TaskCreate(
            title="Implement OAuth integration",
            description="Add Google and Microsoft OAuth providers",
            module_id=module1["id"],
            assignee_id=member1["id"] if member1 else None,
            status="done",
            priority="high",
            due_date=date(2024, 2, 20),
            estimated_hours=24.0
        ))
    
    if module2:
        create_task(store, TaskCreate(
            title="Migrate chart components",
            description="Replace ng2-charts with Recharts library",
            module_id=module2["id"],
            assignee_id=member3["id"] if member3 else None,
            status="in_progress",
            priority="high",
            due_date=date(2024, 3, 10),
            estimated_hours=32.0
        ))
        
        create_task(store, TaskCreate(
            title="Dashboard layout refactoring",
            description="Convert grid layout from Angular Flex Layout to CSS Grid",
            module_id=module2["id"],
            assignee_id=member2["id"] if member2 else None,
            status="review",
            priority="medium",
            due_date=date(2024, 3, 5),
            estimated_hours=16.0
        ))
    
    if module3:
        create_task(store, TaskCreate(
            title="User profile page migration",
            description="Migrate user profile view and edit functionality",
            module_id=module3["id"],
            assignee_id=member3["id"] if member3 else None,
            status="in_progress",
            priority="medium",
            due_date=date(2024, 3, 25),
            estimated_hours=20.0
        ))
        
        create_task(store, TaskCreate(
            title="Admin user management",
            description="Migrate admin panel for user CRUD operations",
            module_id=module3["id"],
            status="todo",
            priority="medium",
            due_date=date(2024, 4, 5),
            estimated_hours=28.0
        ))
    
    if module5:
        create_task(store, TaskCreate(
            title="WebSocket connection setup",
            description="Set up WebSocket client for real-time notifications",
            module_id=module5["id"],
            assignee_id=member1["id"] if member1 else None,
            status="blocked",
            priority="critical",
            due_date=date(2024, 2, 28),
            estimated_hours=12.0
        ))