"""In-memory store and CRUD operations for Planify."""

import uuid
from datetime import date, datetime
from typing import Optional

from src.schemas import (
    ProjectCreate,
    ProjectMember,
    ProjectStatus,
    ProjectUpdate,
    ProjectWithDetails,
    Task,
    TaskCreate,
    TaskStatus,
    TaskUpdate,
    User,
    UserCreate,
    UserRole,
    UserStatus,
    UserSummary,
    UserUpdate,
    UserWithProjects,
    ProjectSummary,
    ProjectStats,
    UserStats,
)


# ---------- In-Memory Store ----------

_store: dict = {
    "users": {},
    "projects": {},
    "tasks": {},
    "project_members": {},
}


def _now() -> datetime:
    """Get current datetime."""
    return datetime.utcnow()


def _generate_id() -> str:
    """Generate a UUID string."""
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    """Extract initials from a full name."""
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif len(parts) == 1 and parts[0]:
        return parts[0][0:2].upper()
    return "??"


# ---------- User CRUD ----------


def create_user(data: UserCreate) -> User:
    """Create a new user."""
    now = _now()
    user_id = _generate_id()
    user = User(
        id=user_id,
        full_name=data.full_name,
        email=data.email,
        role=data.role,
        status=data.status,
        avatar_color=data.avatar_color,
        joined_at=now,
        created_at=now,
        updated_at=now,
    )
    _store["users"][user_id] = user.model_dump()
    return user


def get_user(user_id: str) -> Optional[User]:
    """Get a user by ID."""
    data = _store["users"].get(user_id)
    if data:
        return User(**data)
    return None


def get_user_with_projects(user_id: str) -> Optional[UserWithProjects]:
    """Get a user with their assigned projects and task count."""
    user = get_user(user_id)
    if not user:
        return None

    # Get assigned projects
    project_ids = [
        pm["project_id"]
        for pm in _store["project_members"].values()
        if pm["user_id"] == user_id
    ]
    
    assigned_projects = []
    for pid in project_ids:
        proj_data = _store["projects"].get(pid)
        if proj_data:
            # Get task counts for project
            proj_tasks = [t for t in _store["tasks"].values() if t["project_id"] == pid]
            completed = sum(1 for t in proj_tasks if t["status"] == TaskStatus.COMPLETED.value)
            total = len(proj_tasks)
            assigned_projects.append(
                ProjectSummary(
                    id=proj_data["id"],
                    name=proj_data["name"],
                    status=proj_data["status"],
                    due_date=proj_data["due_date"],
                    completed_tasks=completed,
                    total_tasks=total,
                )
            )

    # Count tasks assigned to user
    task_count = sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == user_id)

    return UserWithProjects(
        **user.model_dump(),
        assigned_projects=assigned_projects,
        task_count=task_count,
    )


def list_users(search: Optional[str] = None) -> list[UserWithProjects]:
    """List all users with optional search filter."""
    users = []
    for user_data in _store["users"].values():
        user = User(**user_data)
        
        # Apply search filter
        if search:
            search_lower = search.lower()
            if (
                search_lower not in user.full_name.lower()
                and search_lower not in user.email.lower()
            ):
                continue
        
        # Get project info
        user_with_projects = get_user_with_projects(user.id)
        if user_with_projects:
            users.append(user_with_projects)
    
    # Sort by joined_at descending
    users.sort(key=lambda u: u.joined_at, reverse=True)
    return users


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    """Update a user."""
    if user_id not in _store["users"]:
        return None
    
    user_data = _store["users"][user_id]
    update_data = data.model_dump(exclude_unset=True)
    update_data["updated_at"] = _now()
    
    user_data.update(update_data)
    _store["users"][user_id] = user_data
    return User(**user_data)


def delete_user(user_id: str) -> bool:
    """Delete a user and unassign from projects/tasks."""
    if user_id not in _store["users"]:
        return False
    
    # Remove from project members
    to_delete = [
        pm_id
        for pm_id, pm in _store["project_members"].items()
        if pm["user_id"] == user_id
    ]
    for pm_id in to_delete:
        del _store["project_members"][pm_id]
    
    # Unassign tasks
    for task_id, task in _store["tasks"].items():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
            task["updated_at"] = _now()
    
    del _store["users"][user_id]
    return True


