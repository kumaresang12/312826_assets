import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import ComponentCreate, ComponentUpdate, TaskCreate, TaskUpdate

_COMPONENTS = "components"
_TASKS = "tasks"
_ACTIVITIES = "activities"

PHASE_NAMES = {
    1: "Planning & Analysis",
    2: "Infrastructure Setup",
    3: "Core Components Migration",
    4: "Feature Components Migration",
    5: "State Management Migration",
    6: "Integration & Testing",
    7: "Performance Optimization",
    8: "Final Review & Deployment",
}

PROJECT_START_DATE = date(2024, 1, 1)
PROJECT_TOTAL_WEEKS = 24


def _check_component_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    name_lower = name.lower()
    for comp_id, comp in store[_COMPONENTS].items():
        if comp_id != exclude_id and comp.get("name", "").lower() == name_lower:
            return False
    return True


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    if not component_id:
        return None
    comp = store[_COMPONENTS].get(component_id)
    return comp.get("name") if comp else None


def _compute_is_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[_TASKS])
    return f"TSK-{count + 1:03d}"


def _create_activity(store: dict[str, Any], activity_type: str, entity_type: str, entity_id: str, entity_name: str, description: str) -> dict:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    activity = {
        "id": activity_id,
        "activity_type": activity_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "description": description,
        "timestamp": now,
    }
    store[_ACTIVITIES][activity_id] = activity
    return activity


# Component CRUD
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    if not _check_component_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    
    _create_activity(
        store,
        "component_created",
        "component",
        record_id,
        data.name,
        f"Component '{data.name}' created"
    )
    
    return record


