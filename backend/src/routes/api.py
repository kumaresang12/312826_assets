from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    User, UserCreate, UserUpdate, UserWithProjects, UserStats,
    Project, ProjectCreate, ProjectUpdate, ProjectWithDetails, ProjectStats,
    Task, TaskCreate, TaskUpdate,
    ProjectMember, ProjectMemberAdd
)
from src.services import core


router = APIRouter()


# --- Health check ---

@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "planify"}


# --- Users API ---

@router.get("/api/users", response_model=list[UserWithProjects])
def list_users(search: Optional[str] = Query(None, description="Search by name or email")):
    """List all users with optional search filter."""
    return core.get_users(search=search)


@router.get("/api/users/stats", response_model=UserStats)
def get_user_stats():
    """Get user statistics."""
    return core.get_user_stats()


@router.post("/api/users", response_model=User, status_code=201)
def create_user(data: UserCreate):
    """Create a new user."""
    # Check if email already exists
    existing_users = core.get_users()
    for u in existing_users:
        if u.email.lower() == data.email.lower():
            raise HTTPException(status_code=400, detail="User with this email already exists")
    return core.create_user(data)


@router.get("/api/users/{user_id}", response_model=UserWithProjects)
def get_user(user_id: str):
    """Get a user by ID."""
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/api/users/{user_id}", response_model=User)
def update_user(user_id: str, data: UserUpdate):
    """Update a user."""
    # Check email uniqueness if being updated
    if data.email:
        existing_users = core.get_users()
        for u in existing_users:
            if u.id != user_id and u.email.lower() == data.email.lower():
                raise HTTPException(status_code=400, detail="User with this email already exists")
    
    user = core.update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}", status_code=204)
def delete_user(user_id: str):
    """Delete a user."""
    # Check if this is the last admin
    users = core.get_users()
    user = next((u for u in users if u.id == user_id), None)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.role.value == "admin":
        admin_count = sum(1 for u in users if u.role.value == "admin")
        if admin_count <= 1:
            raise HTTPException(status_code=400, detail="Cannot remove the last admin")
    
    if not core.delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")


@router.post("/api/users/{user_id}/resend-invite", status_code=200)
def resend_invite(user_id: str):
    """Resend invitation to a pending user."""
    if not core.resend_invite(user_id):
        raise HTTPException(status_code=400, detail="User not found or not pending")
    return {"message": "Invitation resent"}


@router.post("/api/users/{user_id}/revoke-invite", status_code=200)
def revoke_invite(user_id: str):
    """Revoke invitation for a pending user."""
    if not core.revoke_invite(user_id):
        raise HTTPException(status_code=400, detail="User not found or not pending")
    return {"message": "Invitation revoked"}


@router.put("/api/users/{user_id}/projects", response_model=UserWithProjects)
def assign_user_projects(user_id: str, project_ids: list[str]):
    """Assign a user to multiple projects."""
    if not core.assign_user_projects(user_id, project_ids):
        raise HTTPException(status_code=404, detail="User not found")
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# --- Projects API ---

@router.get("/api/projects", response_model=list[ProjectWithDetails])
def list_projects(search: Optional[str] = Query(None, description="Search by name")):
    """List all projects with optional search filter."""
    return core.get_projects(search=search)


@router.get("/api/projects/stats", response_model=ProjectStats)
def get_project_stats():
    """Get project statistics."""
    return core.get_project_stats()


@router.post("/api/projects", response_model=ProjectWithDetails, status_code=201)
def create_project(data: ProjectCreate):
    """Create a new project."""
    return core.create_project(data)


@router.get("/api/projects/{project_id}", response_model=ProjectWithDetails)
def get_project(project_id: str):
    """Get a project by ID."""
    project = core.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/api/projects/{project_id}", response_model=ProjectWithDetails)
def update_project(project_id: str, data: ProjectUpdate):
    """Update a project."""
    project = core.update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/api/projects/{project_id}", status_code=204)
def delete_project(project_id: str):
    """Delete a project."""
    if not core.delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")


@router.post("/api/projects/{project_id}/members", response_model=ProjectMember, status_code=201)
def add_project_member(project_id: str, data: ProjectMemberAdd):
    """Add a member to a project."""
    member = core.add_project_member(project_id, data.user_id)
    if not member:
        raise HTTPException(status_code=404, detail="Project or user not found")
    return member


@router.delete("/api/projects/{project_id}/members/{user_id}", status_code=204)
def remove_project_member(project_id: str, user_id: str):
    """Remove a member from a project."""
    if not core.remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Member not found in project")


# --- Tasks API ---

@router.get("/api/projects/{project_id}/tasks", response_model=list[Task])
def list_project_tasks(project_id: str):
    """List all tasks for a project."""
    project = core.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.get_project_tasks(project_id)


@router.get("/api/users/{user_id}/tasks", response_model=list[Task])
def list_user_tasks(user_id: str):
    """List all tasks assigned to a user."""
    user = core.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return core.get_user_tasks(user_id)


@router.post("/api/tasks", response_model=Task, status_code=201)
def create_task(data: TaskCreate):
    """Create a new task."""
    task = core.create_task(data)
    if not task:
        raise HTTPException(status_code=404, detail="Project not found")
    return task


@router.put("/api/tasks/{task_id}", response_model=Task)
def update_task(task_id: str, data: TaskUpdate):
    """Update a task."""
    task = core.update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: str):
    """Delete a task."""
    if not core.delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
