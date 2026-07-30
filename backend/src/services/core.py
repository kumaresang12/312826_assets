"""Core services with in-memory storage and seed data."""
import uuid
from datetime import datetime
from typing import Optional

from src.schemas import TaskStatus

# In-memory storage
_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
    "users": {},
}


def _generate_id() -> str:
    """Generate a UUID string."""
    return str(uuid.uuid4())


def _seed() -> None:
    """Seed the database with initial data. Idempotent."""
    if _store["clients"]:
        return

    # Create user
    user_id = _generate_id()
    _store["users"][user_id] = {
        "id": user_id,
        "name": "Matthew Hogger",
        "role": "Solution Architect",
        "avatar_url": None,
    }

    # Client and project data based on Figma design
    clients_data = [
        {
            "name": "Blue Wave",
            "projects": [
                {
                    "name": "Technology Reinvention",
                    "steps": [
                        {"name": "Profile and Insights", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW},
                            {"name": "Approval", "status": TaskStatus.COMPLETED},
                        ]},
                        {"name": "Strategy Development", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
                        ]},
                    ]
                },
                {
                    "name": "SAP S/4HANA Enhancement",
                    "steps": [
                        {"name": "Feedback Phase / Analysis", "tasks": [
                            {"name": "Approval", "status": TaskStatus.COMPLETED},
                        ]},
                        {"name": "Implementation Review", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW},
                        ]},
                    ]
                },
            ]
        },
        {
            "name": "Apex Global",
            "projects": [
                {
                    "name": "SAP S/4HANA Optimization",
                    "steps": [
                        {"name": "Post-Implementation / Review", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
                        ]},
                        {"name": "Performance Testing", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW},
                        ]},
                    ]
                },
                {
                    "name": "SAP S/4HANA Future",
                    "steps": [
                        {"name": "Strategic Phase / Future Planning", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
                        ]},
                    ]
                },
            ]
        },
        {
            "name": "Meridian Corp",
            "projects": [
                {
                    "name": "SAP S/4HANA Maintenance",
                    "steps": [
                        {"name": "Maintenance Phase / Updates", "tasks": [
                            {"name": "Approval", "status": TaskStatus.APPROVAL},
                        ]},
                        {"name": "Security Patching", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
                        ]},
                    ]
                },
                {
                    "name": "SAP S/4HANA Documentation",
                    "steps": [
                        {"name": "Final Phase / Documentation", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED},
                        ]},
                    ]
                },
            ]
        },
        {
            "name": "NovaTech",
            "projects": [
                {
                    "name": "SAP S/4HANA Security",
                    "steps": [
                        {"name": "Audit Phase / Compliance Check", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.COMPLETED},
                        ]},
                        {"name": "Vulnerability Assessment", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW},
                        ]},
                    ]
                },
            ]
        },
        {
            "name": "Quantum Ltd",
            "projects": [
                {
                    "name": "SAP S/4HANA Improvement",
                    "steps": [
                        {"name": "Maintenance Phase / User Feedback", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW},
                        ]},
                        {"name": "UX Enhancement", "tasks": [
                            {"name": "Approval", "status": TaskStatus.APPROVAL},
                        ]},
                    ]
                },
            ]
        },
    ]

    now = datetime.utcnow()

    for client_data in clients_data:
        client_id = _generate_id()
        _store["clients"][client_id] = {
            "id": client_id,
            "name": client_data["name"],
        }

        for project_data in client_data["projects"]:
            project_id = _generate_id()
            _store["projects"][project_id] = {
                "id": project_id,
                "client_id": client_id,
                "name": project_data["name"],
            }

            for step_data in project_data["steps"]:
                step_id = _generate_id()
                _store["steps"][step_id] = {
                    "id": step_id,
                    "project_id": project_id,
                    "name": step_data["name"],
                    "phase": step_data["name"],
                }

                for task_data in step_data["tasks"]:
                    task_id = _generate_id()
                    _store["tasks"][task_id] = {
                        "id": task_id,
                        "step_id": step_id,
                        "assignee_id": user_id,
                        "step_name": step_data["name"],
                        "name": task_data["name"],
                        "status": task_data["status"],
                        "created_at": now,
                        "updated_at": now,
                    }


