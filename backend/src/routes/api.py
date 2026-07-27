"""API routes for AIRE Worklist."""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ProjectCreate,
    ProjectMemberCreate,
    ProjectStats,
    ProjectUpdate,
    ProjectWithDetails,
    User,
    UserCreate,
    UserStats,
    UserUpdate,
    UserWithProjects,
)
from src.services.core import (
    add_project_member,
    create_project,
    create_user,
    delete_project,
    delete_user,
    get_project,
    get_project_stats,
    get_user,
    get_user_stats,
    get_user_with_projects,
    list_projects,
    list_users,
    remove_project_member,
    resend_invite,
    revoke_invite,
    update_project,
    update_user,
)


router = APIRouter()


# ========== Health Check ==========

@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "ok"}


# ========== Projects API ==========

@router.get("/api/projects", response_model=list[ProjectWithDetails])
async def get_projects(search: Optional[str] = Query(None)) -> list[ProjectWithDetails]:
    """List all projects with optional search filter."""
    return list_projects(search=search)


@router.get("/api/projects/stats", response_model=ProjectStats)
async def get_projects_stats() -> ProjectStats:
    """Get project statistics."""
    return get_project_stats()


@router.get("/api/projects/{project_id}", response_model=ProjectWithDetails)
async def get_project_by_id(project_id: str) -> ProjectWithDetails:
    """Get a single project by ID."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/projects", response_model=ProjectWithDetails, status_code=201)
async def create_new_project(data: ProjectCreate) -> ProjectWithDetails:
    """Create a new project."""
    return create_project(data)


@router.put("/api/projects/{project_id}", response_model=ProjectWithDetails)
async def update_project_by_id(project_id: str, data: ProjectUpdate) -> ProjectWithDetails:
    """Update a project."""
    project = update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/api/projects/{project_id}")
async def delete_project_by_id(project_id: str) -> dict:
    """Delete a project."""
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "deleted"}


@router.post("/api/projects/{project_id}/members", status_code=201)
async def add_member_to_project(project_id: str, data: ProjectMemberCreate) -> dict:
    """Add a member to a project."""
    result = add_project_member(project_id, data.userId)
    if not result:
        raise HTTPException(status_code=404, detail="Project or user not found")
    return {"status": "added", "memberId": result.id}


@router.delete("/api/projects/{project_id}/members/{user_id}")
async def remove_member_from_project(project_id: str, user_id: str) -> dict:
    """Remove a member from a project."""
    if not remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Project member not found")
    return {"status": "removed"}


# ========== Users API ==========

@router.get("/api/users", response_model=list[UserWithProjects])
async def get_users(search: Optional[str] = Query(None)) -> list[UserWithProjects]:
    """List all users with optional search filter."""
    return list_users(search=search)


@router.get("/api/users/stats", response_model=UserStats)
async def get_users_stats() -> UserStats:
    """Get user statistics."""
    return get_user_stats()


@router.get("/api/users/{user_id}", response_model=UserWithProjects)
async def get_user_by_id(user_id: str) -> UserWithProjects:
    """Get a single user by ID."""
    user = get_user_with_projects(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=User, status_code=201)
async def create_new_user(data: UserCreate) -> User:
    """Create/invite a new user."""
    return create_user(data)


@router.put("/api/users/{user_id}", response_model=User)
async def update_user_by_id(user_id: str, data: UserUpdate) -> User:
    """Update a user."""
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}")
async def delete_user_by_id(user_id: str) -> dict:
    """Remove a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"status": "deleted"}


@router.post("/api/users/{user_id}/resend-invite")
async def resend_user_invite(user_id: str) -> dict:
    """Resend pending invitation."""
    if not resend_invite(user_id):
        raise HTTPException(status_code=400, detail="User not pending or not found")
    return {"status": "resent"}


@router.post("/api/users/{user_id}/revoke-invite")
async def revoke_user_invite(user_id: str) -> dict:
    """Revoke pending invitation."""
    if not revoke_invite(user_id):
        raise HTTPException(status_code=400, detail="User not pending or not found")
    return {"status": "revoked"}
