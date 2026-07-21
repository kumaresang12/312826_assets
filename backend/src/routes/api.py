"""API routes for Planify."""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional

from src.schemas import (
    Project,
    ProjectCreate,
    ProjectStats,
    ProjectUpdate,
    Task,
    TaskCreate,
    TaskUpdate,
    User,
    UserCreate,
    UserStats,
    UserUpdate,
    UserWithProjects,
)
from src.services.core import (
    create_project,
    create_task,
    create_user,
    delete_project,
    delete_task,
    delete_user,
    get_project,
    get_project_stats,
    get_projects,
    get_task,
    get_tasks,
    get_user,
    get_user_stats,
    get_users,
    update_project,
    update_task,
    update_user,
)

router = APIRouter()


# ==================== Health Check ====================


@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "planify-api"}


# ==================== Projects ====================


@router.get("/api/projects", response_model=list[Project])
async def list_projects(
    search: Optional[str] = Query(None, description="Search by project name"),
) -> list[Project]:
    """List all projects with optional search filter."""
    return get_projects(search=search)


@router.get("/api/projects/stats", response_model=ProjectStats)
async def get_projects_stats() -> ProjectStats:
    """Get project statistics."""
    return get_project_stats()


@router.get("/api/projects/{project_id}", response_model=Project)
async def get_project_by_id(project_id: str) -> Project:
    """Get a single project by ID."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.post("/api/projects", response_model=Project, status_code=201)
async def create_new_project(data: ProjectCreate) -> Project:
    """Create a new project."""
    return create_project(data)


@router.put("/api/projects/{project_id}", response_model=Project)
async def update_existing_project(project_id: str, data: ProjectUpdate) -> Project:
    """Update an existing project."""
    project = update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/api/projects/{project_id}", status_code=204)
async def delete_existing_project(project_id: str) -> None:
    """Delete a project."""
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")


@router.get("/api/projects/{project_id}/tasks", response_model=list[Task])
async def list_project_tasks(project_id: str) -> list[Task]:
    """Get all tasks for a project."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_tasks(project_id=project_id)


# ==================== Users ====================


@router.get("/api/users", response_model=list[UserWithProjects])
async def list_users(
    search: Optional[str] = Query(None, description="Search by name or email"),
) -> list[UserWithProjects]:
    """List all users with optional search filter."""
    return get_users(search=search)


@router.get("/api/users/stats", response_model=UserStats)
async def get_users_stats() -> UserStats:
    """Get user statistics."""
    return get_user_stats()


@router.get("/api/users/{user_id}", response_model=UserWithProjects)
async def get_user_by_id(user_id: str) -> UserWithProjects:
    """Get a single user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.post("/api/users", response_model=UserWithProjects, status_code=201)
async def create_new_user(data: UserCreate) -> UserWithProjects:
    """Create a new user (invite)."""
    return create_user(data)


@router.post("/api/users/invite", response_model=UserWithProjects, status_code=201)
async def invite_user(data: UserCreate) -> UserWithProjects:
    """Invite a new user."""
    # Set status to pending for invited users
    data.status = data.status or "pending"
    return create_user(data)


@router.put("/api/users/{user_id}", response_model=UserWithProjects)
async def update_existing_user(user_id: str, data: UserUpdate) -> UserWithProjects:
    """Update an existing user."""
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/users/{user_id}", status_code=204)
async def delete_existing_user(user_id: str) -> None:
    """Delete a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")


@router.post("/api/users/{user_id}/resend-invite", status_code=200)
async def resend_user_invite(user_id: str) -> dict:
    """Resend invitation to a pending user."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status != "pending":
        raise HTTPException(status_code=400, detail="User is not in pending status")
    # In a real app, this would send an email
    return {"message": "Invitation resent successfully"}


@router.delete("/api/users/{user_id}/revoke-invite", status_code=204)
async def revoke_user_invite(user_id: str) -> None:
    """Revoke invitation for a pending user."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status != "pending":
        raise HTTPException(status_code=400, detail="User is not in pending status")
    delete_user(user_id)


# ==================== Tasks ====================


@router.get("/api/tasks", response_model=list[Task])
async def list_tasks(
    project_id: Optional[str] = Query(None, description="Filter by project ID"),
) -> list[Task]:
    """List all tasks with optional project filter."""
    return get_tasks(project_id=project_id)


@router.get("/api/tasks/{task_id}", response_model=Task)
async def get_task_by_id(task_id: str) -> Task:
    """Get a single task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.post("/api/tasks", response_model=Task, status_code=201)
async def create_new_task(data: TaskCreate) -> Task:
    """Create a new task."""
    task = create_task(data)
    if not task:
        raise HTTPException(status_code=400, detail="Invalid project ID")
    return task


@router.put("/api/tasks/{task_id}", response_model=Task)
async def update_existing_task(task_id: str, data: TaskUpdate) -> Task:
    """Update an existing task."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/tasks/{task_id}", status_code=204)
async def delete_existing_task(task_id: str) -> None:
    """Delete a task."""
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
