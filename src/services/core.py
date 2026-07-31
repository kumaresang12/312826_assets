import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    MigrationTaskCreate, MigrationTaskUpdate,
)
from src.database import get_store

_COMPONENTS = "components"
_TEAM_MEMBERS = "team_members"
_MIGRATION_TASKS = "migration_tasks"


# Helper functions
def _get_team_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    if not member_id:
        return None
    member = store[_TEAM_MEMBERS].get(member_id)
    return member["name"] if member else None


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    if not component_id:
        return None
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


def _is_overdue(task: dict) -> bool:
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_MIGRATION_TASKS])
    return f"TASK-{count + 1:03d}"


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    enriched = dict(component)
    enriched["assigned_to_name"] = _get_team_member_name(store, component.get("assigned_to"))
    return enriched


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    enriched["assigned_to_name"] = _get_team_member_name(store, task.get("assigned_to"))
    enriched["component_name"] = _get_component_name(store, task.get("component_id"))
    enriched["is_overdue"] = _is_overdue(task)
    return enriched


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for duplicate name
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == data.name.lower():
            return None
    
    # Validate assigned_to if provided
    if data.assigned_to and data.assigned_to not in store[_TEAM_MEMBERS]:
        return {"error": "assigned_to_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[_COMPONENTS].get(component_id)
    if not component:
        return None
    return _enrich_component(store, component)


def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: str = None,
    assigned_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with assigned_to_name
    enriched_items = [_enrich_component(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for comp_id, comp in store[_COMPONENTS].items():
            if comp_id != component_id and comp["name"].lower() == update_data["name"].lower():
                return {"error": "duplicate_name"}
    
    # Validate assigned_to if provided
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[_TEAM_MEMBERS]:
            return {"error": "assigned_to_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Set component_id to NULL in migration tasks
    for task in store[_MIGRATION_TASKS].values():
        if task.get("component_id") == component_id:
            task["component_id"] = None
    
    del store[_COMPONENTS][component_id]
    return True


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    # Check for duplicate email
    for member in store[_TEAM_MEMBERS].values():
        if member["email"].lower() == data.email.lower():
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
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    return store[_TEAM_MEMBERS].get(member_id)


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    certification_status: str = None,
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
            if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by certification_status
    if certification_status:
        items = [i for i in items if i.get("certification_status") == certification_status]
    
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
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate email if email is being updated
    if "email" in update_data:
        for mid, member in store[_TEAM_MEMBERS].items():
            if mid != member_id and member["email"].lower() == update_data["email"].lower():
                return {"error": "duplicate_email"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    # Set assigned_to to NULL in components
    for component in store[_COMPONENTS].values():
        if component.get("assigned_to") == member_id:
            component["assigned_to"] = None
    
    # Set assigned_to to NULL in migration tasks
    for task in store[_MIGRATION_TASKS].values():
        if task.get("assigned_to") == member_id:
            task["assigned_to"] = None
    
    del store[_TEAM_MEMBERS][member_id]
    return True


# Migration Task Functions
def create_migration_task(store: dict[str, Any], data: MigrationTaskCreate) -> dict:
    # Validate component_id if provided
    if data.component_id and data.component_id not in store[_COMPONENTS]:
        return {"error": "component_not_found"}
    
    # Validate assigned_to if provided
    if data.assigned_to and data.assigned_to not in store[_TEAM_MEMBERS]:
        return {"error": "assigned_to_not_found"}
    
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
    store[_MIGRATION_TASKS][record_id] = record
    return _enrich_task(store, record)


def get_migration_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_MIGRATION_TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_migration_tasks(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority: str = None,
    component_id: str = None,
    assigned_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_MIGRATION_TASKS].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich tasks
    enriched_items = [_enrich_task(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_task(store: dict[str, Any], task_id: str, data: MigrationTaskUpdate) -> Optional[dict]:
    record = store[_MIGRATION_TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate component_id if provided
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return {"error": "component_not_found"}
    
    # Validate assigned_to if provided
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[_TEAM_MEMBERS]:
            return {"error": "assigned_to_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_migration_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_MIGRATION_TASKS]:
        return False
    del store[_MIGRATION_TASKS][task_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    tasks = list(store[_MIGRATION_TASKS].values())
    team_members = list(store[_TEAM_MEMBERS].values())
    
    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_blocked = sum(1 for c in components if c.get("status") == "blocked")
    
    completion_percentage = (components_completed / total_components * 100) if total_components > 0 else 0.0
    
    total_tasks = len(tasks)
    tasks_completed = sum(1 for t in tasks if t.get("status") == "done")
    tasks_overdue = sum(1 for t in tasks if _is_overdue(t))
    
    team_members_active = sum(1 for m in team_members if m.get("is_active", True))
    team_members_certified = sum(1 for m in team_members if m.get("certification_status") == "certified")
    
    total_estimated_hours = sum(c.get("estimated_hours", 0) or 0 for c in components)
    total_actual_hours = sum(c.get("actual_hours", 0) or 0 for c in components)
    
    return {
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_blocked": components_blocked,
        "completion_percentage": round(completion_percentage, 2),
        "total_tasks": total_tasks,
        "tasks_completed": tasks_completed,
        "tasks_overdue": tasks_overdue,
        "team_members_active": team_members_active,
        "team_members_certified": team_members_certified,
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_TEAM_MEMBERS]:
        return  # Already seeded
    
    # Create team members
    member1_id = str(uuid.uuid4())
    member2_id = str(uuid.uuid4())
    member3_id = str(uuid.uuid4())
    member4_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_TEAM_MEMBERS][member1_id] = {
        "id": member1_id,
        "name": "Sarah Chen",
        "email": "sarah.chen@company.com",
        "role": "migration_lead",
        "certification_status": "certified",
        "skills": "React, TypeScript, Angular, System Architecture",
        "availability_hours_per_week": 40,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member2_id] = {
        "id": member2_id,
        "name": "James Rodriguez",
        "email": "james.rodriguez@company.com",
        "role": "technical_lead",
        "certification_status": "certified",
        "skills": "React, Redux, Testing, Performance Optimization",
        "availability_hours_per_week": 35,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member3_id] = {
        "id": member3_id,
        "name": "Emily Watson",
        "email": "emily.watson@company.com",
        "role": "engineer",
        "certification_status": "in_progress",
        "skills": "Angular, JavaScript, CSS, HTML",
        "availability_hours_per_week": 40,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][member4_id] = {
        "id": member4_id,
        "name": "Michael Park",
        "email": "michael.park@company.com",
        "role": "contractor",
        "certification_status": "not_started",
        "skills": "React, Node.js, GraphQL",
        "availability_hours_per_week": 30,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create components
    comp1_id = str(uuid.uuid4())
    comp2_id = str(uuid.uuid4())
    comp3_id = str(uuid.uuid4())
    comp4_id = str(uuid.uuid4())
    comp5_id = str(uuid.uuid4())
    
    store[_COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "User Dashboard",
        "description": "Main user dashboard with analytics widgets and activity feed",
        "angular_path": "src/app/features/dashboard",
        "react_path": "src/features/dashboard",
        "status": "in_progress",
        "phase": "feature_migration",
        "complexity": "high",
        "estimated_hours": 80,
        "actual_hours": 45,
        "assigned_to": member1_id,
        "test_coverage": 65.5,
        "notes": "Complex state management requires careful migration of NgRx to Redux",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "Authentication Module",
        "description": "Login, registration, password reset, and session management",
        "angular_path": "src/app/core/auth",
        "react_path": "src/core/auth",
        "status": "completed",
        "phase": "foundation",
        "complexity": "medium",
        "estimated_hours": 40,
        "actual_hours": 38,
        "assigned_to": member2_id,
        "test_coverage": 92.0,
        "notes": "Successfully migrated with improved error handling",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "Data Table Component",
        "description": "Reusable data table with sorting, filtering, and pagination",
        "angular_path": "src/app/shared/components/data-table",
        "react_path": None,
        "status": "not_started",
        "phase": "feature_migration",
        "complexity": "medium",
        "estimated_hours": 60,
        "actual_hours": None,
        "assigned_to": member3_id,
        "test_coverage": None,
        "notes": "Consider using TanStack Table for React implementation",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "Notification Service",
        "description": "Toast notifications and alert system",
        "angular_path": "src/app/core/services/notification",
        "react_path": "src/core/services/notification",
        "status": "in_review",
        "phase": "foundation",
        "complexity": "low",
        "estimated_hours": 16,
        "actual_hours": 14,
        "assigned_to": member4_id,
        "test_coverage": 88.0,
        "notes": "Awaiting code review approval",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp5_id] = {
        "id": comp5_id,
        "name": "Payment Processing",
        "description": "Credit card and payment gateway integration",
        "angular_path": "src/app/features/payments",
        "react_path": None,
        "status": "blocked",
        "phase": "critical_path",
        "complexity": "high",
        "estimated_hours": 120,
        "actual_hours": 20,
        "assigned_to": member1_id,
        "test_coverage": 15.0,
        "notes": "Blocked: Waiting for updated Stripe SDK documentation",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create migration tasks
    today = date.today()
    
    task1_id = str(uuid.uuid4())
    store[_MIGRATION_TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Set up React project structure",
        "description": "Initialize React app with TypeScript, configure build tools, and set up folder structure",
        "component_id": None,
        "status": "done",
        "priority": "critical",
        "assigned_to": member1_id,
        "due_date": today - timedelta(days=14),
        "estimated_hours": 8,
        "actual_hours": 6,
        "created_at": now,
        "updated_at": now,
    }
    
    task2_id = str(uuid.uuid4())
    store[_MIGRATION_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Migrate dashboard state management",
        "description": "Convert NgRx store to Redux Toolkit with proper TypeScript types",
        "component_id": comp1_id,
        "status": "in_progress",
        "priority": "high",
        "assigned_to": member1_id,
        "due_date": today + timedelta(days=7),
        "estimated_hours": 24,
        "actual_hours": 12,
        "created_at": now,
        "updated_at": now,
    }
    
    task3_id = str(uuid.uuid4())
    store[_MIGRATION_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Write unit tests for auth module",
        "description": "Create comprehensive test suite using Jest and React Testing Library",
        "component_id": comp2_id,
        "status": "done",
        "priority": "medium",
        "assigned_to": member2_id,
        "due_date": today - timedelta(days=5),
        "estimated_hours": 16,
        "actual_hours": 18,
        "created_at": now,
        "updated_at": now,
    }
    
    task4_id = str(uuid.uuid4())
    store[_MIGRATION_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Research TanStack Table integration",
        "description": "Evaluate TanStack Table features and create proof of concept",
        "component_id": comp3_id,
        "status": "todo",
        "priority": "low",
        "assigned_to": member3_id,
        "due_date": today + timedelta(days=14),
        "estimated_hours": 8,
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    
    task5_id = str(uuid.uuid4())
    store[_MIGRATION_TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Review notification service PR",
        "description": "Code review for notification service migration",
        "component_id": comp4_id,
        "status": "in_review",
        "priority": "medium",
        "assigned_to": member2_id,
        "due_date": today + timedelta(days=2),
        "estimated_hours": 4,
        "actual_hours": 2,
        "created_at": now,
        "updated_at": now,
    }
    
    task6_id = str(uuid.uuid4())
    store[_MIGRATION_TASKS][task6_id] = {
        "id": task6_id,
        "task_number": "TASK-006",
        "title": "Contact Stripe support for SDK docs",
        "description": "Reach out to Stripe developer relations for updated React SDK documentation",
        "component_id": comp5_id,
        "status": "blocked",
        "priority": "critical",
        "assigned_to": member1_id,
        "due_date": today - timedelta(days=3),
        "estimated_hours": 2,
        "actual_hours": 1,
        "created_at": now,
        "updated_at": now,
    }