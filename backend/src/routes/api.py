"""API routes for Planify."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Response

from src.schemas import (
    AssignProjectsRequest,
    CreateProjectRequest,
    CreateUserRequest,
    MessageResponse,
    Project,
    ProjectListResponse,
    ProjectsSummary,
    TaskSummary,
    UpdateProjectRequest,
    UpdateUserRequest,
    User,
    UserListResponse,
    UsersSummary,
    UserStatus,
)
from src.services.core import (
    create_project,
    create_user,
    delete_project,
    delete_user,
    get_all_projects,
    get_all_users,
    get_project,
    get_project_task_summary,
    get_projects_summary,
    get_user,
    get_users_summary,
    resend_invite,
    update_project,
    update_user,
    update_user_assignments,
)

router = APIRouter()


# ========================
# Health check
# ========================


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "planify"}


# ========================
# Projects API
# ========================


@router.get("/api/projects", response_model=ProjectListResponse)
async def list_projects(
    search: Optional[str] = Query(None, description="Search by project name"),
) -> ProjectListResponse:
    """List all projects with optional search."""
    projects = get_all_projects(search=search)
    return ProjectListResponse(projects=projects, total=len(projects))


@router.get("/api/projects/{project_id}", response_model=Project)
async def get_project_by_id(project_id: str) -> Project:
    """Get a single project by ID."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/projects", response_model=Project, status_code=201)
async def create_new_project(request: CreateProjectRequest) -> Project:
    """Create a new project."""
    return create_project(request)


@router.put("/api/projects/{project_id}", response_model=Project)
async def update_existing_project(
    project_id: str, request: UpdateProjectRequest
) -> Project:
    """Update an existing project."""
    project = update_project(project_id, request)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/api/projects/{project_id}", status_code=204)
async def delete_existing_project(project_id: str) -> Response:
    """Delete a project."""
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return Response(status_code=204)


@router.get("/api/projects/{project_id}/tasks/summary", response_model=TaskSummary)
async def get_task_summary(project_id: str) -> TaskSummary:
    """Get task summary for a project."""
    summary = get_project_task_summary(project_id)
    if not summary:
        raise HTTPException(status_code=404, detail="Project not found")
    return summary


# ========================
# Users API
# ========================


@router.get("/api/users", response_model=UserListResponse)
async def list_users(
    search: Optional[str] = Query(None, description="Search by name or email"),
    status: Optional[UserStatus] = Query(None, description="Filter by status"),
) -> UserListResponse:
    """List all users with optional search and status filter."""
    users = get_all_users(search=search, status=status)
    return UserListResponse(users=users, total=len(users))


@router.get("/api/users/{user_id}", response_model=User)
async def get_user_by_id(user_id: str) -> User:
    """Get a single user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=User, status_code=201)
async def create_new_user(request: CreateUserRequest) -> User:
    """Create a new user."""
    return create_user(request)


@router.put("/api/users/{user_id}", response_model=User)
async def update_existing_user(user_id: str, request: UpdateUserRequest) -> User:
    """Update an existing user."""
    user = update_user(user_id, request)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}", status_code=204)
async def delete_existing_user(user_id: str) -> Response:
    """Delete a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)


@router.post("/api/users/{user_id}/resend-invite", response_model=MessageResponse)
async def resend_user_invite(user_id: str) -> MessageResponse:
    """Resend invitation to a pending user."""
    if not resend_invite(user_id):
        raise HTTPException(
            status_code=400, detail="User not found or not in pending status"
        )
    return MessageResponse(message="Invitation resent successfully")


@router.put("/api/users/{user_id}/assignments", response_model=User)
async def update_assignments(user_id: str, request: AssignProjectsRequest) -> User:
    """Update project assignments for a user."""
    user = update_user_assignments(user_id, request.project_ids)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ========================
# Dashboard API
# ========================


@router.get("/api/dashboard/projects-summary", response_model=ProjectsSummary)
async def get_portfolio_summary() -> ProjectsSummary:
    """Get portfolio statistics for the projects dashboard."""
    return get_projects_summary()


@router.get("/api/dashboard/users-summary", response_model=UsersSummary)
async def get_team_summary() -> UsersSummary:
    """Get team statistics for the users dashboard."""
    return get_users_summary()
