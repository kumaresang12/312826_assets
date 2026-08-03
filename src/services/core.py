"""Core business logic and CRUD operations for the Migration Tracker API."""
import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate
)
from src.database import get_store

MODULES_COLLECTION = "modules"
TASKS_COLLECTION = "tasks"
TEAM_MEMBERS_COLLECTION = "team_members"

# Task number counter
_task_counter: int = 0


def _next_task_number(store: dict[str, Any]) -> str:
    """Generate the next task number."""
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _compute_task_count(store: dict[str, Any], module_id: str) -> int:
    """Compute the number of tasks for a module."""
    tasks = store.get(TASKS_COLLECTION, {})
    return sum(1 for t in tasks.values() if t.get("module_id") == module_id)


def _compute_assigned_task_count(store: dict[str, Any], member_id: str) -> int:
    """Compute the number of tasks assigned to a team member."""
    tasks = store.get(TASKS_COLLECTION, {})
    return sum(1 for t in tasks.values() if t.get("assignee_id") == member_id)


def _compute_is_overdue(task: dict) -> bool:
    """Compute if a task is overdue."""
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Enrich a task with computed fields and related data."""
    enriched = task.copy()
    
    # Get module name
    module = store.get(MODULES_COLLECTION, {}).get(task.get("module_id"))
    enriched["module_name"] = module.get("name") if module else None
    
    # Get assignee name
    assignee = store.get(TEAM_MEMBERS_COLLECTION, {}).get(task.get("assignee_id")) if task.get("assignee_id") else None
    enriched["assignee_name"] = assignee.get("name") if assignee else None
    
    # Compute is_overdue
    enriched["is_overdue"] = _compute_is_overdue(task)
    
    return enriched


def _enrich_module(store: dict[str, Any], module: dict) -> dict:
    """Enrich a module with computed fields."""
    enriched = module.copy()
    enriched["task_count"] = _compute_task_count(store, module["id"])
    return enriched


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    """Enrich a team member with computed fields."""
    enriched = member.copy()
    enriched["assigned_task_count"] = _compute_assigned_task_count(store, member["id"])
    return enriched


# Module CRUD Operations
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new module."""
    modules = store.get(MODULES_COLLECTION, {})
    
    # Check for duplicate name
    for m in modules.values():
        if m.get("name") == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MODULES_COLLECTION][record_id] = record
    return _enrich_module(store, record)


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    record = store.get(MODULES_COLLECTION, {}).get(module_id)
    if record is None:
        return None
    return _enrich_module(store, record)


