from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from ..schemas import (
    ProjectListResponse, ProjectDetail, CreateProjectRequest, UpdateProjectRequest,
    AddMemberRequest, AddMemberResponse, UserListResponse, UserDetail,
    InviteUserRequest, UpdateUserRequest, ResendInviteResponse, HealthResponse,
    ProjectStatus, UserRole, UserStatus,
)
from ..services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}


@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(None),
    status: Optional[ProjectStatus] = Query(None),
    member_id: Optional[str] = Query(None),
    sort_by: str = Query("created_at", enum=["name", "status", "due_date", "progress", "created_at"]),
    order: str = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    status_val = status.value if status else None
    result = core.get_projects(
        search=search,
        status=status_val,
        member_id=member_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )
    return result


@router.post("/projects", response_model=ProjectDetail, status_code=201)
def create_project(request: CreateProjectRequest):
    data = {
        "name": request.name,
        "description": request.description,
        "status": request.status.value,
        "due_date": request.due_date,
        "member_ids": request.member_ids,
    }
    result = core.create_project(data)
    return result


@router.get("/projects/{project_id}", response_model=ProjectDetail)
def get_project(project_id: str):
    result = core.get_project(project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectDetail)
def update_project(project_id: str, request: UpdateProjectRequest):
    data = {}
    if request.name is not None:
        data["name"] = request.name
    if request.description is not None:
        data["description"] = request.description
    if request.status is not None:
        data["status"] = request.status.value
    if request.due_date is not None:
        data["due_date"] = request.due_date
    if request.member_ids is not None:
        data["member_ids"] = request.member_ids
    
    result = core.update_project(project_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str):
    success = core.delete_project(project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.post("/projects/{project_id}/members", response_model=AddMemberResponse, status_code=201)
def add_project_member(project_id: str, request: AddMemberRequest):
    result = core.add_project_member(project_id, request.user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project or user not found")
    return result


@router.delete("/projects/{project_id}/members/{user_id}", status_code=204)
def remove_project_member(project_id: str, user_id: str):
    success = core.remove_project_member(project_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project member not found")
    return None


@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(None),
    role: Optional[UserRole] = Query(None),
    status: Optional[UserStatus] = Query(None),
    project_id: Optional[str] = Query(None),
    sort_by: str = Query("created_at", enum=["full_name", "email", "role", "status", "joined_at", "created_at"]),
    order: str = Query("desc", enum=["asc", "desc"]),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    role_val = role.value if role else None
    status_val = status.value if status else None
    result = core.get_users(
        search=search,
        role=role_val,
        status=status_val,
        project_id=project_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )
    return result


@router.post("/users/invite", response_model=UserDetail, status_code=201)
def invite_user(request: InviteUserRequest):
    data = {
        "email": request.email,
        "full_name": request.full_name,
        "role": request.role.value,
        "avatar_color": request.avatar_color,
        "project_ids": request.project_ids,
    }
    result = core.invite_user(data)
    if not result:
        raise HTTPException(status_code=422, detail="User with this email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserDetail)
def get_user(user_id: str):
    result = core.get_user(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserDetail)
def update_user(user_id: str, request: UpdateUserRequest):
    data = {}
    if request.full_name is not None:
        data["full_name"] = request.full_name
    if request.email is not None:
        data["email"] = request.email
    if request.role is not None:
        data["role"] = request.role.value
    if request.status is not None:
        data["status"] = request.status.value
    if request.avatar_color is not None:
        data["avatar_color"] = request.avatar_color
    if request.project_ids is not None:
        data["project_ids"] = request.project_ids
    
    result = core.update_user(user_id, data)
    if not result:
        raise HTTPException(status_code=404, detail="User not found or email already exists")
    return result


@router.delete("/users/{user_id}", status_code=204)
def remove_user(user_id: str):
    success = core.remove_user(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.post("/users/{user_id}/resend-invite", response_model=ResendInviteResponse)
def resend_user_invitation(user_id: str):
    result = core.resend_invitation(user_id)
    if not result:
        raise HTTPException(status_code=422, detail="User not found or not in pending status")
    return result


@router.delete("/users/{user_id}/invitation", status_code=204)
def revoke_user_invitation(user_id: str):
    success = core.revoke_invitation(user_id)
    if not success:
        raise HTTPException(status_code=422, detail="User not found or not in pending status")
    return None
