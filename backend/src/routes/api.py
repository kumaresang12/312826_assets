"""API routes for Planify."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Project,
    ProjectCreate,
    ProjectUpdate,
    ProjectWithDetails,
    ProjectStats,
    ProjectAssignment,
    TaskSummary,
    User,
    UserCreate,
    UserUpdate,
    UserWithProjects,
    UserStats,
    UserSummary,
    ProjectSummary,
    UpdateUserProjects,
)
from src.services.core import (
    create_project,
    get_project,
    list_projects,
    update_project,
    delete_project,
    get_project_members,
    add_project_member,
    remove_project_member,
    get_project_task_summary,
    get_project_task_counts,
    create_user,
    get_user,
    get_user_by_email,
    list_users,
    update_user,
    delete_user,
    get_user_projects,
    get_user_task_count,
    update_user_projects,
    get_project_stats,
    get_user_stats,
)

router = APIRouter()


# ============ HEALTH CHECK ============


@router.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok"}


# ============ PROJECT ENDPOINTS ============


@router.get("/api/v1/projects", response_model=list[ProjectWithDetails])
def api_list_projects(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    """List all projects with details."""
    projects = list_projects(search=search, status=status)
    result = []

    for p in projects:
        members = get_project_members(p["id"])
        completed, total = get_project_task_counts(p["id"])
        task_summary = get_project_task_summary(p["id"])
        progress = int((completed / total) * 100) if total > 0 else 0

        member_summaries = [
            UserSummary(
                id=m["id"],
                full_name=m["full_name"],
                email=m["email"],
                avatar_color=m["avatar_color"],
                initials=m["initials"],
            )
            for m in members
        ]

        result.append(
            ProjectWithDetails(
                id=p["id"],
                name=p["name"],
                description=p["description"],
                status=p["status"],
                due_date=p["due_date"],
                created_at=p["created_at"],
                updated_at=p["updated_at"],
                members=member_summaries,
                tasks_completed=completed,
                tasks_total=total,
                progress=progress,
                task_summary=task_summary,
            )
        )

    return result


@router.get("/api/v1/projects/{project_id}", response_model=ProjectWithDetails)
def api_get_project(project_id: str):
    """Get a single project with details."""
    p = get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    members = get_project_members(project_id)
    completed, total = get_project_task_counts(project_id)
    task_summary = get_project_task_summary(project_id)
    progress = int((completed / total) * 100) if total > 0 else 0

    member_summaries = [
        UserSummary(
            id=m["id"],
            full_name=m["full_name"],
            email=m["email"],
            avatar_color=m["avatar_color"],
            initials=m["initials"],
        )
        for m in members
    ]

    return ProjectWithDetails(
        id=p["id"],
        name=p["name"],
        description=p["description"],
        status=p["status"],
        due_date=p["due_date"],
        created_at=p["created_at"],
        updated_at=p["updated_at"],
        members=member_summaries,
        tasks_completed=completed,
        tasks_total=total,
        progress=progress,
        task_summary=task_summary,
    )


@router.post("/api/v1/projects", response_model=ProjectWithDetails, status_code=201)
def api_create_project(data: ProjectCreate):
    """Create a new project."""
    p = create_project(
        name=data.name,
        description=data.description,
        status=data.status,
        due_date=data.due_date,
        member_ids=data.member_ids,
    )

    members = get_project_members(p["id"])
    member_summaries = [
        UserSummary(
            id=m["id"],
            full_name=m["full_name"],
            email=m["email"],
            avatar_color=m["avatar_color"],
            initials=m["initials"],
        )
        for m in members
    ]

    return ProjectWithDetails(
        id=p["id"],
        name=p["name"],
        description=p["description"],
        status=p["status"],
        due_date=p["due_date"],
        created_at=p["created_at"],
        updated_at=p["updated_at"],
        members=member_summaries,
        tasks_completed=0,
        tasks_total=0,
        progress=0,
        task_summary=TaskSummary(),
    )


@router.put("/api/v1/projects/{project_id}", response_model=ProjectWithDetails)
def api_update_project(project_id: str, data: ProjectUpdate):
    """Update a project."""
    update_data = data.model_dump(exclude_unset=True)
    p = update_project(project_id, **update_data)

    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    members = get_project_members(project_id)
    completed, total = get_project_task_counts(project_id)
    task_summary = get_project_task_summary(project_id)
    progress = int((completed / total) * 100) if total > 0 else 0

    member_summaries = [
        UserSummary(
            id=m["id"],
            full_name=m["full_name"],
            email=m["email"],
            avatar_color=m["avatar_color"],
            initials=m["initials"],
        )
        for m in members
    ]

    return ProjectWithDetails(
        id=p["id"],
        name=p["name"],
        description=p["description"],
        status=p["status"],
        due_date=p["due_date"],
        created_at=p["created_at"],
        updated_at=p["updated_at"],
        members=member_summaries,
        tasks_completed=completed,
        tasks_total=total,
        progress=progress,
        task_summary=task_summary,
    )


@router.delete("/api/v1/projects/{project_id}", status_code=204)
def api_delete_project(project_id: str):
    """Delete a project."""
    if not delete_project(project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


@router.get("/api/v1/projects/{project_id}/tasks/summary", response_model=TaskSummary)
def api_get_project_task_summary(project_id: str):
    """Get task summary for a project."""
    p = get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    return get_project_task_summary(project_id)


@router.post("/api/v1/projects/{project_id}/members", status_code=201)
def api_add_project_member(project_id: str, user_id: str = Query(...)):
    """Add a member to a project."""
    if not add_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Project or user not found")
    return {"status": "ok"}


@router.delete("/api/v1/projects/{project_id}/members/{user_id}", status_code=204)
def api_remove_project_member(project_id: str, user_id: str):
    """Remove a member from a project."""
    if not remove_project_member(project_id, user_id):
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# ============ USER ENDPOINTS ============


@router.get("/api/v1/users", response_model=list[UserWithProjects])
def api_list_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
):
    """List all users with project assignments."""
    users = list_users(search=search, role=role, status=status)
    result = []

    for u in users:
        projects = get_user_projects(u["id"])
        task_count = get_user_task_count(u["id"])

        project_summaries = [
            ProjectSummary(
                id=p["id"],
                name=p["name"],
                status=p["status"],
                due_date=p["due_date"],
            )
            for p in projects
        ]

        result.append(
            UserWithProjects(
                id=u["id"],
                full_name=u["full_name"],
                email=u["email"],
                role=u["role"],
                status=u["status"],
                avatar_color=u["avatar_color"],
                initials=u["initials"],
                joined_at=u["joined_at"],
                created_at=u["created_at"],
                updated_at=u["updated_at"],
                assigned_projects=project_summaries,
                task_count=task_count,
            )
        )

    return result


@router.get("/api/v1/users/{user_id}", response_model=UserWithProjects)
def api_get_user(user_id: str):
    """Get a single user with project assignments."""
    u = get_user(user_id)
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    projects = get_user_projects(user_id)
    task_count = get_user_task_count(user_id)

    project_summaries = [
        ProjectSummary(
            id=p["id"],
            name=p["name"],
            status=p["status"],
            due_date=p["due_date"],
        )
        for p in projects
    ]

    return UserWithProjects(
        id=u["id"],
        full_name=u["full_name"],
        email=u["email"],
        role=u["role"],
        status=u["status"],
        avatar_color=u["avatar_color"],
        initials=u["initials"],
        joined_at=u["joined_at"],
        created_at=u["created_at"],
        updated_at=u["updated_at"],
        assigned_projects=project_summaries,
        task_count=task_count,
    )


@router.post("/api/v1/users", response_model=UserWithProjects, status_code=201)
def api_create_user(data: UserCreate):
    """Create a new user."""
    # Check email uniqueness
    existing = get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists in this workspace")

    u = create_user(
        full_name=data.full_name,
        email=data.email,
        role=data.role,
        status=data.status,
        avatar_color=data.avatar_color,
    )

    return UserWithProjects(
        id=u["id"],
        full_name=u["full_name"],
        email=u["email"],
        role=u["role"],
        status=u["status"],
        avatar_color=u["avatar_color"],
        initials=u["initials"],
        joined_at=u["joined_at"],
        created_at=u["created_at"],
        updated_at=u["updated_at"],
        assigned_projects=[],
        task_count=0,
    )


@router.put("/api/v1/users/{user_id}", response_model=UserWithProjects)
def api_update_user(user_id: str, data: UserUpdate):
    """Update a user."""
    # Check email uniqueness if changing email
    if data.email:
        existing = get_user_by_email(data.email)
        if existing and existing["id"] != user_id:
            raise HTTPException(status_code=400, detail="Email already exists in this workspace")

    update_data = data.model_dump(exclude_unset=True)
    u = update_user(user_id, **update_data)

    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    projects = get_user_projects(user_id)
    task_count = get_user_task_count(user_id)

    project_summaries = [
        ProjectSummary(
            id=p["id"],
            name=p["name"],
            status=p["status"],
            due_date=p["due_date"],
        )
        for p in projects
    ]

    return UserWithProjects(
        id=u["id"],
        full_name=u["full_name"],
        email=u["email"],
        role=u["role"],
        status=u["status"],
        avatar_color=u["avatar_color"],
        initials=u["initials"],
        joined_at=u["joined_at"],
        created_at=u["created_at"],
        updated_at=u["updated_at"],
        assigned_projects=project_summaries,
        task_count=task_count,
    )


@router.delete("/api/v1/users/{user_id}", status_code=204)
def api_delete_user(user_id: str):
    """Delete a user."""
    if not delete_user(user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.post("/api/v1/users/{user_id}/resend-invite")
def api_resend_invite(user_id: str):
    """Resend pending invitation."""
    u = get_user(user_id)
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if u["status"] != "pending":
        raise HTTPException(status_code=400, detail="User is not pending")

    # In a real app, we would send an email here
    return {"status": "ok", "message": "Invitation resent"}


@router.post("/api/v1/users/{user_id}/revoke-invite")
def api_revoke_invite(user_id: str):
    """Revoke pending invitation."""
    u = get_user(user_id)
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    if u["status"] != "pending":
        raise HTTPException(status_code=400, detail="User is not pending")

    # Delete the pending user
    delete_user(user_id)
    return {"status": "ok", "message": "Invitation revoked"}


@router.put("/api/v1/users/{user_id}/projects")
def api_update_user_projects(user_id: str, data: UpdateUserProjects):
    """Update user's project assignments."""
    if not update_user_projects(user_id, data.project_ids):
        raise HTTPException(status_code=404, detail="User not found")

    return {"status": "ok"}


