"""Core services with in-memory storage and CRUD operations."""

import uuid
from datetime import datetime
from typing import Optional

from src.schemas import (
    Chat,
    ChatCreate,
    Client,
    Project,
    Step,
    TaskStatus,
    User,
    WorklistTask,
    WorklistTaskCreate,
    WorklistTaskResponse,
)

# In-memory storage
_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "users": {},
    "tasks": {},
    "chats": {},
}


def _generate_id() -> str:
    """Generate a UUID string."""
    return str(uuid.uuid4())


def _seed() -> None:
    """Seed the database with initial data matching Figma design."""
    if _store["clients"]:
        return  # Already seeded

    # Create clients
    clients_data = [
        {"name": "Blue Wave"},
        {"name": "Apex Global"},
        {"name": "Meridian Corp"},
    ]
    clients = {}
    for c_data in clients_data:
        client_id = _generate_id()
        clients[c_data["name"]] = client_id
        _store["clients"][client_id] = Client(
            id=client_id,
            name=c_data["name"],
            created_at=datetime.utcnow(),
        )

    # Create projects
    projects_data = [
        {"name": "Technology Reinvention", "client": "Blue Wave"},
        {"name": "SAP S/4HANA Enhancement", "client": "Blue Wave"},
        {"name": "SAP S/4HANA Optimization", "client": "Apex Global"},
        {"name": "SAP S/4HANA Future", "client": "Apex Global"},
        {"name": "SAP S/4HANA Maintenance", "client": "Meridian Corp"},
    ]
    projects = {}
    for p_data in projects_data:
        project_id = _generate_id()
        projects[p_data["name"]] = project_id
        _store["projects"][project_id] = Project(
            id=project_id,
            name=p_data["name"],
            client_id=clients[p_data["client"]],
            phase="Active",
            created_at=datetime.utcnow(),
        )

    # Create steps
    steps_data = [
        {"name": "Profile and Insights", "project": "Technology Reinvention", "order": 1},
        {"name": "Strategy Development", "project": "Technology Reinvention", "order": 2},
        {"name": "Feedback Phase / Analysis", "project": "SAP S/4HANA Enhancement", "order": 1},
        {"name": "Implementation Review", "project": "SAP S/4HANA Enhancement", "order": 2},
        {"name": "Post-Implementation / Review", "project": "SAP S/4HANA Optimization", "order": 1},
        {"name": "Performance Testing", "project": "SAP S/4HANA Optimization", "order": 2},
        {"name": "Strategic Phase / Future Planning", "project": "SAP S/4HANA Future", "order": 1},
        {"name": "Maintenance Phase / Updates", "project": "SAP S/4HANA Maintenance", "order": 1},
        {"name": "Security Patching", "project": "SAP S/4HANA Maintenance", "order": 2},
    ]
    steps = {}
    for s_data in steps_data:
        step_id = _generate_id()
        steps[s_data["name"]] = step_id
        _store["steps"][step_id] = Step(
            id=step_id,
            name=s_data["name"],
            project_id=projects[s_data["project"]],
            order=s_data["order"],
        )

    # Create user
    user_id = _generate_id()
    _store["users"][user_id] = User(
        id=user_id,
        name="Matthew Hogger",
        role="Solution Architect",
        email="matthew.hogger@accenture.com",
    )

    # Create tasks matching Figma design
    tasks_data = [
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Profile and Insights",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Profile and Insights",
            "task_name": "Approval",
            "status": TaskStatus.COMPLETED,
        },
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Strategy Development",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "Feedback Phase / Analysis",
            "task_name": "Approval",
            "status": TaskStatus.COMPLETED,
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "Implementation Review",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Post-Implementation / Review",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Performance Testing",
            "task_name": "Review",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Future",
            "step": "Strategic Phase / Future Planning",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Maintenance Phase / Updates",
            "task_name": "Approval",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Security Patching",
            "task_name": "Input Required",
            "status": TaskStatus.INPUT_REQUIRED,
        },
    ]
    
    # Add 5 more tasks to get to 15 total for pagination demo
    additional_tasks = [
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Profile and Insights",
            "task_name": "Data Analysis",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Performance Testing",
            "task_name": "Load Testing",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Security Patching",
            "task_name": "Vulnerability Scan",
            "status": TaskStatus.REVIEW,
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "Implementation Review",
            "task_name": "Code Review",
            "status": TaskStatus.APPROVAL,
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Future",
            "step": "Strategic Phase / Future Planning",
            "task_name": "Roadmap Planning",
            "status": TaskStatus.REVIEW,
        },
    ]
    tasks_data.extend(additional_tasks)

    for t_data in tasks_data:
        task_id = _generate_id()
        _store["tasks"][task_id] = WorklistTask(
            id=task_id,
            client_id=clients[t_data["client"]],
            project_id=projects[t_data["project"]],
            step_id=steps[t_data["step"]],
            task_name=t_data["task_name"],
            status=t_data["status"],
            assignee_id=user_id,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )

    # Create some chats
    chats_data = [
        {"title": "Technology Reinvention Discussion"},
        {"title": "Technology Reinvention - Q4 Planning"},
        {"title": "Technology Reinvention Updates"},
    ]
    for c_data in chats_data:
        chat_id = _generate_id()
        _store["chats"][chat_id] = Chat(
            id=chat_id,
            title=c_data["title"],
            user_id=user_id,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow(),
        )


