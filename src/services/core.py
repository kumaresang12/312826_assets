"""Core business logic and CRUD operations for Migration Tracker."""
import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate,
)
from src.database import get_store

MODULES = "modules"
TASKS = "tasks"
TEAM_MEMBERS = "team_members"


# Task number counter
_task_counter: int = 0


def _next_task_number(store: dict[str, Any]) -> str:
    """Generate the next task number."""
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _get_task_count_for_module(store: dict[str, Any], module_id: str) -> int:
    """Count tasks for a specific module."""
    return sum(1 for t in store[TASKS].values() if t.get("module_id") == module_id)


def _get_assigned_task_count(store: dict[str, Any], member_id: str) -> int:
    """Count tasks assigned to a specific team member."""
    return sum(1 for t in store[TASKS].values() if t.get("assignee_id") == member_id)


def _is_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _get_module_name(store: dict[str, Any], module_id: str) -> str:
    """Get module name by ID."""
    module = store[MODULES].get(module_id)
    return module.get("name", "") if module else ""


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    """Get team member name by ID."""
    if not assignee_id:
        return None
    member = store[TEAM_MEMBERS].get(assignee_id)
    return member.get("name") if member else None


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email already exists (case-insensitive)."""
    email_lower = email.lower()
    for member_id, member in store[TEAM_MEMBERS].items():
        if exclude_id and member_id == exclude_id:
            continue
        if member.get("email", "").lower() == email_lower:
            return True
    return False


def _module_name_exists(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if module name already exists (case-insensitive)."""
    name_lower = name.lower()
    for module_id, module in store[MODULES].items():
        if exclude_id and module_id == exclude_id:
            continue
        if module.get("name", "").lower() == name_lower:
            return True
    return False


