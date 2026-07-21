"""API routes for Planify."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Project,
    ProjectCreate,
    ProjectsListResponse,
    ProjectUpdate,
    Task,
    TaskCreate,
    TaskUpdate,
    User,
    UserCreate,
    UsersListResponse,
    UserUpdate,
)
from src.services.core import (
    create_project,
    create_task,
    create_user,
    delete_project,
    delete_task,
    delete_user,
    get_project,
    get_project_tasks,
    get_projects,
    get_user,
    get_user_by_email,
    get_users,
    resend_invite,
    revoke_invite,
    update_project,
    update_task,
    update_user,
)

router = APIRouter()


# Health check
@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "planify"}


# Projects endpoints
@router.get("/api/v1/projects", response_model=ProjectsListResponse)
def list_projects(search: Optional[str] = Query(None, description="Search projects by name")):
    """List all projects with optional search filter."""
    projects, summary = get_projects(search=search)
    return ProjectsListResponse(data=projects, meta=summary)


@router.get("/api/v1/projects/{project_id}", response_model=Project)
def get_project_by_id(project_id: str):
    """Get a single project by ID."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/v1/projects", response_model=Project, status_code=201)
def create_new_project(payload: ProjectCreate):
    """Create a new project."""
    return create_project(payload)


@router.put("/api/v1/projects/{project_id}", response_model=Project)
def update_existing_project(project_id: str, payload: ProjectUpdate):
    """Update an existing project."""
    project = update_project(project_id, payload)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/api/v1/projects/{project_id}", status_code=204)
def delete_existing_project(project_id: str):
    """Delete a project."""
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Project tasks endpoints
@router.get("/api/v1/projects/{project_id}/tasks", response_model=list[Task])
def list_project_tasks(project_id: str):
    """Get all tasks for a project."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_tasks(project_id)


# Users endpoints
@router.get("/api/v1/users", response_model=UsersListResponse)
def list_users(search: Optional[str] = Query(None, description="Search users by name or email")):
    """List all users with optional search filter."""
    users, summary = get_users(search=search)
    return UsersListResponse(data=users, meta=summary)


@router.get("/api/v1/users/{user_id}", response_model=User)
def get_user_by_id(user_id: str):
    """Get a single user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/v1/users", response_model=User, status_code=201)
def create_new_user(payload: UserCreate):
    """Create a new user."""
    # Check for duplicate email
    existing = get_user_by_email(payload.email)
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists")
    return create_user(payload)


@router.put("/api/v1/users/{user_id}", response_model=User)
def update_existing_user(user_id: str, payload: UserUpdate):
    """Update an existing user."""
    # Check for duplicate email if changing email
    if payload.email:
        existing = get_user_by_email(payload.email)
        if existing and existing.id != user_id:
            raise HTTPException(status_code=400, detail="User with this email already exists")
    
    user = update_user(user_id, payload)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/v1/users/{user_id}", status_code=204)
def delete_existing_user(user_id: str):
    """Delete a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.post("/api/v1/users/{user_id}/resend-invite", status_code=200)
def resend_user_invite(user_id: str):
    """Resend invitation to a pending user."""
    if not resend_invite(user_id):
        raise HTTPException(status_code=400, detail="User is not pending or not found")
    return {"message": "Invitation resent"}


@router.post("/api/v1/users/{user_id}/revoke-invite", status_code=200)
def revoke_user_invite(user_id: str):
    """Revoke invitation for a pending user."""
    if not revoke_invite(user_id):
        raise HTTPException(status_code=400, detail="User is not pending or not found")
    return {"message": "Invitation revoked"}


# Tasks endpoints
@router.post("/api/v1/tasks", response_model=Task, status_code=201)
def create_new_task(payload: TaskCreate):
    """Create a new task."""
    task = create_task(payload)
    if not task:
        raise HTTPException(status_code=400, detail="Invalid project ID")
    return task


@router.put("/api/v1/tasks/{task_id}", response_model=Task)
def update_existing_task(task_id: str, payload: TaskUpdate):
    """Update an existing task."""
    task = update_task(task_id, payload)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/v1/tasks/{task_id}", status_code=204)
def delete_existing_task(task_id: str):
    """Delete a task."""
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return None
