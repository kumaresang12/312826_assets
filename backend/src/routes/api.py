"""API routes for Planify."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Invitation,
    InvitationCreate,
    Project,
    ProjectCreate,
    ProjectStats,
    ProjectUpdate,
    ProjectWithStats,
    Task,
    TaskCreate,
    TaskSummary,
    TaskUpdate,
    User,
    UserCreate,
    UserStats,
    UserUpdate,
    UserWithStats,
)
from src.services.core import (
    add_project_member,
    create_invitation,
    create_project,
    create_task,
    create_user,
    delete_invitation_by_token,
    delete_project,
    delete_task,
    delete_user,
    get_all_project_assignments,
    get_invitation_by_email,
    get_invitation_by_token,
    get_invitations,
    get_project,
    get_project_members,
    get_project_stats,
    get_project_with_stats,
    get_projects_with_stats,
    get_task,
    get_task_summary,
    get_tasks,
    get_user,
    get_user_assigned_project_ids,
    get_user_by_email,
    get_user_stats,
    get_user_with_stats,
    get_users_with_stats,
    remove_project_member,
    update_project,
    update_task,
    update_user,
    update_user_project_assignments,
)

router = APIRouter()


# Health check
@router.get("/api/health")
def health_check():
    return {"status": "healthy"}


# Projects API
@router.get("/api/projects", response_model=list[ProjectWithStats])
def list_projects(search: Optional[str] = Query(None)):
    return get_projects_with_stats(search)


@router.get("/api/projects/{project_id}", response_model=ProjectWithStats)
def get_project_detail(project_id: str):
    project = get_project_with_stats(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/projects", response_model=ProjectWithStats, status_code=201)
def create_new_project(data: ProjectCreate):
    project = create_project(data)
    return get_project_with_stats(project.id)


@router.put("/api/projects/{project_id}", response_model=ProjectWithStats)
def update_existing_project(project_id: str, data: ProjectUpdate):
    project = update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_with_stats(project.id)


@router.delete("/api/projects/{project_id}")
def delete_existing_project(project_id: str):
    success = delete_project(project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "deleted"}


@router.get("/api/projects/{project_id}/tasks/summary", response_model=TaskSummary)
def get_project_task_summary(project_id: str):
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_task_summary(project_id)


@router.post("/api/projects/{project_id}/members")
def add_member_to_project(project_id: str, user_id: str = Query(...)):
    success = add_project_member(project_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project or user not found")
    return {"status": "added"}


@router.delete("/api/projects/{project_id}/members/{user_id}")
def remove_member_from_project(project_id: str, user_id: str):
    success = remove_project_member(project_id, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"status": "removed"}


# Users API
@router.get("/api/users", response_model=list[UserWithStats])
def list_users(search: Optional[str] = Query(None)):
    return get_users_with_stats(search)


@router.get("/api/users/{user_id}", response_model=UserWithStats)
def get_user_detail(user_id: str):
    user = get_user_with_stats(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=UserWithStats, status_code=201)
def create_new_user(data: UserCreate):
    # Check if email already exists
    existing = get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = create_user(data)
    return get_user_with_stats(user.id)


@router.put("/api/users/{user_id}", response_model=UserWithStats)
def update_existing_user(user_id: str, data: UserUpdate):
    # Check if updating email to one that already exists
    if data.email:
        existing = get_user_by_email(data.email)
        if existing and existing.id != user_id:
            raise HTTPException(status_code=400, detail="Email already registered")
    
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return get_user_with_stats(user.id)


@router.delete("/api/users/{user_id}")
def delete_existing_user(user_id: str):
    success = delete_user(user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"status": "deleted"}


@router.get("/api/users/{user_id}/projects")
def get_user_projects(user_id: str):
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return get_user_assigned_project_ids(user_id)


@router.put("/api/users/{user_id}/projects")
def update_user_projects(user_id: str, project_ids: list[str]):
    success = update_user_project_assignments(user_id, project_ids)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"status": "updated"}


# Invitations API
@router.get("/api/invitations", response_model=list[Invitation])
def list_invitations():
    return get_invitations()


@router.post("/api/users/invite", response_model=Invitation, status_code=201)
def invite_user(data: InvitationCreate):
    # Check if email already exists as user
    existing_user = get_user_by_email(data.email)
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Check if invitation already exists
    existing_invitation = get_invitation_by_email(data.email)
    if existing_invitation:
        raise HTTPException(status_code=400, detail="Invitation already pending for this email")
    
    return create_invitation(data)


@router.post("/api/users/invite/{token}/resend")
def resend_invitation(token: str):
    invitation = get_invitation_by_token(token)
    if not invitation:
        raise HTTPException(status_code=404, detail="Invitation not found")
    # In a real app, we'd resend the email here
    return {"status": "resent", "email": invitation.email}


@router.delete("/api/users/invite/{token}")
def revoke_invitation(token: str):
    success = delete_invitation_by_token(token)
    if not success:
        raise HTTPException(status_code=404, detail="Invitation not found")
    return {"status": "revoked"}


# Tasks API
@router.get("/api/tasks", response_model=list[Task])
def list_tasks(
    project_id: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
):
    return get_tasks(project_id=project_id, assigned_to=assigned_to)


@router.get("/api/tasks/{task_id}", response_model=Task)
def get_task_detail(task_id: str):
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/api/tasks", response_model=Task, status_code=201)
def create_new_task(data: TaskCreate):
    task = create_task(data)
    if not task:
        raise HTTPException(status_code=400, detail="Project not found")
    return task


@router.put("/api/tasks/{task_id}", response_model=Task)
def update_existing_task(task_id: str, data: TaskUpdate):
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/tasks/{task_id}")
def delete_existing_task(task_id: str):
    success = delete_task(task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"status": "deleted"}


# Statistics API
@router.get("/api/stats/projects", response_model=ProjectStats)
def get_projects_statistics():
    return get_project_stats()


@router.get("/api/stats/users", response_model=UserStats)
def get_users_statistics():
    return get_user_stats()


# Helper endpoint for user assignment UI
@router.get("/api/assignments/projects")
def get_assignable_projects():
    """Get all projects with task info for user assignment UI."""
    return get_all_project_assignments()
