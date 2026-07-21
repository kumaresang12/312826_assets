from fastapi import APIRouter, HTTPException, Query
from typing import Optional

from ..schemas import (
    ProjectStatus, UserRole, UserStatus,
    CreateProjectRequest, UpdateProjectRequest, ProjectResponse, ProjectDetailResponse,
    ProjectListResponse, ProjectStatsResponse, AddMemberRequest,
    CreateUserRequest, UpdateUserRequest, UserResponse, UserDetailResponse,
    UserListResponse, UserStatsResponse,
    DashboardStatsResponse, WorkspaceSettingsResponse, UpdateWorkspaceSettingsRequest,
    SuccessResponse
)
from ..services.core import (
    create_project, list_projects, get_project, update_project, delete_project,
    get_project_stats, add_project_member, remove_project_member,
    create_user, list_users, get_user, update_user, delete_user,
    get_user_stats, resend_user_invite, revoke_user_invite,
    get_dashboard_stats, get_workspace_settings, update_workspace_settings
)

router = APIRouter(prefix="/api/v1")


@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def api_list_projects(
    search: Optional[str] = Query(None),
    status: Optional[ProjectStatus] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    return list_projects(search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def api_create_project(data: CreateProjectRequest):
    return create_project(data)


@router.get("/projects/stats", response_model=ProjectStatsResponse)
def api_get_project_stats():
    return get_project_stats()


@router.get("/projects/{project_id}", response_model=ProjectDetailResponse)
def api_get_project(project_id: str):
    result = get_project(project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def api_update_project(project_id: str, data: UpdateProjectRequest):
    result = update_project(project_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def api_delete_project(project_id: str):
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.post("/projects/{project_id}/members", response_model=SuccessResponse)
def api_add_project_member(project_id: str, data: AddMemberRequest):
    result = add_project_member(project_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Project or user not found, or already a member")
    return result


@router.delete("/projects/{project_id}/members/{user_id}", status_code=204)
def api_remove_project_member(project_id: str, user_id: str):
    if not remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Membership not found")
    return None


# User endpoints
@router.get("/users", response_model=UserListResponse)
def api_list_users(
    search: Optional[str] = Query(None),
    role: Optional[UserRole] = Query(None),
    status: Optional[UserStatus] = Query(None),
    sort_by: str = Query("joined_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    return list_users(search=search, role=role, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def api_create_user(data: CreateUserRequest):
    return create_user(data)


@router.get("/users/stats", response_model=UserStatsResponse)
def api_get_user_stats():
    return get_user_stats()


@router.get("/users/{user_id}", response_model=UserDetailResponse)
def api_get_user(user_id: str):
    result = get_user(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def api_update_user(user_id: str, data: UpdateUserRequest):
    result = update_user(user_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def api_delete_user(user_id: str):
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.post("/users/{user_id}/resend-invite", response_model=SuccessResponse)
def api_resend_user_invite(user_id: str):
    result = resend_user_invite(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found or not pending")
    return result


@router.post("/users/{user_id}/revoke-invite", status_code=204)
def api_revoke_user_invite(user_id: str):
    if not revoke_user_invite(user_id):
        raise HTTPException(status_code=404, detail="User not found or not pending")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def api_get_dashboard_stats():
    return get_dashboard_stats()


# Settings endpoints
@router.get("/settings/workspace", response_model=WorkspaceSettingsResponse)
def api_get_workspace_settings():
    return get_workspace_settings()


@router.put("/settings/workspace", response_model=WorkspaceSettingsResponse)
def api_update_workspace_settings(data: UpdateWorkspaceSettingsRequest):
    return update_workspace_settings(data)
