import uuid
from typing import Optional

from src.schemas import Client, Project, Task, TaskStatus

# In-memory store
_store: dict = {
    "clients": {},
    "projects": {},
    "tasks": {},
}


def _seed() -> None:
    """Seed the store with initial data if empty."""
    if _store["clients"]:
        return

    # Create clients
    clients_data = [
        {"name": "Blue Wave"},
        {"name": "Apex Global"},
        {"name": "Meridian Corp"},
        {"name": "NovaTech"},
        {"name": "Quantum Ltd"},
    ]

    for data in clients_data:
        client_id = str(uuid.uuid4())
        _store["clients"][client_id] = Client(id=client_id, name=data["name"])

    # Get client IDs by name for reference
    client_ids = {c.name: c.id for c in _store["clients"].values()}

    # Create projects
    projects_data = [
        {"name": "Technology Reinvention", "client_name": "Blue Wave"},
        {"name": "SAP S/4HANA Enhancement", "client_name": "Blue Wave"},
        {"name": "SAP S/4HANA Optimization", "client_name": "Apex Global"},
        {"name": "SAP S/4HANA Future", "client_name": "Apex Global"},
        {"name": "SAP S/4HANA Maintenance", "client_name": "Meridian Corp"},
    ]

    for data in projects_data:
        project_id = str(uuid.uuid4())
        _store["projects"][project_id] = Project(
            id=project_id,
            name=data["name"],
            client_id=client_ids[data["client_name"]],
        )

    # Get project IDs by name for reference
    project_ids = {p.name: p.id for p in _store["projects"].values()}

    # Create tasks based on Figma design data
    tasks_data = [
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Profile and Insights",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Profile and Insights",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Strategy Development",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "Feedback Phase / Analysis",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "Implementation Review",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Post-Implementation / Review",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Performance Testing",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Future",
            "step": "Strategic Phase / Future Planning",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Maintenance Phase / Updates",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Security Patching",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        # Additional tasks to reach 15 total
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Data Migration",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "User Acceptance Testing",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Documentation Review",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "System Integration",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Future",
            "step": "Requirements Gathering",
            "status": TaskStatus.APPROVAL,
        },
    ]

    for data in tasks_data:
        task_id = str(uuid.uuid4())
        client_id = client_ids[data["client"]]
        project_id = project_ids[data["project"]]
        _store["tasks"][task_id] = Task(
            id=task_id,
            client_id=client_id,
            client_name=data["client"],
            project_id=project_id,
            project_name=data["project"],
            step=data["step"],
            status=data["status"],
        )


def get_all_clients() -> list[Client]:
    """Return all clients."""
    return list(_store["clients"].values())


def get_all_projects() -> list[Project]:
    """Return all projects."""
    return list(_store["projects"].values())


def get_tasks(
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[str]] = None,
    page: int = 1,
    per_page: int = 10,
) -> tuple[list[Task], int]:
    """Return filtered and paginated tasks."""
    tasks = list(_store["tasks"].values())

    # Apply filters
    if search:
        search_lower = search.lower()
        tasks = [
            t
            for t in tasks
            if search_lower in t.client_name.lower()
            or search_lower in t.project_name.lower()
            or search_lower in t.step.lower()
        ]

    if client_ids:
        tasks = [t for t in tasks if t.client_id in client_ids]

    if project_ids:
        tasks = [t for t in tasks if t.project_id in project_ids]

    if statuses:
        tasks = [t for t in tasks if t.status.value in statuses]

    total = len(tasks)

    # Apply pagination
    start = (page - 1) * per_page
    end = start + per_page
    tasks = tasks[start:end]

    return tasks, total


def get_task_by_id(task_id: str) -> Optional[Task]:
    """Return a task by ID."""
    return _store["tasks"].get(task_id)


def update_task(task_id: str, status: TaskStatus) -> Optional[Task]:
    """Update a task's status."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None

    updated_task = Task(
        id=task.id,
        client_id=task.client_id,
        client_name=task.client_name,
        project_id=task.project_id,
        project_name=task.project_name,
        step=task.step,
        status=status,
    )
    _store["tasks"][task_id] = updated_task
    return updated_task


# Seed data on module load
_seed()
