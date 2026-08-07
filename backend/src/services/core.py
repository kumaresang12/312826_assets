"""In-memory data store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime
from typing import Optional

from src.schemas import (
    Client,
    Project,
    Task,
    TaskStatus,
    Chat,
    UserProfile,
)

# ============================================================
# In-Memory Store
# ============================================================

_store: dict = {
    "clients": {},
    "projects": {},
    "tasks": {},
    "chats": {},
    "user": None,
}


def _seed() -> None:
    """Seed the in-memory store with sample data. Idempotent."""
    if _store["clients"]:
        return  # Already seeded

    # User profile
    _store["user"] = UserProfile(
        id="user-001",
        name="Matthew Hogger",
        role="Solution Architect",
        avatar="/avatars/matthew.jpg",
    )

    # Define clients with their task data
    clients_data = [
        {
            "name": "Blue Wave",
            "projects": [
                {
                    "name": "Digital Transformation",
                    "steps": [
                        {
                            "name": "Requirements Analysis",
                            "tasks": [
                                ("Review Requirements Document", TaskStatus.REVIEW),
                                ("Validate Stakeholder Input", TaskStatus.INPUT_REQUIRED),
                            ],
                        },
                        {
                            "name": "Architecture Design",
                            "tasks": [
                                ("Review System Architecture", TaskStatus.APPROVAL),
                            ],
                        },
                    ],
                },
                {
                    "name": "Cloud Migration",
                    "steps": [
                        {
                            "name": "Assessment Phase",
                            "tasks": [
                                ("Complete Migration Assessment", TaskStatus.REVIEW),
                                ("Review Infrastructure Plan", TaskStatus.COMPLETED),
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "name": "Apex Global",
            "projects": [
                {
                    "name": "Technology Reinvention",
                    "steps": [
                        {
                            "name": "Discovery Phase",
                            "tasks": [
                                ("Analyze Current Systems", TaskStatus.REVIEW),
                            ],
                        },
                        {
                            "name": "Planning Phase",
                            "tasks": [
                                ("Create Project Roadmap", TaskStatus.INPUT_REQUIRED),
                            ],
                        },
                    ],
                },
                {
                    "name": "Data Analytics Platform",
                    "steps": [
                        {
                            "name": "Data Modeling",
                            "tasks": [
                                ("Review Data Models", TaskStatus.APPROVAL),
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "name": "Meridian Corp",
            "projects": [
                {
                    "name": "ERP Implementation",
                    "steps": [
                        {
                            "name": "Configuration",
                            "tasks": [
                                ("Review Module Configuration", TaskStatus.REVIEW),
                            ],
                        },
                    ],
                },
                {
                    "name": "Process Automation",
                    "steps": [
                        {
                            "name": "Workflow Design",
                            "tasks": [
                                ("Validate Workflow Diagrams", TaskStatus.COMPLETED),
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "name": "NovaTech",
            "projects": [
                {
                    "name": "AI Integration",
                    "steps": [
                        {
                            "name": "Model Training",
                            "tasks": [
                                ("Review Training Results", TaskStatus.REVIEW),
                                ("Validate Model Accuracy", TaskStatus.INPUT_REQUIRED),
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "name": "Quantum Ltd",
            "projects": [
                {
                    "name": "Security Audit",
                    "steps": [
                        {
                            "name": "Vulnerability Assessment",
                            "tasks": [
                                ("Review Security Findings", TaskStatus.APPROVAL),
                            ],
                        },
                    ],
                },
            ],
        },
    ]

    for client_data in clients_data:
        client_id = str(uuid.uuid4())
        project_ids = []
        total_client_tasks = 0

        for project_data in client_data["projects"]:
            project_id = str(uuid.uuid4())
            task_ids = []
            step_names = set()

            for step_data in project_data["steps"]:
                step_name = step_data["name"]
                step_names.add(step_name)

                for task_name, task_status in step_data["tasks"]:
                    task_id = str(uuid.uuid4())
                    can_complete = task_status in [
                        TaskStatus.REVIEW,
                        TaskStatus.INPUT_REQUIRED,
                        TaskStatus.APPROVAL,
                    ]

                    task = Task(
                        id=task_id,
                        step_name=step_name,
                        task_name=task_name,
                        status=task_status,
                        can_complete=can_complete,
                    )
                    _store["tasks"][task_id] = task
                    task_ids.append(task_id)
                    total_client_tasks += 1

            project = Project(
                id=project_id,
                client_id=client_id,
                name=project_data["name"],
                step_count=len(step_names),
                task_count=len(task_ids),
                task_ids=task_ids,
            )
            _store["projects"][project_id] = project
            project_ids.append(project_id)

        client = Client(
            id=client_id,
            name=client_data["name"],
            project_count=len(project_ids),
            task_count=total_client_tasks,
            project_ids=project_ids,
        )
        _store["clients"][client_id] = client

    # Recent chats
    chats_data = [
        ("Technology Reinvention Discussion", "proj-apex-1"),
        ("Cloud Migration Planning", "proj-blue-2"),
        ("ERP Module Review", "proj-meridian-1"),
    ]
    for title, project_id in chats_data:
        chat_id = str(uuid.uuid4())
        chat = Chat(
            id=chat_id,
            title=title,
            projectId=project_id,
            lastActivity=datetime.utcnow().isoformat() + "Z",
        )
        _store["chats"][chat_id] = chat


# ============================================================
# CRUD Operations
# ============================================================


def get_all_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_client_by_id(client_id: str) -> Optional[Client]:
    """Get a client by ID."""
    return _store["clients"].get(client_id)


def get_project_by_id(project_id: str) -> Optional[Project]:
    """Get a project by ID."""
    return _store["projects"].get(project_id)


def get_task_by_id(task_id: str) -> Optional[Task]:
    """Get a task by ID."""
    return _store["tasks"].get(task_id)


def get_tasks_by_project(project_id: str) -> list[Task]:
    """Get all tasks for a project."""
    project = _store["projects"].get(project_id)
    if not project:
        return []
    return [_store["tasks"][tid] for tid in project.task_ids if tid in _store["tasks"]]


def update_task_status(task_id: str, status: TaskStatus) -> Optional[Task]:
    """Update a task's status."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None

    updated_task = Task(
        id=task.id,
        step_name=task.step_name,
        task_name=task.task_name,
        status=status,
        can_complete=status != TaskStatus.COMPLETED,
    )
    _store["tasks"][task_id] = updated_task
    return updated_task


def get_user_profile() -> Optional[UserProfile]:
    """Get the current user profile."""
    return _store["user"]


def get_recent_chats() -> list[Chat]:
    """Get recent chat sessions."""
    return list(_store["chats"].values())


def search_clients(query: str) -> list[Client]:
    """Search clients, projects, and steps by query."""
    query_lower = query.lower()
    matching_client_ids = set()

    # Search client names
    for client in _store["clients"].values():
        if query_lower in client.name.lower():
            matching_client_ids.add(client.id)

    # Search project names
    for project in _store["projects"].values():
        if query_lower in project.name.lower():
            client = None
            for c in _store["clients"].values():
                if project.id in c.project_ids:
                    client = c
                    break
            if client:
                matching_client_ids.add(client.id)

    # Search task step names
    for task in _store["tasks"].values():
        if query_lower in task.step_name.lower():
            # Find project containing this task
            for project in _store["projects"].values():
                if task.id in project.task_ids:
                    # Find client containing this project
                    for c in _store["clients"].values():
                        if project.id in c.project_ids:
                            matching_client_ids.add(c.id)
                            break
                    break

    return [_store["clients"][cid] for cid in matching_client_ids]


# Seed data on module load
_seed()
