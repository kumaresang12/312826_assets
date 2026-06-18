"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all users with optional filtering and sorting."""
    return core.get_users(
        store,
        search=search,
        role=role,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new user."""
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get user by ID."""
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a user."""
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a user."""
    result = core.delete_user(store, user_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="User not found")
    if result == "owns_projects":
        raise HTTPException(status_code=409, detail="User owns projects and cannot be deleted")
    return None


# Project Endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    owner_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all projects with optional filtering and sorting."""
    return core.get_projects(
        store,
        search=search,
        status=status,
        owner_id=owner_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new project."""
    result = core.create_project(store, body)
    if result == "owner_not_found":
        raise HTTPException(status_code=404, detail="User not found")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get project by ID."""
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a project."""
    result = core.update_project(store, project_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "owner_not_found":
        raise HTTPException(status_code=404, detail="User not found")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a project."""
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def get_tasks(
    search: Optional[str] = Query(default=None, max_length=100),
    project_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all tasks with optional filtering and sorting."""
    return core.get_tasks(
        store,
        search=search,
        project_id=project_id,
        assignee_id=assignee_id,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new task."""
    result = core.create_task(store, body)
    if result == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "assignee_not_found":
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get task by ID."""
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a task."""
    result = core.update_task(store, task_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "project_not_found":
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "assignee_not_found":
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a task."""
    result = core.delete_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)