# ============ PROJECT ASSIGNMENTS FOR USER FORM ============


@router.get("/api/v1/users/{user_id}/project-assignments", response_model=list[ProjectAssignment])
def api_get_user_project_assignments(user_id: str):
    """Get all projects with assignment status for a user."""
    u = get_user(user_id)
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    all_projects = list_projects()
    user_project_ids = {p["id"] for p in get_user_projects(user_id)}

    result = []
    for p in all_projects:
        completed, total = get_project_task_counts(p["id"])
        result.append(
            ProjectAssignment(
                id=p["id"],
                name=p["name"],
                status=p["status"],
                due_date=p["due_date"],
                tasks_completed=completed,
                tasks_total=total,
                assigned=p["id"] in user_project_ids,
            )
        )

    return result


@router.get("/api/v1/project-assignments", response_model=list[ProjectAssignment])
def api_get_all_project_assignments():
    """Get all projects for new user assignment (none assigned)."""
    all_projects = list_projects()

    result = []
    for p in all_projects:
        completed, total = get_project_task_counts(p["id"])
        result.append(
            ProjectAssignment(
                id=p["id"],
                name=p["name"],
                status=p["status"],
                due_date=p["due_date"],
                tasks_completed=completed,
                tasks_total=total,
                assigned=False,
            )
        )

    return result


# ============ STATISTICS ENDPOINTS ============


@router.get("/api/v1/stats/projects", response_model=ProjectStats)
def api_get_project_stats():
    """Get project statistics."""
    stats = get_project_stats()
    return ProjectStats(**stats)


@router.get("/api/v1/stats/users", response_model=UserStats)
def api_get_user_stats():
    """Get user statistics."""
    stats = get_user_stats()
    return UserStats(**stats)


# ============ AVAILABLE USERS FOR PROJECT MEMBER ADDITION ============


@router.get("/api/v1/projects/{project_id}/available-members", response_model=list[UserSummary])
def api_get_available_members(project_id: str, search: Optional[str] = Query(None)):
    """Get users not yet assigned to a project."""
    p = get_project(project_id)
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")

    current_member_ids = {m["id"] for m in get_project_members(project_id)}
    all_users = list_users(search=search, status="active")

    result = []
    for u in all_users:
        if u["id"] not in current_member_ids:
            result.append(
                UserSummary(
                    id=u["id"],
                    full_name=u["full_name"],
                    email=u["email"],
                    avatar_color=u["avatar_color"],
                    initials=u["initials"],
                )
            )

    return result
