"""API routes for AIRE Worklist."""
import math
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ClientFilterOption,
    ClientResponse,
    FilterOptionsResponse,
    FlatTaskResponse,
    FlatWorklistResponse,
    PaginationInfo,
    ProjectFilterOption,
    ProjectResponse,
    TaskResponse,
    TaskStatus,
    TaskUpdate,
    UserProfile,
    WorklistResponse,
)
from src.services.core import (
    filter_tasks,
    get_all_clients,
    get_all_projects,
    get_client_by_id,
    get_project_by_id,
    get_projects_by_client,
    get_step_by_id,
    get_steps_by_project,
    get_task_by_id,
    get_tasks_by_step,
    get_user_profile,
    update_task_status,
)

router = APIRouter()


def _get_task_actions(task: dict) -> list[str]:
    """Get available actions for a task."""
    if task["status"] == TaskStatus.COMPLETED:
        return []
    return ["MARK_COMPLETE"]


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy"}


@router.get("/api/user/profile", response_model=UserProfile)
async def get_profile() -> UserProfile:
    """Get current user profile."""
    profile = get_user_profile()
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")
    return UserProfile(
        id=profile["id"],
        name=profile["name"],
        role=profile["role"],
        avatarUrl=profile.get("avatar_url"),
    )


@router.get("/api/clients", response_model=list[ClientFilterOption])
async def list_clients() -> list[ClientFilterOption]:
    """Get all clients for filter dropdown."""
    clients = get_all_clients()
    return [ClientFilterOption(id=c["id"], name=c["name"]) for c in clients]


@router.get("/api/filters", response_model=FilterOptionsResponse)
async def get_filter_options() -> FilterOptionsResponse:
    """Get all filter options."""
    clients = get_all_clients()
    projects = get_all_projects()

    return FilterOptionsResponse(
        clients=[ClientFilterOption(id=c["id"], name=c["name"]) for c in clients],
        projects=[
            ProjectFilterOption(id=p["id"], name=p["name"], clientId=p["client_id"])
            for p in projects
        ],
        statuses=[s.value for s in TaskStatus],
    )


@router.get("/api/worklist", response_model=WorklistResponse)
async def get_worklist(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100, alias="pageSize"),
    search: Optional[str] = None,
    client_ids: Optional[str] = Query(None, alias="clientIds"),
    project_ids: Optional[str] = Query(None, alias="projectIds"),
    statuses: Optional[str] = None,
) -> WorklistResponse:
    """Get hierarchical worklist grouped by client/project."""
    # Parse filter params
    client_id_list = client_ids.split(",") if client_ids else None
    project_id_list = project_ids.split(",") if project_ids else None
    status_list = [TaskStatus(s) for s in statuses.split(",")] if statuses else None

    # Get filtered tasks
    tasks = filter_tasks(
        client_ids=client_id_list,
        project_ids=project_id_list,
        statuses=status_list,
        search=search,
    )

    # Group tasks by client/project
    clients_data: dict = {}

    for task in tasks:
        step = get_step_by_id(task["step_id"])
        if not step:
            continue
        project = get_project_by_id(step["project_id"])
        if not project:
            continue
        client = get_client_by_id(project["client_id"])
        if not client:
            continue

        client_id = client["id"]
        project_id = project["id"]

        if client_id not in clients_data:
            clients_data[client_id] = {
                "id": client_id,
                "name": client["name"],
                "projects": {},
            }

        if project_id not in clients_data[client_id]["projects"]:
            clients_data[client_id]["projects"][project_id] = {
                "id": project_id,
                "name": project["name"],
                "tasks": [],
                "steps": set(),
            }

        clients_data[client_id]["projects"][project_id]["tasks"].append(task)
        clients_data[client_id]["projects"][project_id]["steps"].add(task["step_id"])

    # Build response with counts
    client_list = []
    total_tasks = 0

    for client_id, client_data in clients_data.items():
        projects_list = []
        client_task_count = 0

        for project_id, project_data in client_data["projects"].items():
            tasks_list = [
                TaskResponse(
                    id=t["id"],
                    step=t["step_name"],
                    name=t["name"],
                    status=t["status"],
                    actions=_get_task_actions(t),
                )
                for t in project_data["tasks"]
            ]
            step_count = len(project_data["steps"])
            task_count = len(tasks_list)
            client_task_count += task_count

            projects_list.append(
                ProjectResponse(
                    id=project_id,
                    name=project_data["name"],
                    stepCount=step_count,
                    taskCount=task_count,
                    tasks=tasks_list,
                )
            )

        total_tasks += client_task_count
        client_list.append(
            ClientResponse(
                id=client_id,
                name=client_data["name"],
                projectCount=len(projects_list),
                taskCount=client_task_count,
                projects=projects_list,
            )
        )

    # Pagination (by clients)
    total_clients = len(client_list)
    total_pages = max(1, math.ceil(total_clients / page_size))
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_clients = client_list[start_idx:end_idx]

    return WorklistResponse(
        totalTasks=total_tasks,
        totalClients=total_clients,
        clients=paginated_clients,
        pagination=PaginationInfo(
            currentPage=page,
            totalPages=total_pages,
            pageSize=page_size,
            totalResults=total_clients,
        ),
    )


