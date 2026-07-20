"""API routes for Worklist application."""
from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    WorklistTask, WorklistTaskUpdate, TaskStatus,
    ClientGroup, Client, Project
)
from src.services.core import (
    get_all_tasks, get_task, update_task,
    get_grouped_tasks, get_all_clients, get_all_projects
)

router = APIRouter()


@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


@router.get("/api/tasks/grouped", response_model=list[ClientGroup])
def list_grouped_tasks(
    client_ids: Optional[str] = Query(None, description="Comma-separated client IDs"),
    project_ids: Optional[str] = Query(None, description="Comma-separated project IDs"),
    statuses: Optional[str] = Query(None, description="Comma-separated statuses"),
    search: Optional[str] = Query(None),
):
    """Get tasks grouped by client and project."""
    client_id_list = client_ids.split(",") if client_ids else None
    project_id_list = project_ids.split(",") if project_ids else None
    status_list = [TaskStatus(s.strip()) for s in statuses.split(",")] if statuses else None
    
    return get_grouped_tasks(
        client_ids=client_id_list,
        project_ids=project_id_list,
        statuses=status_list,
        search=search,
    )


@router.get("/api/tasks", response_model=list[WorklistTask])
def list_tasks(
    client_id: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    status: Optional[TaskStatus] = Query(None),
    search: Optional[str] = Query(None),
):
    """Get all worklist tasks with optional filters."""
    return get_all_tasks(
        client_id=client_id,
        project_id=project_id,
        status=status,
        search=search,
    )


@router.get("/api/tasks/{task_id}", response_model=WorklistTask)
def get_single_task(task_id: str):
    """Get a single task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/api/tasks/{task_id}", response_model=WorklistTask)
def patch_task(task_id: str, data: WorklistTaskUpdate):
    """Update a task (e.g., mark as completed)."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.get("/api/clients", response_model=list[Client])
def list_clients():
    """Get all clients."""
    return get_all_clients()


@router.get("/api/projects", response_model=list[Project])
def list_projects():
    """Get all projects."""
    return get_all_projects()
