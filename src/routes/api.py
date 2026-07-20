from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from ..schemas import (
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse, ProjectListResponse,
    ProjectStatsResponse, ProjectMembersResponse, ProjectMembershipResponse, AddMemberRequest,
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse, UserStatsResponse,
    ResendInviteResponse, UpdateUserProjectsRequest, UserProjectsResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskListResponse,
    HealthResponse
)
from ..services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}


# Projects
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("due_date"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    return core.get_projects(search, status, sort_by, order, page, page_size)


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(data: ProjectCreateRequest):
    current_user_id = core.get_current_user_id()
    project = core.create_project(data.model_dump(), current_user_id)
    return core.get_project(project["id"])


@router.get("/projects/stats", response_model=ProjectStatsResponse)
def get_project_stats():
    return core.get_project_stats()


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str):
    project = core.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, data: ProjectUpdateRequest):
    project = core.update_project(project_id, data.model_dump(exclude_unset=True))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str):
    if not core.delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.get("/projects/{project_id}/members", response_model=ProjectMembersResponse)
def get_project_members(project_id: str):
    members = core.get_project_members_list(project_id)
    if members is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"members": members}


@router.post("/projects/{project_id}/members", response_model=ProjectMembershipResponse, status_code=201)
def add_project_member(project_id: str, data: AddMemberRequest):
    current_user_id = core.get_current_user_id()
    membership = core.add_project_member(project_id, data.user_id, current_user_id)
    if not membership:
        raise HTTPException(status_code=404, detail="Project or user not found")
    return membership


@router.delete("/projects/{project_id}/members/{user_id}", status_code=204)
def remove_project_member(project_id: str, user_id: str):
    if not core.remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Membership not found")
    return None


# Users
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("joined_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    return core.get_users(search, role, status, sort_by, order, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(data: UserCreateRequest):
    current_user_id = core.get_current_user_id()
    user = core.create_user(data.model_dump(), current_user_id)
    return core.get_user(user["id"])


@router.get("/users/stats", response_model=UserStatsResponse)
def get_user_stats():
    return core.get_user_stats()


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str):
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, data: UserUpdateRequest):
    user = core.update_user(user_id, data.model_dump(exclude_unset=True))
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str):
    if not core.delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.post("/users/{user_id}/resend-invite", response_model=ResendInviteResponse)
def resend_user_invite(user_id: str):
    result = core.resend_user_invite(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/users/{user_id}/invitation", status_code=204)
def revoke_user_invite(user_id: str):
    result = core.revoke_user_invite(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.get("/users/{user_id}/projects", response_model=UserProjectsResponse)
def get_user_projects(user_id: str):
    result = core.get_user_projects_list(user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}/projects", response_model=UserProjectsResponse)
def update_user_projects(user_id: str, data: UpdateUserProjectsRequest):
    result = core.update_user_projects(user_id, data.project_ids)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Tasks
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    project_id: Optional[str] = Query(None),
    assignee_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100)
):
    return core.get_tasks(project_id, assignee_id, status, search, sort_by, order, page, page_size)


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(data: TaskCreateRequest):
    task = core.create_task(data.model_dump())
    if not task:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.get_task(task["id"])


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str):
    task = core.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, data: TaskUpdateRequest):
    task = core.update_task(task_id, data.model_dump(exclude_unset=True))
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str):
    if not core.delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return None
