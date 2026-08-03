"""In-memory storage and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime
from typing import Optional

from src.schemas import (
    Client,
    FilterOptions,
    PaginationInfo,
    Project,
    ProjectStatus,
    RecentChat,
    Step,
    Task,
    TaskCreate,
    TaskStatus,
    TaskStatusUpdate,
    TaskWithDetails,
    UserProfile,
    UserProfileResponse,
    WorklistResponse,
)

# In-memory storage
_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
    "users": {},
    "recent_chats": {},
}


def _now() -> str:
    """Return current ISO timestamp."""
    return datetime.utcnow().isoformat() + "Z"


def _seed() -> None:
    """Seed the database with initial data. Idempotent."""
    if _store["clients"]:
        return

    # Create clients
    clients_data = [
        {"name": "Blue Wave", "code": "BW"},
        {"name": "Apex Global", "code": "AG"},
        {"name": "Meridian Corp", "code": "MC"},
        {"name": "NovaTech", "code": "NT"},
        {"name": "Quantum Ltd", "code": "QL"},
    ]
    
    for data in clients_data:
        client_id = str(uuid.uuid4())
        _store["clients"][client_id] = Client(id=client_id, **data)
    
    client_ids = list(_store["clients"].keys())
    
    # Create projects
    projects_data = [
        {"client_id": client_ids[0], "name": "Technology Reinvention", "status": ProjectStatus.ACTIVE},
        {"client_id": client_ids[1], "name": "SAP S/4HANA Enhancement", "status": ProjectStatus.ACTIVE},
        {"client_id": client_ids[2], "name": "Cloud Migration Initiative", "status": ProjectStatus.ACTIVE},
        {"client_id": client_ids[3], "name": "Digital Transformation", "status": ProjectStatus.ACTIVE},
        {"client_id": client_ids[4], "name": "Data Analytics Platform", "status": ProjectStatus.ACTIVE},
        {"client_id": client_ids[0], "name": "Security Assessment", "status": ProjectStatus.ACTIVE},
    ]
    
    for data in projects_data:
        project_id = str(uuid.uuid4())
        _store["projects"][project_id] = Project(id=project_id, **data)
    
    project_ids = list(_store["projects"].keys())
    
    # Create steps
    steps_data = [
        {"project_id": project_ids[0], "name": "Profile and Insights", "phase": "Discovery", "order": 1},
        {"project_id": project_ids[0], "name": "Feedback Phase / Analysis", "phase": "Analysis", "order": 2},
        {"project_id": project_ids[1], "name": "Requirements Gathering", "phase": "Planning", "order": 1},
        {"project_id": project_ids[1], "name": "Technical Assessment", "phase": "Analysis", "order": 2},
        {"project_id": project_ids[2], "name": "Infrastructure Review", "phase": "Discovery", "order": 1},
        {"project_id": project_ids[2], "name": "Migration Planning", "phase": "Planning", "order": 2},
        {"project_id": project_ids[3], "name": "Business Process Analysis", "phase": "Discovery", "order": 1},
        {"project_id": project_ids[3], "name": "Solution Design", "phase": "Design", "order": 2},
        {"project_id": project_ids[4], "name": "Data Assessment", "phase": "Discovery", "order": 1},
        {"project_id": project_ids[4], "name": "Architecture Review", "phase": "Design", "order": 2},
        {"project_id": project_ids[5], "name": "Security Audit", "phase": "Analysis", "order": 1},
    ]
    
    for data in steps_data:
        step_id = str(uuid.uuid4())
        _store["steps"][step_id] = Step(id=step_id, **data)
    
    step_ids = list(_store["steps"].keys())
    
    # Create user
    user_id = str(uuid.uuid4())
    _store["users"][user_id] = UserProfile(
        id=user_id,
        name="Matthew Hogger",
        role="Solution Architect",
        avatar_url=None,
    )
    
    # Create tasks
    task_names = [
        "Review", "Approval", "Strategy Development", "Implementation Review",
        "Data Validation", "Stakeholder Sign-off", "Technical Review",
        "Documentation", "Quality Assessment", "Final Approval",
        "Gap Analysis", "Risk Assessment", "Budget Review",
        "Timeline Validation", "Resource Allocation",
    ]
    
    statuses = [
        TaskStatus.PENDING, TaskStatus.COMPLETED, TaskStatus.INPUT_REQUIRED,
        TaskStatus.PENDING, TaskStatus.COMPLETED, TaskStatus.PENDING,
        TaskStatus.INPUT_REQUIRED, TaskStatus.PENDING, TaskStatus.COMPLETED,
        TaskStatus.PENDING, TaskStatus.PENDING, TaskStatus.INPUT_REQUIRED,
        TaskStatus.COMPLETED, TaskStatus.PENDING, TaskStatus.PENDING,
    ]
    
    now = _now()
    for i, (name, status) in enumerate(zip(task_names, statuses)):
        task_id = str(uuid.uuid4())
        step_id = step_ids[i % len(step_ids)]
        _store["tasks"][task_id] = Task(
            id=task_id,
            step_id=step_id,
            name=name,
            status=status,
            assigned_user_id=user_id,
            due_date=None,
            completed_at=now if status == TaskStatus.COMPLETED else None,
            created_at=now,
            updated_at=now,
        )
    
    # Create recent chats
    for i in range(2):
        chat_id = str(uuid.uuid4())
        project = _store["projects"][project_ids[i]]
        _store["recent_chats"][chat_id] = RecentChat(
            id=chat_id,
            project_id=project_ids[i],
            project_name=project.name,
            last_message_at=now,
        )


# CRUD operations
def get_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_client(client_id: str) -> Optional[Client]:
    """Get client by ID."""
    return _store["clients"].get(client_id)


def get_projects() -> list[Project]:
    """Get all projects."""
    return list(_store["projects"].values())


def get_project(project_id: str) -> Optional[Project]:
    """Get project by ID."""
    return _store["projects"].get(project_id)


def get_steps() -> list[Step]:
    """Get all steps."""
    return list(_store["steps"].values())


def get_step(step_id: str) -> Optional[Step]:
    """Get step by ID."""
    return _store["steps"].get(step_id)


def get_tasks() -> list[Task]:
    """Get all tasks."""
    return list(_store["tasks"].values())


def get_task(task_id: str) -> Optional[Task]:
    """Get task by ID."""
    return _store["tasks"].get(task_id)


def create_task(data: TaskCreate) -> Task:
    """Create a new task."""
    task_id = str(uuid.uuid4())
    now = _now()
    task = Task(
        id=task_id,
        step_id=data.step_id,
        name=data.name,
        status=data.status,
        assigned_user_id=data.assigned_user_id,
        due_date=data.due_date,
        completed_at=None,
        created_at=now,
        updated_at=now,
    )
    _store["tasks"][task_id] = task
    return task


def update_task_status(task_id: str, data: TaskStatusUpdate) -> Optional[Task]:
    """Update task status."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    now = _now()
    completed_at = now if data.status == TaskStatus.COMPLETED else task.completed_at
    
    updated_task = Task(
        id=task.id,
        step_id=task.step_id,
        name=task.name,
        status=data.status,
        assigned_user_id=task.assigned_user_id,
        due_date=task.due_date,
        completed_at=completed_at,
        created_at=task.created_at,
        updated_at=now,
    )
    _store["tasks"][task_id] = updated_task
    return updated_task