# Module CRUD
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new module."""
    if _module_name_exists(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": "pending",
        "risk_level": data.risk_level,
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "progress": 0,
        "estimated_hours": data.estimated_hours,
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES][record_id] = record
    return {**record, "task_count": 0}


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    record = store[MODULES].get(module_id)
    if not record:
        return None
    return {**record, "task_count": _get_task_count_for_module(store, module_id)}


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all modules with filtering, sorting, and pagination."""
    items = list(store[MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by risk_level
    if risk_level:
        items = [i for i in items if i.get("risk_level") == risk_level]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add task_count to each item
    result_items = [{**item, "task_count": _get_task_count_for_module(store, item["id"])} for item in paginated]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    """Update a module by ID."""
    record = store[MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if changing name
    if "name" in update_data and update_data["name"] != record.get("name"):
        if _module_name_exists(store, update_data["name"], exclude_id=module_id):
            return None
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set progress to 100 when status changes to completed
    if update_data.get("status") == "completed":
        record["progress"] = 100
    
    record["updated_at"] = datetime.utcnow()
    return {**record, "task_count": _get_task_count_for_module(store, module_id)}


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade delete related tasks."""
    if module_id not in store[MODULES]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [t_id for t_id, t in store[TASKS].items() if t.get("module_id") == module_id]
    for task_id in tasks_to_delete:
        del store[TASKS][task_id]
    
    del store[MODULES][module_id]
    return True


# Task CRUD
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    """Create a new task."""
    # Verify module exists
    if data.module_id not in store[MODULES]:
        return None
    
    # Verify assignee exists if provided
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS]:
        return {"error": "assignee_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        "title": data.title,
        "description": data.description,
        "module_id": data.module_id,
        "assignee_id": data.assignee_id,
        "status": "todo",
        "priority": data.priority or "medium",
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS][record_id] = record
    
    return {
        **record,
        "module_name": _get_module_name(store, data.module_id),
        "assignee_name": _get_assignee_name(store, data.assignee_id),
        "is_overdue": _is_overdue(record),
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a task by ID."""
    record = store[TASKS].get(task_id)
    if not record:
        return None
    return {
        **record,
        "module_name": _get_module_name(store, record.get("module_id")),
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
        "is_overdue": _is_overdue(record),
    }


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all tasks with filtering, sorting, and pagination."""
    items = list(store[TASKS].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    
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
    
    # Add computed fields
    result_items = [
        {
            **item,
            "module_name": _get_module_name(store, item.get("module_id")),
            "assignee_name": _get_assignee_name(store, item.get("assignee_id")),
            "is_overdue": _is_overdue(item),
        }
        for item in paginated
    ]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    """Update a task by ID."""
    record = store[TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify assignee exists if provided
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS]:
            return {"error": "assignee_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "module_name": _get_module_name(store, record.get("module_id")),
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
        "is_overdue": _is_overdue(record),
    }


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task by ID."""
    if task_id not in store[TASKS]:
        return False
    del store[TASKS][task_id]
    return True


# Team Member CRUD
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    """Create a new team member."""
    if _email_exists(store, data.email):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "avatar_url": data.avatar_url,
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS][record_id] = record
    return {**record, "assigned_task_count": 0}


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a team member by ID."""
    record = store[TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    return {**record, "assigned_task_count": _get_assigned_task_count(store, member_id)}


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all team members with filtering, sorting, and pagination."""
    items = list(store[TEAM_MEMBERS].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add assigned_task_count
    result_items = [
        {**item, "assigned_task_count": _get_assigned_task_count(store, item["id"])}
        for item in paginated
    ]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member by ID."""
    record = store[TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing email
    if "email" in update_data and update_data["email"] != record.get("email"):
        if _email_exists(store, update_data["email"], exclude_id=member_id):
            return {"error": "email_exists"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return {**record, "assigned_task_count": _get_assigned_task_count(store, member_id)}


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member and set assignee_id to None on related tasks."""
    if member_id not in store[TEAM_MEMBERS]:
        return False
    
    # Set assignee_id to None on related tasks
    for task in store[TASKS].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    
    del store[TEAM_MEMBERS][member_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    modules = list(store[MODULES].values())
    tasks = list(store[TASKS].values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    in_progress_modules = sum(1 for m in modules if m.get("status") == "in_progress")
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "done")
    overdue_tasks = sum(1 for t in tasks if _is_overdue(t))
    
    # Average test coverage
    coverages = [m.get("test_coverage") for m in modules if m.get("test_coverage") is not None]
    average_test_coverage = sum(coverages) / len(coverages) if coverages else 0.0
    
    # Overall progress (weighted average of module progress)
    if total_modules > 0:
        overall_progress = sum(m.get("progress", 0) for m in modules) // total_modules
    else:
        overall_progress = 0
    
    # Modules by status
    status_counts = {}
    for m in modules:
        status = m.get("status", "pending")
        status_counts[status] = status_counts.get(status, 0) + 1
    modules_by_status = [{"status": s, "count": c} for s, c in status_counts.items()]
    
    # Tasks by priority
    priority_counts = {}
    for t in tasks:
        priority = t.get("priority", "medium")
        priority_counts[priority] = priority_counts.get(priority, 0) + 1
    tasks_by_priority = [{"priority": p, "count": c} for p, c in priority_counts.items()]
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "average_test_coverage": round(average_test_coverage, 2),
        "overall_progress": overall_progress,
        "modules_by_status": modules_by_status,
        "tasks_by_priority": tasks_by_priority,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    global _task_counter
    store = get_store()
    
    if store[MODULES]:
        return  # Already seeded
    
    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="lead",
        avatar_url=None,
    ))
    
    member2 = create_team_member(store, TeamMemberCreate(
        name="Michael Rodriguez",
        email="michael.r@company.com",
        role="developer",
        avatar_url=None,
    ))
    
    member3 = create_team_member(store, TeamMemberCreate(
        name="Emily Watson",
        email="emily.w@company.com",
        role="reviewer",
        avatar_url=None,
    ))
    
    member4 = create_team_member(store, TeamMemberCreate(
        name="David Kim",
        email="david.kim@company.com",
        role="sme",
        avatar_url=None,
    ))
    
    # Create modules
    module1 = create_module(store, ModuleCreate(
        name="User Authentication",
        description="User login, registration, and session management module",
        risk_level="high",
        angular_path="src/app/auth",
        react_path="src/features/auth",
        estimated_hours=120,
    ))
    
    module2 = create_module(store, ModuleCreate(
        name="Dashboard",
        description="Main dashboard with analytics and reporting components",
        risk_level="medium",
        angular_path="src/app/dashboard",
        react_path="src/features/dashboard",
        estimated_hours=80,
    ))
    
    module3 = create_module(store, ModuleCreate(
        name="Settings Panel",
        description="User preferences and application settings",
        risk_level="low",
        angular_path="src/app/settings",
        react_path="src/features/settings",
        estimated_hours=40,
    ))
    
    module4 = create_module(store, ModuleCreate(
        name="Data Grid",
        description="Complex data table with sorting, filtering, and pagination",
        risk_level="high",
        angular_path="src/app/shared/data-grid",
        react_path="src/components/DataGrid",
        estimated_hours=160,
    ))
    
    # Update some modules with progress
    update_module(store, module1["id"], ModuleUpdate(
        status="in_progress",
        progress=45,
        test_coverage=62.5,
    ))
    
    update_module(store, module2["id"], ModuleUpdate(
        status="testing",
        progress=85,
        test_coverage=78.0,
    ))
    
    update_module(store, module3["id"], ModuleUpdate(
        status="completed",
        progress=100,
        test_coverage=95.0,
    ))
    
    # Create tasks
    from datetime import timedelta
    today = date.today()
    
    create_task(store, TaskCreate(
        title="Migrate login component to React hooks",
        description="Convert Angular login component to functional React component with hooks",
        module_id=module1["id"],
        assignee_id=member2["id"],
        priority="high",
        due_date=today + timedelta(days=7),
    ))
    
    create_task(store, TaskCreate(
        title="Implement JWT token refresh",
        description="Add automatic JWT token refresh logic with React context",
        module_id=module1["id"],
        assignee_id=member1["id"],
        priority="critical",
        due_date=today + timedelta(days=3),
    ))
    
    create_task(store, TaskCreate(
        title="Convert dashboard charts to Recharts",
        description="Replace Angular charts with Recharts library in React",
        module_id=module2["id"],
        assignee_id=member2["id"],
        priority="medium",
        due_date=today + timedelta(days=14),
    ))
    
    create_task(store, TaskCreate(
        title="Review authentication test coverage",
        description="Review and improve test coverage for auth module",
        module_id=module1["id"],
        assignee_id=member3["id"],
        priority="medium",
        due_date=today - timedelta(days=2),  # Overdue
    ))
    
    create_task(store, TaskCreate(
        title="Create data grid component architecture",
        description="Design the component architecture for the new React data grid",
        module_id=module4["id"],
        assignee_id=member4["id"],
        priority="high",
        due_date=today + timedelta(days=5),
    ))
    
    # Update some tasks
    task_ids = list(store[TASKS].keys())
    if len(task_ids) >= 4:
        update_task(store, task_ids[0], TaskUpdate(status="in_progress"))
        update_task(store, task_ids[1], TaskUpdate(status="review"))