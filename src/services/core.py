import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
)
from src.database import get_store

COMPONENTS = "components"
TEAM_MEMBERS = "team_members"
MIGRATION_TASKS = "migration_tasks"


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[MIGRATION_TASKS])
    return f"TASK-{count + 1:03d}"


def _compute_is_overdue(task: dict) -> bool:
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _compute_components_completed(store: dict[str, Any], team_member_id: str) -> int:
    count = 0
    for component in store[COMPONENTS].values():
        if component.get("assigned_to") == team_member_id and component.get("status") == "completed":
            count += 1
    return count


def _check_name_uniqueness(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for cid, component in store[COMPONENTS].items():
        if exclude_id and cid == exclude_id:
            continue
        if component.get("name", "").lower() == name_lower:
            return False
    return True


def _check_email_uniqueness(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for mid, member in store[TEAM_MEMBERS].items():
        if exclude_id and mid == exclude_id:
            continue
        if member.get("email", "").lower() == email_lower:
            return False
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    if not _check_name_uniqueness(store, data.name):
        return {"error": "Component name already exists", "status_code": 422}
    
    if data.assigned_to:
        if data.assigned_to not in store[TEAM_MEMBERS]:
            return {"error": "Assigned team member not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_type: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[int] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record.get("name"):
        if not _check_name_uniqueness(store, update_data["name"], exclude_id=component_id):
            return {"error": "Component name already exists", "status_code": 422}
    
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[TEAM_MEMBERS]:
            return {"error": "Assigned team member not found", "status_code": 404}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS]:
        return False
    
    del store[COMPONENTS][component_id]
    
    for task in store[MIGRATION_TASKS].values():
        if task.get("component_id") == component_id:
            task["component_id"] = None
    
    return True


# TeamMember Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    if not _check_email_uniqueness(store, data.email):
        return {"error": "Email already exists", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS][record_id] = record
    
    result = dict(record)
    result["components_completed"] = 0
    return result


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store[TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    result = dict(record)
    result["components_completed"] = _compute_components_completed(store, member_id)
    return result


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
    items = list(store[TEAM_MEMBERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = []
    for item in paginated:
        result = dict(item)
        result["components_completed"] = _compute_components_completed(store, item["id"])
        enriched.append(result)
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"].lower() != record.get("email", "").lower():
        if not _check_email_uniqueness(store, update_data["email"], exclude_id=member_id):
            return {"error": "Email already exists", "status_code": 422}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["components_completed"] = _compute_components_completed(store, member_id)
    return result


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS]:
        return False
    
    del store[TEAM_MEMBERS][member_id]
    
    for component in store[COMPONENTS].values():
        if component.get("assigned_to") == member_id:
            component["assigned_to"] = None
    
    for task in store[MIGRATION_TASKS].values():
        if task.get("assigned_to") == member_id:
            task["assigned_to"] = None
    
    return True


# MigrationTask Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    if data.component_id:
        if data.component_id not in store[COMPONENTS]:
            return {"error": "Component not found", "status_code": 404}
    
    if data.assigned_to:
        if data.assigned_to not in store[TEAM_MEMBERS]:
            return {"error": "Assigned team member not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    task_number = _next_task_number(store)
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[MIGRATION_TASKS][record_id] = record
    
    result = dict(record)
    result["is_overdue"] = _compute_is_overdue(result)
    return result


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    
    result = dict(record)
    result["is_overdue"] = _compute_is_overdue(result)
    return result


def get_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    component_id: Optional[str] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[MIGRATION_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    reverse = order == "desc"
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = []
    for item in paginated:
        result = dict(item)
        result["is_overdue"] = _compute_is_overdue(result)
        enriched.append(result)
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[COMPONENTS]:
            return {"error": "Component not found", "status_code": 404}
    
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[TEAM_MEMBERS]:
            return {"error": "Assigned team member not found", "status_code": 404}
    
    for field, value in update_data.items():
        if field not in ("id", "task_number", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["is_overdue"] = _compute_is_overdue(result)
    return result


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[MIGRATION_TASKS]:
        return False
    del store[MIGRATION_TASKS][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS].values())
    team_members = list(store[TEAM_MEMBERS].values())
    tasks = list(store[MIGRATION_TASKS].values())
    
    total_components = len(components)
    
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "blocked": 0,
    }
    for c in components:
        status = c.get("status", "pending")
        if status in components_by_status:
            components_by_status[status] += 1
    
    components_by_type = {
        "presentational": 0,
        "container": 0,
        "smart": 0,
        "shared": 0,
        "legacy": 0,
    }
    for c in components:
        ctype = c.get("component_type")
        if ctype in components_by_type:
            components_by_type[ctype] += 1
    
    total_team_members = len(team_members)
    active_team_members = sum(1 for m in team_members if m.get("is_active", True))
    
    total_tasks = len(tasks)
    
    tasks_by_status = {
        "todo": 0,
        "in_progress": 0,
        "review": 0,
        "done": 0,
        "blocked": 0,
    }
    for t in tasks:
        status = t.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    overdue_tasks = sum(1 for t in tasks if _compute_is_overdue(t))
    
    if team_members:
        total_react_prof = sum(m.get("react_proficiency", 0) for m in team_members)
        avg_react_proficiency = round(total_react_prof / len(team_members), 2)
    else:
        avg_react_proficiency = 0.0
    
    if total_components > 0:
        completion_percentage = round((components_by_status["completed"] / total_components) * 100, 2)
    else:
        completion_percentage = 0.0
    
    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_type": components_by_type,
        "total_team_members": total_team_members,
        "active_team_members": active_team_members,
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "overdue_tasks": overdue_tasks,
        "avg_react_proficiency": avg_react_proficiency,
        "completion_percentage": completion_percentage,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[TEAM_MEMBERS]:
        return
    
    member1_id = str(uuid.uuid4())
    member2_id = str(uuid.uuid4())
    member3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[TEAM_MEMBERS][member1_id] = {
        "id": member1_id,
        "name": "Alice Chen",
        "email": "alice.chen@company.com",
        "role": "lead",
        "react_proficiency": 5,
        "angular_proficiency": 4,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "Bob Martinez",
        "email": "bob.martinez@company.com",
        "role": "developer",
        "react_proficiency": 4,
        "angular_proficiency": 5,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Carol Johnson",
        "email": "carol.johnson@company.com",
        "role": "qa",
        "react_proficiency": 3,
        "angular_proficiency": 4,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    component1_id = str(uuid.uuid4())
    component2_id = str(uuid.uuid4())
    component3_id = str(uuid.uuid4())
    component4_id = str(uuid.uuid4())
    
    store[COMPONENTS][component1_id] = {
        "id": component1_id,
        "name": "UserDashboard",
        "angular_path": "src/app/user/dashboard/dashboard.component.ts",
        "react_path": "src/components/User/Dashboard.tsx",
        "component_type": "container",
        "status": "completed",
        "phase": 2,
        "priority": "high",
        "complexity_score": 7,
        "test_coverage": 85.5,
        "assigned_to": member1_id,
        "notes": "Main dashboard component with multiple widgets",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][component2_id] = {
        "id": component2_id,
        "name": "NavigationMenu",
        "angular_path": "src/app/shared/navigation/nav.component.ts",
        "react_path": None,
        "component_type": "shared",
        "status": "in_progress",
        "phase": 1,
        "priority": "critical",
        "complexity_score": 5,
        "test_coverage": 60.0,
        "assigned_to": member2_id,
        "notes": "Shared navigation component used across all pages",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][component3_id] = {
        "id": component3_id,
        "name": "DataTableLegacy",
        "angular_path": "src/app/legacy/table/table.component.ts",
        "react_path": None,
        "component_type": "legacy",
        "status": "pending",
        "phase": 0,
        "priority": "low",
        "complexity_score": 9,
        "test_coverage": None,
        "assigned_to": None,
        "notes": "Legacy data table with complex sorting and filtering",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][component4_id] = {
        "id": component4_id,
        "name": "ButtonPrimary",
        "angular_path": "src/app/shared/buttons/primary.component.ts",
        "react_path": "src/components/Shared/ButtonPrimary.tsx",
        "component_type": "presentational",
        "status": "testing",
        "phase": 3,
        "priority": "medium",
        "complexity_score": 2,
        "test_coverage": 95.0,
        "assigned_to": member1_id,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    
    from datetime import timedelta
    today = date.today()
    
    store[MIGRATION_TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Set up React project structure",
        "description": "Initialize the React project with TypeScript, configure ESLint, and set up folder structure",
        "component_id": None,
        "assigned_to": member1_id,
        "status": "done",
        "priority": "critical",
        "estimated_hours": 8.0,
        "actual_hours": 6.5,
        "due_date": today - timedelta(days=7),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MIGRATION_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Migrate NavigationMenu component",
        "description": "Convert Angular navigation component to React with hooks",
        "component_id": component2_id,
        "assigned_to": member2_id,
        "status": "in_progress",
        "priority": "high",
        "estimated_hours": 16.0,
        "actual_hours": None,
        "due_date": today + timedelta(days=5),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MIGRATION_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Write tests for ButtonPrimary",
        "description": "Create unit tests and Storybook stories for the migrated button component",
        "component_id": component4_id,
        "assigned_to": member3_id,
        "status": "review",
        "priority": "medium",
        "estimated_hours": 4.0,
        "actual_hours": 3.5,
        "due_date": today + timedelta(days=2),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MIGRATION_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Analyze DataTableLegacy complexity",
        "description": "Document all features and dependencies of the legacy table component before migration",
        "component_id": component3_id,
        "assigned_to": None,
        "status": "todo",
        "priority": "low",
        "estimated_hours": 12.0,
        "actual_hours": None,
        "due_date": today - timedelta(days=2),
        "created_at": now,
        "updated_at": now,
    }