def get_worklist(
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    sort_by: Optional[str] = None,
    sort_order: str = "asc",
) -> WorklistResponse:
    """Get worklist with filtering, pagination, and sorting."""
    # Build task details list
    tasks_with_details: list[TaskWithDetails] = []
    
    for task in _store["tasks"].values():
        step = _store["steps"].get(task.step_id)
        if not step:
            continue
        
        project = _store["projects"].get(step.project_id)
        if not project:
            continue
        
        client = _store["clients"].get(project.client_id)
        if not client:
            continue
        
        # Apply client filter
        if client_ids and client.id not in client_ids:
            continue
        
        # Apply search filter
        if search:
            search_lower = search.lower()
            if not (
                search_lower in client.name.lower() or
                search_lower in project.name.lower() or
                search_lower in step.name.lower() or
                search_lower in task.name.lower()
            ):
                continue
        
        user = list(_store["users"].values())[0] if _store["users"] else None
        
        tasks_with_details.append(TaskWithDetails(
            id=task.id,
            client=client,
            project=project,
            step=step,
            task_name=task.name,
            status=task.status,
            assigned_to=user.name if user else "Unassigned",
            created_at=task.created_at,
            updated_at=task.updated_at,
        ))
    
    # Sort
    if sort_by:
        reverse = sort_order == "desc"
        if sort_by == "client":
            tasks_with_details.sort(key=lambda t: t.client.name, reverse=reverse)
        elif sort_by == "project":
            tasks_with_details.sort(key=lambda t: t.project.name, reverse=reverse)
        elif sort_by == "step":
            tasks_with_details.sort(key=lambda t: t.step.name, reverse=reverse)
        elif sort_by == "task":
            tasks_with_details.sort(key=lambda t: t.task_name, reverse=reverse)
        elif sort_by == "status":
            tasks_with_details.sort(key=lambda t: t.status.value, reverse=reverse)
    
    # Pagination
    total_items = len(tasks_with_details)
    total_pages = max(1, (total_items + page_size - 1) // page_size)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_tasks = tasks_with_details[start_idx:end_idx]
    
    return WorklistResponse(
        data=paginated_tasks,
        pagination=PaginationInfo(
            current_page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
    )


def get_filter_options() -> FilterOptions:
    """Get available filter options."""
    return FilterOptions(
        clients=list(_store["clients"].values()),
        statuses=list(TaskStatus),
    )


def get_user_profile() -> Optional[UserProfileResponse]:
    """Get current user profile with recent chats."""
    users = list(_store["users"].values())
    if not users:
        return None
    
    user = users[0]
    recent_chats = list(_store["recent_chats"].values())
    
    return UserProfileResponse(
        user=user,
        recent_chats=recent_chats,
    )


# Seed on module load
_seed()
