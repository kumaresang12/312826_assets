import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TaskCreate, TaskUpdate,
    PhaseUpdateRequest,
    ComponentsByStatus, ComponentsByType, ComponentsByStateManagement,
    TasksByStatus
)
from src.database import get_store

_COMPONENTS = "components"
_TASKS = "tasks"
_PHASES = "phases"

# Task counter for sequential task numbers
_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "migration_status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: str = None,
    component_type: str = None,
    state_management: str = None,
    migration_status: str = None,
    migration_phase: int = None,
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
    
    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    # Filter by state_management
    if state_management:
        items = [i for i in items if i.get("state_management") == state_management]
    
    # Filter by migration_status
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    # Filter by migration_phase
    if migration_phase is not None:
        items = [i for i in items if i.get("migration_phase") == migration_phase]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"critical": 4, "high": 3, "medium": 2, "low": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    # Update only allowed fields (component_type, state_management, react_path, migration_phase are immutable)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field not in ["component_type", "state_management", "react_path", "migration_phase"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete all associated tasks
    tasks_to_delete = [
        task_id for task_id, task in store[_TASKS].items()
        if task.get("component_id") == component_id
    ]
    for task_id in tasks_to_delete:
        del store[_TASKS][task_id]
    
    del store[_COMPONENTS][component_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify component exists
    if data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "status": "todo",
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS][record_id] = record
    
    # Add component_name and is_overdue for response
    component = store[_COMPONENTS].get(data.component_id)
    record["component_name"] = component["name"] if component else ""
    record["is_overdue"] = _is_task_overdue(record)
    
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    
    # Add component_name and is_overdue
    component = store[_COMPONENTS].get(task.get("component_id"))
    result = {**task}
    result["component_name"] = component["name"] if component else ""
    result["is_overdue"] = _is_task_overdue(task)
    return result


def _is_task_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    component_id: str = None,
    status: str = None,
    priority: str = None,
    assignee: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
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
    if sort_by == "priority":
        priority_order = {"critical": 4, "high": 3, "medium": 2, "low": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Add component_name and is_overdue to each item
    enriched_items = []
    for item in items:
        component = store[_COMPONENTS].get(item.get("component_id"))
        enriched = {**item}
        enriched["component_name"] = component["name"] if component else ""
        enriched["is_overdue"] = _is_task_overdue(item)
        enriched_items.append(enriched)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    # Update only allowed fields (task_number and component_id are immutable)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field not in ["task_number", "component_id"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add component_name and is_overdue for response
    component = store[_COMPONENTS].get(record.get("component_id"))
    result = {**record}
    result["component_name"] = component["name"] if component else ""
    result["is_overdue"] = _is_task_overdue(record)
    return result


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS]:
        return False
    del store[_TASKS][task_id]
    return True


# Phase functions
def _compute_phase_stats(store: dict[str, Any], phase_number: int) -> dict:
    components = list(store[_COMPONENTS].values())
    total = sum(1 for c in components if c.get("migration_phase") == phase_number)
    completed = sum(1 for c in components if c.get("migration_phase") == phase_number and c.get("migration_status") == "completed")
    progress = (completed / total * 100) if total > 0 else 0
    return {
        "total_components": total,
        "completed_components": completed,
        "progress_percentage": round(progress, 2),
    }


