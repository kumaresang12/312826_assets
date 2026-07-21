from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from src.schemas import (
    Task, TaskUpdate, TasksResponse, TaskStatus,
    Client, ClientWithCounts, Project, ProjectWithCounts
)
from src.services.core import (
    get_tasks, get_task, update_task,
    get_clients, get_clients_grouped, get_client_projects,
    get_project_tasks, get_projects
)

router = APIRouter()


@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok"}


@router.get("/api/tasks", response_model=TasksResponse)
def list_tasks(
    search: Optional[str] = Query(None),
    client_id: Optional[List[str]] = Query(None),
    project_id: Optional[List[str]] = Query(None),
    status: Optional[List[TaskStatus]] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=100),
):
    """Get paginated list of tasks with optional filters."""
    tasks, total = get_tasks(
        search=search,
        client_ids=client_id,
        project_ids=project_id,
        statuses=status,
        page=page,
        per_page=per_page,
    )
    return TasksResponse(tasks=tasks, total=total, page=page, per_page=per_page)


@router.get("/api/tasks/{task_id}", response_model=Task)
def get_task_by_id(task_id: str):
    """Get a single task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/api/tasks/{task_id}", response_model=Task)
def patch_task(task_id: str, data: TaskUpdate):
    """Update a task."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/api/clients", response_model=List[Client])
def list_clients():
    """Get all clients."""
    return get_clients()


@router.get("/api/clients/grouped", response_model=List[ClientWithCounts])
def list_clients_grouped():
    """Get all clients with project and task counts."""
    return get_clients_grouped()


@router.get("/api/clients/{client_id}/projects", response_model=List[ProjectWithCounts])
def list_client_projects(client_id: str):
    """Get projects for a client with counts."""
    return get_client_projects(client_id)


@router.get("/api/projects", response_model=List[Project])
def list_projects():
    """Get all projects."""
    return get_projects()


@router.get("/api/projects/{project_id}/tasks", response_model=List[Task])
def list_project_tasks(project_id: str):
    """Get all tasks for a project."""
    return get_project_tasks(project_id)
