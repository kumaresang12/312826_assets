"""In-memory data store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime, timedelta

from src.schemas import (
    ActionType,
    Client,
    Project,
    Step,
    Task,
    TaskStatus,
    TaskType,
    UserProfile,
    UserPreferences,
)

# In-memory store
_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
    "users": {},
}


def _seed() -> None:
    """Seed initial data. Idempotent - only runs if store is empty."""
    if _store["clients"]:
        return

    now = datetime.now()

    # Current user
    current_user_id = str(uuid.uuid4())
    _store["users"][current_user_id] = UserProfile(
        id=current_user_id,
        name="Matthew Hogger",
        role="Solution Architect",
        email="matthew.hogger@accenture.com",
        avatar=None,
        preferences=UserPreferences(default_page_size=10, theme="light"),
    )
    _store["current_user_id"] = current_user_id

    # Clients
    clients_data = [
        ("Blue Wave", "BW"),
        ("Apex Global", "AG"),
        ("Meridian Corp", "MC"),
        ("NovaTech", "NT"),
        ("Quantum Ltd", "QL"),
    ]

    client_ids = []
    for name, code in clients_data:
        client_id = str(uuid.uuid4())
        client_ids.append(client_id)
        _store["clients"][client_id] = Client(
            id=client_id,
            name=name,
            code=code,
            active=True,
            created_at=now - timedelta(days=90),
        )

    # Projects
    projects_data = [
        (client_ids[0], "Technology Reinvention", "Technology"),
        (client_ids[0], "SAP S/4HANA Enhancement", "SAP"),
        (client_ids[1], "Digital Transformation", "Technology"),
        (client_ids[1], "Cloud Migration", "Infrastructure"),
        (client_ids[2], "ERP Modernization", "SAP"),
        (client_ids[2], "Security Framework", "Security"),
        (client_ids[3], "Data Analytics Platform", "Analytics"),
        (client_ids[3], "AI Integration", "Technology"),
        (client_ids[4], "Process Automation", "Automation"),
    ]

    project_ids = []
    for client_id, name, proj_type in projects_data:
        project_id = str(uuid.uuid4())
        project_ids.append(project_id)
        _store["projects"][project_id] = Project(
            id=project_id,
            client_id=client_id,
            name=name,
            type=proj_type,
            status="Active",
            start_date=now - timedelta(days=60),
            end_date=now + timedelta(days=120),
        )

    # Steps and Tasks
    steps_tasks_data = [
        # Blue Wave - Technology Reinvention
        (project_ids[0], "Profile and Insights", "Analysis", 1, TaskType.REVIEW, "Review", TaskStatus.PENDING),
        (project_ids[0], "Implementation Phase", "Development", 2, TaskType.IMPLEMENTATION_REVIEW, "Implementation Review", TaskStatus.PENDING),
        # Blue Wave - SAP S/4HANA Enhancement
        (project_ids[1], "Feedback Phase / Analysis", "Analysis", 1, TaskType.REVIEW, "Review", TaskStatus.COMPLETED),
        (project_ids[1], "Testing Phase", "QA", 2, TaskType.PERFORMANCE_TESTING, "Performance Testing", TaskStatus.IN_PROGRESS),
        # Apex Global - Digital Transformation
        (project_ids[2], "Strategy Planning", "Planning", 1, TaskType.APPROVAL, "Approval", TaskStatus.PENDING),
        (project_ids[2], "Technical Design", "Design", 2, TaskType.REVIEW, "Review", TaskStatus.PENDING),
        # Apex Global - Cloud Migration
        (project_ids[3], "Infrastructure Assessment", "Assessment", 1, TaskType.REVIEW, "Review", TaskStatus.COMPLETED),
        (project_ids[3], "Migration Execution", "Execution", 2, TaskType.APPROVAL, "Approval", TaskStatus.PENDING),
        # Meridian Corp - ERP Modernization
        (project_ids[4], "Requirements Gathering", "Discovery", 1, TaskType.REVIEW, "Review", TaskStatus.PENDING),
        (project_ids[4], "System Configuration", "Configuration", 2, TaskType.IMPLEMENTATION_REVIEW, "Implementation Review", TaskStatus.COMPLETED),
        # Meridian Corp - Security Framework
        (project_ids[5], "Security Assessment", "Assessment", 1, TaskType.SECURITY_PATCHING, "Security Patching", TaskStatus.PENDING),
        # NovaTech - Data Analytics Platform
        (project_ids[6], "Data Modeling", "Design", 1, TaskType.REVIEW, "Review", TaskStatus.PENDING),
        (project_ids[6], "Dashboard Development", "Development", 2, TaskType.APPROVAL, "Approval", TaskStatus.IN_PROGRESS),
        # NovaTech - AI Integration
        (project_ids[7], "Model Training", "Development", 1, TaskType.IMPLEMENTATION_REVIEW, "Implementation Review", TaskStatus.PENDING),
        # Quantum Ltd - Process Automation
        (project_ids[8], "Process Mapping", "Discovery", 1, TaskType.REVIEW, "Review", TaskStatus.COMPLETED),
    ]

    for idx, (proj_id, step_name, phase, seq, task_type, task_title, status) in enumerate(steps_tasks_data):
        step_id = str(uuid.uuid4())
        task_id = str(uuid.uuid4())

        _store["steps"][step_id] = Step(
            id=step_id,
            project_id=proj_id,
            name=step_name,
            phase=phase,
            sequence=seq,
            status="Active",
        )

        priority = 5 - (idx % 5)  # Vary priorities
        due_date = now + timedelta(days=5 + idx * 2)

        _store["tasks"][task_id] = Task(
            id=task_id,
            step_id=step_id,
            assignee_id=current_user_id,
            type=task_type,
            title=task_title,
            description=f"{task_title} task for {step_name}",
            status=status,
            priority=priority,
            due_date=due_date,
            created_at=now - timedelta(days=10 - idx),
            updated_at=now - timedelta(days=5 - (idx % 5)),
        )


# --- CRUD Operations ---

def get_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_client(client_id: str) -> Client | None:
    """Get a client by ID."""
    return _store["clients"].get(client_id)


def get_project(project_id: str) -> Project | None:
    """Get a project by ID."""
    return _store["projects"].get(project_id)


def get_step(step_id: str) -> Step | None:
    """Get a step by ID."""
    return _store["steps"].get(step_id)


def get_task(task_id: str) -> Task | None:
    """Get a task by ID."""
    return _store["tasks"].get(task_id)


def get_tasks() -> list[Task]:
    """Get all tasks."""
    return list(_store["tasks"].values())


def update_task_status(task_id: str, status: TaskStatus) -> Task | None:
    """Update a task's status."""
    task = _store["tasks"].get(task_id)
    if task:
        # Create updated task
        updated = Task(
            id=task.id,
            step_id=task.step_id,
            assignee_id=task.assignee_id,
            type=task.type,
            title=task.title,
            description=task.description,
            status=status,
            priority=task.priority,
            due_date=task.due_date,
            created_at=task.created_at,
            updated_at=datetime.now(),
        )
        _store["tasks"][task_id] = updated
        return updated
    return None


