"""API route handlers."""

from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from ..schemas import (
    ProjectStatus,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    ProjectListResponse,
    ProjectDetailResponse,
    AddMemberRequest,
    MemberResponse,
    MemberListResponse,
    UserListResponse,
    NotificationListResponse,
    NotificationResponse,
    HealthResponse,
)
from ..services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    """Health check endpoint."""
    return HealthResponse(status="healthy")


@router.get("/api/v1/projects", response_model=ProjectListResponse)
def list_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: Optional[str] = Query(None, pattern="^(name|status|due_date|progress|created_at|updated_at)$"),
    order: str = Query("asc", pattern="^(asc|desc)$"),
    search: Optional[str] = Query(None, max_length=255),
    status: Optional[ProjectStatus] = None,
):
    """List all projects with filtering, sorting, and pagination."""
    return core.list_projects(
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/api/v1/projects", response_model=ProjectDetailResponse, status_code=201)
def create_project(data: ProjectCreateRequest):
    """Create a new project."""
    return core.create_project(data)


@router.get("/api/v1/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str):
    """Get project details."""
    result = core.get_project(project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/api/v1/projects/{project_id}", response_model=ProjectDetailResponse)
def update_project(project_id: str, data: ProjectUpdateRequest):
    """Update an existing project."""
    result = core.update_project(project_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/api/v1/projects/{project_id}", status_code=204)
def delete_project(project_id: str):
    """Delete a project."""
    if not core.delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.get("/api/v1/projects/{project_id}/members", response_model=MemberListResponse)
def list_project_members(project_id: str):
    """List project members."""
    result = core.list_project_members(project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.post("/api/v1/projects/{project_id}/members", response_model=MemberResponse, status_code=201)
def add_project_member(project_id: str, data: AddMemberRequest):
    """Add a member to a project."""
    result = core.add_project_member(project_id, data.user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project or user not found")
    return result


@router.delete("/api/v1/projects/{project_id}/members/{member_id}", status_code=204)
def remove_project_member(project_id: str, member_id: str):
    """Remove a member from a project."""
    if not core.remove_project_member(project_id, member_id):
        raise HTTPException(status_code=404, detail="Project or member not found")
    return None


@router.get("/api/v1/tenants/{tenant_id}/users", response_model=UserListResponse)
def search_tenant_users(
    tenant_id: str,
    search: Optional[str] = Query(None, max_length=255),
    limit: int = Query(10, ge=1, le=50),
):
    """Search users within a tenant."""
    return core.search_tenant_users(tenant_id, search=search, limit=limit)


@router.get("/api/v1/notifications", response_model=NotificationListResponse)
def list_notifications(
    unread_only: bool = Query(False),
    limit: int = Query(20, ge=1, le=100),
):
    """List user notifications."""
    # Using a placeholder user_id since we don't have auth
    return core.list_notifications(user_id="current_user", unread_only=unread_only, limit=limit)


@router.patch("/api/v1/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str):
    """Mark a notification as read."""
    result = core.mark_notification_read(notification_id, user_id="current_user")
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result
