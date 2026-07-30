"""Core services with in-memory storage for Planify."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    CreateProjectRequest,
    CreateUserRequest,
    Project,
    ProjectStatus,
    ProjectsSummary,
    ProjectSummary,
    TaskStatus,
    TaskSummary,
    UpdateProjectRequest,
    UpdateUserRequest,
    User,
    UserRole,
    UsersSummary,
    UserStatus,
    UserSummary,
)

# ========================
# In-memory store
# ========================

_store: dict = {
    "projects": {},
    "users": {},
    "tasks": {},
    "project_members": {},  # project_id -> set of user_ids
}


def _now() -> datetime:
    return datetime.utcnow()


def _new_id() -> str:
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    """Generate initials from full name."""
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif parts:
        return parts[0][:2].upper()
    return "??"


# ========================
# Project CRUD
# ========================


def get_all_projects(search: Optional[str] = None) -> list[Project]:
    """Get all projects with computed fields."""
    projects = []
    for project_data in _store["projects"].values():
        project = _build_project_response(project_data)
        if search:
            if search.lower() not in project.name.lower():
                continue
        projects.append(project)
    return projects


def get_project(project_id: str) -> Optional[Project]:
    """Get a single project by ID."""
    project_data = _store["projects"].get(project_id)
    if not project_data:
        return None
    return _build_project_response(project_data)


def create_project(request: CreateProjectRequest) -> Project:
    """Create a new project."""
    project_id = _new_id()
    now = _now()
    project_data = {
        "id": project_id,
        "name": request.name,
        "description": request.description,
        "status": request.status,
        "due_date": request.due_date,
        "created_at": now,
        "updated_at": now,
    }
    _store["projects"][project_id] = project_data
    _store["project_members"][project_id] = set(request.member_ids)
    return _build_project_response(project_data)


def update_project(project_id: str, request: UpdateProjectRequest) -> Optional[Project]:
    """Update an existing project."""
    project_data = _store["projects"].get(project_id)
    if not project_data:
        return None
    
    if request.name is not None:
        project_data["name"] = request.name
    if request.description is not None:
        project_data["description"] = request.description
    if request.status is not None:
        project_data["status"] = request.status
    if request.due_date is not None:
        project_data["due_date"] = request.due_date
    if request.member_ids is not None:
        _store["project_members"][project_id] = set(request.member_ids)
    
    project_data["updated_at"] = _now()
    return _build_project_response(project_data)


def delete_project(project_id: str) -> bool:
    """Delete a project and its tasks."""
    if project_id not in _store["projects"]:
        return False
    
    # Remove project
    del _store["projects"][project_id]
    
    # Remove project members
    if project_id in _store["project_members"]:
        del _store["project_members"][project_id]
    
    # Remove tasks for this project
    task_ids_to_remove = [
        tid for tid, task in _store["tasks"].items()
        if task["project_id"] == project_id
    ]
    for tid in task_ids_to_remove:
        del _store["tasks"][tid]
    
    return True


def get_project_task_summary(project_id: str) -> Optional[TaskSummary]:
    """Get task summary for a project."""
    if project_id not in _store["projects"]:
        return None
    
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    return TaskSummary(
        completed=sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED),
        in_progress=sum(1 for t in tasks if t["status"] == TaskStatus.IN_PROGRESS),
        overdue=sum(1 for t in tasks if t["status"] == TaskStatus.OVERDUE),
        pending=sum(1 for t in tasks if t["status"] == TaskStatus.PENDING),
        total=len(tasks),
    )


def _build_project_response(project_data: dict) -> Project:
    """Build a Project response with computed fields."""
    project_id = project_data["id"]
    member_ids = _store["project_members"].get(project_id, set())
    members = []
    for uid in member_ids:
        user_data = _store["users"].get(uid)
        if user_data:
            members.append(UserSummary(
                id=user_data["id"],
                full_name=user_data["full_name"],
                email=user_data["email"],
                avatar_color=user_data["avatar_color"],
                initials=_get_initials(user_data["full_name"]),
            ))
    
    # Count tasks
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    task_count = len(tasks)
    completed = sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED)
    in_progress = sum(1 for t in tasks if t["status"] == TaskStatus.IN_PROGRESS)
    overdue = sum(1 for t in tasks if t["status"] == TaskStatus.OVERDUE)
    progress = int((completed / task_count * 100)) if task_count > 0 else 0
    
    return Project(
        id=project_data["id"],
        name=project_data["name"],
        description=project_data["description"],
        status=project_data["status"],
        due_date=project_data["due_date"],
        created_at=project_data["created_at"],
        updated_at=project_data["updated_at"],
        members=members,
        task_count=task_count,
        completed_task_count=completed,
        in_progress_task_count=in_progress,
        overdue_task_count=overdue,
        progress_percentage=progress,
    )


# ========================
# User CRUD
# ========================


def get_all_users(search: Optional[str] = None, status: Optional[UserStatus] = None) -> list[User]:
    """Get all users with computed fields."""
    users = []
    for user_data in _store["users"].values():
        user = _build_user_response(user_data)
        if search:
            search_lower = search.lower()
            if search_lower not in user.full_name.lower() and search_lower not in user.email.lower():
                continue
        if status and user.status != status:
            continue
        users.append(user)
    return users


def get_user(user_id: str) -> Optional[User]:
    """Get a single user by ID."""
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    return _build_user_response(user_data)


def create_user(request: CreateUserRequest) -> User:
    """Create a new user."""
    user_id = _new_id()
    now = _now()
    user_data = {
        "id": user_id,
        "full_name": request.full_name,
        "email": request.email,
        "role": request.role,
        "status": request.status,
        "avatar_color": request.avatar_color,
        "joined_at": now,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user_data
    
    # Add user to projects
    for project_id in request.project_ids:
        if project_id in _store["project_members"]:
            _store["project_members"][project_id].add(user_id)
    
    return _build_user_response(user_data)


def update_user(user_id: str, request: UpdateUserRequest) -> Optional[User]:
    """Update an existing user."""
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    
    if request.full_name is not None:
        user_data["full_name"] = request.full_name
    if request.email is not None:
        user_data["email"] = request.email
    if request.role is not None:
        user_data["role"] = request.role
    if request.status is not None:
        user_data["status"] = request.status
    if request.avatar_color is not None:
        user_data["avatar_color"] = request.avatar_color
    
    if request.project_ids is not None:
        # Remove user from all projects first
        for project_id, members in _store["project_members"].items():
            members.discard(user_id)
        # Add user to specified projects
        for project_id in request.project_ids:
            if project_id in _store["project_members"]:
                _store["project_members"][project_id].add(user_id)
    
    user_data["updated_at"] = _now()
    return _build_user_response(user_data)


def delete_user(user_id: str) -> bool:
    """Delete a user."""
    if user_id not in _store["users"]:
        return False
    
    # Remove user from all projects
    for members in _store["project_members"].values():
        members.discard(user_id)
    
    # Unassign tasks
    for task in _store["tasks"].values():
        if task["assignee_id"] == user_id:
            task["assignee_id"] = None
    
    del _store["users"][user_id]
    return True


def resend_invite(user_id: str) -> bool:
    """Resend invitation to pending user."""
    user_data = _store["users"].get(user_id)
    if not user_data or user_data["status"] != UserStatus.PENDING:
        return False
    # In a real app, this would send an email
    return True


def update_user_assignments(user_id: str, project_ids: list[str]) -> Optional[User]:
    """Update user project assignments."""
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    
    # Remove user from all projects first
    for members in _store["project_members"].values():
        members.discard(user_id)
    
    # Add user to specified projects
    for project_id in project_ids:
        if project_id in _store["project_members"]:
            _store["project_members"][project_id].add(user_id)
    
    user_data["updated_at"] = _now()
    return _build_user_response(user_data)


def _build_user_response(user_data: dict) -> User:
    """Build a User response with computed fields."""
    user_id = user_data["id"]
    
    # Find assigned projects
    assigned_projects = []
    for project_id, members in _store["project_members"].items():
        if user_id in members:
            project_data = _store["projects"].get(project_id)
            if project_data:
                tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
                task_count = len(tasks)
                completed = sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED)
                assigned_projects.append(ProjectSummary(
                    id=project_data["id"],
                    name=project_data["name"],
                    status=project_data["status"],
                    due_date=project_data["due_date"],
                    task_count=task_count,
                    completed_task_count=completed,
                ))
    
    # Count tasks assigned to user
    task_count = sum(1 for t in _store["tasks"].values() if t["assignee_id"] == user_id)
    
    return User(
        id=user_data["id"],
        full_name=user_data["full_name"],
        email=user_data["email"],
        role=user_data["role"],
        status=user_data["status"],
        avatar_color=user_data["avatar_color"],
        joined_at=user_data["joined_at"],
        created_at=user_data["created_at"],
        updated_at=user_data["updated_at"],
        assigned_projects=assigned_projects,
        task_count=task_count,
    )


# ========================
# Dashboard summaries
# ========================


def get_projects_summary() -> ProjectsSummary:
    """Get portfolio summary statistics."""
    projects = list(_store["projects"].values())
    total_tasks = len(_store["tasks"])
    
    return ProjectsSummary(
        total_projects=len(projects),
        on_track=sum(1 for p in projects if p["status"] == ProjectStatus.ON_TRACK),
        at_risk=sum(1 for p in projects if p["status"] == ProjectStatus.AT_RISK),
        overdue=sum(1 for p in projects if p["status"] == ProjectStatus.OVERDUE),
        planning=sum(1 for p in projects if p["status"] == ProjectStatus.PLANNING),
        total_tasks=total_tasks,
    )


def get_users_summary() -> UsersSummary:
    """Get team summary statistics."""
    users = list(_store["users"].values())
    total_tasks = sum(1 for t in _store["tasks"].values() if t["assignee_id"])
    
    return UsersSummary(
        total_users=len(users),
        admins=sum(1 for u in users if u["role"] == UserRole.ADMIN),
        members=sum(1 for u in users if u["role"] == UserRole.MEMBER),
        active=sum(1 for u in users if u["status"] == UserStatus.ACTIVE),
        pending=sum(1 for u in users if u["status"] == UserStatus.PENDING),
        total_tasks=total_tasks,
    )


# ========================
# Seed data
# ========================


def _seed():
    """Seed the store with sample data matching the Figma design."""
    # Clear existing data
    _store["projects"].clear()
    _store["users"].clear()
    _store["tasks"].clear()
    _store["project_members"].clear()
    
    now = _now()
    base_date = date(2026, 7, 1)
    
    # Create users matching Figma
    users_data = [
        {"id": "user-1", "full_name": "You", "email": "you@acme.com", "role": UserRole.ADMIN, "status": UserStatus.ACTIVE, "avatar_color": "#6366F1", "joined_at": datetime(2026, 7, 1)},
        {"id": "user-2", "full_name": "Sarah Lin", "email": "sarah@acme.com", "role": UserRole.ADMIN, "status": UserStatus.ACTIVE, "avatar_color": "#818CF8", "joined_at": datetime(2026, 7, 1)},
        {"id": "user-3", "full_name": "James M.", "email": "james@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": "#F472B6", "joined_at": datetime(2026, 7, 3)},
        {"id": "user-4", "full_name": "Kira P.", "email": "kira@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": "#34D399", "joined_at": datetime(2026, 7, 5)},
        {"id": "user-5", "full_name": "Tom R.", "email": "tom@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": "#60A5FA", "joined_at": datetime(2026, 7, 8)},
        {"id": "user-6", "full_name": "Nina B.", "email": "nina@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": "#A78BFA", "joined_at": datetime(2026, 7, 10)},
        {"id": "user-7", "full_name": "Raj K.", "email": "raj@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": "#F97316", "joined_at": datetime(2026, 7, 12)},
        {"id": "user-8", "full_name": "Amy L.", "email": "amy@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": "#10B981", "joined_at": datetime(2026, 7, 14)},
        {"id": "user-9", "full_name": "Dan M.", "email": "dan@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": "#EF4444", "joined_at": datetime(2026, 7, 16)},
        {"id": "user-10", "full_name": "Pending invite", "email": "alex@acme.com", "role": UserRole.MEMBER, "status": UserStatus.PENDING, "avatar_color": "#9CA3AF", "joined_at": datetime(2026, 7, 15)},
    ]
    
    for u in users_data:
        _store["users"][u["id"]] = {
            **u,
            "created_at": u["joined_at"],
            "updated_at": now,
        }
    
    # Create projects matching Figma
    projects_data = [
        {"id": "proj-1", "name": "Website Redesign Q3", "description": "Redesign the company website with updated branding and improved user experience.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 9, 30), "members": ["user-2", "user-3"], "tasks": {"completed": 18, "in_progress": 7, "overdue": 4}},
        {"id": "proj-2", "name": "Mobile App v2", "description": "Second version of our mobile application with new features.", "status": ProjectStatus.AT_RISK, "due_date": date(2026, 8, 15), "members": ["user-4", "user-2"], "tasks": {"completed": 7, "in_progress": 8, "overdue": 5}},
        {"id": "proj-3", "name": "Q3 Marketing Campaign", "description": "Third quarter marketing campaign planning and execution.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 7, 31), "members": ["user-3", "user-1"], "tasks": {"completed": 24, "in_progress": 4, "overdue": 2}},
        {"id": "proj-4", "name": "Brand Refresh", "description": "Complete brand refresh including logo, colors, and design system.", "status": ProjectStatus.PLANNING, "due_date": date(2026, 10, 15), "members": ["user-1", "user-4"], "tasks": {"completed": 3, "in_progress": 15, "overdue": 7}},
        {"id": "proj-5", "name": "API Integration v3", "description": "Third version of our API integration layer.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 11, 1), "members": ["user-2", "user-5"], "tasks": {"completed": 9, "in_progress": 20, "overdue": 5}},
        {"id": "proj-6", "name": "Customer Portal Redesign", "description": "Redesign the customer-facing portal.", "status": ProjectStatus.AT_RISK, "due_date": date(2026, 8, 30), "members": ["user-3", "user-6", "user-4"], "tasks": {"completed": 11, "in_progress": 7, "overdue": 4}},
        {"id": "proj-7", "name": "Data Analytics Dashboard", "description": "New analytics dashboard for data visualization.", "status": ProjectStatus.PLANNING, "due_date": date(2026, 12, 1), "members": ["user-7", "user-2"], "tasks": {"completed": 2, "in_progress": 10, "overdue": 6}},
        {"id": "proj-8", "name": "Onboarding Revamp", "description": "Revamp the user onboarding experience.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 9, 15), "members": ["user-8", "user-3"], "tasks": {"completed": 14, "in_progress": 4, "overdue": 2}},
        {"id": "proj-9", "name": "Security Audit 2026", "description": "Annual security audit and compliance review.", "status": ProjectStatus.OVERDUE, "due_date": date(2026, 7, 10), "members": ["user-1", "user-9"], "tasks": {"completed": 6, "in_progress": 5, "overdue": 4}},
        {"id": "proj-10", "name": "Internal Tools Platform", "description": "Internal tools and automation platform.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 10, 30), "members": ["user-5", "user-4", "user-2"], "tasks": {"completed": 20, "in_progress": 12, "overdue": 8}},
    ]
    
    for p in projects_data:
        _store["projects"][p["id"]] = {
            "id": p["id"],
            "name": p["name"],
            "description": p["description"],
            "status": p["status"],
            "due_date": p["due_date"],
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
        _store["project_members"][p["id"]] = set(p["members"])
        
        # Create tasks for each project
        task_data = p["tasks"]
        task_idx = 0
        for status_key, count in [("completed", TaskStatus.COMPLETED), ("in_progress", TaskStatus.IN_PROGRESS), ("overdue", TaskStatus.OVERDUE)]:
            for i in range(task_data[status_key]):
                task_id = f"task-{p['id']}-{task_idx}"
                assignee = p["members"][task_idx % len(p["members"])] if p["members"] else None
                _store["tasks"][task_id] = {
                    "id": task_id,
                    "project_id": p["id"],
                    "assignee_id": assignee,
                    "title": f"Task {task_idx + 1} for {p['name']}",
                    "status": count,
                    "due_date": p["due_date"],
                    "created_at": now - timedelta(days=20),
                    "updated_at": now,
                }
                task_idx += 1
    
    # Add extra members for proper display matching Figma:
    # user-1 (You) should be in: Website Redesign, Brand Refresh, Security Audit (+3 more = Q3 Marketing, + 2 others)
    _store["project_members"]["proj-1"].add("user-1")  # Website Redesign
    _store["project_members"]["proj-3"].add("user-6")  # Q3 Marketing - Nina
    _store["project_members"]["proj-5"].add("user-5")  # API Integration - Tom
    _store["project_members"]["proj-10"].add("user-5") # Internal Tools - Tom


# Call seed on module load
_seed()