def get_current_user() -> UserProfile | None:
    """Get the current user."""
    user_id = _store.get("current_user_id")
    if user_id:
        return _store["users"].get(user_id)
    return None


def get_project_for_step(step_id: str) -> Project | None:
    """Get the project that contains a step."""
    step = get_step(step_id)
    if step:
        return get_project(step.project_id)
    return None


def get_client_for_project(project_id: str) -> Client | None:
    """Get the client that owns a project."""
    project = get_project(project_id)
    if project:
        return get_client(project.client_id)
    return None


def get_actions_for_task(task: Task) -> list[ActionType]:
    """Get available actions for a task based on its type and status."""
    if task.status == TaskStatus.COMPLETED:
        return []
    if task.status == TaskStatus.REJECTED:
        return []

    if task.type == TaskType.REVIEW:
        return [ActionType.MARK_COMPLETE]
    elif task.type == TaskType.APPROVAL:
        return [ActionType.APPROVE, ActionType.REJECT, ActionType.REQUEST_INFO]
    elif task.type == TaskType.IMPLEMENTATION_REVIEW:
        return [ActionType.MARK_COMPLETE, ActionType.REQUEST_INFO]
    elif task.type == TaskType.PERFORMANCE_TESTING:
        return [ActionType.MARK_COMPLETE]
    elif task.type == TaskType.SECURITY_PATCHING:
        return [ActionType.MARK_COMPLETE, ActionType.APPROVE]

    return [ActionType.MARK_COMPLETE]


def count_tasks_by_client(client_id: str) -> int:
    """Count tasks for a client."""
    count = 0
    for task in _store["tasks"].values():
        step = get_step(task.step_id)
        if step:
            project = get_project(step.project_id)
            if project and project.client_id == client_id:
                count += 1
    return count


def count_tasks_by_status(status: TaskStatus) -> int:
    """Count tasks by status."""
    return sum(1 for t in _store["tasks"].values() if t.status == status)


# Seed data on module load
_seed()
