"""API routes for Planify."""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    User,
    UserCreate,
    UserUpdate,
    UserListResponse,
    Project,
    ProjectCreate,
    ProjectUpdate,
    ProjectListResponse,
    Task,
    TaskCreate,
    TaskUpdate,
    ProjectStats,
    UserStats,
)
from src.services.core import (
    create_user,
    get_user,
    get_user_with_computed_fields,
    list_users_with_computed_fields,
    update_user,
    delete_user,
    get_user_stats,
    create_project,
    get_project,
    get_project_with_computed_fields,
    list_projects_with_computed_fields,
    update_project,
    delete_project,
    add_project_member,
    remove_project_member,
    get_project_stats,
    create_task,
    get_task,
    list_tasks,
    update_task,
    delete_task,
)

router = APIRouter()


# ============== Health Check ==============

@router.get("/api/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "healthy", "service": "planify"}


# ============== Users ==============

@router.get("/api/users", response_model=UserListResponse)
async def list_users_endpoint(
    search: Optional[str] = Query(None, description="Search by name or email"),
) -> UserListResponse:
    """List all users with computed fields."""
    users = list_users_with_computed_fields(search)
    stats = get_user_stats()
    return UserListResponse(
        users=[User(**u) for u in users],
        stats=UserStats(**stats),
    )


@router.get("/api/users/{user_id}", response_model=User)
async def get_user_endpoint(user_id: str) -> User:
    """Get a single user by ID."""
    user = get_user_with_computed_fields(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)


@router.post("/api/users", response_model=User, status_code=201)
async def create_user_endpoint(data: UserCreate) -> User:
    """Create a new user."""
    user = create_user(
        full_name=data.full_name,
        email=data.email,
        role=data.role,
        status=data.status,
        avatar_color=data.avatar_color,
    )
    computed = get_user_with_computed_fields(user["id"])
    return User(**computed)


@router.patch("/api/users/{user_id}", response_model=User)
async def update_user_endpoint(user_id: str, data: UserUpdate) -> User:
    """Update an existing user."""
    updates = data.model_dump(exclude_unset=True)
    user = update_user(user_id, updates)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    computed = get_user_with_computed_fields(user_id)
    return User(**computed)


@router.delete("/api/users/{user_id}", status_code=204)
async def delete_user_endpoint(user_id: str) -> None:
    """Delete a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")


@router.post("/api/users/{user_id}/resend-invite", response_model=dict)
async def resend_invite_endpoint(user_id: str) -> dict:
    """Resend invitation to a pending user."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user["status"] != "pending":
        raise HTTPException(status_code=400, detail="User is not pending")
    # In a real app, this would send an email
    return {"message": "Invitation resent", "email": user["email"]}


@router.post("/api/users/{user_id}/revoke-invite", status_code=204)
async def revoke_invite_endpoint(user_id: str) -> None:
    """Revoke a pending invitation."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user["status"] != "pending":
        raise HTTPException(status_code=400, detail="User is not pending")
    delete_user(user_id)


# ============== Projects ==============

@router.get("/api/projects", response_model=ProjectListResponse)
async def list_projects_endpoint(
    search: Optional[str] = Query(None, description="Search by name"),
) -> ProjectListResponse:
    """List all projects with computed fields."""
    projects = list_projects_with_computed_fields(search)
    stats = get_project_stats()
    return ProjectListResponse(
        projects=[Project(**p) for p in projects],
        stats=ProjectStats(**stats),
    )


@router.get("/api/projects/{project_id}", response_model=Project)
async def get_project_endpoint(project_id: str) -> Project:
    """Get a single project by ID."""
    project = get_project_with_computed_fields(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return Project(**project)


@router.post("/api/projects", response_model=Project, status_code=201)
async def create_project_endpoint(data: ProjectCreate) -> Project:
    """Create a new project."""
    project = create_project(
        name=data.name,
        description=data.description,
        status=data.status,
        due_date=data.due_date,
        member_ids=data.member_ids,
    )
    computed = get_project_with_computed_fields(project["id"])
    return Project(**computed)


@router.patch("/api/projects/{project_id}", response_model=Project)
async def update_project_endpoint(project_id: str, data: ProjectUpdate) -> Project:
    """Update an existing project."""
    updates = data.model_dump(exclude_unset=True)
    project = update_project(project_id, updates)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    computed = get_project_with_computed_fields(project_id)
    return Project(**computed)


@router.delete("/api/projects/{project_id}", status_code=204)
async def delete_project_endpoint(project_id: str) -> None:
    """Delete a project and all its tasks."""
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")


@router.post("/api/projects/{project_id}/members/{user_id}", response_model=dict)
async def add_project_member_endpoint(project_id: str, user_id: str) -> dict:
    """Add a member to a project."""
    if not add_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Project or user not found")
    return {"message": "Member added"}


@router.delete("/api/projects/{project_id}/members/{user_id}", status_code=204)
async def remove_project_member_endpoint(project_id: str, user_id: str) -> None:
    """Remove a member from a project."""
    if not remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Project not found")


# ============== Tasks ==============

@router.get("/api/tasks", response_model=list[Task])
async def list_tasks_endpoint(
    project_id: Optional[str] = Query(None, description="Filter by project"),
) -> list[Task]:
    """List all tasks, optionally filtered by project."""
    tasks = list_tasks(project_id)
    return [Task(**t) for t in tasks]


@router.get("/api/tasks/{task_id}", response_model=Task)
async def get_task_endpoint(task_id: str) -> Task:
    """Get a single task by ID."""
    task = get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return Task(**task)


@router.post("/api/tasks", response_model=Task, status_code=201)
async def create_task_endpoint(data: TaskCreate) -> Task:
    """Create a new task."""
    task = create_task(
        title=data.title,
        project_id=data.project_id,
        description=data.description,
        status=data.status,
        due_date=data.due_date,
        assignee_ids=data.assignee_ids,
    )
    if not task:
        raise HTTPException(status_code=404, detail="Project not found")
    return Task(**task)


@router.patch("/api/tasks/{task_id}", response_model=Task)
async def update_task_endpoint(task_id: str, data: TaskUpdate) -> Task:
    """Update an existing task."""
    updates = data.model_dump(exclude_unset=True)
    task = update_task(task_id, updates)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return Task(**task)


@router.delete("/api/tasks/{task_id}", status_code=204)
async def delete_task_endpoint(task_id: str) -> None:
    """Delete a task."""
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")


# ============== User Project Assignments ==============

@router.put("/api/users/{user_id}/projects", response_model=User)
async def update_user_projects_endpoint(user_id: str, project_ids: list[str]) -> User:
    """Update the projects assigned to a user."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get current project memberships
    from src.services.core import _store
    
    # Remove user from all current projects
    for pid in list(_store["project_members"].keys()):
        if user_id in _store["project_members"][pid]:
            _store["project_members"][pid].discard(user_id)
    
    # Add user to specified projects
    for pid in project_ids:
        if pid in _store["projects"]:
            if pid not in _store["project_members"]:
                _store["project_members"][pid] = set()
            _store["project_members"][pid].add(user_id)
    
    computed = get_user_with_computed_fields(user_id)
    return User(**computed)
