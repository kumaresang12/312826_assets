"""Core services with in-memory storage and seed data."""

import uuid
from typing import Optional

from src.schemas import (
    Client,
    ClientCreate,
    GroupedClient,
    GroupedProject,
    Project,
    ProjectCreate,
    Task,
    TaskCreate,
    TaskStatus,
    TaskUpdate,
    TaskWithDetails,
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

    # Get project IDs by name for reference
    project_ids = {p["name"]: p["id"] for p in projects_data}

    # Tasks from Figma - matching the worklist table
    tasks_data = [
        # Blue Wave - Technology Reinvention
        {
            "step": "Profile and Insights",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
            "client_id": client_ids["Blue Wave"],
            "project_id": project_ids["Technology Reinvention"],
        },
        {
            "step": "Profile and Insights",
            "task_name": "Approval",
            "status": TaskStatus.APPROVAL,
            "client_id": client_ids["Blue Wave"],
            "project_id": project_ids["Technology Reinvention"],
        },
        {
            "step": "Strategy Development",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
            "client_id": client_ids["Blue Wave"],
            "project_id": project_ids["Technology Reinvention"],
        },
        # Blue Wave - SAP S/4HANA Enhancement
        {
            "step": "Feedback Phase / Analysis",
            "task_name": "Approval",
            "status": TaskStatus.APPROVAL,
            "client_id": client_ids["Blue Wave"],
            "project_id": project_ids["SAP S/4HANA Enhancement"],
        },
        {
            "step": "Implementation Review",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
            "client_id": client_ids["Blue Wave"],
            "project_id": project_ids["SAP S/4HANA Enhancement"],
        },
        # Apex Global - SAP S/4HANA Optimization
        {
            "step": "Post-Implementation / Review",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
            "client_id": client_ids["Apex Global"],
            "project_id": project_ids["SAP S/4HANA Optimization"],
        },
        {
            "step": "Performance Testing",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
            "client_id": client_ids["Apex Global"],
            "project_id": project_ids["SAP S/4HANA Optimization"],
        },
        # Apex Global - SAP S/4HANA Future
        {
            "step": "Strategic Phase / Future Planning",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
            "client_id": client_ids["Apex Global"],
            "project_id": project_ids["SAP S/4HANA Future"],
        },
        # Meridian Corp - SAP S/4HANA Maintenance
        {
            "step": "Maintenance Phase / Updates",
            "task_name": "Approval",
            "status": TaskStatus.APPROVAL,
            "client_id": client_ids["Meridian Corp"],
            "project_id": project_ids["SAP S/4HANA Maintenance"],
        },
        {
            "step": "Security Patching",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
            "client_id": client_ids["Meridian Corp"],
            "project_id": project_ids["SAP S/4HANA Maintenance"],
        },
        # Meridian Corp - SAP S/4HANA Documentation
        {
            "step": "Final Phase / Documentation",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
            "client_id": client_ids["Meridian Corp"],
            "project_id": project_ids["SAP S/4HANA Documentation"],
        },
        # NovaTech - SAP S/4HANA Security
        {
            "step": "Audit Phase / Compliance Check",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
            "client_id": client_ids["NovaTech"],
            "project_id": project_ids["SAP S/4HANA Security"],
        },
        {
            "step": "Vulnerability Assessment",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
            "client_id": client_ids["NovaTech"],
            "project_id": project_ids["SAP S/4HANA Security"],
        },
        # Quantum Ltd - SAP S/4HANA Improvement
        {
            "step": "Maintenance Phase / User Feedback",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
            "client_id": client_ids["Quantum Ltd"],
            "project_id": project_ids["SAP S/4HANA Improvement"],
        },
        {
            "step": "UX Enhancement",
            "task_name": "Approval",
            "status": TaskStatus.APPROVAL,
            "client_id": client_ids["Quantum Ltd"],
            "project_id": project_ids["SAP S/4HANA Improvement"],
        },
    ]

    for t in tasks_data:
        task_id = str(uuid.uuid4())
        _store["tasks"][task_id] = Task(id=task_id, **t)


# Seed on module load
_seed()


# Client CRUD
def get_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_client(client_id: str) -> Optional[Client]:
    """Get a client by ID."""
    return _store["clients"].get(client_id)


def create_client(data: ClientCreate) -> Client:
    """Create a new client."""
    client_id = str(uuid.uuid4())
    client = Client(id=client_id, **data.model_dump())
    _store["clients"][client_id] = client
    return client


# Project CRUD
def get_projects(client_id: Optional[str] = None) -> list[Project]:
    """Get all projects, optionally filtered by client."""
    projects = list(_store["projects"].values())
    if client_id:
        projects = [p for p in projects if p.client_id == client_id]
    return projects


def get_project(project_id: str) -> Optional[Project]:
    """Get a project by ID."""
    return _store["projects"].get(project_id)


def create_project(data: ProjectCreate) -> Project:
    """Create a new project."""
    project_id = str(uuid.uuid4())
    project = Project(id=project_id, **data.model_dump())
    _store["projects"][project_id] = project
    return project


# Task CRUD
def get_tasks(
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    search: Optional[str] = None,
) -> list[TaskWithDetails]:
    """Get all tasks with filters and full details."""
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
        filtered = []
        for t in tasks:
            client = get_client(t.client_id)
            project = get_project(t.project_id)
            client_name = client.name if client else ""
            project_name = project.name if project else ""
            if (
                search_lower in client_name.lower()
                or search_lower in project_name.lower()
                or search_lower in t.step.lower()
                or search_lower in t.task_name.lower()
            ):
                filtered.append(t)
        tasks = filtered

    # Add client and project names
    result = []
    for t in tasks:
        client = get_client(t.client_id)
        project = get_project(t.project_id)
        result.append(
            TaskWithDetails(
                **t.model_dump(),
                client_name=client.name if client else "Unknown",
                project_name=project.name if project else "Unknown",
            )
        )

    return result


def get_task(task_id: str) -> Optional[Task]:
    """Get a task by ID."""
    return _store["tasks"].get(task_id)


def create_task(data: TaskCreate) -> Task:
    """Create a new task."""
    task_id = str(uuid.uuid4())
    task = Task(id=task_id, **data.model_dump())
    _store["tasks"][task_id] = task
    return task


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    """Update a task."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None

    update_data = data.model_dump(exclude_unset=True)
    updated_task = Task(**{**task.model_dump(), **update_data})
    _store["tasks"][task_id] = updated_task
    return updated_task


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id in _store["tasks"]:
        del _store["tasks"][task_id]
        return True
    return False


def get_grouped_tasks(
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[TaskStatus]] = None,
    search: Optional[str] = None,
) -> list[GroupedClient]:
    """Get tasks grouped by client and project."""
    tasks = list(_store["tasks"].values())

    # Apply filters
    if client_ids:
        tasks = [t for t in tasks if t.client_id in client_ids]
    if project_ids:
        tasks = [t for t in tasks if t.project_id in project_ids]
    if statuses:
        tasks = [t for t in tasks if t.status in statuses]
    if search:
        search_lower = search.lower()
        filtered = []
        for t in tasks:
            client = get_client(t.client_id)
            project = get_project(t.project_id)
            client_name = client.name if client else ""
            project_name = project.name if project else ""
            if (
                search_lower in client_name.lower()
                or search_lower in project_name.lower()
                or search_lower in t.step.lower()
                or search_lower in t.task_name.lower()
            ):
                filtered.append(t)
        tasks = filtered

    # Group by client
    client_groups: dict = {}
    for task in tasks:
        client = get_client(task.client_id)
        if not client:
            continue

        if client.id not in client_groups:
            client_groups[client.id] = {
                "client": client,
                "projects": {},
            }

        project = get_project(task.project_id)
        if not project:
            continue

        if project.id not in client_groups[client.id]["projects"]:
            client_groups[client.id]["projects"][project.id] = {
                "project": project,
                "tasks": [],
            }

        client_groups[client.id]["projects"][project.id]["tasks"].append(task)

    # Convert to grouped response
    result = []
    for client_data in client_groups.values():
        client = client_data["client"]
        projects = []
        total_tasks = 0

        for project_data in client_data["projects"].values():
            project = project_data["project"]
            project_tasks = project_data["tasks"]
            total_tasks += len(project_tasks)

            # Get unique steps for step count
            unique_steps = set(t.step for t in project_tasks)

            tasks_with_details = []
            for t in project_tasks:
                tasks_with_details.append(
                    TaskWithDetails(
                        **t.model_dump(),
                        client_name=client.name,
                        project_name=project.name,
                    )
                )

            projects.append(
                GroupedProject(
                    id=project.id,
                    name=project.name,
                    step_count=len(unique_steps),
                    task_count=len(project_tasks),
                    tasks=tasks_with_details,
                )
            )

        result.append(
            GroupedClient(
                id=client.id,
                name=client.name,
                project_count=len(projects),
                task_count=total_tasks,
                projects=projects,
            )
        )

    return result