def user_email_exists(email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if an email already exists."""
    for user_id, user in _store["users"].items():
        if user["email"].lower() == email.lower():
            if exclude_id and user_id == exclude_id:
                continue
            return True
    return False


# ---------- Project CRUD ----------


def create_project(data: ProjectCreate) -> ProjectWithDetails:
    """Create a new project with members."""
    now = _now()
    project_id = _generate_id()
    
    project_data = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status.value,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    _store["projects"][project_id] = project_data
    
    # Add members
    for user_id in data.member_ids:
        if user_id in _store["users"]:
            add_project_member(project_id, user_id)
    
    return get_project_with_details(project_id)


def get_project(project_id: str) -> Optional[dict]:
    """Get a project by ID (raw dict)."""
    return _store["projects"].get(project_id)


def get_project_with_details(project_id: str) -> Optional[ProjectWithDetails]:
    """Get a project with members and task stats."""
    proj_data = _store["projects"].get(project_id)
    if not proj_data:
        return None
    
    # Get members
    member_ids = [
        pm["user_id"]
        for pm in _store["project_members"].values()
        if pm["project_id"] == project_id
    ]
    
    members = []
    for uid in member_ids:
        user_data = _store["users"].get(uid)
        if user_data:
            members.append(
                UserSummary(
                    id=user_data["id"],
                    full_name=user_data["full_name"],
                    email=user_data["email"],
                    avatar_color=user_data["avatar_color"],
                    initials=_get_initials(user_data["full_name"]),
                )
            )
    
    # Get task stats
    proj_tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    completed = sum(1 for t in proj_tasks if t["status"] == TaskStatus.COMPLETED.value)
    in_progress = sum(1 for t in proj_tasks if t["status"] == TaskStatus.IN_PROGRESS.value)
    overdue = sum(1 for t in proj_tasks if t["status"] == TaskStatus.OVERDUE.value)
    total = len(proj_tasks)
    progress = int((completed / total) * 100) if total > 0 else 0
    
    return ProjectWithDetails(
        id=proj_data["id"],
        name=proj_data["name"],
        description=proj_data["description"],
        status=proj_data["status"],
        due_date=proj_data["due_date"],
        created_at=proj_data["created_at"],
        updated_at=proj_data["updated_at"],
        members=members,
        completed_tasks=completed,
        in_progress_tasks=in_progress,
        overdue_tasks=overdue,
        total_tasks=total,
        progress=progress,
    )


def list_projects(search: Optional[str] = None) -> list[ProjectWithDetails]:
    """List all projects with optional search filter."""
    projects = []
    for proj_id in _store["projects"]:
        proj_with_details = get_project_with_details(proj_id)
        if proj_with_details:
            # Apply search filter
            if search:
                if search.lower() not in proj_with_details.name.lower():
                    continue
            projects.append(proj_with_details)
    
    # Sort by due_date
    projects.sort(key=lambda p: p.due_date)
    return projects


def update_project(project_id: str, data: ProjectUpdate) -> Optional[ProjectWithDetails]:
    """Update a project."""
    if project_id not in _store["projects"]:
        return None
    
    proj_data = _store["projects"][project_id]
    update_data = data.model_dump(exclude_unset=True, exclude={"member_ids"})
    
    # Convert enum to value
    if "status" in update_data and update_data["status"]:
        update_data["status"] = update_data["status"].value
    
    update_data["updated_at"] = _now()
    proj_data.update(update_data)
    _store["projects"][project_id] = proj_data
    
    # Update members if provided
    if data.member_ids is not None:
        # Remove existing members
        to_delete = [
            pm_id
            for pm_id, pm in _store["project_members"].items()
            if pm["project_id"] == project_id
        ]
        for pm_id in to_delete:
            del _store["project_members"][pm_id]
        
        # Add new members
        for user_id in data.member_ids:
            if user_id in _store["users"]:
                add_project_member(project_id, user_id)
    
    return get_project_with_details(project_id)


def delete_project(project_id: str) -> bool:
    """Delete a project and all its tasks."""
    if project_id not in _store["projects"]:
        return False
    
    # Delete tasks
    task_ids_to_delete = [
        tid for tid, t in _store["tasks"].items() if t["project_id"] == project_id
    ]
    for tid in task_ids_to_delete:
        del _store["tasks"][tid]
    
    # Delete project members
    pm_ids_to_delete = [
        pm_id
        for pm_id, pm in _store["project_members"].items()
        if pm["project_id"] == project_id
    ]
    for pm_id in pm_ids_to_delete:
        del _store["project_members"][pm_id]
    
    del _store["projects"][project_id]
    return True


# ---------- Project Members ----------


def add_project_member(project_id: str, user_id: str) -> Optional[ProjectMember]:
    """Add a member to a project."""
    if project_id not in _store["projects"]:
        return None
    if user_id not in _store["users"]:
        return None
    
    # Check if already a member
    for pm in _store["project_members"].values():
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            return ProjectMember(**pm)
    
    pm_id = _generate_id()
    now = _now()
    pm_data = {
        "id": pm_id,
        "project_id": project_id,
        "user_id": user_id,
        "assigned_at": now,
    }
    _store["project_members"][pm_id] = pm_data
    return ProjectMember(**pm_data)


def remove_project_member(project_id: str, user_id: str) -> bool:
    """Remove a member from a project."""
    pm_id_to_delete = None
    for pm_id, pm in _store["project_members"].items():
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            pm_id_to_delete = pm_id
            break
    
    if pm_id_to_delete:
        del _store["project_members"][pm_id_to_delete]
        return True
    return False


def update_user_projects(user_id: str, project_ids: list[str]) -> bool:
    """Bulk update a user's project assignments."""
    if user_id not in _store["users"]:
        return False
    
    # Remove existing assignments
    pm_ids_to_delete = [
        pm_id
        for pm_id, pm in _store["project_members"].items()
        if pm["user_id"] == user_id
    ]
    for pm_id in pm_ids_to_delete:
        del _store["project_members"][pm_id]
    
    # Add new assignments
    for project_id in project_ids:
        if project_id in _store["projects"]:
            add_project_member(project_id, user_id)
    
    return True


# ---------- Tasks ----------


def create_task(data: TaskCreate) -> Optional[Task]:
    """Create a task."""
    if data.project_id not in _store["projects"]:
        return None
    
    now = _now()
    task_id = _generate_id()
    
    task_data = {
        "id": task_id,
        "title": data.title,
        "project_id": data.project_id,
        "assignee_id": data.assignee_id,
        "status": data.status.value,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    _store["tasks"][task_id] = task_data
    return Task(**task_data)


def get_task(task_id: str) -> Optional[Task]:
    """Get a task by ID."""
    data = _store["tasks"].get(task_id)
    if data:
        return Task(**data)
    return None


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    """Update a task."""
    if task_id not in _store["tasks"]:
        return None
    
    task_data = _store["tasks"][task_id]
    update_data = data.model_dump(exclude_unset=True)
    
    if "status" in update_data and update_data["status"]:
        update_data["status"] = update_data["status"].value
    
    update_data["updated_at"] = _now()
    task_data.update(update_data)
    _store["tasks"][task_id] = task_data
    return Task(**task_data)


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


# ---------- Statistics ----------


def get_project_stats() -> ProjectStats:
    """Get aggregate project statistics."""
    projects = list(_store["projects"].values())
    
    on_track = sum(1 for p in projects if p["status"] == ProjectStatus.ON_TRACK.value)
    at_risk = sum(1 for p in projects if p["status"] == ProjectStatus.AT_RISK.value)
    overdue = sum(1 for p in projects if p["status"] == ProjectStatus.OVERDUE.value)
    planning = sum(1 for p in projects if p["status"] == ProjectStatus.PLANNING.value)
    
    total_tasks = len(_store["tasks"])
    
    return ProjectStats(
        total_projects=len(projects),
        on_track=on_track,
        at_risk=at_risk,
        overdue=overdue,
        planning=planning,
        total_tasks=total_tasks,
    )


def get_user_stats() -> UserStats:
    """Get aggregate user statistics."""
    users = list(_store["users"].values())
    
    admins = sum(1 for u in users if u["role"] == UserRole.ADMIN.value)
    members = sum(1 for u in users if u["role"] == UserRole.MEMBER.value)
    active = sum(1 for u in users if u["status"] == UserStatus.ACTIVE.value)
    pending = sum(1 for u in users if u["status"] == UserStatus.PENDING.value)
    
    total_tasks = len(_store["tasks"])
    
    return UserStats(
        total_users=len(users),
        admins=admins,
        members=members,
        active=active,
        pending=pending,
        total_tasks=total_tasks,
    )


# ---------- Seed Data ----------


def _seed() -> None:
    """Seed initial data. Idempotent - only runs once."""
    if _store["users"]:
        return  # Already seeded
    
    # Define avatar colors
    colors = {
        "indigo": "#6366F1",
        "purple": "#818CF8",
        "pink": "#F472B6",
        "teal": "#34D399",
        "amber": "#FBBF24",
        "blue": "#60A5FA",
        "red": "#EF4444",
        "orange": "#F97316",
        "emerald": "#10B981",
        "violet": "#8B5CF6",
        "lavender": "#A78BFA",
    }
    
    # Create users
    users_data = [
        ("You", "you@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, colors["indigo"], date(2026, 7, 1)),
        ("Sarah Lin", "sarah@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, colors["purple"], date(2026, 7, 1)),
        ("James M.", "james@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors["pink"], date(2026, 7, 3)),
        ("Kira P.", "kira@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors["teal"], date(2026, 7, 5)),
        ("Tom R.", "tom@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors["blue"], date(2026, 7, 8)),
        ("Nina B.", "nina@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors["lavender"], date(2026, 7, 10)),
        ("Raj K.", "raj@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors["orange"], date(2026, 7, 12)),
        ("Amy L.", "amy@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors["emerald"], date(2026, 7, 14)),
        ("Dan M.", "dan@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors["red"], date(2026, 7, 16)),
        ("Pending invite", "alex@acme.com", UserRole.MEMBER, UserStatus.PENDING, "#D1D5DB", date(2026, 7, 15)),
    ]
    
    user_ids = {}
    for name, email, role, status, color, joined in users_data:
        user_id = _generate_id()
        now = _now()
        joined_dt = datetime(joined.year, joined.month, joined.day)
        _store["users"][user_id] = {
            "id": user_id,
            "full_name": name,
            "email": email,
            "role": role.value,
            "status": status.value,
            "avatar_color": color,
            "joined_at": joined_dt,
            "created_at": now,
            "updated_at": now,
        }
        user_ids[email] = user_id
    
    # Create projects
    projects_data = [
        ("Website Redesign Q3", "Redesign the company website with updated branding and improved user experience.", ProjectStatus.ON_TRACK, date(2026, 9, 30), ["sarah@acme.com", "james@acme.com"]),
        ("Mobile App v2", "Development of version 2 of the mobile application.", ProjectStatus.AT_RISK, date(2026, 8, 15), ["kira@acme.com", "sarah@acme.com"]),
        ("Q3 Marketing Campaign", "Launch Q3 marketing initiatives across all channels.", ProjectStatus.ON_TRACK, date(2026, 7, 31), ["james@acme.com", "you@acme.com"]),
        ("Brand Refresh", "Update company branding and visual identity.", ProjectStatus.PLANNING, date(2026, 10, 15), ["you@acme.com", "kira@acme.com"]),
        ("API Integration v3", "Integrate with third-party APIs for enhanced functionality.", ProjectStatus.ON_TRACK, date(2026, 11, 1), ["sarah@acme.com", "tom@acme.com"]),
        ("Customer Portal Redesign", "Redesign the customer-facing portal for better UX.", ProjectStatus.AT_RISK, date(2026, 8, 30), ["james@acme.com", "nina@acme.com", "kira@acme.com"]),
        ("Data Analytics Dashboard", "Build a comprehensive analytics dashboard.", ProjectStatus.PLANNING, date(2026, 12, 1), ["raj@acme.com", "sarah@acme.com"]),
        ("Onboarding Revamp", "Improve the user onboarding experience.", ProjectStatus.ON_TRACK, date(2026, 9, 15), ["amy@acme.com", "james@acme.com"]),
        ("Security Audit 2026", "Conduct annual security audit and fixes.", ProjectStatus.OVERDUE, date(2026, 7, 10), ["you@acme.com", "dan@acme.com"]),
        ("Internal Tools Platform", "Build internal tools for team productivity.", ProjectStatus.ON_TRACK, date(2026, 10, 30), ["tom@acme.com", "kira@acme.com", "sarah@acme.com"]),
    ]
    
    project_ids = {}
    for name, desc, status, due, members in projects_data:
        project_id = _generate_id()
        now = _now()
        _store["projects"][project_id] = {
            "id": project_id,
            "name": name,
            "description": desc,
            "status": status.value,
            "due_date": due,
            "created_at": now,
            "updated_at": now,
        }
        project_ids[name] = project_id
        
        # Add members
        for email in members:
            if email in user_ids:
                add_project_member(project_id, user_ids[email])
    
    # Add extra project assignments for users in Figma
    extra_assignments = [
        ("you@acme.com", ["Security Audit 2026", "Q3 Marketing Campaign", "Brand Refresh"]),
        ("sarah@acme.com", ["Website Redesign Q3", "Mobile App v2", "API Integration v3", "Data Analytics Dashboard"]),
        ("james@acme.com", ["Website Redesign Q3", "Q3 Marketing Campaign", "Customer Portal Redesign", "Onboarding Revamp"]),
        ("kira@acme.com", ["Mobile App v2", "Customer Portal Redesign", "Brand Refresh", "Internal Tools Platform"]),
        ("tom@acme.com", ["API Integration v3", "Internal Tools Platform"]),
        ("nina@acme.com", ["Customer Portal Redesign", "Q3 Marketing Campaign"]),
        ("raj@acme.com", ["Data Analytics Dashboard", "Security Audit 2026"]),
        ("amy@acme.com", ["Onboarding Revamp", "Brand Refresh"]),
        ("dan@acme.com", ["Security Audit 2026"]),
    ]
    
    for email, proj_names in extra_assignments:
        user_id = user_ids.get(email)
        if user_id:
            for proj_name in proj_names:
                proj_id = project_ids.get(proj_name)
                if proj_id:
                    add_project_member(proj_id, user_id)
    
    # Create tasks (matching Figma data)
    tasks_per_project = {
        "Website Redesign Q3": (18, 29),  # 18 completed, 29 total
        "Mobile App v2": (7, 20),
        "Q3 Marketing Campaign": (24, 30),
        "Brand Refresh": (3, 25),
        "API Integration v3": (9, 34),
        "Customer Portal Redesign": (11, 22),
        "Data Analytics Dashboard": (2, 18),
        "Onboarding Revamp": (14, 20),
        "Security Audit 2026": (6, 15),
        "Internal Tools Platform": (20, 40),
    }
    
    for proj_name, (completed, total) in tasks_per_project.items():
        proj_id = project_ids.get(proj_name)
        if not proj_id:
            continue
        
        # Get project members for task assignment
        proj_member_ids = [
            pm["user_id"]
            for pm in _store["project_members"].values()
            if pm["project_id"] == proj_id
        ]
        
        in_progress = min(total - completed, 7)
        overdue_count = 4 if proj_name == "Website Redesign Q3" else (total - completed - in_progress) // 3
        todo_count = total - completed - in_progress - overdue_count
        
        task_idx = 0
        for i in range(completed):
            task_idx += 1
            assignee = proj_member_ids[i % len(proj_member_ids)] if proj_member_ids else None
            create_task(
                TaskCreate(
                    title=f"{proj_name} - Task {task_idx}",
                    project_id=proj_id,
                    assignee_id=assignee,
                    status=TaskStatus.COMPLETED,
                    due_date=date(2026, 7, 1),
                )
            )
        
        for i in range(in_progress):
            task_idx += 1
            assignee = proj_member_ids[i % len(proj_member_ids)] if proj_member_ids else None
            create_task(
                TaskCreate(
                    title=f"{proj_name} - Task {task_idx}",
                    project_id=proj_id,
                    assignee_id=assignee,
                    status=TaskStatus.IN_PROGRESS,
                    due_date=date(2026, 8, 15),
                )
            )
        
        for i in range(overdue_count):
            task_idx += 1
            assignee = proj_member_ids[i % len(proj_member_ids)] if proj_member_ids else None
            create_task(
                TaskCreate(
                    title=f"{proj_name} - Task {task_idx}",
                    project_id=proj_id,
                    assignee_id=assignee,
                    status=TaskStatus.OVERDUE,
                    due_date=date(2026, 6, 1),
                )
            )
        
        for i in range(todo_count):
            task_idx += 1
            assignee = proj_member_ids[i % len(proj_member_ids)] if proj_member_ids else None
            create_task(
                TaskCreate(
                    title=f"{proj_name} - Task {task_idx}",
                    project_id=proj_id,
                    assignee_id=assignee,
                    status=TaskStatus.TODO,
                    due_date=date(2026, 9, 30),
                )
            )


# Run seed on module load
_seed()
