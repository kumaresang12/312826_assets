"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate,
    ModuleUpdate,
    TeamMemberCreate,
    TeamMemberUpdate,
    TaskCreate,
    TaskUpdate,
)
from src.database import get_store

MODULES_COLLECTION = "modules"
TEAM_MEMBERS_COLLECTION = "team_members"
TASKS_COLLECTION = "tasks"


# Helper function to generate task numbers
def _next_task_number(store: dict[str, Any]) -> str:
    """Generate the next sequential task number."""
    count = len(store[TASKS_COLLECTION])
    return f"TASK-{count + 1:03d}"


def _get_task_count_for_module(store: dict[str, Any], module_id: str) -> int:
    """Count tasks associated with a module."""
    return sum(
        1 for task in store[TASKS_COLLECTION].values()
        if task.get("module_id") == module_id
    )


def _get_assigned_task_count(store: dict[str, Any], member_id: str) -> int:
    """Count tasks assigned to a team member."""
    return sum(
        1 for task in store[TASKS_COLLECTION].values()
        if task.get("assignee_id") == member_id
    )


def _is_task_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_module(store: dict[str, Any], module: dict) -> dict:
    """Add computed fields to a module."""
    return {
        **module,
        "task_count": _get_task_count_for_module(store, module["id"]),
    }


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    """Add computed fields to a team member."""
    return {
        **member,
        "assigned_task_count": _get_assigned_task_count(store, member["id"]),
    }


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to a task."""
    module = store[MODULES_COLLECTION].get(task.get("module_id"))
    module_name = module["name"] if module else "Unknown"
    
    assignee_name = None
    if task.get("assignee_id"):
        assignee = store[TEAM_MEMBERS_COLLECTION].get(task["assignee_id"])
        assignee_name = assignee["name"] if assignee else None
    
    return {
        **task,
        "module_name": module_name,
        "assignee_name": assignee_name,
        "is_overdue": _is_task_overdue(task),
    }


# Module CRUD operations
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    """Create a new migration module."""
    # Validate dates
    if data.target_start_date and data.target_end_date:
        if data.target_end_date < data.target_start_date:
            return {"error": "target_end_date must be >= target_start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "phase": data.phase,
        "status": "not_started",
        "priority": data.priority,
        "progress": 0,
        "estimated_hours": data.estimated_hours,
        "actual_hours": 0,
        "target_start_date": data.target_start_date,
        "target_end_date": data.target_end_date,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[MODULES_COLLECTION][record_id] = record
    return _enrich_module(store, record)


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a single module by ID."""
    module = store[MODULES_COLLECTION].get(module_id)
    if module is None:
        return None
    return _enrich_module(store, module)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of modules with filters."""
    items = list(store[MODULES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Phase filter
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_module(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    """Update a module."""
    module = store[MODULES_COLLECTION].get(module_id)
    if module is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if both are being updated or one is being updated
    target_start = update_data.get("target_start_date", module.get("target_start_date"))
    target_end = update_data.get("target_end_date", module.get("target_end_date"))
    
    if target_start and target_end:
        if target_end < target_start:
            return {"error": "target_end_date must be >= target_start_date"}
    
    # Check if name change is allowed (not allowed if tasks exist)
    if "name" in update_data and update_data["name"] != module["name"]:
        task_count = _get_task_count_for_module(store, module_id)
        if task_count > 0:
            return {"error": "Cannot change module name when tasks exist"}
    
    # Update fields
    for field, value in update_data.items():
        module[field] = value
    
    # If status changes to completed, set progress to 100
    if update_data.get("status") == "completed":
        module["progress"] = 100
    
    module["updated_at"] = datetime.utcnow()
    
    return _enrich_module(store, module)


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade delete all related tasks."""
    if module_id not in store[MODULES_COLLECTION]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("module_id") == module_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[MODULES_COLLECTION][module_id]
    return True