@router.get("/api/worklist/flat", response_model=FlatWorklistResponse)
async def get_flat_worklist(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100, alias="pageSize"),
    search: Optional[str] = None,
    client_ids: Optional[str] = Query(None, alias="clientIds"),
    project_ids: Optional[str] = Query(None, alias="projectIds"),
    statuses: Optional[str] = None,
) -> FlatWorklistResponse:
    """Get flat worklist for table view."""
    # Parse filter params
    client_id_list = client_ids.split(",") if client_ids else None
    project_id_list = project_ids.split(",") if project_ids else None
    status_list = [TaskStatus(s) for s in statuses.split(",")] if statuses else None

    # Get filtered tasks
    tasks = filter_tasks(
        client_ids=client_id_list,
        project_ids=project_id_list,
        statuses=status_list,
        search=search,
    )

    # Build flat task list
    flat_tasks = []
    unique_clients = set()

    for task in tasks:
        step = get_step_by_id(task["step_id"])
        if not step:
            continue
        project = get_project_by_id(step["project_id"])
        if not project:
            continue
        client = get_client_by_id(project["client_id"])
        if not client:
            continue

        unique_clients.add(client["id"])
        flat_tasks.append(
            FlatTaskResponse(
                id=task["id"],
                clientName=client["name"],
                clientId=client["id"],
                projectName=project["name"],
                projectId=project["id"],
                stepName=step["name"],
                stepId=step["id"],
                taskName=task["name"],
                status=task["status"],
                actions=_get_task_actions(task),
            )
        )

    # Pagination
    total_tasks = len(flat_tasks)
    total_pages = max(1, math.ceil(total_tasks / page_size))
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    paginated_tasks = flat_tasks[start_idx:end_idx]

    return FlatWorklistResponse(
        totalTasks=total_tasks,
        totalClients=len(unique_clients),
        tasks=paginated_tasks,
        pagination=PaginationInfo(
            currentPage=page,
            totalPages=total_pages,
            pageSize=page_size,
            totalResults=total_tasks,
        ),
    )


@router.patch("/api/tasks/{task_id}/status")
async def update_status(task_id: str, update: TaskUpdate) -> TaskResponse:
    """Update task status."""
    task = get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if update.status:
        updated = update_task_status(task_id, update.status)
        if not updated:
            raise HTTPException(status_code=500, detail="Failed to update task")
        task = updated

    return TaskResponse(
        id=task["id"],
        step=task["step_name"],
        name=task["name"],
        status=task["status"],
        actions=_get_task_actions(task),
    )


@router.get("/api/tasks/{task_id}")
async def get_task(task_id: str) -> TaskResponse:
    """Get a single task."""
    task = get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return TaskResponse(
        id=task["id"],
        step=task["step_name"],
        name=task["name"],
        status=task["status"],
        actions=_get_task_actions(task),
    )
