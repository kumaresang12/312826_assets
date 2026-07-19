from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import date

from ..schemas import (
    ProjectListResponse, ProjectResponse, ProjectDetailResponse, ProjectCreateRequest, ProjectUpdateRequest,
    ProjectMemberResponse, AddProjectMemberRequest,
    UserListResponse, UserResponse, UserDetailResponse, UserCreateRequest, UserUpdateRequest,
    UserProjectsResponse, UpdateUserProjectsRequest, ResendInviteResponse,
    TaskListResponse, TaskResponse, TaskCreateRequest, TaskUpdateRequest,
    HealthResponse,
)
from ..services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}


# Projects
@router.get("/api/v1/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    member_id: Optional[str] = Query(None),
    due_date_from: Optional[date] = Query(None),
    due_date_to: Optional[date] = Query(None),
    sort_by: str = Query("due_date"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    return core.list_projects(
        search=search, status=status, member_id=member_id,
        due_date_from=due_date_from, due_date_to=due_date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/api/v1/projects", response_model=ProjectResponse, status_code=201)
def create_project(data: ProjectCreateRequest):
    result = core.create_project(data.model_dump())
    return result


@router.get("/api/v1/projects/{project_id}", response_model=ProjectDetailResponse)
def get_project(project_id: str):
    result = core.get_project(project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/api/v1/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, data: ProjectUpdateRequest):
    result = core.update_project(project_id, data.model_dump(exclude_unset=True))
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/api/v1/projects/{project_id}", status_code=204)
def delete_project(project_id: str):
    if not core.delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Project Members
@router.post("/api/v1/projects/{project_id}/members", response_model=ProjectMemberResponse, status_code=201)
def add_project_member(project_id: str, data: AddProjectMemberRequest):
    result = core.add_project_member(project_id, data.user_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project or user not found, or already assigned")
    return result


@router.delete("/api/v1/projects/{project_id}/members/{user_id}", status_code=204)
def remove_project_member(project_id: str, user_id: str):
    if not core.remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Member assignment not found")
    return None


# Users
@router.get("/api/v1/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    sort_by: str = Query("full_name"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    return core.list_users(
        search=search, role=role, status=status, project_id=project_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/api/v1/users", response_model=UserResponse, status_code=201)
def create_user(data: UserCreateRequest):
    return core.create_user(data.model_dump())


@router.get("/api/v1/users/{user_id}", response_model=UserDetailResponse)
def get_user(user_id: str):
    result = core.get_user(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/api/v1/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, data: UserUpdateRequest):
    result = core.update_user(user_id, data.model_dump(exclude_unset=True))
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/api/v1/users/{user_id}", status_code=204)
def delete_user(user_id: str):
    if not core.delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.get("/api/v1/users/{user_id}/projects", response_model=UserProjectsResponse)
def get_user_projects(user_id: str):
    result = core.get_user_projects(user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return {"projects": result}


@router.put("/api/v1/users/{user_id}/projects", response_model=UserProjectsResponse)
def update_user_projects(user_id: str, data: UpdateUserProjectsRequest):
    result = core.update_user_projects(user_id, data.project_ids)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return {"projects": result}


@router.post("/api/v1/users/{user_id}/resend-invite", response_model=ResendInviteResponse)
def resend_user_invite(user_id: str):
    result = core.resend_user_invite(user_id)
    if not result:
        raise HTTPException(status_code=422, detail="User not found or not pending")
    return result


# Tasks
@router.get("/api/v1/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(None),
    project_id: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    due_date_from: Optional[date] = Query(None),
    due_date_to: Optional[date] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    return core.list_tasks(
        search=search, project_id=project_id, assigned_to=assigned_to, status=status,
        due_date_from=due_date_from, due_date_to=due_date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/api/v1/tasks", response_model=TaskResponse, status_code=201)
def create_task(data: TaskCreateRequest):
    result = core.create_task(data.model_dump())
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/api/v1/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str):
    result = core.get_task(task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/api/v1/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, data: TaskUpdateRequest):
    result = core.update_task(task_id, data.model_dump(exclude_unset=True))
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/api/v1/tasks/{task_id}", status_code=204)
def delete_task(task_id: str):
    if not core.delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return None