def get_component(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(entity_id)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_type: Optional[str] = None,
    state_type: Optional[str] = None,
    migration_status: Optional[str] = None,
    phase: Optional[int] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    if state_type:
        items = [i for i in items if i.get("state_type") == state_type]
    
    if migration_status:
        items = [i for i in items if i.get("migration_status") == migration_status]
    
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def update_component(store: dict[str, Any], entity_id: str, data: ComponentUpdate) -> Union[Optional[dict], str]:
    record = store[_COMPONENTS].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record.get("name"):
        if not _check_component_name_unique(store, update_data["name"], entity_id):
            return "duplicate"
    
    old_status = record.get("migration_status")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    new_status = record.get("migration_status")
    if new_status == "completed" and old_status != "completed":
        _create_activity(
            store,
            "component_completed",
            "component",
            entity_id,
            record.get("name", ""),
            f"Component '{record.get('name')}' migration completed"
        )
    else:
        _create_activity(
            store,
            "component_updated",
            "component",
            entity_id,
            record.get("name", ""),
            f"Component '{record.get('name')}' updated"
        )
    
    return record


def delete_component(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store[_COMPONENTS]:
        return False
    
    for task in store[_TASKS].values():
        if task.get("component_id") == entity_id:
            task["component_id"] = None
    
    del store[_COMPONENTS][entity_id]
    return True


# Task CRUD
def create_task(store: dict[str, Any], data: TaskCreate) -> Union[dict, str]:
    if data.component_id:
        if data.component_id not in store[_COMPONENTS]:
            return "component_not_found"
    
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
    store[_TASKS][record_id] = record
    
    _create_activity(
        store,
        "task_created",
        "task",
        record_id,
        data.title,
        f"Task '{data.title}' created"
    )
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, data.component_id)
    result["is_overdue"] = _compute_is_overdue(record)
    
    return result


def get_task(store: dict[str, Any], entity_id: str) -> Optional[dict]:
    record = store[_TASKS].get(entity_id)
    if not record:
        return None
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["is_overdue"] = _compute_is_overdue(record)
    
    return result


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    component_id: Optional[str] = None,
    assignee: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if assignee:
        assignee_lower = assignee.lower()
        items = [i for i in items if assignee_lower in str(i.get("assignee", "")).lower()]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (datetime, date)):
            return val.isoformat() if hasattr(val, 'isoformat') else str(val)
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = []
    for item in paginated:
        result = dict(item)
        result["component_name"] = _get_component_name(store, item.get("component_id"))
        result["is_overdue"] = _compute_is_overdue(item)
        enriched.append(result)
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], entity_id: str, data: TaskUpdate) -> Union[Optional[dict], str]:
    record = store[_TASKS].get(entity_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return "component_not_found"
    
    old_status = record.get("status")
    
    for field, value in update_data.items():
        if field != "task_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    new_status = record.get("status")
    if new_status == "completed" and old_status != "completed":
        _create_activity(
            store,
            "task_completed",
            "task",
            entity_id,
            record.get("title", ""),
            f"Task '{record.get('title')}' completed"
        )
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["is_overdue"] = _compute_is_overdue(record)
    
    return result


def delete_task(store: dict[str, Any], entity_id: str) -> bool:
    if entity_id not in store[_TASKS]:
        return False
    del store[_TASKS][entity_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    tasks = list(store[_TASKS].values())
    
    total_components = len(components)
    completed_components = sum(1 for c in components if c.get("migration_status") == "completed")
    in_progress_components = sum(1 for c in components if c.get("migration_status") == "in_progress")
    blocked_components = sum(1 for c in components if c.get("migration_status") == "blocked")
    pending_components = sum(1 for c in components if c.get("migration_status") == "pending")
    
    overall_progress_percent = (completed_components / total_components * 100) if total_components > 0 else 0.0
    
    total_typescript = sum(c.get("typescript_coverage", 0) for c in components)
    typescript_coverage_percent = (total_typescript / total_components) if total_components > 0 else 0.0
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    overdue_tasks = sum(1 for t in tasks if _compute_is_overdue(t))
    
    today = date.today()
    weeks_elapsed = max(0, (today - PROJECT_START_DATE).days // 7)
    weeks_remaining = max(0, PROJECT_TOTAL_WEEKS - weeks_elapsed)
    
    current_phase = min(8, max(1, (weeks_elapsed // 3) + 1))
    
    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "blocked_components": blocked_components,
        "pending_components": pending_components,
        "overall_progress_percent": round(overall_progress_percent, 2),
        "typescript_coverage_percent": round(typescript_coverage_percent, 2),
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "current_phase": current_phase,
        "weeks_elapsed": weeks_elapsed,
        "weeks_remaining": weeks_remaining,
    }


def get_phase_progress(store: dict[str, Any]) -> list:
    components = list(store[_COMPONENTS].values())
    
    phases = []
    for phase_num in range(1, 9):
        phase_components = [c for c in components if c.get("phase") == phase_num]
        total = len(phase_components)
        completed = sum(1 for c in phase_components if c.get("migration_status") == "completed")
        progress = (completed / total * 100) if total > 0 else 0.0
        
        if total == 0:
            status = "not_started"
        elif completed == total:
            status = "completed"
        else:
            status = "in_progress"
        
        phases.append({
            "phase": phase_num,
            "phase_name": PHASE_NAMES.get(phase_num, f"Phase {phase_num}"),
            "total_components": total,
            "completed_components": completed,
            "progress_percent": round(progress, 2),
            "status": status,
        })
    
    return phases


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> list:
    activities = list(store[_ACTIVITIES].values())
    activities.sort(key=lambda a: a.get("timestamp", datetime.min), reverse=True)
    return activities[:limit]


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store[_COMPONENTS]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    comp1_id = str(uuid.uuid4())
    store[_COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "UserDashboard",
        "description": "Main user dashboard component with widgets and stats",
        "component_type": "functional",
        "state_type": "redux",
        "migration_status": "completed",
        "phase": 3,
        "priority": "high",
        "typescript_coverage": 95,
        "react_path": "src/components/UserDashboard",
        "angular_path": "src/app/components/user-dashboard",
        "notes": "Successfully migrated with full test coverage",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    comp2_id = str(uuid.uuid4())
    store[_COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "NavigationHeader",
        "description": "Top navigation bar with menus and user profile",
        "component_type": "functional",
        "state_type": "context",
        "migration_status": "in_progress",
        "phase": 2,
        "priority": "critical",
        "typescript_coverage": 75,
        "react_path": "src/components/NavigationHeader",
        "angular_path": "src/app/components/navigation-header",
        "notes": "Working on responsive design adaptation",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=2),
    }
    
    comp3_id = str(uuid.uuid4())
    store[_COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "DataTable",
        "description": "Reusable data table with sorting and filtering",
        "component_type": "class-based",
        "state_type": "local",
        "migration_status": "pending",
        "phase": 4,
        "priority": "medium",
        "typescript_coverage": 40,
        "react_path": "src/components/DataTable",
        "angular_path": None,
        "notes": "Complex component, needs thorough planning",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    
    comp4_id = str(uuid.uuid4())
    store[_COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "AuthenticationModule",
        "description": "Login, registration, and password reset flows",
        "component_type": "functional",
        "state_type": "redux",
        "migration_status": "blocked",
        "phase": 5,
        "priority": "critical",
        "typescript_coverage": 60,
        "react_path": "src/modules/Authentication",
        "angular_path": "src/app/modules/authentication",
        "notes": "Blocked by backend API changes",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    
    comp5_id = str(uuid.uuid4())
    store[_COMPONENTS][comp5_id] = {
        "id": comp5_id,
        "name": "ChartWidget",
        "description": "Analytics charts and graphs component",
        "component_type": "functional",
        "state_type": "local",
        "migration_status": "pending",
        "phase": 6,
        "priority": "low",
        "typescript_coverage": 30,
        "react_path": "src/components/ChartWidget",
        "angular_path": None,
        "notes": "Depends on D3.js library migration",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    
    task1_id = str(uuid.uuid4())
    store[_TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TSK-001",
        "title": "Set up Angular project structure",
        "description": "Initialize Angular workspace with proper folder structure and configurations",
        "status": "completed",
        "priority": "critical",
        "component_id": None,
        "assignee": "John Smith",
        "due_date": today - timedelta(days=20),
        "estimated_hours": 8.0,
        "actual_hours": 6.5,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=22),
    }
    
    task2_id = str(uuid.uuid4())
    store[_TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TSK-002",
        "title": "Migrate NavigationHeader component",
        "description": "Convert React NavigationHeader to Angular with all functionality",
        "status": "in_progress",
        "priority": "high",
        "component_id": comp2_id,
        "assignee": "Sarah Johnson",
        "due_date": today + timedelta(days=5),
        "estimated_hours": 16.0,
        "actual_hours": 10.0,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=1),
    }
    
    task3_id = str(uuid.uuid4())
    store[_TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TSK-003",
        "title": "Review DataTable migration plan",
        "description": "Create detailed migration plan for the DataTable component",
        "status": "todo",
        "priority": "medium",
        "component_id": comp3_id,
        "assignee": "Mike Chen",
        "due_date": today + timedelta(days=10),
        "estimated_hours": 4.0,
        "actual_hours": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    
    task4_id = str(uuid.uuid4())
    store[_TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TSK-004",
        "title": "Resolve authentication API blockers",
        "description": "Work with backend team to resolve API compatibility issues",
        "status": "review",
        "priority": "critical",
        "component_id": comp4_id,
        "assignee": "Emily Davis",
        "due_date": today - timedelta(days=2),
        "estimated_hours": 12.0,
        "actual_hours": 14.0,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(hours=6),
    }
    
    task5_id = str(uuid.uuid4())
    store[_TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TSK-005",
        "title": "Write unit tests for UserDashboard",
        "description": "Create comprehensive unit tests for the migrated UserDashboard component",
        "status": "completed",
        "priority": "high",
        "component_id": comp1_id,
        "assignee": "John Smith",
        "due_date": today - timedelta(days=7),
        "estimated_hours": 8.0,
        "actual_hours": 9.5,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=6),
    }
    
    _create_activity(store, "component_created", "component", comp1_id, "UserDashboard", "Component 'UserDashboard' created")
    _create_activity(store, "component_completed", "component", comp1_id, "UserDashboard", "Component 'UserDashboard' migration completed")
    _create_activity(store, "task_created", "task", task1_id, "Set up Angular project structure", "Task 'Set up Angular project structure' created")
    _create_activity(store, "task_completed", "task", task1_id, "Set up Angular project structure", "Task 'Set up Angular project structure' completed")
    _create_activity(store, "task_completed", "task", task5_id, "Write unit tests for UserDashboard", "Task 'Write unit tests for UserDashboard' completed")