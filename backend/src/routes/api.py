"""
API routes for Planify.
"""
from typing import Optional
from math import ceil

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    ProjectStatus, TaskStatus, UserRole, UserStatus,
    User, UserCreate, UserUpdate, UserWithDetails, UsersListResponse,
    Project, ProjectCreate, ProjectUpdate, ProjectWithDetails, ProjectsListResponse, ProjectSummary,
    Task, TaskCreate, TaskUpdate, TaskSummary,
    ProjectMember, ProjectMemberCreate, MemberSummary,
    DashboardStats,
)
from src.services.core import (
    # User operations
    create_user, get_user, get_user_by_email, update_user, delete_user, list_users, get_user_projects,
    # Project operations
    create_project, get_project, update_project, delete_project, list_projects,
    get_project_with_details, get_project_task_summary,
    # Project member operations
    add_project_member, remove_project_member, get_project_members,
    # Task operations
    create_task, get_task, update_task, delete_task, list_tasks,
    # Dashboard
    get_dashboard_stats,
)

router = APIRouter()


# ============== HEALTH CHECK ==============

@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "planify"}


# ============== DASHBOARD ==============

@router.get("/api/v1/dashboard/stats", response_model=DashboardStats)
def api_get_dashboard_stats():
    """Get dashboard statistics."""
    return get_dashboard_stats()


# ============== PROJECTS ==============

@router.get("/api/v1/projects", response_model=ProjectsListResponse)
def api_list_projects(
    search: Optional[str] = Query(None, description="Search by project name"),
    status: Optional[ProjectStatus] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
):
    """List all projects with optional filters and pagination."""
    items, total = list_projects(search=search, status=status, page=page, page_size=page_size)
    return ProjectsListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=ceil(total / page_size) if total > 0 else 1,
    )


@router.post("/api/v1/projects", response_model=ProjectWithDetails, status_code=201)
def api_create_project(data: ProjectCreate):
    """Create a new project."""
    project = create_project(data)
    return get_project_with_details(project.id)


@router.get("/api/v1/projects/{project_id}", response_model=ProjectWithDetails)
def api_get_project(project_id: str):
    """Get project by ID."""
    project = get_project_with_details(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/api/v1/projects/{project_id}", response_model=ProjectWithDetails)
def api_update_project(project_id: str, data: ProjectUpdate):
    """Update a project."""
    project = update_project(project_id, data)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_with_details(project_id)


@router.delete("/api/v1/projects/{project_id}")
def api_delete_project(project_id: str):
    """Delete a project."""
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return {"message": "Project deleted successfully"}


@router.get("/api/v1/projects/{project_id}/members", response_model=list[MemberSummary])
def api_get_project_members(project_id: str):
    """Get project members."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_members(project_id)


@router.post("/api/v1/projects/{project_id}/members", response_model=ProjectMember, status_code=201)
def api_add_project_member(project_id: str, data: ProjectMemberCreate):
    """Add a member to a project."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    user = get_user(data.user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    member = add_project_member(project_id, data.user_id)
    if not member:
        raise HTTPException(status_code=400, detail="Failed to add member")
    return member


@router.delete("/api/v1/projects/{project_id}/members/{user_id}")
def api_remove_project_member(project_id: str, user_id: str):
    """Remove a member from a project."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if not remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Member not found in project")
    return {"message": "Member removed successfully"}


@router.get("/api/v1/projects/{project_id}/tasks/summary", response_model=TaskSummary)
def api_get_project_task_summary(project_id: str):
    """Get task summary for a project."""
    project = get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return get_project_task_summary(project_id)


# ============== USERS ==============

@router.get("/api/v1/users", response_model=UsersListResponse)
def api_list_users(
    search: Optional[str] = Query(None, description="Search by name or email"),
    status: Optional[UserStatus] = Query(None, description="Filter by status"),
    role: Optional[UserRole] = Query(None, description="Filter by role"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
):
    """List all users with optional filters and pagination."""
    items, total = list_users(search=search, status=status, role=role, page=page, page_size=page_size)
    return UsersListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=ceil(total / page_size) if total > 0 else 1,
    )


@router.post("/api/v1/users", response_model=User, status_code=201)
def api_create_user(data: UserCreate):
    """Create/invite a new user."""
    # Check email uniqueness
    existing = get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    return create_user(data)


@router.get("/api/v1/users/{user_id}", response_model=UserWithDetails)
def api_get_user(user_id: str):
    """Get user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    from src.services.core import get_user_task_count
    projects = get_user_projects(user_id)
    task_count = get_user_task_count(user_id)
    
    return UserWithDetails(
        **user.model_dump(),
        assigned_projects=projects,
        task_count=task_count,
    )


@router.put("/api/v1/users/{user_id}", response_model=User)
def api_update_user(user_id: str, data: UserUpdate):
    """Update a user."""
    # Check email uniqueness if changing
    if data.email:
        existing = get_user_by_email(data.email)
        if existing and existing.id != user_id:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    user = update_user(user_id, data)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/api/v1/users/{user_id}")
def api_delete_user(user_id: str):
    """Remove a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "User removed successfully"}


@router.post("/api/v1/users/{user_id}/resend-invite")
def api_resend_invite(user_id: str):
    """Resend invitation email."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status != UserStatus.PENDING:
        raise HTTPException(status_code=400, detail="User is not in pending status")
    # In a real app, this would send an email
    return {"message": "Invitation resent successfully"}


@router.post("/api/v1/users/{user_id}/revoke-invite")
def api_revoke_invite(user_id: str):
    """Revoke pending invitation."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.status != UserStatus.PENDING:
        raise HTTPException(status_code=400, detail="User is not in pending status")
    
    # Delete the pending user
    delete_user(user_id)
    return {"message": "Invitation revoked successfully"}


@router.get("/api/v1/users/{user_id}/projects", response_model=list[ProjectSummary])
def api_get_user_projects(user_id: str):
    """Get projects assigned to a user."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return get_user_projects(user_id)


# ============== TASKS ==============

@router.get("/api/v1/tasks", response_model=list[Task])
def api_list_tasks(
    project_id: Optional[str] = Query(None, description="Filter by project"),
    assigned_to: Optional[str] = Query(None, description="Filter by assignee"),
    status: Optional[TaskStatus] = Query(None, description="Filter by status"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
):
    """List tasks with optional filters."""
    items, _ = list_tasks(
        project_id=project_id,
        assigned_to=assigned_to,
        status=status,
        page=page,
        page_size=page_size,
    )
    return items


@router.post("/api/v1/tasks", response_model=Task, status_code=201)
def api_create_task(data: TaskCreate):
    """Create a new task."""
    task = create_task(data)
    if not task:
        raise HTTPException(status_code=400, detail="Project not found")
    return task


@router.get("/api/v1/tasks/{task_id}", response_model=Task)
def api_get_task(task_id: str):
    """Get task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/api/v1/tasks/{task_id}", response_model=Task)
def api_update_task(task_id: str, data: TaskUpdate):
    """Update a task."""
    task = update_task(task_id, data)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/api/v1/tasks/{task_id}")
def api_delete_task(task_id: str):
    """Delete a task."""
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}
