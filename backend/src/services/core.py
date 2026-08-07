"""In-memory data store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from src.schemas import (
    Client,
    ClientSummary,
    Pagination,
    Project,
    ProjectSummary,
    RecentChat,
    Step,
    StepSummary,
    StatusOption,
    Summary,
    Task,
    TaskStatus,
    UserProfile,
    WorklistResponse,
    WorklistSummaryResponse,
)

# In-memory store
_store: dict = {
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {},
    "users": {},
    "recent_chats": {},
}


def _seed() -> None:
    """Seed the store with sample data. Idempotent."""
    if _store["clients"]:
        return

    # Current user
    user_id = str(uuid.uuid4())
    _store["users"][user_id] = {
        "id": user_id,
        "name": "Matthew Hogger",
        "role": "Solution Architect",
        "email": "matthew.hogger@accenture.com",
        "avatar_url": None,
    }
    _store["current_user_id"] = user_id

    # Define sample data structure
    clients_data = [
        {
            "name": "Blue Wave",
            "projects": [
                {
                    "name": "Technology Reinvention",
                    "steps": [
                        {
                            "name": "Profile and Insights",
                            "phase": "Feedback Phase / Analysis",
                            "tasks": [
                                {"name": "Review", "status": TaskStatus.REVIEW},
                                {"name": "Implementation Review", "status": TaskStatus.COMPLETED},
                            ],
                        },
                        {
                            "name": "Data Migration",
                            "phase": "Implementation Phase",
                            "tasks": [
                                {"name": "Validation", "status": TaskStatus.INPUT_REQUIRED},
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
                    "name": "Digital Transformation",
                    "steps": [
                        {
                            "name": "Requirements Gathering",
                            "phase": "Discovery Phase",
                            "tasks": [
                                {"name": "Stakeholder Review", "status": TaskStatus.APPROVAL},
                                {"name": "Documentation Review", "status": TaskStatus.REVIEW},
                            ],
                        },
                    ],
                },
                {
                    "name": "Cloud Migration",
                    "steps": [
                        {
                            "name": "Infrastructure Assessment",
                            "phase": "Planning Phase",
                            "tasks": [
                                {"name": "Technical Review", "status": TaskStatus.REVIEW},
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
                    "name": "AI Implementation",
                    "steps": [
                        {
                            "name": "Model Training",
                            "phase": "Development Phase",
                            "tasks": [
                                {"name": "Quality Assurance", "status": TaskStatus.REVIEW},
                                {"name": "Performance Review", "status": TaskStatus.INPUT_REQUIRED},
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
                    "name": "Process Automation",
                    "steps": [
                        {
                            "name": "Workflow Design",
                            "phase": "Design Phase",
                            "tasks": [
                                {"name": "Approval Review", "status": TaskStatus.APPROVAL},
                                {"name": "Final Sign-off", "status": TaskStatus.COMPLETED},
                            ],
                        },
                        {
                            "name": "Testing",
                            "phase": "QA Phase",
                            "tasks": [
                                {"name": "Integration Testing", "status": TaskStatus.REVIEW},
                            ],
                        },
                    ],
                },
            ],
        },
        {
            "name": "Stellar Corp",
            "projects": [
                {
                    "name": "Security Enhancement",
                    "steps": [
                        {
                            "name": "Vulnerability Assessment",
                            "phase": "Assessment Phase",
                            "tasks": [
                                {"name": "Security Review", "status": TaskStatus.REVIEW},
                                {"name": "Compliance Check", "status": TaskStatus.INPUT_REQUIRED},
                            ],
                        },
                    ],
                },
            ],
        },
    ]

    # Create entities
    for client_data in clients_data:
        client_id = str(uuid.uuid4())
        client = {
            "id": client_id,
            "name": client_data["name"],
            "project_count": 0,
            "task_count": 0,
        }
        _store["clients"][client_id] = client

        for project_data in client_data["projects"]:
            project_id = str(uuid.uuid4())
            project = {
                "id": project_id,
                "client_id": client_id,
                "name": project_data["name"],
                "step_count": 0,
                "task_count": 0,
            }
            _store["projects"][project_id] = project
            client["project_count"] += 1

            for step_data in project_data["steps"]:
                step_id = str(uuid.uuid4())
                step = {
                    "id": step_id,
                    "project_id": project_id,
                    "name": step_data["name"],
                    "phase": step_data.get("phase"),
                }
                _store["steps"][step_id] = step
                project["step_count"] += 1

                for task_data in step_data["tasks"]:
                    task_id = str(uuid.uuid4())
                    now = datetime.utcnow()
                    task = {
                        "id": task_id,
                        "step_id": step_id,
                        "name": task_data["name"],
                        "status": task_data["status"].value,
                        "assignee_id": user_id,
                        "created_at": now.isoformat(),
                        "updated_at": now.isoformat(),
                    }
                    _store["tasks"][task_id] = task
                    project["task_count"] += 1
                    client["task_count"] += 1

    # Create recent chats
    project_ids = list(_store["projects"].keys())[:3]
    for i, project_id in enumerate(project_ids):
        project = _store["projects"][project_id]
        chat_id = str(uuid.uuid4())
        _store["recent_chats"][chat_id] = {
            "id": chat_id,
            "project_id": project_id,
            "project_name": project["name"][:20] + "..." if len(project["name"]) > 20 else project["name"],
            "last_message_at": (datetime.utcnow() - timedelta(hours=i * 2)).isoformat(),
        }


def get_worklist(
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    step_ids: Optional[list[str]] = None,
    statuses: Optional[list[str]] = None,
) -> WorklistResponse:
    """Get paginated worklist with optional filters."""
    clients_list = []
    
    for client_id, client_data in _store["clients"].items():
        # Filter by client IDs
        if client_ids and client_id not in client_ids:
            continue
        
        # Search filter on client name
        if search and search.lower() not in client_data["name"].lower():
            # Check if search matches any project or step
            client_matches_search = False
            for proj_id, proj in _store["projects"].items():
                if proj["client_id"] == client_id:
                    if search.lower() in proj["name"].lower():
                        client_matches_search = True
                        break
                    for step_id, step in _store["steps"].items():
                        if step["project_id"] == proj_id and search.lower() in step["name"].lower():
                            client_matches_search = True
                            break
            if not client_matches_search:
                continue
        
        # Build projects for this client
        client_projects = []
        client_task_count = 0
        
        for proj_id, proj in _store["projects"].items():
            if proj["client_id"] != client_id:
                continue
            
            # Filter by project IDs
            if project_ids and proj_id not in project_ids:
                continue
            
            # Search filter on project name
            if search and search.lower() not in client_data["name"].lower() and search.lower() not in proj["name"].lower():
                # Check if search matches any step
                proj_matches_search = False
                for step_id, step in _store["steps"].items():
                    if step["project_id"] == proj_id and search.lower() in step["name"].lower():
                        proj_matches_search = True
                        break
                if not proj_matches_search:
                    continue
            
            # Build steps for this project
            project_steps = []
            project_task_count = 0
            
            for step_id, step in _store["steps"].items():
                if step["project_id"] != proj_id:
                    continue
                
                # Filter by step IDs
                if step_ids and step_id not in step_ids:
                    continue
                
                # Build tasks for this step
                step_tasks = []
                for task_id, task in _store["tasks"].items():
                    if task["step_id"] != step_id:
                        continue
                    
                    # Filter by statuses
                    if statuses and task["status"] not in statuses:
                        continue
                    
                    step_tasks.append(Task(
                        id=task["id"],
                        step_id=task["step_id"],
                        name=task["name"],
                        status=TaskStatus(task["status"]),
                        assignee_id=task["assignee_id"],
                        created_at=datetime.fromisoformat(task["created_at"]),
                        updated_at=datetime.fromisoformat(task["updated_at"]),
                    ))
                
                if step_tasks:
                    project_steps.append(Step(
                        id=step["id"],
                        project_id=step["project_id"],
                        name=step["name"],
                        phase=step.get("phase"),
                        tasks=step_tasks,
                    ))
                    project_task_count += len(step_tasks)
            
            if project_steps:
                client_projects.append(Project(
                    id=proj["id"],
                    client_id=proj["client_id"],
                    name=proj["name"],
                    step_count=len(project_steps),
                    task_count=project_task_count,
                    steps=project_steps,
                ))
                client_task_count += project_task_count
        
        if client_projects:
            clients_list.append(Client(
                id=client_data["id"],
                name=client_data["name"],
                project_count=len(client_projects),
                task_count=client_task_count,
                projects=client_projects,
            ))
    
    # Calculate totals before pagination
    total_clients = len(clients_list)
    total_tasks = sum(c.task_count for c in clients_list)
    
    # Paginate clients
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_clients = clients_list[start_idx:end_idx]
    
    total_pages = (total_clients + page_size - 1) // page_size if total_clients > 0 else 1
    
    return WorklistResponse(
        clients=paginated_clients,
        pagination=Pagination(
            page=page,
            page_size=page_size,
            total_items=total_clients,
            total_pages=total_pages,
        ),
        summary=Summary(
            total_tasks=total_tasks,
            total_clients=total_clients,
        ),
    )


def get_worklist_summary() -> WorklistSummaryResponse:
    """Get worklist summary counts."""
    total_tasks = len(_store["tasks"])
    total_clients = len(_store["clients"])
    total_projects = len(_store["projects"])
    
    status_counts: dict[str, int] = {}
    for task in _store["tasks"].values():
        status = task["status"]
        status_counts[status] = status_counts.get(status, 0) + 1
    
    return WorklistSummaryResponse(
        total_tasks=total_tasks,
        total_clients=total_clients,
        total_projects=total_projects,
        status_counts=status_counts,
    )


def update_task_status(task_id: str, status: TaskStatus) -> Optional[Task]:
    """Update task status by ID."""
    if task_id not in _store["tasks"]:
        return None
    
    task = _store["tasks"][task_id]
    task["status"] = status.value
    task["updated_at"] = datetime.utcnow().isoformat()
    
    return Task(
        id=task["id"],
        step_id=task["step_id"],
        name=task["name"],
        status=TaskStatus(task["status"]),
        assignee_id=task["assignee_id"],
        created_at=datetime.fromisoformat(task["created_at"]),
        updated_at=datetime.fromisoformat(task["updated_at"]),
    )


def get_clients() -> list[ClientSummary]:
    """Get all clients for filtering."""
    return [
        ClientSummary(id=c["id"], name=c["name"])
        for c in _store["clients"].values()
    ]


def get_projects(client_id: Optional[str] = None) -> list[ProjectSummary]:
    """Get projects, optionally filtered by client."""
    projects = []
    for proj in _store["projects"].values():
        if client_id and proj["client_id"] != client_id:
            continue
        projects.append(ProjectSummary(
            id=proj["id"],
            client_id=proj["client_id"],
            name=proj["name"],
        ))
    return projects


def get_steps(project_id: Optional[str] = None) -> list[StepSummary]:
    """Get steps, optionally filtered by project."""
    steps = []
    for step in _store["steps"].values():
        if project_id and step["project_id"] != project_id:
            continue
        steps.append(StepSummary(
            id=step["id"],
            project_id=step["project_id"],
            name=step["name"],
        ))
    return steps


def get_statuses() -> list[StatusOption]:
    """Get available status options."""
    return [
        StatusOption(value=status.value, label=status.value)
        for status in TaskStatus
    ]


def get_current_user() -> Optional[UserProfile]:
    """Get current user profile."""
    user_id = _store.get("current_user_id")
    if not user_id or user_id not in _store["users"]:
        return None
    
    user = _store["users"][user_id]
    return UserProfile(
        id=user["id"],
        name=user["name"],
        role=user["role"],
        email=user["email"],
        avatar_url=user.get("avatar_url"),
    )


def get_recent_chats() -> list[RecentChat]:
    """Get recent chats for current user."""
    chats = []
    for chat in _store["recent_chats"].values():
        chats.append(RecentChat(
            id=chat["id"],
            project_id=chat["project_id"],
            project_name=chat["project_name"],
            last_message_at=datetime.fromisoformat(chat["last_message_at"]),
        ))
    # Sort by last message time descending
    chats.sort(key=lambda x: x.last_message_at, reverse=True)
    return chats


# Seed data on module load
_seed()