# Team Member CRUD operations
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    # Check email uniqueness
    email_lower = data.email.lower()
    for member in store[TEAM_MEMBERS_COLLECTION].values():
        if member.get("email", "").lower() == email_lower:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": email_lower,
        "role": data.role,
        "allocation": data.allocation,
        "availability": "available",
        "skills": data.skills,
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    return _enrich_team_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a single team member by ID."""
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if member is None:
        return None
    return _enrich_team_member(store, member)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    availability: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of team members with filters."""
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Search filter (name or email)
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Role filter
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Availability filter
    if availability:
        items = [i for i in items if i.get("availability") == availability]
    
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
    
    # Enrich with computed fields
    enriched = [_enrich_team_member(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if member is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        email_lower = update_data["email"].lower()
        for other_id, other_member in store[TEAM_MEMBERS_COLLECTION].items():
            if other_id != member_id and other_member.get("email", "").lower() == email_lower:
                return {"error": "Email already exists"}
        update_data["email"] = email_lower
    
    # Update fields
    for field, value in update_data.items():
        member[field] = value
    
    member["updated_at"] = datetime.utcnow()
    
    return _enrich_team_member(store, member)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member. Set assignee_id to NULL on associated tasks."""
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set assignee_id to None for all tasks assigned to this member
    for task in store[TASKS_COLLECTION].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Task CRUD operations
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    """Create a new task."""
    # Validate module_id exists
    if data.module_id not in store[MODULES_COLLECTION]:
        return {"error": "Module not found"}
    
    # Validate assignee_id exists if provided
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
        return {"error": "Assignee not found"}
    
    record_id = str(uuid.uuid4())
    task_number = _next_task_number(store)
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "task_number": task_number,
        "title": data.title,
        "description": data.description,
        "module_id": data.module_id,
        "assignee_id": data.assignee_id,
        "status": "todo",
        "priority": data.priority,
        "estimated_hours": data.estimated_hours,
        "actual_hours": 0,
        "due_date": data.due_date,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single task by ID."""
    task = store[TASKS_COLLECTION].get(task_id)
    if task is None:
        return None
    return _enrich_task(store, task)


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
    """Get paginated list of tasks with filters."""
    items = list(store[TASKS_COLLECTION].values())
    
    # Search filter (title)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Module filter
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Assignee filter
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("title"), str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    """Update a task."""
    task = store[TASKS_COLLECTION].get(task_id)
    if task is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate module_id if being updated
    if "module_id" in update_data:
        if update_data["module_id"] not in store[MODULES_COLLECTION]:
            return {"error": "Module not found"}
    
    # Validate assignee_id if being updated
    if "assignee_id" in update_data and update_data["assignee_id"] is not None:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "Assignee not found"}
    
    # Update fields
    for field, value in update_data.items():
        task[field] = value
    
    # If status changes to completed, set completed_at if not provided
    if update_data.get("status") == "completed" and task.get("completed_at") is None:
        task["completed_at"] = datetime.utcnow()
    
    task["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Dashboard operations
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    modules = list(store[MODULES_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    team_members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    in_progress_modules = sum(1 for m in modules if m.get("status") == "in_progress")
    blocked_modules = sum(1 for m in modules if m.get("status") == "blocked")
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    overdue_tasks = sum(1 for t in tasks if _is_task_overdue(t))
    
    total_team_members = len(team_members)
    available_team_members = sum(
        1 for m in team_members if m.get("availability") == "available"
    )
    
    # Calculate overall progress (average of all module progress)
    overall_progress = 0
    if total_modules > 0:
        total_progress = sum(m.get("progress", 0) for m in modules)
        overall_progress = total_progress // total_modules
    
    # Calculate total estimated and actual hours
    total_estimated_hours = sum(
        m.get("estimated_hours", 0) or 0 for m in modules
    )
    total_actual_hours = sum(
        m.get("actual_hours", 0) or 0 for m in modules
    )
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "blocked_modules": blocked_modules,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "total_team_members": total_team_members,
        "available_team_members": available_team_members,
        "overall_progress": overall_progress,
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[MODULES_COLLECTION]:
        return
    
    # Create team members
    team_members_data = [
        TeamMemberCreate(
            name="Sarah Johnson",
            email="sarah.johnson@example.com",
            role="program_manager",
            allocation=100,
            skills="Project management, Agile, Scrum, Stakeholder communication",
        ),
        TeamMemberCreate(
            name="Michael Chen",
            email="michael.chen@example.com",
            role="tech_lead",
            allocation=100,
            skills="Vue.js, Angular, TypeScript, System architecture",
        ),
        TeamMemberCreate(
            name="Emily Rodriguez",
            email="emily.rodriguez@example.com",
            role="frontend_developer",
            allocation=80,
            skills="Vue.js, React, JavaScript, CSS, HTML5",
        ),
        TeamMemberCreate(
            name="David Kim",
            email="david.kim@example.com",
            role="qa_engineer",
            allocation=100,
            skills="Test automation, Cypress, Jest, Manual testing",
        ),
        TeamMemberCreate(
            name="Lisa Wang",
            email="lisa.wang@example.com",
            role="devops_engineer",
            allocation=60,
            skills="Docker, Kubernetes, CI/CD, AWS, Azure",
        ),
    ]
    
    created_members = []
    for member_data in team_members_data:
        member = create_team_member(store, member_data)
        created_members.append(member)
    
    # Update availability for some members
    update_team_member(store, created_members[2]["id"], TeamMemberUpdate(availability="partially_available"))
    update_team_member(store, created_members[4]["id"], TeamMemberUpdate(availability="partially_available"))
    
    # Create modules
    today = date.today()
    modules_data = [
        ModuleCreate(
            name="Authentication System",
            description="Migrate user authentication and authorization from Angular to Vue.js",
            phase="foundation",
            priority="critical",
            estimated_hours=120,
            target_start_date=today,
            target_end_date=today + timedelta(days=30),
        ),
        ModuleCreate(
            name="Dashboard Components",
            description="Migrate main dashboard widgets and data visualization components",
            phase="core_features",
            priority="high",
            estimated_hours=200,
            target_start_date=today + timedelta(days=14),
            target_end_date=today + timedelta(days=60),
        ),
        ModuleCreate(
            name="User Management Module",
            description="Migrate user CRUD operations and profile management",
            phase="core_features",
            priority="high",
            estimated_hours=160,
            target_start_date=today + timedelta(days=30),
            target_end_date=today + timedelta(days=75),
        ),
        ModuleCreate(
            name="Reporting Engine",
            description="Migrate report generation and export functionality",
            phase="advanced_features",
            priority="medium",
            estimated_hours=240,
            target_start_date=today + timedelta(days=60),
            target_end_date=today + timedelta(days=120),
        ),
        ModuleCreate(
            name="Performance Optimization",
            description="Final performance tuning and bundle size optimization",
            phase="optimization",
            priority="low",
            estimated_hours=80,
            target_start_date=today + timedelta(days=90),
            target_end_date=today + timedelta(days=120),
        ),
    ]
    
    created_modules = []
    for module_data in modules_data:
        module = create_module(store, module_data)
        created_modules.append(module)
    
    # Update some modules with progress
    update_module(store, created_modules[0]["id"], ModuleUpdate(status="in_progress", progress=45, actual_hours=54))
    update_module(store, created_modules[1]["id"], ModuleUpdate(status="in_progress", progress=20, actual_hours=40))
    
    # Create tasks
    tasks_data = [
        TaskCreate(
            title="Setup Vue.js project structure",
            description="Initialize Vue 3 project with TypeScript and configure build tools",
            module_id=created_modules[0]["id"],
            assignee_id=created_members[1]["id"],
            priority="critical",
            estimated_hours=8,
            due_date=today + timedelta(days=3),
        ),
        TaskCreate(
            title="Migrate login component",
            description="Convert Angular login form to Vue.js composition API",
            module_id=created_modules[0]["id"],
            assignee_id=created_members[2]["id"],
            priority="high",
            estimated_hours=16,
            due_date=today + timedelta(days=7),
        ),
        TaskCreate(
            title="Implement JWT token handling",
            description="Setup token storage, refresh mechanism, and API interceptors",
            module_id=created_modules[0]["id"],
            assignee_id=created_members[1]["id"],
            priority="critical",
            estimated_hours=24,
            due_date=today + timedelta(days=10),
        ),
        TaskCreate(
            title="Write auth unit tests",
            description="Create comprehensive unit tests for authentication flows",
            module_id=created_modules[0]["id"],
            assignee_id=created_members[3]["id"],
            priority="high",
            estimated_hours=16,
            due_date=today + timedelta(days=14),
        ),
        TaskCreate(
            title="Design dashboard layout",
            description="Create Vue component hierarchy for dashboard widgets",
            module_id=created_modules[1]["id"],
            assignee_id=created_members[2]["id"],
            priority="high",
            estimated_hours=12,
            due_date=today + timedelta(days=21),
        ),
    ]
    
    created_tasks = []
    for task_data in tasks_data:
        task = create_task(store, task_data)
        created_tasks.append(task)
    
    # Update some tasks
    update_task(store, created_tasks[0]["id"], TaskUpdate(status="completed", actual_hours=7))
    update_task(store, created_tasks[1]["id"], TaskUpdate(status="in_progress", actual_hours=8))
    update_task(store, created_tasks[2]["id"], TaskUpdate(status="in_progress", actual_hours=12))