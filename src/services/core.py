import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    ComponentCreate, ComponentUpdate,
    DeveloperCreate, DeveloperUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
)
from src.database import get_store

COMPONENTS = "components"
DEVELOPERS = "developers"
MIGRATION_TASKS = "migration_tasks"


def _get_developer_name(store: dict[str, Any], developer_id: Optional[str]) -> Optional[str]:
    if not developer_id:
        return None
    dev = store[DEVELOPERS].get(developer_id)
    return dev.get("name") if dev else None


def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    comp = store[COMPONENTS].get(component_id)
    return comp.get("name") if comp else None


def _count_assigned_components(store: dict[str, Any], developer_id: str) -> int:
    return sum(1 for c in store[COMPONENTS].values() if c.get("assignee_id") == developer_id)


def _is_overdue(task: dict) -> bool:
    due = task.get("due_date")
    status = task.get("status")
    if not due or status in ["done", "blocked"]:
        return False
    if isinstance(due, str):
        due = date.fromisoformat(due)
    return due < date.today()


def _check_unique_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    for cid, comp in store[COMPONENTS].items():
        if comp.get("name") == name and cid != exclude_id:
            return False
    return True


def _check_unique_email(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for did, dev in store[DEVELOPERS].items():
        if dev.get("email", "").lower() == email_lower and did != exclude_id:
            return False
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Union[dict, str, None]:
    if not _check_unique_name(store, data.name):
        return None
    
    if data.assignee_id and data.assignee_id not in store[DEVELOPERS]:
        return "developer_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    record["assignee_name"] = _get_developer_name(store, data.assignee_id)
    store[COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    record["assignee_name"] = _get_developer_name(store, record.get("assignee_id"))
    return record


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    component_type: Optional[str] = None,
    state_type: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    if state_type:
        items = [i for i in items if i.get("state_type") == state_type]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    for item in items:
        item["assignee_name"] = _get_developer_name(store, item.get("assignee_id"))
    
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


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Union[dict, str, None]:
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assignee_id" in update_data:
        new_assignee = update_data["assignee_id"]
        if new_assignee and new_assignee not in store[DEVELOPERS]:
            return "developer_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["assignee_name"] = _get_developer_name(store, record.get("assignee_id"))
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS]:
        return False
    
    del store[COMPONENTS][component_id]
    
    tasks_to_delete = [tid for tid, task in store[MIGRATION_TASKS].items() if task.get("component_id") == component_id]
    for tid in tasks_to_delete:
        del store[MIGRATION_TASKS][tid]
    
    return True


# Developer Functions
def create_developer(store: dict[str, Any], data: DeveloperCreate) -> Optional[dict]:
    if not _check_unique_email(store, data.email):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    record["assigned_components_count"] = 0
    store[DEVELOPERS][record_id] = record
    return record


def get_developer(store: dict[str, Any], developer_id: str) -> Optional[dict]:
    record = store[DEVELOPERS].get(developer_id)
    if not record:
        return None
    record["assigned_components_count"] = _count_assigned_components(store, developer_id)
    return record


def get_developers(
    store: dict[str, Any],
    search: Optional[str] = None,
    skill_level: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[DEVELOPERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    
    if skill_level:
        items = [i for i in items if i.get("skill_level") == skill_level]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    for item in items:
        item["assigned_components_count"] = _count_assigned_components(store, item["id"])
    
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


def update_developer(store: dict[str, Any], developer_id: str, data: DeveloperUpdate) -> Union[dict, str, None]:
    record = store[DEVELOPERS].get(developer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        if not _check_unique_email(store, update_data["email"], developer_id):
            return "email_exists"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["assigned_components_count"] = _count_assigned_components(store, developer_id)
    return record


def delete_developer(store: dict[str, Any], developer_id: str) -> bool:
    if developer_id not in store[DEVELOPERS]:
        return False
    
    del store[DEVELOPERS][developer_id]
    
    for comp in store[COMPONENTS].values():
        if comp.get("assignee_id") == developer_id:
            comp["assignee_id"] = None
    
    for task in store[MIGRATION_TASKS].values():
        if task.get("developer_id") == developer_id:
            task["developer_id"] = None
    
    return True


# Migration Task Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> Union[dict, str]:
    if data.component_id not in store[COMPONENTS]:
        return "component_not_found"
    
    if data.developer_id and data.developer_id not in store[DEVELOPERS]:
        return "developer_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "todo",
        "created_at": now,
        "updated_at": now,
    }
    record["component_name"] = _get_component_name(store, data.component_id)
    record["developer_name"] = _get_developer_name(store, data.developer_id)
    record["is_overdue"] = _is_overdue(record)
    store[MIGRATION_TASKS][record_id] = record
    return record


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    record["developer_name"] = _get_developer_name(store, record.get("developer_id"))
    record["is_overdue"] = _is_overdue(record)
    return record


def get_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    developer_id: Optional[str] = None,
    phase: Optional[str] = None,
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
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if developer_id:
        items = [i for i in items if i.get("developer_id") == developer_id]
    
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
        item["developer_name"] = _get_developer_name(store, item.get("developer_id"))
        item["is_overdue"] = _is_overdue(item)
    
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


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Union[dict, str, None]:
    record = store[MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data:
        if update_data["component_id"] not in store[COMPONENTS]:
            return "component_not_found"
    
    if "developer_id" in update_data:
        new_dev = update_data["developer_id"]
        if new_dev and new_dev not in store[DEVELOPERS]:
            return "developer_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    record["developer_name"] = _get_developer_name(store, record.get("developer_id"))
    record["is_overdue"] = _is_overdue(record)
    return record


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[MIGRATION_TASKS]:
        return False
    del store[MIGRATION_TASKS][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS].values())
    developers = list(store[DEVELOPERS].values())
    tasks = list(store[MIGRATION_TASKS].values())
    
    total_components = len(components)
    
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "testing": 0,
        "completed": 0,
    }
    for c in components:
        status = c.get("status", "pending")
        if status in components_by_status:
            components_by_status[status] += 1
    
    components_by_state_type = {
        "redux": 0,
        "context_api": 0,
        "local_state": 0,
    }
    for c in components:
        st = c.get("state_type")
        if st in components_by_state_type:
            components_by_state_type[st] += 1
    
    total_estimated_hours = sum(c.get("estimated_hours", 0) or 0 for c in components)
    total_actual_hours = sum(c.get("actual_hours", 0) or 0 for c in components)
    
    completed_count = components_by_status.get("completed", 0)
    completion_percentage = (completed_count / total_components * 100) if total_components > 0 else 0.0
    
    active_developers = sum(1 for d in developers if d.get("is_active", False))
    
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
    
    overdue_tasks_count = sum(1 for t in tasks if _is_overdue(t))
    
    return {
        "total_components": total_components,
        "components_by_status": components_by_status,
        "components_by_state_type": components_by_state_type,
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
        "completion_percentage": round(completion_percentage, 2),
        "active_developers": active_developers,
        "tasks_by_status": tasks_by_status,
        "overdue_tasks_count": overdue_tasks_count,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[DEVELOPERS]:
        return
    
    dev1_id = str(uuid.uuid4())
    dev2_id = str(uuid.uuid4())
    dev3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[DEVELOPERS][dev1_id] = {
        "id": dev1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "skill_level": "senior",
        "angular_experience": True,
        "react_experience": True,
        "max_weekly_hours": 40,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEVELOPERS][dev2_id] = {
        "id": dev2_id,
        "name": "Marcus Johnson",
        "email": "marcus.johnson@company.com",
        "skill_level": "mid",
        "angular_experience": False,
        "react_experience": True,
        "max_weekly_hours": 40,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[DEVELOPERS][dev3_id] = {
        "id": dev3_id,
        "name": "Emily Rodriguez",
        "email": "emily.rodriguez@company.com",
        "skill_level": "lead",
        "angular_experience": True,
        "react_experience": True,
        "max_weekly_hours": 35,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    comp1_id = str(uuid.uuid4())
    comp2_id = str(uuid.uuid4())
    comp3_id = str(uuid.uuid4())
    comp4_id = str(uuid.uuid4())
    
    store[COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "UserDashboard",
        "description": "Main user dashboard with Redux state management",
        "component_type": "class",
        "state_type": "redux",
        "complexity": 8,
        "estimated_hours": 40.0,
        "actual_hours": None,
        "priority": "critical",
        "status": "in_progress",
        "dependent_components": 5,
        "assignee_id": dev1_id,
        "notes": "Complex component with multiple child components",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "NavigationBar",
        "description": "Top navigation component with context API",
        "component_type": "functional",
        "state_type": "context_api",
        "complexity": 4,
        "estimated_hours": 16.0,
        "actual_hours": 12.0,
        "priority": "high",
        "status": "migrated",
        "dependent_components": 2,
        "assignee_id": dev2_id,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "LoginForm",
        "description": "Authentication login form with local state",
        "component_type": "functional",
        "state_type": "local_state",
        "complexity": 3,
        "estimated_hours": 8.0,
        "actual_hours": 8.0,
        "priority": "high",
        "status": "completed",
        "dependent_components": 0,
        "assignee_id": dev3_id,
        "notes": "Migration completed and tested",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "DataTable",
        "description": "Reusable data table component with Redux integration",
        "component_type": "class",
        "state_type": "redux",
        "complexity": 7,
        "estimated_hours": 32.0,
        "actual_hours": None,
        "priority": "medium",
        "status": "pending",
        "dependent_components": 3,
        "assignee_id": None,
        "notes": "Waiting for UserDashboard migration",
        "created_at": now,
        "updated_at": now,
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    
    store[MIGRATION_TASKS][task1_id] = {
        "id": task1_id,
        "title": "Set up Angular module structure for UserDashboard",
        "description": "Create the Angular module, component scaffolding and service files",
        "component_id": comp1_id,
        "developer_id": dev1_id,
        "phase": "foundation",
        "status": "done",
        "due_date": date.today() - timedelta(days=5),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MIGRATION_TASKS][task2_id] = {
        "id": task2_id,
        "title": "Migrate Redux state to NgRx store",
        "description": "Convert Redux actions, reducers and selectors to NgRx patterns",
        "component_id": comp1_id,
        "developer_id": dev1_id,
        "phase": "state_management",
        "status": "in_progress",
        "due_date": date.today() + timedelta(days=7),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MIGRATION_TASKS][task3_id] = {
        "id": task3_id,
        "title": "Write unit tests for NavigationBar",
        "description": "Create Jasmine/Karma tests for the migrated component",
        "component_id": comp2_id,
        "developer_id": dev2_id,
        "phase": "testing",
        "status": "todo",
        "due_date": date.today() - timedelta(days=2),
        "created_at": now,
        "updated_at": now,
    }
    
    store[MIGRATION_TASKS][task4_id] = {
        "id": task4_id,
        "title": "Performance optimization for LoginForm",
        "description": "Implement OnPush change detection and lazy loading",
        "component_id": comp3_id,
        "developer_id": dev3_id,
        "phase": "optimization",
        "status": "review",
        "due_date": date.today() + timedelta(days=3),
        "created_at": now,
        "updated_at": now,
    }