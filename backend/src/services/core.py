"""In-memory storage and CRUD operations for Worklist."""

import uuid
from typing import Optional

from src.schemas import (
    Client,
    ClientWithStats,
    Project,
    ProjectWithStats,
    Task,
    TaskCreate,
    TaskStatus,
    TaskUpdate,
)

# In-memory storage
_store: dict = {
    "clients": {},
    "projects": {},
    "tasks": {},
}


def _seed() -> None:
    """Seed the database with initial data matching Figma designs."""
    if _store["clients"]:
        return  # Already seeded

    # Clients from Figma
    clients_data = [
        {"id": str(uuid.uuid4()), "name": "Blue Wave"},
        {"id": str(uuid.uuid4()), "name": "Apex Global"},
        {"id": str(uuid.uuid4()), "name": "Meridian Corp"},
        {"id": str(uuid.uuid4()), "name": "NovaTech"},
        {"id": str(uuid.uuid4()), "name": "Quantum Ltd"},
    ]

    for c in clients_data:
        _store["clients"][c["id"]] = Client(**c)

    # Get client IDs by name for reference
    client_ids = {c["name"]: c["id"] for c in clients_data}

    # Projects from Figma
    projects_data = [
        {"id": str(uuid.uuid4()), "name": "Technology Reinvention", "client_id": client_ids["Blue Wave"]},
        {"id": str(uuid.uuid4()), "name": "SAP S/4HANA Enhancement", "client_id": client_ids["Blue Wave"]},
        {"id": str(uuid.uuid4()), "name": "SAP S/4HANA Optimization", "client_id": client_ids["Apex Global"]},
        {"id": str(uuid.uuid4()), "name": "SAP S/4HANA Future", "client_id": client_ids["Apex Global"]},
        {"id": str(uuid.uuid4()), "name": "SAP S/4HANA Maintenance", "client_id": client_ids["Meridian Corp"]},
        {"id": str(uuid.uuid4()), "name": "SAP S/4HANA Documentation", "client_id": client_ids["Meridian Corp"]},
        {"id": str(uuid.uuid4()), "name": "SAP S/4HANA Security", "client_id": client_ids["NovaTech"]},
        {"id": str(uuid.uuid4()), "name": "SAP S/4HANA Improvement", "client_id": client_ids["Quantum Ltd"]},
    ]

    for p in projects_data:
        _store["projects"][p["id"]] = Project(**p)

    # Get project IDs by name
    project_ids = {p["name"]: p["id"] for p in projects_data}

    # Tasks from Figma (15 tasks across 5 clients)
    tasks_data = [
        # Blue Wave - Technology Reinvention (3 tasks)
        {
            "client_id": client_ids["Blue Wave"],
            "client_name": "Blue Wave",
            "project_id": project_ids["Technology Reinvention"],
            "project_name": "Technology Reinvention",
            "step": "Profile and Insights",
            "task": "Review",
            "status": TaskStatus.REVIEW,
        },
        {
            "client_id": client_ids["Blue Wave"],
            "client_name": "Blue Wave",
            "project_id": project_ids["Technology Reinvention"],
            "project_name": "Technology Reinvention",
            "step": "Profile and Insights",
            "task": "Approval",
            "status": TaskStatus.COMPLETED,
        },
        {
            "client_id": client_ids["Blue Wave"],
            "client_name": "Blue Wave",
            "project_id": project_ids["Technology Reinvention"],
            "project_name": "Technology Reinvention",
            "step": "Strategy Development",
            "task": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        # Blue Wave - SAP S/4HANA Enhancement (2 tasks)
        {
            "client_id": client_ids["Blue Wave"],
            "client_name": "Blue Wave",
            "project_id": project_ids["SAP S/4HANA Enhancement"],
            "project_name": "SAP S/4HANA Enhancement",
            "step": "Feedback Phase / Analysis",
            "task": "Approval",
            "status": TaskStatus.COMPLETED,
        },
        {
            "client_id": client_ids["Blue Wave"],
            "client_name": "Blue Wave",
            "project_id": project_ids["SAP S/4HANA Enhancement"],
            "project_name": "SAP S/4HANA Enhancement",
            "step": "Implementation Review",
            "task": "Review",
            "status": TaskStatus.REVIEW,
        },
        # Apex Global - SAP S/4HANA Optimization (2 tasks)
        {
            "client_id": client_ids["Apex Global"],
            "client_name": "Apex Global",
            "project_id": project_ids["SAP S/4HANA Optimization"],
            "project_name": "SAP S/4HANA Optimization",
            "step": "Post-Implementation / Review",
            "task": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client_id": client_ids["Apex Global"],
            "client_name": "Apex Global",
            "project_id": project_ids["SAP S/4HANA Optimization"],
            "project_name": "SAP S/4HANA Optimization",
            "step": "Performance Testing",
            "task": "Review",
            "status": TaskStatus.REVIEW,
        },
        # Apex Global - SAP S/4HANA Future (1 task)
        {
            "client_id": client_ids["Apex Global"],
            "client_name": "Apex Global",
            "project_id": project_ids["SAP S/4HANA Future"],
            "project_name": "SAP S/4HANA Future",
            "step": "Strategic Phase / Future Planning",
            "task": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        # Meridian Corp - SAP S/4HANA Maintenance (2 tasks)
        {
            "client_id": client_ids["Meridian Corp"],
            "client_name": "Meridian Corp",
            "project_id": project_ids["SAP S/4HANA Maintenance"],
            "project_name": "SAP S/4HANA Maintenance",
            "step": "Maintenance Phase / Updates",
            "task": "Approval",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client_id": client_ids["Meridian Corp"],
            "client_name": "Meridian Corp",
            "project_id": project_ids["SAP S/4HANA Maintenance"],
            "project_name": "SAP S/4HANA Maintenance",
            "step": "Security Patching",
            "task": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        # Meridian Corp - SAP S/4HANA Documentation (1 task)
        {
            "client_id": client_ids["Meridian Corp"],
            "client_name": "Meridian Corp",
            "project_id": project_ids["SAP S/4HANA Documentation"],
            "project_name": "SAP S/4HANA Documentation",
            "step": "Final Phase / Documentation",
            "task": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        # NovaTech - SAP S/4HANA Security (2 tasks)
        {
            "client_id": client_ids["NovaTech"],
            "client_name": "NovaTech",
            "project_id": project_ids["SAP S/4HANA Security"],
            "project_name": "SAP S/4HANA Security",
            "step": "Audit Phase / Compliance Check",
            "task": "Input Required",
            "status": TaskStatus.COMPLETED,
        },
        {
            "client_id": client_ids["NovaTech"],
            "client_name": "NovaTech",
            "project_id": project_ids["SAP S/4HANA Security"],
            "project_name": "SAP S/4HANA Security",
            "step": "Vulnerability Assessment",
            "task": "Review",
            "status": TaskStatus.REVIEW,
        },
        # Quantum Ltd - SAP S/4HANA Improvement (2 tasks)
        {
            "client_id": client_ids["Quantum Ltd"],
            "client_name": "Quantum Ltd",
            "project_id": project_ids["SAP S/4HANA Improvement"],
            "project_name": "SAP S/4HANA Improvement",
            "step": "Maintenance Phase / User Feedback",
            "task": "Review",
            "status": TaskStatus.REVIEW,
        },
        {
            "client_id": client_ids["Quantum Ltd"],
            "client_name": "Quantum Ltd",
            "project_id": project_ids["SAP S/4HANA Improvement"],
            "project_name": "SAP S/4HANA Improvement",
            "step": "UX Enhancement",
            "task": "Approval",
            "status": TaskStatus.APPROVAL,
        },
    ]

    for t in tasks_data:
        task_id = str(uuid.uuid4())
        _store["tasks"][task_id] = Task(id=task_id, **t)


# Seed on module load
_seed()


# Client operations
def get_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_client(client_id: str) -> Optional[Client]:
    """Get a client by ID."""
    return _store["clients"].get(client_id)


# Project operations
def get_projects(client_id: Optional[str] = None) -> list[Project]:
    """Get all projects, optionally filtered by client."""
    projects = list(_store["projects"].values())
    if client_id:
        projects = [p for p in projects if p.client_id == client_id]
    return projects


def get_project(project_id: str) -> Optional[Project]:
    """Get a project by ID."""
    return _store["projects"].get(project_id)


# Task operations
def get_tasks(
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    search: Optional[str] = None,
    page: int = 1,
    per_page: int = 10,
) -> tuple[list[Task], int]:
    """Get tasks with filtering and pagination."""
    tasks = list(_store["tasks"].values())

    # Apply filters
    if client_id:
        tasks = [t for t in tasks if t.client_id == client_id]
    if project_id:
        tasks = [t for t in tasks if t.project_id == project_id]
    if status:
        tasks = [t for t in tasks if t.status == status]
    if search:
        search_lower = search.lower()
        tasks = [
            t
            for t in tasks
            if search_lower in t.client_name.lower()
            or search_lower in t.project_name.lower()
            or search_lower in t.step.lower()
            or search_lower in t.task.lower()
        ]

    total = len(tasks)

    # Paginate
    start = (page - 1) * per_page
    end = start + per_page
    tasks = tasks[start:end]

    return tasks, total


def get_task(task_id: str) -> Optional[Task]:
    """Get a task by ID."""
    return _store["tasks"].get(task_id)


def create_task(task_data: TaskCreate) -> Task:
    """Create a new task."""
    task_id = str(uuid.uuid4())
    client = _store["clients"].get(task_data.client_id)
    project = _store["projects"].get(task_data.project_id)

    task = Task(
        id=task_id,
        client_id=task_data.client_id,
        client_name=client.name if client else "Unknown",
        project_id=task_data.project_id,
        project_name=project.name if project else "Unknown",
        step=task_data.step,
        task=task_data.task,
        status=task_data.status,
    )
    _store["tasks"][task_id] = task
    return task


def update_task(task_id: str, task_data: TaskUpdate) -> Optional[Task]:
    """Update a task."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None

    update_dict = task_data.model_dump(exclude_unset=True)
    task_dict = task.model_dump()
    task_dict.update(update_dict)
    updated_task = Task(**task_dict)
    _store["tasks"][task_id] = updated_task
    return updated_task


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id in _store["tasks"]:
        del _store["tasks"][task_id]
        return True
    return False


def get_clients_with_stats() -> list[ClientWithStats]:
    """Get clients with project and task counts."""
    clients = get_clients()
    result = []

    for client in clients:
        projects = [p for p in _store["projects"].values() if p.client_id == client.id]
        tasks = [t for t in _store["tasks"].values() if t.client_id == client.id]
        result.append(
            ClientWithStats(
                id=client.id,
                name=client.name,
                project_count=len(projects),
                task_count=len(tasks),
            )
        )

    return result


def get_projects_with_stats(client_id: str) -> list[ProjectWithStats]:
    """Get projects for a client with step and task counts."""
    projects = [p for p in _store["projects"].values() if p.client_id == client_id]
    result = []

    for project in projects:
        tasks = [t for t in _store["tasks"].values() if t.project_id == project.id]
        steps = set(t.step for t in tasks)
        result.append(
            ProjectWithStats(
                id=project.id,
                name=project.name,
                client_id=project.client_id,
                step_count=len(steps),
                task_count=len(tasks),
            )
        )

    return result


def get_tasks_by_project(project_id: str) -> list[Task]:
    """Get all tasks for a project."""
    return [t for t in _store["tasks"].values() if t.project_id == project_id]
