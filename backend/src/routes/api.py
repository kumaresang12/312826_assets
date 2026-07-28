"""API routes for Planify."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ProjectCreate,
    ProjectStats,
    ProjectUpdate,
    ProjectWithDetails,
    UserCreate,
    UserStats,
    UserUpdate,
    UserWithProjects,
)
from src.services import core

router = APIRouter()


# ---------- Health Check ----------


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "planify"}


# ---------- Projects ----------


@router.get("/api/v1/projects", response_model=list[ProjectWithDetails])
async def list_projects(
    search: Optional[str] = Query(None, description="Search by project name"),
) -> list[ProjectWithDetails]:
    """List all projects with optional search filter."""
    return core.list_projects(search=search)


@router.get("/api/v1/projects/stats", response_model=ProjectStats)
async def get_project_stats() -> ProjectStats:
    """Get aggregate project statistics."""
    return core.get_project_stats()


@router.get("/api/v1/projects/{project_id}", response_model=ProjectWithDetails)
async def get_project(project_id: str) -> ProjectWithDetails:
    """Get a project by ID."""
    project = core.get_project_with_details(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/v1/projects", response_model=ProjectWithDetails, status_code=201)
async def create_project(data: ProjectCreate) -> ProjectWithDetails:
    """Create a new project."""
    return core.create_project(data)


@router.put("/api/v1/projects/{project_id}", response_model=ProjectWithDetails)
async def update_project(project_id: str, data: ProjectUpdate) -> ProjectWithDetails:
    """Update an existing project."""
    project = core.update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/api/v1/projects/{project_id}", status_code=204)
async def delete_project(project_id: str) -> None:
    """Delete a project and all its tasks."""
    if not core.delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")


# ---------- Project Members ----------


@router.post("/api/v1/projects/{project_id}/members", status_code=201)
async def add_project_member(project_id: str, user_id: str) -> dict:
    """Add a member to a project."""
    pm = core.add_project_member(project_id, user_id)
    if not pm:
        raise HTTPException(status_code=404, detail="Project or user not found")
    return {"success": True, "member_id": pm.id}


@router.delete("/api/v1/projects/{project_id}/members/{user_id}", status_code=204)
async def remove_project_member(project_id: str, user_id: str) -> None:
    """Remove a member from a project."""
    if not core.remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Member not found")


# ---------- Users ----------


@router.get("/api/v1/users", response_model=list[UserWithProjects])
async def list_users(
    search: Optional[str] = Query(None, description="Search by name or email"),
) -> list[UserWithProjects]:
    """List all users with optional search filter."""
    return core.list_users(search=search)


@router.get("/api/v1/users/stats", response_model=UserStats)
async def get_user_stats() -> UserStats:
    """Get aggregate user statistics."""
    return core.get_user_stats()


@router.get("/api/v1/users/{user_id}", response_model=UserWithProjects)
async def get_user(user_id: str) -> UserWithProjects:
    """Get a user by ID."""
    user = core.get_user_with_projects(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/v1/users", response_model=UserWithProjects, status_code=201)
async def create_user(data: UserCreate) -> UserWithProjects:
    """Create/invite a new user."""
    if core.user_email_exists(data.email):
        raise HTTPException(status_code=400, detail="A user with this email already exists")
    
    user = core.create_user(data)
    return core.get_user_with_projects(user.id)


@router.put("/api/v1/users/{user_id}", response_model=UserWithProjects)
async def update_user(user_id: str, data: UserUpdate) -> UserWithProjects:
    """Update user details."""
    if data.email and core.user_email_exists(data.email, exclude_id=user_id):
        raise HTTPException(status_code=400, detail="A user with this email already exists")
    
    user = core.update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return core.get_user_with_projects(user_id)


@router.delete("/api/v1/users/{user_id}", status_code=204)
async def delete_user(user_id: str) -> None:
    """Remove a user and revoke access."""
    if not core.delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")


@router.put("/api/v1/users/{user_id}/projects", response_model=UserWithProjects)
async def update_user_projects(user_id: str, project_ids: list[str]) -> UserWithProjects:
    """Bulk update a user's project assignments."""
    if not core.update_user_projects(user_id, project_ids):
        raise HTTPException(status_code=404, detail="User not found")
    
    return core.get_user_with_projects(user_id)


@router.post("/api/v1/users/{user_id}/resend-invite", status_code=200)
async def resend_invite(user_id: str) -> dict:
    """Resend pending invitation."""
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # In a real app, this would trigger email sending
    return {"success": True, "message": "Invitation resent"}


@router.post("/api/v1/users/{user_id}/revoke-invite", status_code=200)
async def revoke_invite(user_id: str) -> dict:
    """Revoke pending invitation."""
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Delete the pending user
    core.delete_user(user_id)
    return {"success": True, "message": "Invitation revoked"}
