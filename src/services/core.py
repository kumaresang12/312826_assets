import uuid
from datetime import datetime, date
from typing import Any, Optional, Union

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate,
)

_MODULES = "modules"
_TASKS = "tasks"
_TEAM_MEMBERS = "team_members"


# ========================
# Module Functions
# ========================

def _check_module_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if module name is unique (case-insensitive)."""
    name_lower = name.lower()
    for module_id, module in store[_MODULES].items():
        if module_id != exclude_id and module.get("name", "").lower() == name_lower:
            return False
    return True


def _get_task_count_for_module(store: dict[str, Any], module_id: str) -> int:
    """Count tasks for a given module."""
    return sum(1 for task in store[_TASKS].values() if task.get("module_id") == module_id)


def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    if not _check_module_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "phase": data.phase,
        "status": data.status if data.status else "not_started",
        "progress_percent": data.progress_percent if data.progress_percent is not None else 0,
        "target_date": data.target_date,
        "test_coverage_percent": data.test_coverage_percent,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return {**record, "task_count": 0}


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    record = store[_MODULES].get(module_id)
    if record is None:
        return None
    task_count = _get_task_count_for_module(store, module_id)
    return {**record, "task_count": task_count}


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) or sort_by in ["name", "status", "phase"] else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    # Add task_count to each module
    result_items = []
    for item in paginated:
        task_count = _get_task_count_for_module(store, item["id"])
        result_items.append({**item, "task_count": task_count})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Union[dict, str]]:
    record = store[_MODULES].get(module_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data and update_data["name"]:
        if not _check_module_name_unique(store, update_data["name"], exclude_id=module_id):
            return "name_conflict"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    task_count = _get_task_count_for_module(store, module_id)
    return {**record, "task_count": task_count}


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


# ========================
# Task Functions
# ========================

def _next_task_number(store: dict[str, Any]) -> str:
    """Generate the next sequential task number."""
    count = len(store[_TASKS])
    return f"TASK-{count + 1:03d}"


def _compute_is_overdue(task: dict) -> bool:
    """Check if task is overdue."""
    due_date = task.get("due_date")
    status = task.get("status")
    if due_date is None:
        return False
    if status == "done":
        return False
    
    if isinstance(due_date, date):
        return due_date < date.today()
    return False


def _get_module_name(store: dict[str, Any], module_id: str) -> Optional[str]:
    """Get module name by ID."""
    module = store[_MODULES].get(module_id)
    return module.get("name") if module else None


def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Validate module exists
    if data.module_id not in store[_MODULES]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        "title": data.title,
        "description": data.description,
        "module_id": data.module_id,
        "status": data.status if data.status else "todo",
        "priority": data.priority if data.priority else "medium",
        "assignee": data.assignee,
        "due_date": data.due_date,
        "estimated_hours": data.estimated_hours,
        "actual_hours": data.actual_hours,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    
    module_name = _get_module_name(store, data.module_id)
    is_overdue = _compute_is_overdue(record)
    
    return {**record, "module_name": module_name, "is_overdue": is_overdue}


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if record is None:
        return None
    
    module_name = _get_module_name(store, record.get("module_id"))
    is_overdue = _compute_is_overdue(record)
    
    return {**record, "module_name": module_name, "is_overdue": is_overdue}


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    module_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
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
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by assignee
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["title", "status", "priority"]:
                return ""
            elif sort_by in ["due_date", "created_at"]:
                return datetime.min if not reverse else datetime.max
            return 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    # Add module_name and is_overdue to each task
    result_items = []
    for item in paginated:
        module_name = _get_module_name(store, item.get("module_id"))
        is_overdue = _compute_is_overdue(item)
        result_items.append({**item, "module_name": module_name, "is_overdue": is_overdue})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Union[dict, str]]:
    record = store[_TASKS].get(task_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate module_id if being updated
    if "module_id" in update_data and update_data["module_id"]:
        if update_data["module_id"] not in store[_MODULES]:
            return "module_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    module_name = _get_module_name(store, record.get("module_id"))
    is_overdue = _compute_is_overdue(record)
    
    return {**record, "module_name": module_name, "is_overdue": is_overdue}


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# ========================
# Team Member Functions
# ========================

def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is unique (case-insensitive)."""
    email_lower = email.lower()
    for member_id, member in store[_TEAM_MEMBERS].items():
        if member_id != exclude_id and member.get("email", "").lower() == email_lower:
            return False
    return True


