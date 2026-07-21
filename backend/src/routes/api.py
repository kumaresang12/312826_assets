"""API routes for the Dashboard application."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    DashboardData,
    Owner,
    Priority,
    Project,
    Task,
    TaskCreate,
    TaskUpdate,
)
from src.services.core import (
    create_task,
    delete_task,
    get_dashboard_data,
    get_owner,
    get_owners,
    get_projects,
    get_task,
    get_tasks,
    update_task,
)

router = APIRouter()


@router.get("/api/health")
def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy"}


# Task endpoints
@router.get("/api/tasks", response_model=list[Task])
def list_tasks(
    search: Optional[str] = Query(None, description="Search by title or task key"),
    project: Optional[str] = Query(None, description="Filter by project name"),
    priority: Optional[Priority] = Query(None, description="Filter by priority"),
) -> list[Task]:
    """List all tasks with optional filtering."""
    return get_tasks(search=search, project=project, priority=priority)


@router.get("/api/tasks/{task_id}", response_model=Task)
def read_task(task_id: str) -> Task:
    """Get a task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/api/tasks", response_model=Task, status_code=201)
def create_new_task(data: TaskCreate) -> Task:
    """Create a new task."""
    return create_task(data)


@router.patch("/api/tasks/{task_id}", response_model=Task)
def update_existing_task(task_id: str, data: TaskUpdate) -> Task:
    """Update an existing task."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/tasks/{task_id}", status_code=204)
def delete_existing_task(task_id: str) -> None:
    """Delete a task."""
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")


# Project endpoints
@router.get("/api/projects", response_model=list[Project])
def list_projects() -> list[Project]:
    """List all projects."""
    return get_projects()


# Owner endpoints
@router.get("/api/owners", response_model=list[Owner])
def list_owners() -> list[Owner]:
    """List all owners."""
    return get_owners()


@router.get("/api/owners/{owner_id}", response_model=Owner)
def read_owner(owner_id: str) -> Owner:
    """Get an owner by ID."""
    owner = get_owner(owner_id)
    if not owner:
        raise HTTPException(status_code=404, detail="Owner not found")
    return owner


# Dashboard endpoint
@router.get("/api/dashboard", response_model=DashboardData)
def get_dashboard() -> DashboardData:
    """Get dashboard data."""
    return get_dashboard_data()
