import math
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ClientsResponse,
    ProjectsResponse,
    TasksResponse,
    TaskUpdate,
    Task,
)
from src.services.core import (
    get_all_clients,
    get_all_projects,
    get_tasks,
    get_task_by_id,
    update_task,
)

router = APIRouter()


@router.get("/api/health")
def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy"}


@router.get("/api/tasks", response_model=TasksResponse)
def list_tasks(
    search: Optional[str] = Query(None, description="Search in client, project, or step"),
    client_ids: Optional[str] = Query(None, description="Comma-separated client IDs"),
    project_ids: Optional[str] = Query(None, description="Comma-separated project IDs"),
    statuses: Optional[str] = Query(None, description="Comma-separated status values"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(10, ge=1, le=100, description="Items per page"),
) -> TasksResponse:
    """List tasks with optional filtering and pagination."""
    # Parse comma-separated values
    client_id_list = client_ids.split(",") if client_ids else None
    project_id_list = project_ids.split(",") if project_ids else None
    status_list = statuses.split(",") if statuses else None

    tasks, total = get_tasks(
        search=search,
        client_ids=client_id_list,
        project_ids=project_id_list,
        statuses=status_list,
        page=page,
        per_page=per_page,
    )

    total_pages = math.ceil(total / per_page) if total > 0 else 1

    return TasksResponse(
        tasks=tasks,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=total_pages,
    )


@router.get("/api/tasks/{task_id}", response_model=Task)
def get_task(task_id: str) -> Task:
    """Get a specific task by ID."""
    task = get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/api/tasks/{task_id}", response_model=Task)
def patch_task(task_id: str, task_update: TaskUpdate) -> Task:
    """Update a task's status."""
    task = get_task_by_id(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if task_update.status:
        updated_task = update_task(task_id, task_update.status)
        if updated_task:
            return updated_task

    return task


@router.get("/api/clients", response_model=ClientsResponse)
def list_clients() -> ClientsResponse:
    """List all clients."""
    clients = get_all_clients()
    return ClientsResponse(clients=clients)


@router.get("/api/projects", response_model=ProjectsResponse)
def list_projects() -> ProjectsResponse:
    """List all projects."""
    projects = get_all_projects()
    return ProjectsResponse(projects=projects)