def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    if not _check_email_unique(store, data.email):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "training_completed": data.training_completed if data.training_completed is not None else False,
        "training_week": data.training_week,
        "is_active": data.is_active if data.is_active is not None else True,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store[_TEAM_MEMBERS].get(member_id)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TEAM_MEMBERS].values())
    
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
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["name", "role"]:
                return ""
            elif sort_by == "training_completed":
                return False
            elif sort_by == "created_at":
                return datetime.min if not reverse else datetime.max
            return 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[Union[dict, str]]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data and update_data["email"]:
        if not _check_email_unique(store, update_data["email"], exclude_id=member_id):
            return "email_conflict"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    del store[_TEAM_MEMBERS][member_id]
    return True


# ========================
# Dashboard Functions
# ========================

def get_dashboard_summary(store: dict[str, Any]) -> dict:
    modules = list(store[_MODULES].values())
    tasks = list(store[_TASKS].values())
    team_members = list(store[_TEAM_MEMBERS].values())
    
    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    
    # Calculate overall progress percent (average of all module progress_percent)
    if total_modules > 0:
        overall_progress_percent = sum(m.get("progress_percent", 0) for m in modules) / total_modules
    else:
        overall_progress_percent = 0.0
    
    total_tasks = len(tasks)
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    tasks_blocked = sum(1 for t in tasks if t.get("status") == "blocked")
    tasks_overdue = sum(1 for t in tasks if _compute_is_overdue(t))
    
    team_members_active = sum(1 for tm in team_members if tm.get("is_active") is True)
    team_members_trained = sum(1 for tm in team_members if tm.get("training_completed") is True)
    
    # Calculate average test coverage (excluding nulls)
    coverage_values = [
        m.get("test_coverage_percent")
        for m in modules
        if m.get("test_coverage_percent") is not None
    ]
    if coverage_values:
        average_test_coverage = sum(coverage_values) / len(coverage_values)
    else:
        average_test_coverage = 0.0
    
    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "overall_progress_percent": round(overall_progress_percent, 2),
        "total_tasks": total_tasks,
        "tasks_done": tasks_done,
        "tasks_blocked": tasks_blocked,
        "tasks_overdue": tasks_overdue,
        "team_members_active": team_members_active,
        "team_members_trained": team_members_trained,
        "average_test_coverage": round(average_test_coverage, 2),
    }