def get_user_profile(user_id: Optional[str] = None) -> dict:
    """Get user profile. Returns first user if no ID specified."""
    if not _store["users"]:
        return {}
    if user_id and user_id in _store["users"]:
        return _store["users"][user_id]
    return list(_store["users"].values())[0]


def get_all_clients() -> list[dict]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_all_projects() -> list[dict]:
    """Get all projects."""
    return list(_store["projects"].values())


def get_all_steps() -> list[dict]:
    """Get all steps."""
    return list(_store["steps"].values())


def get_all_tasks() -> list[dict]:
    """Get all tasks."""
    return list(_store["tasks"].values())


def get_task_by_id(task_id: str) -> Optional[dict]:
    """Get task by ID."""
    return _store["tasks"].get(task_id)


def update_task_status(task_id: str, status: TaskStatus) -> Optional[dict]:
    """Update task status."""
    if task_id not in _store["tasks"]:
        return None
    _store["tasks"][task_id]["status"] = status
    _store["tasks"][task_id]["updated_at"] = datetime.utcnow()
    return _store["tasks"][task_id]


def get_projects_by_client(client_id: str) -> list[dict]:
    """Get projects for a client."""
    return [p for p in _store["projects"].values() if p["client_id"] == client_id]


def get_steps_by_project(project_id: str) -> list[dict]:
    """Get steps for a project."""
    return [s for s in _store["steps"].values() if s["project_id"] == project_id]


def get_tasks_by_step(step_id: str) -> list[dict]:
    """Get tasks for a step."""
    return [t for t in _store["tasks"].values() if t["step_id"] == step_id]


def get_client_by_id(client_id: str) -> Optional[dict]:
    """Get client by ID."""
    return _store["clients"].get(client_id)


def get_project_by_id(project_id: str) -> Optional[dict]:
    """Get project by ID."""
    return _store["projects"].get(project_id)


def get_step_by_id(step_id: str) -> Optional[dict]:
    """Get step by ID."""
    return _store["steps"].get(step_id)


def filter_tasks(
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[TaskStatus]] = None,
    search: Optional[str] = None,
) -> list[dict]:
    """Filter tasks by various criteria."""
    tasks = list(_store["tasks"].values())

    if search:
        search_lower = search.lower()
        filtered_tasks = []
        for task in tasks:
            step = _store["steps"].get(task["step_id"])
            if not step:
                continue
            project = _store["projects"].get(step["project_id"])
            if not project:
                continue
            client = _store["clients"].get(project["client_id"])
            if not client:
                continue

            # Search in client name, project name, step name
            if (
                search_lower in client["name"].lower()
                or search_lower in project["name"].lower()
                or search_lower in step["name"].lower()
                or search_lower in task["name"].lower()
            ):
                filtered_tasks.append(task)
        tasks = filtered_tasks

    if client_ids:
        # Get all projects for these clients
        project_ids_for_clients = set()
        for project in _store["projects"].values():
            if project["client_id"] in client_ids:
                project_ids_for_clients.add(project["id"])

        # Get all steps for these projects
        step_ids = set()
        for step in _store["steps"].values():
            if step["project_id"] in project_ids_for_clients:
                step_ids.add(step["id"])

        tasks = [t for t in tasks if t["step_id"] in step_ids]

    if project_ids:
        # Get all steps for these projects
        step_ids = set()
        for step in _store["steps"].values():
            if step["project_id"] in project_ids:
                step_ids.add(step["id"])
        tasks = [t for t in tasks if t["step_id"] in step_ids]

    if statuses:
        tasks = [t for t in tasks if t["status"] in statuses]

    return tasks


# Seed on module load
_seed()
