"""API routes for Planify."""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    User, UserCreate, UserUpdate, UserWithDetails, UserProjectAssignment,
    Project, ProjectCreate, ProjectUpdate, ProjectWithDetails,
    Task, TaskCreate, TaskUpdate, TaskSummary,
    ProjectsListResponse, UsersListResponse, HealthResponse
)
from src.services import core

router = APIRouter()


# ============ HEALTH CHECK ============

@router.get("/api/health", response_model=HealthResponse)
def health_check():
    """Health check endpoint."""
    return HealthResponse(status="ok")


# ============ PROJECTS ============

@router.get("/api/projects", response_model=ProjectsListResponse)
def list_projects(search: Optional[str] = Query(None)):
    """List all projects with optional search filter."""
    projects = core.get_all_projects()
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.name.lower()]
    
    stats = core.get_project_stats()
    return ProjectsListResponse(projects=projects, stats=stats)


@router.get("/api/projects/{project_id}", response_model=ProjectWithDetails)
def get_project(project_id: str):
    """Get a single project by ID."""
    project = core.get_project_by_id(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/projects", response_model=Project, status_code=201)
def create_project(data: ProjectCreate):
    """Create a new project."""
    return core.create_project(data)


@router.put("/api/projects/{project_id}", response_model=Project)
def update_project(project_id: str, data: ProjectUpdate):
    """Update an existing project."""
    project = core.update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/api/projects/{project_id}", status_code=204)
def delete_project(project_id: str):
    """Delete a project."""
    if not core.delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")


@router.get("/api/projects/{project_id}/tasks/summary", response_model=TaskSummary)
def get_project_task_summary(project_id: str):
    """Get task summary for a project."""
    summary = core.get_project_task_summary(project_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Project not found")
    return summary


@router.post("/api/projects/{project_id}/members", status_code=201)
def add_project_member(project_id: str, user_id: str = Query(...)):
    """Add a member to a project."""
    if not core.add_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Project or user not found")
    return {"status": "ok"}


@router.delete("/api/projects/{project_id}/members/{user_id}", status_code=204)
def remove_project_member(project_id: str, user_id: str):
    """Remove a member from a project."""
    core.remove_project_member(project_id, user_id)


# ============ USERS ============

@router.get("/api/users", response_model=UsersListResponse)
def list_users(search: Optional[str] = Query(None)):
    """List all users with optional search filter."""
    users = core.get_all_users()
    
    # Apply search filter (name or email)
    if search:
        search_lower = search.lower()
        users = [
            u for u in users
            if search_lower in u.full_name.lower() or search_lower in u.email.lower()
        ]
    
    stats = core.get_user_stats()
    return UsersListResponse(users=users, stats=stats)


@router.get("/api/users/{user_id}", response_model=UserWithDetails)
def get_user(user_id: str):
    """Get a single user by ID."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=User, status_code=201)
def create_user(data: UserCreate):
    """Create/invite a new user."""
    # Check for duplicate email
    existing = core.get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="A user with this email already exists")
    return core.create_user(data)


@router.put("/api/users/{user_id}", response_model=User)
def update_user(user_id: str, data: UserUpdate):
    """Update an existing user."""
    user = core.update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}", status_code=204)
def delete_user(user_id: str):
    """Delete a user."""
    if not core.delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")


@router.post("/api/users/{user_id}/resend-invite", status_code=200)
def resend_invite(user_id: str):
    """Resend a pending invitation."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status != "Pending":
        raise HTTPException(status_code=400, detail="User is not pending")
    # In a real app, this would send an email
    return {"status": "ok", "message": "Invitation resent"}


@router.post("/api/users/{user_id}/revoke-invite", status_code=200)
def revoke_invite(user_id: str):
    """Revoke a pending invitation."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status != "Pending":
        raise HTTPException(status_code=400, detail="User is not pending")
    core.delete_user(user_id)
    return {"status": "ok", "message": "Invitation revoked"}


@router.get("/api/users/{user_id}/projects")
def get_user_projects(user_id: str):
    """Get projects assigned to a user."""
    user = core.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"project_ids": user.assigned_project_ids}


@router.put("/api/users/{user_id}/projects", status_code=200)
def update_user_projects(user_id: str, data: UserProjectAssignment):
    """Update project assignments for a user."""
    if not core.update_user_project_assignments(user_id, data.project_ids):
        raise HTTPException(status_code=404, detail="User not found")
    return {"status": "ok"}