def list_phases(store: dict[str, Any]) -> list:
    phases = list(store[_PHASES].values())
    phases.sort(key=lambda p: p.get("phase_number", 0))
    
    result = []
    for phase in phases:
        stats = _compute_phase_stats(store, phase.get("phase_number"))
        result.append({**phase, **stats})
    return result


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    phase = store[_PHASES].get(phase_id)
    if not phase:
        return None
    
    stats = _compute_phase_stats(store, phase.get("phase_number"))
    return {**phase, **stats}


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdateRequest) -> Optional[dict]:
    record = store[_PHASES].get(phase_id)
    if not record:
        return None
    
    # Only update status and notes (phase_number, name, start_week, end_week are immutable)
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ["status", "notes"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    stats = _compute_phase_stats(store, record.get("phase_number"))
    return {**record, **stats}


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    tasks = list(store[_TASKS].values())
    phases = list(store[_PHASES].values())
    
    total_components = len(components)
    
    # Components by status
    by_status = {"pending": 0, "in_progress": 0, "completed": 0, "blocked": 0}
    for c in components:
        status = c.get("migration_status", "pending")
        if status in by_status:
            by_status[status] += 1
    
    # Components by type
    by_type = {"functional": 0, "class_based": 0}
    for c in components:
        ctype = c.get("component_type")
        if ctype == "functional":
            by_type["functional"] += 1
        elif ctype == "class-based":
            by_type["class_based"] += 1
    
    # Components by state management
    by_state = {"redux": 0, "context": 0, "local": 0}
    for c in components:
        sm = c.get("state_management")
        if sm in by_state:
            by_state[sm] += 1
    
    # Average TypeScript coverage
    if total_components > 0:
        avg_coverage = sum(c.get("typescript_coverage", 0) for c in components) / total_components
    else:
        avg_coverage = 0
    
    # Tasks stats
    total_tasks = len(tasks)
    tasks_by_status = {"todo": 0, "in_progress": 0, "review": 0, "completed": 0}
    overdue_tasks = 0
    today = date.today()
    
    for t in tasks:
        status = t.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        
        if _is_task_overdue(t):
            overdue_tasks += 1
    
    # Current phase (first phase that is in_progress, or first not_started)
    phases_sorted = sorted(phases, key=lambda p: p.get("phase_number", 0))
    current_phase = 1
    for p in phases_sorted:
        if p.get("status") == "in_progress":
            current_phase = p.get("phase_number", 1)
            break
        elif p.get("status") == "not_started":
            current_phase = p.get("phase_number", 1)
            break
    
    # Overall progress (percentage of completed components)
    if total_components > 0:
        overall_progress = (by_status["completed"] / total_components) * 100
    else:
        overall_progress = 0
    
    return {
        "total_components": total_components,
        "components_by_status": ComponentsByStatus(**by_status),
        "components_by_type": ComponentsByType(**by_type),
        "components_by_state_management": ComponentsByStateManagement(**by_state),
        "average_typescript_coverage": round(avg_coverage, 2),
        "total_tasks": total_tasks,
        "tasks_by_status": TasksByStatus(**tasks_by_status),
        "overdue_tasks": overdue_tasks,
        "current_phase": current_phase,
        "overall_progress": round(overall_progress, 2),
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed phases first (8 predefined migration phases)
    if not store[_PHASES]:
        phases_data = [
            {"phase_number": 1, "name": "Setup & Preparation", "description": "Set up Angular project, configure build tools, establish code patterns", "start_week": 1, "end_week": 2, "status": "completed"},
            {"phase_number": 2, "name": "Core Infrastructure", "description": "Migrate core services, state management setup, routing configuration", "start_week": 3, "end_week": 5, "status": "in_progress"},
            {"phase_number": 3, "name": "Shared Components", "description": "Migrate reusable UI components, design system elements", "start_week": 6, "end_week": 8, "status": "not_started"},
            {"phase_number": 4, "name": "Authentication Module", "description": "Migrate auth flows, user management, session handling", "start_week": 9, "end_week": 11, "status": "not_started"},
            {"phase_number": 5, "name": "Dashboard Features", "description": "Migrate dashboard views, charts, analytics components", "start_week": 12, "end_week": 15, "status": "not_started"},
            {"phase_number": 6, "name": "Forms & Data Entry", "description": "Migrate complex forms, validation, data submission flows", "start_week": 16, "end_week": 19, "status": "not_started"},
            {"phase_number": 7, "name": "Integration & Testing", "description": "Integration testing, E2E tests, performance optimization", "start_week": 20, "end_week": 23, "status": "not_started"},
            {"phase_number": 8, "name": "Final Migration & Cleanup", "description": "Final component migration, legacy code removal, documentation", "start_week": 24, "end_week": 26, "status": "not_started"},
        ]
        for p in phases_data:
            phase_id = str(uuid.uuid4())
            now = datetime.utcnow()
            store[_PHASES][phase_id] = {
                "id": phase_id,
                **p,
                "notes": None,
                "created_at": now,
                "updated_at": now,
            }
    
    # Seed components
    if not store[_COMPONENTS]:
        from src.schemas import ComponentCreate
        
        components_data = [
            ComponentCreate(
                name="UserProfileCard",
                description="Displays user profile information with avatar and stats",
                component_type="functional",
                state_management="redux",
                react_path="src/components/user/ProfileCard.tsx",
                angular_path="src/app/components/user/profile-card",
                migration_phase=2,
                priority="high",
                typescript_coverage=85.5,
                notes="Uses Redux for user state, needs NgRx migration"
            ),
            ComponentCreate(
                name="NavigationSidebar",
                description="Main application navigation sidebar with collapsible sections",
                component_type="functional",
                state_management="context",
                react_path="src/components/layout/Sidebar.tsx",
                angular_path="src/app/components/layout/sidebar",
                migration_phase=2,
                priority="critical",
                typescript_coverage=92.0,
                notes="Context API for collapse state, consider Angular services"
            ),
            ComponentCreate(
                name="DataTable",
                description="Generic data table with sorting, filtering, and pagination",
                component_type="class-based",
                state_management="local",
                react_path="src/components/common/DataTable.tsx",
                angular_path=None,
                migration_phase=3,
                priority="high",
                typescript_coverage=78.0,
                notes="Complex class component, consider Angular CDK Table"
            ),
            ComponentCreate(
                name="LoginForm",
                description="User authentication login form with validation",
                component_type="functional",
                state_management="redux",
                react_path="src/components/auth/LoginForm.tsx",
                angular_path=None,
                migration_phase=4,
                priority="critical",
                typescript_coverage=95.0,
                notes="Uses Formik, migrate to Angular Reactive Forms"
            ),
            ComponentCreate(
                name="ChartWidget",
                description="Dashboard chart widget supporting multiple chart types",
                component_type="functional",
                state_management="local",
                react_path="src/components/dashboard/ChartWidget.tsx",
                angular_path=None,
                migration_phase=5,
                priority="medium",
                typescript_coverage=65.0,
                notes="Uses Recharts, evaluate ngx-charts for Angular"
            ),
        ]
        
        for comp_data in components_data:
            create_component(store, comp_data)
        
        # Update some components to have different statuses
        components = list(store[_COMPONENTS].values())
        if len(components) >= 2:
            components[0]["migration_status"] = "in_progress"
            components[1]["migration_status"] = "completed"
    
    # Seed tasks
    if not store[_TASKS]:
        from src.schemas import TaskCreate
        from datetime import timedelta
        
        component_ids = list(store[_COMPONENTS].keys())
        
        if component_ids:
            tasks_data = [
                TaskCreate(
                    title="Set up NgRx store structure",
                    description="Create NgRx store, actions, reducers, and effects for user state management",
                    component_id=component_ids[0],
                    priority="high",
                    assignee="Alice Chen",
                    due_date=date.today() + timedelta(days=7),
                    estimated_hours=16.0
                ),
                TaskCreate(
                    title="Migrate ProfileCard template",
                    description="Convert React JSX to Angular template syntax",
                    component_id=component_ids[0],
                    priority="medium",
                    assignee="Bob Smith",
                    due_date=date.today() + timedelta(days=14),
                    estimated_hours=8.0
                ),
                TaskCreate(
                    title="Create Angular sidebar service",
                    description="Replace Context API with Angular service for sidebar state",
                    component_id=component_ids[1],
                    priority="high",
                    assignee="Alice Chen",
                    due_date=date.today() - timedelta(days=2),  # Overdue
                    estimated_hours=12.0
                ),
                TaskCreate(
                    title="Implement DataTable component",
                    description="Create Angular version of DataTable using Angular Material",
                    component_id=component_ids[2],
                    priority="high",
                    assignee="Carol Davis",
                    due_date=date.today() + timedelta(days=21),
                    estimated_hours=24.0
                ),
                TaskCreate(
                    title="Write unit tests for LoginForm",
                    description="Create comprehensive unit tests for the migrated login form",
                    component_id=component_ids[3],
                    priority="medium",
                    assignee="Bob Smith",
                    due_date=date.today() + timedelta(days=30),
                    estimated_hours=10.0
                ),
            ]
            
            for task_data in tasks_data:
                create_task(store, task_data)
            
            # Update some tasks to have different statuses
            tasks = list(store[_TASKS].values())
            if len(tasks) >= 3:
                tasks[0]["status"] = "in_progress"
                tasks[0]["actual_hours"] = 8.0
                tasks[1]["status"] = "review"
                tasks[1]["actual_hours"] = 7.5