# ========================
# Seed Data
# ========================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    from datetime import timedelta
    
    store = get_store()
    
    if store[_MODULES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample modules
    module1_id = str(uuid.uuid4())
    module2_id = str(uuid.uuid4())
    module3_id = str(uuid.uuid4())
    module4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_MODULES][module1_id] = {
        "id": module1_id,
        "name": "User Authentication",
        "description": "Migrate user authentication module from Angular to React",
        "phase": "phase_1",
        "status": "completed",
        "progress_percent": 100,
        "target_date": today - timedelta(days=30),
        "test_coverage_percent": 95.5,
        "notes": "Successfully migrated with full test coverage",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_MODULES][module2_id] = {
        "id": module2_id,
        "name": "Dashboard Components",
        "description": "Migrate main dashboard UI components",
        "phase": "phase_1",
        "status": "in_progress",
        "progress_percent": 65,
        "target_date": today + timedelta(days=14),
        "test_coverage_percent": 72.3,
        "notes": "Charts and widgets migration in progress",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    
    store[_MODULES][module3_id] = {
        "id": module3_id,
        "name": "Data Tables",
        "description": "Migrate all data table components with sorting and filtering",
        "phase": "phase_2",
        "status": "testing",
        "progress_percent": 85,
        "target_date": today + timedelta(days=7),
        "test_coverage_percent": 88.0,
        "notes": "QA testing in progress",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_MODULES][module4_id] = {
        "id": module4_id,
        "name": "Form Components",
        "description": "Migrate form components including validation",
        "phase": "phase_2",
        "status": "not_started",
        "progress_percent": 0,
        "target_date": today + timedelta(days=45),
        "test_coverage_percent": None,
        "notes": "Scheduled to start next sprint",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    
    # Create sample tasks
    task_count = 0
    
    def create_sample_task(data: dict) -> None:
        nonlocal task_count
        task_count += 1
        task_id = str(uuid.uuid4())
        task_number = f"TASK-{task_count:03d}"
        store[_TASKS][task_id] = {
            "id": task_id,
            "task_number": task_number,
            **data,
        }
    
    create_sample_task({
        "title": "Setup React Router for auth flow",
        "description": "Configure React Router for login, logout, and password reset flows",
        "module_id": module1_id,
        "status": "done",
        "priority": "high",
        "assignee": "John Smith",
        "due_date": today - timedelta(days=35),
        "estimated_hours": 8.0,
        "actual_hours": 10.0,
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=35),
    })
    
    create_sample_task({
        "title": "Migrate login component",
        "description": "Convert Angular login component to React with hooks",
        "module_id": module1_id,
        "status": "done",
        "priority": "critical",
        "assignee": "Jane Doe",
        "due_date": today - timedelta(days=30),
        "estimated_hours": 16.0,
        "actual_hours": 14.0,
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=28),
    })
    
    create_sample_task({
        "title": "Implement dashboard chart components",
        "description": "Create React chart components using Recharts library",
        "module_id": module2_id,
        "status": "in_progress",
        "priority": "high",
        "assignee": "John Smith",
        "due_date": today + timedelta(days=5),
        "estimated_hours": 24.0,
        "actual_hours": 12.0,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    })
    
    create_sample_task({
        "title": "Migrate widget components",
        "description": "Convert Angular widget components to React functional components",
        "module_id": module2_id,
        "status": "review",
        "priority": "medium",
        "assignee": "Alice Johnson",
        "due_date": today + timedelta(days=3),
        "estimated_hours": 16.0,
        "actual_hours": 18.0,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    })
    
    create_sample_task({
        "title": "Write unit tests for data tables",
        "description": "Create comprehensive Jest tests for table components",
        "module_id": module3_id,
        "status": "in_progress",
        "priority": "high",
        "assignee": "Bob Wilson",
        "due_date": today + timedelta(days=4),
        "estimated_hours": 20.0,
        "actual_hours": 8.0,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    })
    
    create_sample_task({
        "title": "Fix pagination bug in tables",
        "description": "Resolve issue with pagination when filtering is applied",
        "module_id": module3_id,
        "status": "blocked",
        "priority": "critical",
        "assignee": "Jane Doe",
        "due_date": today - timedelta(days=2),
        "estimated_hours": 4.0,
        "actual_hours": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    })
    
    create_sample_task({
        "title": "Design form validation architecture",
        "description": "Plan the validation strategy using Formik or React Hook Form",
        "module_id": module4_id,
        "status": "todo",
        "priority": "medium",
        "assignee": None,
        "due_date": today + timedelta(days=30),
        "estimated_hours": 8.0,
        "actual_hours": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    })
    
    # Create sample team members
    member1_id = str(uuid.uuid4())
    member2_id = str(uuid.uuid4())
    member3_id = str(uuid.uuid4())
    member4_id = str(uuid.uuid4())
    member5_id = str(uuid.uuid4())
    
    store[_TEAM_MEMBERS][member1_id] = {
        "id": member1_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "tech_lead",
        "training_completed": True,
        "training_week": 12,
        "is_active": True,
        "notes": "Leading the migration project",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    
    store[_TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "Jane Doe",
        "email": "jane.doe@company.com",
        "role": "senior_engineer",
        "training_completed": True,
        "training_week": 10,
        "is_active": True,
        "notes": "React specialist",
        "created_at": now - timedelta(days=85),
        "updated_at": now - timedelta(days=15),
    }
    
    store[_TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Alice Johnson",
        "email": "alice.johnson@company.com",
        "role": "engineer",
        "training_completed": True,
        "training_week": 8,
        "is_active": True,
        "notes": "Focus on UI components",
        "created_at": now - timedelta(days=80),
        "updated_at": now - timedelta(days=10),
    }
    
    store[_TEAM_MEMBERS][member4_id] = {
        "id": member4_id,
        "name": "Bob Wilson",
        "email": "bob.wilson@company.com",
        "role": "qa_engineer",
        "training_completed": False,
        "training_week": 4,
        "is_active": True,
        "notes": "Currently in React testing training",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    
    store[_TEAM_MEMBERS][member5_id] = {
        "id": member5_id,
        "name": "Carol Martinez",
        "email": "carol.martinez@company.com",
        "role": "consultant",
        "training_completed": True,
        "training_week": 12,
        "is_active": False,
        "notes": "Contract ended, available for consultation",
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=20),
    }