# Seed on import
_seed()


# Client operations
def get_clients() -> list[Client]:
    """Get all clients."""
    return list(_store["clients"].values())


def get_client_by_id(client_id: str) -> Optional[Client]:
    """Get client by ID."""
    return _store["clients"].get(client_id)


# Project operations
def get_projects(favorites: Optional[bool] = None) -> list[Project]:
    """Get all projects."""
    return list(_store["projects"].values())


def get_project_by_id(project_id: str) -> Optional[Project]:
    """Get project by ID."""
    return _store["projects"].get(project_id)


# Step operations
def get_step_by_id(step_id: str) -> Optional[Step]:
    """Get step by ID."""
    return _store["steps"].get(step_id)


# User operations
def get_current_user() -> Optional[User]:
    """Get the current (first) user."""
    users = list(_store["users"].values())
    return users[0] if users else None


def get_user_by_id(user_id: str) -> Optional[User]:
    """Get user by ID."""
    return _store["users"].get(user_id)


# Task operations
def get_worklist_tasks(
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
) -> tuple[list[WorklistTaskResponse], int]:
    """Get paginated worklist tasks with optional search."""
    tasks = list(_store["tasks"].values())
    
    # Build response objects with resolved names
    task_responses = []
    for task in tasks:
        client = get_client_by_id(task.client_id)
        project = get_project_by_id(task.project_id)
        step = get_step_by_id(task.step_id)
        
        if not client or not project or not step:
            continue
            
        task_responses.append(WorklistTaskResponse(
            id=task.id,
            client_name=client.name,
            project_name=project.name,
            step_name=step.name,
            task_name=task.task_name,
            status=task.status,
            created_at=task.created_at,
            updated_at=task.updated_at,
        ))
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        task_responses = [
            t for t in task_responses
            if search_lower in t.client_name.lower()
            or search_lower in t.project_name.lower()
            or search_lower in t.step_name.lower()
            or search_lower in t.task_name.lower()
        ]
    
    total = len(task_responses)
    
    # Apply pagination
    start = (page - 1) * limit
    end = start + limit
    paginated = task_responses[start:end]
    
    return paginated, total


def get_task_by_id(task_id: str) -> Optional[WorklistTask]:
    """Get task by ID."""
    return _store["tasks"].get(task_id)


def update_task_status(task_id: str, status: TaskStatus) -> Optional[WorklistTaskResponse]:
    """Update task status."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    task.status = status
    task.updated_at = datetime.utcnow()
    _store["tasks"][task_id] = task
    
    # Build response
    client = get_client_by_id(task.client_id)
    project = get_project_by_id(task.project_id)
    step = get_step_by_id(task.step_id)
    
    if not client or not project or not step:
        return None
    
    return WorklistTaskResponse(
        id=task.id,
        client_name=client.name,
        project_name=project.name,
        step_name=step.name,
        task_name=task.task_name,
        status=task.status,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )


def create_task(task_create: WorklistTaskCreate) -> WorklistTask:
    """Create a new task."""
    task_id = _generate_id()
    task = WorklistTask(
        id=task_id,
        **task_create.model_dump(),
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    _store["tasks"][task_id] = task
    return task


# Chat operations
def get_recent_chats(limit: int = 5) -> list[Chat]:
    """Get recent chats."""
    chats = list(_store["chats"].values())
    # Sort by created_at descending
    chats.sort(key=lambda x: x.created_at, reverse=True)
    return chats[:limit]


def create_chat(chat_create: ChatCreate, user_id: str) -> Chat:
    """Create a new chat."""
    chat_id = _generate_id()
    chat = Chat(
        id=chat_id,
        title=chat_create.title,
        user_id=user_id,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    _store["chats"][chat_id] = chat
    return chat
