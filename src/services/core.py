import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
)

COMPONENTS_COLLECTION = "components"
TEAM_MEMBERS_COLLECTION = "team_members"
MIGRATION_TASKS_COLLECTION = "migration_tasks"


# Helper functions
def _get_team_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    if not member_id:
        return None
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    return member["name"] if member else None


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    if not component_id:
        return None
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else None


def _is_overdue(due_date: Optional[date], status: str) -> bool:
    if not due_date or status == "done":
        return False
    today = date.today()
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    return due_date < today


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[MIGRATION_TASKS_COLLECTION])
    return f"TASK-{count + 1:03d}"


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for member_id, member in store[TEAM_MEMBERS_COLLECTION].items():
        if member["email"].lower() == email.lower() and member_id != exclude_id:
            return True
    return False


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    if data.assigned_to_id and data.assigned_to_id not in store[TEAM_MEMBERS_COLLECTION]:
        return {"error": True, "status_code": 404, "message": "Assigned team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "assigned_to_name": _get_team_member_name(store, data.assigned_to_id),
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    record["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return record


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    component_type: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    
    # Add assigned_to_name
    for item in items:
        item["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to_id"))
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assigned_to_id" in update_data:
        if update_data["assigned_to_id"] and update_data["assigned_to_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": True, "status_code": 404, "message": "Assigned team member not found"}
    
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Set component_id to None on related MigrationTasks
    for task in store[MIGRATION_TASKS_COLLECTION].values():
        if task.get("component_id") == component_id:
            task["component_id"] = None
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# TeamMember Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    if _email_exists(store, data.email):
        return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store[TEAM_MEMBERS_COLLECTION].get(member_id)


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
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    
    # Filters
    if role:
        items = [i for i in items if i.get("role") == role]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"].lower() != record["email"].lower():
        if _email_exists(store, update_data["email"], member_id):
            return {"error": True, "status_code": 422, "message": "Email already exists"}
    
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set assigned_to_id to None on related Components and MigrationTasks
    for component in store[COMPONENTS_COLLECTION].values():
        if component.get("assigned_to_id") == member_id:
            component["assigned_to_id"] = None
    
    for task in store[MIGRATION_TASKS_COLLECTION].values():
        if task.get("assigned_to_id") == member_id:
            task["assigned_to_id"] = None
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# MigrationTask Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    if data.component_id and data.component_id not in store[COMPONENTS_COLLECTION]:
        return {"error": True, "status_code": 404, "message": "Component not found"}
    if data.assigned_to_id and data.assigned_to_id not in store[TEAM_MEMBERS_COLLECTION]:
        return {"error": True, "status_code": 404, "message": "Assigned team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "component_name": _get_component_name(store, data.component_id),
        "assigned_to_name": _get_team_member_name(store, data.assigned_to_id),
        "is_overdue": _is_overdue(data.due_date, data.status or "backlog"),
        "created_at": now,
        "updated_at": now,
    }
    store[MIGRATION_TASKS_COLLECTION][record_id] = record
    return record


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[MIGRATION_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    record["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    record["is_overdue"] = _is_overdue(record.get("due_date"), record.get("status", "backlog"))
    return record


def get_migration_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    assigned_to_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[MIGRATION_TASKS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    
    # Add computed fields
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
        item["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to_id"))
        item["is_overdue"] = _is_overdue(item.get("due_date"), item.get("status", "backlog"))
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[MIGRATION_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data:
        if update_data["component_id"] and update_data["component_id"] not in store[COMPONENTS_COLLECTION]:
            return {"error": True, "status_code": 404, "message": "Component not found"}
    
    if "assigned_to_id" in update_data:
        if update_data["assigned_to_id"] and update_data["assigned_to_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": True, "status_code": 404, "message": "Assigned team member not found"}
    
    for field, value in update_data.items():
        if field not in ["id", "task_number", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    record["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    record["is_overdue"] = _is_overdue(record.get("due_date"), record.get("status", "backlog"))
    return record


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[MIGRATION_TASKS_COLLECTION]:
        return False
    del store[MIGRATION_TASKS_COLLECTION][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    tasks = list(store[MIGRATION_TASKS_COLLECTION].values())
    team_members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Components by status
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "migrated": 0,
        "testing": 0,
        "deployed": 0,
    }
    for comp in components:
        status = comp.get("status")
        if status in components_by_status:
            components_by_status[status] += 1
    
    # Tasks by status
    tasks_by_status = {
        "backlog": 0,
        "todo": 0,
        "in_progress": 0,
        "review": 0,
        "done": 0,
    }
    overdue_count = 0
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        if _is_overdue(task.get("due_date"), status or "backlog"):
            overdue_count += 1
    
    # Active team members and FTE
    active_members = [m for m in team_members if m.get("is_active")]
    total_fte = sum(m.get("fte_allocation", 0) for m in active_members)
    
    return {
        "total_components": len(components),
        "components_by_status": components_by_status,
        "total_tasks": len(tasks),
        "tasks_by_status": tasks_by_status,
        "overdue_tasks": overdue_count,
        "active_team_members": len(active_members),
        "total_fte": round(total_fte, 2),
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[TEAM_MEMBERS_COLLECTION]:
        return  # Already seeded
    
    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="architect",
        fte_allocation=1.0,
        is_active=True,
        skills="React, Angular, TypeScript, System Design"
    ))
    
    member2 = create_team_member(store, TeamMemberCreate(
        name="James Wilson",
        email="james.wilson@company.com",
        role="senior_dev",
        fte_allocation=0.8,
        is_active=True,
        skills="React, Redux, Testing"
    ))
    
    member3 = create_team_member(store, TeamMemberCreate(
        name="Maria Garcia",
        email="maria.garcia@company.com",
        role="mid_dev",
        fte_allocation=1.0,
        is_active=True,
        skills="Angular, React, CSS"
    ))
    
    member4 = create_team_member(store, TeamMemberCreate(
        name="David Kim",
        email="david.kim@company.com",
        role="qa_engineer",
        fte_allocation=0.5,
        is_active=True,
        skills="Cypress, Jest, E2E Testing"
    ))
    
    # Create components
    comp1 = create_component(store, ComponentCreate(
        name="UserProfileCard",
        angular_path="src/app/components/user-profile-card",
        react_path="src/components/UserProfileCard",
        component_type="leaf",
        status="migrated",
        priority="high",
        complexity_score=3,
        assigned_to_id=member2["id"],
        notes="Simple presentation component, migrated successfully"
    ))
    
    comp2 = create_component(store, ComponentCreate(
        name="DashboardContainer",
        angular_path="src/app/containers/dashboard",
        react_path=None,
        component_type="container",
        status="in_progress",
        priority="critical",
        complexity_score=8,
        assigned_to_id=member1["id"],
        notes="Main dashboard with multiple child components"
    ))
    
    comp3 = create_component(store, ComponentCreate(
        name="AuthenticationModule",
        angular_path="src/app/modules/auth",
        react_path=None,
        component_type="feature_module",
        status="pending",
        priority="critical",
        complexity_score=9,
        assigned_to_id=None,
        notes="Includes login, logout, password reset, OAuth integration"
    ))
    
    comp4 = create_component(store, ComponentCreate(
        name="DataTableComponent",
        angular_path="src/app/shared/data-table",
        react_path="src/components/DataTable",
        component_type="leaf",
        status="testing",
        priority="medium",
        complexity_score=6,
        assigned_to_id=member3["id"],
        notes="Reusable table with sorting and filtering"
    ))
    
    # Create migration tasks
    from datetime import timedelta
    today = date.today()
    
    create_migration_task(store, MigrationTaskCreate(
        title="Setup React project structure",
        description="Initialize React app with TypeScript, configure build tools",
        status="done",
        component_id=None,
        assigned_to_id=member1["id"],
        estimated_hours=8.0,
        actual_hours=6.5,
        due_date=today - timedelta(days=14)
    ))
    
    create_migration_task(store, MigrationTaskCreate(
        title="Migrate UserProfileCard component",
        description="Convert Angular component to React functional component with hooks",
        status="done",
        component_id=comp1["id"],
        assigned_to_id=member2["id"],
        estimated_hours=4.0,
        actual_hours=3.5,
        due_date=today - timedelta(days=7)
    ))
    
    create_migration_task(store, MigrationTaskCreate(
        title="Implement Dashboard state management",
        description="Set up Redux store for dashboard data",
        status="in_progress",
        component_id=comp2["id"],
        assigned_to_id=member1["id"],
        estimated_hours=16.0,
        actual_hours=8.0,
        due_date=today + timedelta(days=5)
    ))
    
    create_migration_task(store, MigrationTaskCreate(
        title="Write unit tests for DataTable",
        description="Create Jest tests for DataTable sorting and filtering",
        status="review",
        component_id=comp4["id"],
        assigned_to_id=member4["id"],
        estimated_hours=6.0,
        actual_hours=5.0,
        due_date=today + timedelta(days=2)
    ))
    
    create_migration_task(store, MigrationTaskCreate(
        title="Plan Authentication module migration",
        description="Document migration strategy for auth module including OAuth flow",
        status="backlog",
        component_id=comp3["id"],
        assigned_to_id=None,
        estimated_hours=20.0,
        actual_hours=None,
        due_date=today + timedelta(days=21)
    ))