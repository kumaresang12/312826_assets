"""API routes for the Worklist application."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Client,
    ClientWithStats,
    Project,
    ProjectWithStats,
    Task,
    TaskCreate,
    TasksResponse,
    TaskStatus,
    TaskUpdate,
)
from src.services.core import (
    create_task,
    delete_task,
    get_clients,
    get_clients_with_stats,
    get_project,
    get_projects,
    get_projects_with_stats,
    get_task,
    get_tasks,
    get_tasks_by_project,
    update_task,
)

router = APIRouter()


@router.get("/api/health")
def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy"}


# Client endpoints
@router.get("/api/clients", response_model=list[Client])
def list_clients() -> list[Client]:
    """Get all clients."""
    return get_clients()


@router.get("/api/clients/stats", response_model=list[ClientWithStats])
def list_clients_with_stats() -> list[ClientWithStats]:
    """Get all clients with project and task counts."""
    return get_clients_with_stats()


# Project endpoints
@router.get("/api/projects", response_model=list[Project])
def list_projects(client_id: Optional[str] = Query(None)) -> list[Project]:
    """Get all projects, optionally filtered by client."""
    return get_projects(client_id=client_id)


@router.get("/api/projects/{project_id}", response_model=Project)
def get_project_by_id(project_id: str) -> Project:
    """Get a project by ID."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/api/clients/{client_id}/projects/stats", response_model=list[ProjectWithStats])
def list_client_projects_with_stats(client_id: str) -> list[ProjectWithStats]:
    """Get projects for a client with step and task counts."""
    return get_projects_with_stats(client_id)


# Task endpoints
@router.get("/api/tasks", response_model=TasksResponse)
def list_tasks(
    client_id: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    status: Optional[TaskStatus] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=100),
) -> TasksResponse:
    """Get tasks with filtering and pagination."""
    tasks, total = get_tasks(
        client_id=client_id,
        project_id=project_id,
        status=status,
        search=search,
        page=page,
        per_page=per_page,
    )
    return TasksResponse(tasks=tasks, total=total, page=page, per_page=per_page)


@router.get("/api/tasks/{task_id}", response_model=Task)
def get_task_by_id(task_id: str) -> Task:
    """Get a task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/api/tasks", response_model=Task, status_code=201)
def create_new_task(task_data: TaskCreate) -> Task:
    """Create a new task."""
    return create_task(task_data)


@router.patch("/api/tasks/{task_id}", response_model=Task)
def update_existing_task(task_id: str, task_data: TaskUpdate) -> Task:
    """Update a task."""
    task = update_task(task_id, task_data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/tasks/{task_id}", status_code=204)
def delete_existing_task(task_id: str) -> None:
    """Delete a task."""
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")


@router.get("/api/projects/{project_id}/tasks", response_model=list[Task])
def list_project_tasks(project_id: str) -> list[Task]:
    """Get all tasks for a project."""
    return get_tasks_by_project(project_id)
