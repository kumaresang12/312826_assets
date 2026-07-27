"""Core service with in-memory data store and CRUD operations."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from src.schemas import (
    Client, Project, Step, Task, User, TaskStatus, TaskAction,
    ClientResponse, ProjectResponse, TaskResponse, WorklistDataResponse,
    WorklistResponse, PaginationResponse, ClientFilterItem, ClientsFilterResponse,
    TaskStatusUpdateResponse, FlatTaskRow, FlatWorklistDataResponse, FlatWorklistResponse
)

# In-memory data store
_store: dict = {
    "users": {},
    "clients": {},
    "projects": {},
    "steps": {},
    "tasks": {}
}


def _now_iso() -> str:
    """Return current UTC time as ISO string."""
    return datetime.now(timezone.utc).isoformat()


def _seed() -> None:
    """Seed the data store with sample data matching Figma designs."""
    if _store["users"]:
        return  # Already seeded

    # Create user (Matthew Hogger)
    user_id = str(uuid.uuid4())
    _store["users"][user_id] = User(
        id=user_id,
        name="Matthew Hogger",
        role="Solution Architect",
        email="matthew.hogger@accenture.com"
    )

    # Seed data structure from Figma:
    # Blue Wave: 2 projects, 5 tasks
    # Apex Global: 2 projects, 3 tasks
    # Meridian Corp: 2 projects, 3 tasks
    # NovaTech: 1 project, 2 tasks
    # Quantum Ltd: 1 project, 2 tasks

    clients_data = [
        {
            "name": "Blue Wave",
            "projects": [
                {
                    "name": "Technology Reinvention",
                    "steps": [
                        {"name": "Profile and Insights", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW},
                            {"name": "Approval", "status": TaskStatus.APPROVAL}
                        ]},
                        {"name": "Strategy Development", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED}
                        ]}
                    ]
                },
                {
                    "name": "SAP S/4HANA Enhancement",
                    "steps": [
                        {"name": "Feedback Phase / Analysis", "tasks": [
                            {"name": "Approval", "status": TaskStatus.APPROVAL}
                        ]},
                        {"name": "Implementation Review", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW}
                        ]}
                    ]
                }
            ]
        },
        {
            "name": "Apex Global",
            "projects": [
                {
                    "name": "SAP S/4HANA Optimization",
                    "steps": [
                        {"name": "Post-Implementation / Review", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED}
                        ]},
                        {"name": "Performance Testing", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW}
                        ]}
                    ]
                },
                {
                    "name": "SAP S/4HANA Future",
                    "steps": [
                        {"name": "Strategic Phase / Future Planning", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED}
                        ]}
                    ]
                }
            ]
        },
        {
            "name": "Meridian Corp",
            "projects": [
                {
                    "name": "SAP S/4HANA Maintenance",
                    "steps": [
                        {"name": "Maintenance Phase / Updates", "tasks": [
                            {"name": "Approval", "status": TaskStatus.APPROVAL}
                        ]},
                        {"name": "Security Patching", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED}
                        ]}
                    ]
                },
                {
                    "name": "SAP S/4HANA Documentation",
                    "steps": [
                        {"name": "Final Phase / Documentation", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.INPUT_REQUIRED}
                        ]}
                    ]
                }
            ]
        },
        {
            "name": "NovaTech",
            "projects": [
                {
                    "name": "SAP S/4HANA Security",
                    "steps": [
                        {"name": "Audit Phase / Compliance Check", "tasks": [
                            {"name": "Input Required", "status": TaskStatus.COMPLETED}
                        ]},
                        {"name": "Vulnerability Assessment", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW}
                        ]}
                    ]
                }
            ]
        },
        {
            "name": "Quantum Ltd",
            "projects": [
                {
                    "name": "SAP S/4HANA Improvement",
                    "steps": [
                        {"name": "Maintenance Phase / User Feedback", "tasks": [
                            {"name": "Review", "status": TaskStatus.REVIEW}
                        ]},
                        {"name": "UX Enhancement", "tasks": [
                            {"name": "Approval", "status": TaskStatus.APPROVAL}
                        ]}
                    ]
                }
            ]
        }
    ]

    now = _now_iso()
    
    for client_data in clients_data:
        client_id = str(uuid.uuid4())
        _store["clients"][client_id] = Client(
            id=client_id,
            name=client_data["name"]
        )
        
        for project_data in client_data["projects"]:
            project_id = str(uuid.uuid4())
            _store["projects"][project_id] = Project(
                id=project_id,
                clientId=client_id,
                name=project_data["name"]
            )
            
            for seq, step_data in enumerate(project_data["steps"]):
                step_id = str(uuid.uuid4())
                _store["steps"][step_id] = Step(
                    id=step_id,
                    projectId=project_id,
                    name=step_data["name"],
                    sequence=seq
                )
                
                for task_data in step_data["tasks"]:
                    task_id = str(uuid.uuid4())
                    _store["tasks"][task_id] = Task(
                        id=task_id,
                        stepId=step_id,
                        assigneeId=user_id,
                        name=task_data["name"],
                        status=task_data["status"],
                        createdAt=now,
                        updatedAt=now,
                        completedAt=now if task_data["status"] == TaskStatus.COMPLETED else None
                    )


def _get_actions_for_status(status: TaskStatus) -> list[TaskAction]:
    """Get available actions based on task status."""
    if status == TaskStatus.COMPLETED:
        return []
    return [TaskAction.MARK_COMPLETED]


def get_worklist(
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None
) -> WorklistResponse:
    """Get hierarchical worklist for the user."""
    # Build client → project → step → task hierarchy
    clients_result: list[ClientResponse] = []
    
    search_lower = search.lower() if search else None
    
    for client_id, client in _store["clients"].items():
        # Filter by client IDs if provided
        if client_ids and client_id not in client_ids:
            continue
        
        # Check search match on client name
        client_match = search_lower and search_lower in client.name.lower()
        
        projects_result: list[ProjectResponse] = []
        client_task_count = 0
        
        for project_id, project in _store["projects"].items():
            if project.clientId != client_id:
                continue
            
            # Check search match on project name
            project_match = search_lower and search_lower in project.name.lower()
            
            tasks_result: list[TaskResponse] = []
            step_names_seen: set[str] = set()
            
            for step_id, step in _store["steps"].items():
                if step.projectId != project_id:
                    continue
                
                # Check search match on step name
                step_match = search_lower and search_lower in step.name.lower()
                
                for task_id, task in _store["tasks"].items():
                    if task.stepId != step_id:
                        continue
                    
                    # If search is active, check if any level matches
                    if search_lower:
                        if not (client_match or project_match or step_match):
                            continue
                    
                    step_names_seen.add(step.name)
                    tasks_result.append(TaskResponse(
                        id=task.id,
                        stepName=step.name,
                        taskName=task.name,
                        status=task.status,
                        actions=_get_actions_for_status(task.status)
                    ))
            
            if tasks_result:
                projects_result.append(ProjectResponse(
                    id=project.id,
                    name=project.name,
                    stepCount=len(step_names_seen),
                    taskCount=len(tasks_result),
                    tasks=tasks_result
                ))
                client_task_count += len(tasks_result)
        
        if projects_result:
            clients_result.append(ClientResponse(
                id=client.id,
                name=client.name,
                projectCount=len(projects_result),
                taskCount=client_task_count,
                projects=projects_result
            ))
    
    # Calculate totals before pagination
    total_tasks = sum(c.taskCount for c in clients_result)
    total_clients = len(clients_result)
    
    # Paginate clients
    total_pages = max(1, (total_clients + page_size - 1) // page_size)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_clients = clients_result[start_idx:end_idx]
    
    return WorklistResponse(
        data=WorklistDataResponse(
            totalTasks=total_tasks,
            totalClients=total_clients,
            clients=paginated_clients
        ),
        pagination=PaginationResponse(
            page=page,
            pageSize=page_size,
            totalPages=total_pages,
            totalResults=total_clients
        )
    )


def get_flat_worklist(
    page: int = 1,
    page_size: int = 10,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[TaskStatus]] = None
) -> FlatWorklistResponse:
    """Get flat worklist for table view."""
    tasks_result: list[FlatTaskRow] = []
    client_ids_seen: set[str] = set()
    
    search_lower = search.lower() if search else None
    
    for client_id, client in _store["clients"].items():
        # Filter by client IDs if provided
        if client_ids and client_id not in client_ids:
            continue
        
        # Check search match on client name
        client_match = search_lower and search_lower in client.name.lower()
        
        for project_id, project in _store["projects"].items():
            if project.clientId != client_id:
                continue
            
            # Filter by project IDs if provided
            if project_ids and project_id not in project_ids:
                continue
            
            # Check search match on project name
            project_match = search_lower and search_lower in project.name.lower()
            
            for step_id, step in _store["steps"].items():
                if step.projectId != project_id:
                    continue
                
                # Check search match on step name
                step_match = search_lower and search_lower in step.name.lower()
                
                for task_id, task in _store["tasks"].items():
                    if task.stepId != step_id:
                        continue
                    
                    # Filter by status if provided
                    if statuses and task.status not in statuses:
                        continue
                    
                    # If search is active, check if any level matches
                    if search_lower:
                        if not (client_match or project_match or step_match):
                            continue
                    
                    client_ids_seen.add(client_id)
                    tasks_result.append(FlatTaskRow(
                        id=task.id,
                        clientId=client.id,
                        clientName=client.name,
                        projectId=project.id,
                        projectName=project.name,
                        stepName=step.name,
                        taskName=task.name,
                        status=task.status,
                        actions=_get_actions_for_status(task.status)
                    ))
    
    # Calculate totals before pagination
    total_tasks = len(tasks_result)
    total_clients = len(client_ids_seen)
    
    # Paginate tasks
    total_pages = max(1, (total_tasks + page_size - 1) // page_size)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_tasks = tasks_result[start_idx:end_idx]
    
    return FlatWorklistResponse(
        data=FlatWorklistDataResponse(
            totalTasks=total_tasks,
            totalClients=total_clients,
            tasks=paginated_tasks
        ),
        pagination=PaginationResponse(
            page=page,
            pageSize=page_size,
            totalPages=total_pages,
            totalResults=total_tasks
        )
    )


def get_clients_for_filter() -> ClientsFilterResponse:
    """Get list of clients for filter dropdown."""
    clients = [
        ClientFilterItem(id=c.id, name=c.name)
        for c in _store["clients"].values()
    ]
    # Sort alphabetically
    clients.sort(key=lambda x: x.name)
    return ClientsFilterResponse(clients=clients)


def get_projects_for_filter(client_ids: Optional[list[str]] = None) -> list[dict]:
    """Get list of projects for filter dropdown."""
    projects = []
    for p in _store["projects"].values():
        if client_ids and p.clientId not in client_ids:
            continue
        projects.append({"id": p.id, "name": p.name, "clientId": p.clientId})
    projects.sort(key=lambda x: x["name"])
    return projects


def update_task_status(task_id: str, status: TaskStatus) -> Optional[TaskStatusUpdateResponse]:
    """Update task status."""
    if task_id not in _store["tasks"]:
        return None
    
    task = _store["tasks"][task_id]
    now = _now_iso()
    
    # Update task
    updated_task = Task(
        id=task.id,
        stepId=task.stepId,
        assigneeId=task.assigneeId,
        name=task.name,
        status=status,
        createdAt=task.createdAt,
        updatedAt=now,
        completedAt=now if status == TaskStatus.COMPLETED else task.completedAt
    )
    _store["tasks"][task_id] = updated_task
    
    return TaskStatusUpdateResponse(
        id=task_id,
        status=status,
        updatedAt=now
    )


def get_task(task_id: str) -> Optional[Task]:
    """Get task by ID."""
    return _store["tasks"].get(task_id)


# Seed data on module load
_seed()