def get_modules(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: int = None,
    priority: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get all modules with filtering, sorting, and pagination."""
    items = list(store.get(MODULES_COLLECTION, {}).values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched = [_enrich_module(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Any]:
    """Update a module."""
    record = store.get(MODULES_COLLECTION, {}).get(module_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        modules = store.get(MODULES_COLLECTION, {})
        for mid, m in modules.items():
            if mid != module_id and m.get("name") == update_data["name"]:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_module(store, record)


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade delete all associated tasks."""
    if module_id not in store.get(MODULES_COLLECTION, {}):
        return False
    
    # Cascade delete tasks
    tasks = store.get(TASKS_COLLECTION, {})
    tasks_to_delete = [tid for tid, t in tasks.items() if t.get("module_id") == module_id]
    for tid in tasks_to_delete:
        del store[TASKS_COLLECTION][tid]
    
    del store[MODULES_COLLECTION][module_id]
    return True


# Task CRUD Operations
def create_task(store: dict[str, Any], data: TaskCreate) -> Any:
    """Create a new task."""
    # Validate module exists
    if data.module_id not in store.get(MODULES_COLLECTION, {}):
        return "module_not_found"
    
    # Validate assignee exists if provided
    if data.assignee_id and data.assignee_id not in store.get(TEAM_MEMBERS_COLLECTION, {}):
        return "assignee_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a task by ID."""
    record = store.get(TASKS_COLLECTION, {}).get(task_id)
    if record is None:
        return None
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    module_id: str = None,
    status: str = None,
    assignee_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get all tasks with filtering, sorting, and pagination."""
    items = list(store.get(TASKS_COLLECTION, {}).values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched = [_enrich_task(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Any]:
    """Update a task."""
    record = store.get(TASKS_COLLECTION, {}).get(task_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate module exists if being updated
    if "module_id" in update_data:
        if update_data["module_id"] not in store.get(MODULES_COLLECTION, {}):
            return "module_not_found"
    
    # Validate assignee exists if being updated
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store.get(TEAM_MEMBERS_COLLECTION, {}):
            return "assignee_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store.get(TASKS_COLLECTION, {}):
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# TeamMember CRUD Operations
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    """Create a new team member."""
    members = store.get(TEAM_MEMBERS_COLLECTION, {})
    
    # Check for duplicate email
    for m in members.values():
        if m.get("email") == data.email:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    return _enrich_team_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a team member by ID."""
    record = store.get(TEAM_MEMBERS_COLLECTION, {}).get(member_id)
    if record is None:
        return None
    return _enrich_team_member(store, record)


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    is_active: bool = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Get all team members with filtering, sorting, and pagination."""
    items = list(store.get(TEAM_MEMBERS_COLLECTION, {}).values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched = [_enrich_team_member(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[Any]:
    """Update a team member."""
    record = store.get(TEAM_MEMBERS_COLLECTION, {}).get(member_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate email if email is being updated
    if "email" in update_data:
        members = store.get(TEAM_MEMBERS_COLLECTION, {})
        for mid, m in members.items():
            if mid != member_id and m.get("email") == update_data["email"]:
                return "duplicate_email"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member and set assignee_id to NULL on associated tasks."""
    if member_id not in store.get(TEAM_MEMBERS_COLLECTION, {}):
        return False
    
    # Set assignee_id to NULL for all tasks assigned to this member
    tasks = store.get(TASKS_COLLECTION, {})
    for task in tasks.values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Dashboard Operations
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary statistics."""
    modules = list(store.get(MODULES_COLLECTION, {}).values())
    tasks = list(store.get(TASKS_COLLECTION, {}).values())
    team_members = list(store.get(TEAM_MEMBERS_COLLECTION, {}).values())
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    in_progress_modules = sum(1 for m in modules if m.get("status") == "in_progress")
    blocked_modules = sum(1 for m in modules if m.get("status") == "blocked")
    
    total_tasks = len(tasks)
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_overdue = sum(1 for t in tasks if _compute_is_overdue(t))
    
    # Calculate overall progress (average of all module progress values)
    overall_progress = 0
    if modules:
        progress_sum = sum(m.get("progress", 0) for m in modules)
        overall_progress = round(progress_sum / total_modules)
    
    # Calculate average test coverage (from modules with non-null test_coverage)
    avg_test_coverage = 0.0
    modules_with_coverage = [m for m in modules if m.get("test_coverage") is not None]
    if modules_with_coverage:
        coverage_sum = sum(m.get("test_coverage", 0) for m in modules_with_coverage)
        avg_test_coverage = round(coverage_sum / len(modules_with_coverage), 2)
    
    # Determine current phase from modules in_progress
    current_phase = 0
    in_progress_phases = [m.get("phase", 0) for m in modules if m.get("status") == "in_progress"]
    if in_progress_phases:
        current_phase = max(in_progress_phases)
    
    # Count active team members
    team_members_active = sum(1 for tm in team_members if tm.get("is_active", True))
    
    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "blocked_modules": blocked_modules,
        "total_tasks": total_tasks,
        "tasks_done": tasks_done,
        "tasks_in_progress": tasks_in_progress,
        "tasks_overdue": tasks_overdue,
        "overall_progress": overall_progress,
        "avg_test_coverage": avg_test_coverage,
        "current_phase": current_phase,
        "team_members_active": team_members_active
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    global _task_counter
    store = get_store()
    
    # Check if already seeded
    if store.get(MODULES_COLLECTION):
        return
    
    # Create team members first
    team_members_data = [
        TeamMemberCreate(
            name="Sarah Chen",
            email="sarah.chen@company.com",
            role="tech_lead",
            avatar_url="https://ui-avatars.com/api/?name=Sarah+Chen",
            is_active=True
        ),
        TeamMemberCreate(
            name="Marcus Johnson",
            email="marcus.johnson@company.com",
            role="frontend_engineer",
            avatar_url="https://ui-avatars.com/api/?name=Marcus+Johnson",
            is_active=True
        ),
        TeamMemberCreate(
            name="Emily Rodriguez",
            email="emily.rodriguez@company.com",
            role="design_system_specialist",
            avatar_url="https://ui-avatars.com/api/?name=Emily+Rodriguez",
            is_active=True
        ),
        TeamMemberCreate(
            name="James Kim",
            email="james.kim@company.com",
            role="qa_engineer",
            avatar_url="https://ui-avatars.com/api/?name=James+Kim",
            is_active=True
        ),
        TeamMemberCreate(
            name="Alex Thompson",
            email="alex.thompson@company.com",
            role="frontend_engineer",
            avatar_url="https://ui-avatars.com/api/?name=Alex+Thompson",
            is_active=False
        )
    ]
    
    team_member_ids = []
    for tm_data in team_members_data:
        result = create_team_member(store, tm_data)
        if result:
            team_member_ids.append(result["id"])
    
    # Create modules
    from datetime import timedelta
    today = date.today()
    
    modules_data = [
        ModuleCreate(
            name="User Authentication Module",
            description="Migrate login, registration, and password recovery flows from Angular to React",
            phase=2,
            priority="critical",
            status="in_progress",
            progress=65,
            angular_loc=2500,
            react_loc=1800,
            test_coverage=78.5,
            due_date=today + timedelta(days=14)
        ),
        ModuleCreate(
            name="Dashboard Components",
            description="Convert Angular dashboard widgets and charts to React components",
            phase=1,
            priority="high",
            status="in_progress",
            progress=45,
            angular_loc=3200,
            react_loc=1440,
            test_coverage=62.0,
            due_date=today + timedelta(days=21)
        ),
        ModuleCreate(
            name="Form Library",
            description="Migrate custom form components and validation logic",
            phase=1,
            priority="high",
            status="testing",
            progress=85,
            angular_loc=1800,
            react_loc=1620,
            test_coverage=91.2,
            due_date=today + timedelta(days=7)
        ),
        ModuleCreate(
            name="Navigation System",
            description="Convert Angular router and navigation components to React Router",
            phase=0,
            priority="medium",
            status="completed",
            progress=100,
            angular_loc=1200,
            react_loc=950,
            test_coverage=95.0,
            due_date=today - timedelta(days=7)
        ),
        ModuleCreate(
            name="Data Grid Module",
            description="Migrate complex data tables and pagination components",
            phase=3,
            priority="high",
            status="not_started",
            progress=0,
            angular_loc=4500,
            react_loc=0,
            test_coverage=None,
            due_date=today + timedelta(days=45)
        )
    ]
    
    module_ids = []
    for m_data in modules_data:
        result = create_module(store, m_data)
        if result:
            module_ids.append(result["id"])
    
    # Create tasks
    tasks_data = [
        TaskCreate(
            title="Implement JWT token refresh mechanism",
            description="Convert Angular HTTP interceptor to React context-based token refresh",
            module_id=module_ids[0],
            assignee_id=team_member_ids[0],
            status="in_progress",
            estimated_hours=16.0,
            actual_hours=12.0,
            due_date=today + timedelta(days=5)
        ),
        TaskCreate(
            title="Migrate login form component",
            description="Convert Angular reactive form to React Hook Form with validation",
            module_id=module_ids[0],
            assignee_id=team_member_ids[1],
            status="done",
            estimated_hours=8.0,
            actual_hours=10.0,
            due_date=today - timedelta(days=3)
        ),
        TaskCreate(
            title="Create password strength indicator",
            description="Build reusable password strength component for registration flow",
            module_id=module_ids[0],
            assignee_id=team_member_ids[2],
            status="review",
            estimated_hours=4.0,
            actual_hours=3.5,
            due_date=today + timedelta(days=2)
        ),
        TaskCreate(
            title="Convert chart components to Recharts",
            description="Replace ng2-charts with Recharts for React compatibility",
            module_id=module_ids[1],
            assignee_id=team_member_ids[1],
            status="in_progress",
            estimated_hours=24.0,
            actual_hours=8.0,
            due_date=today + timedelta(days=10)
        ),
        TaskCreate(
            title="Migrate KPI widget components",
            description="Convert Angular KPI cards to React functional components",
            module_id=module_ids[1],
            assignee_id=team_member_ids[2],
            status="todo",
            estimated_hours=12.0,
            actual_hours=None,
            due_date=today + timedelta(days=14)
        ),
        TaskCreate(
            title="Write unit tests for form validation",
            description="Create Jest tests for all form validation rules and edge cases",
            module_id=module_ids[2],
            assignee_id=team_member_ids[3],
            status="in_progress",
            estimated_hours=16.0,
            actual_hours=14.0,
            due_date=today + timedelta(days=3)
        ),
        TaskCreate(
            title="Document form component API",
            description="Create Storybook stories and API documentation for form library",
            module_id=module_ids[2],
            assignee_id=team_member_ids[2],
            status="todo",
            estimated_hours=8.0,
            actual_hours=None,
            due_date=today + timedelta(days=5)
        ),
        TaskCreate(
            title="Performance optimization review",
            description="Analyze and optimize bundle size for navigation components",
            module_id=module_ids[3],
            assignee_id=team_member_ids[0],
            status="done",
            estimated_hours=6.0,
            actual_hours=4.0,
            due_date=today - timedelta(days=10)
        ),
        TaskCreate(
            title="Design data grid architecture",
            description="Plan React component structure for complex data grid features",
            module_id=module_ids[4],
            assignee_id=None,
            status="todo",
            estimated_hours=8.0,
            actual_hours=None,
            due_date=today + timedelta(days=30)
        ),
        TaskCreate(
            title="Blocked: Third-party library compatibility",
            description="Waiting for ag-Grid React wrapper update for virtual scrolling",
            module_id=module_ids[4],
            assignee_id=team_member_ids[0],
            status="blocked",
            estimated_hours=40.0,
            actual_hours=None,
            due_date=today + timedelta(days=35)
        )
    ]
    
    for t_data in tasks_data:
        create_task(store, t_data)