"""In-memory data store and CRUD operations for Planify."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    ProjectStatus,
    TaskStatus,
    UserRole,
    UserStatus,
    TaskSummary,
)

# ============ IN-MEMORY STORE ============

_store: dict = {
    "users": {},
    "projects": {},
    "tasks": {},
    "project_members": {},  # project_id -> set of user_ids
}


def _now() -> datetime:
    return datetime.utcnow()


def _generate_id() -> str:
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    """Generate initials from full name."""
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif parts:
        return parts[0][:2].upper()
    return "??"


# ============ USER CRUD ============


def create_user(
    full_name: str,
    email: str,
    role: UserRole = UserRole.MEMBER,
    status: UserStatus = UserStatus.ACTIVE,
    avatar_color: Optional[str] = None,
    joined_at: Optional[date] = None,
) -> dict:
    """Create a new user."""
    user_id = _generate_id()
    now = _now()
    user = {
        "id": user_id,
        "full_name": full_name,
        "email": email,
        "role": role.value if isinstance(role, UserRole) else role,
        "status": status.value if isinstance(status, UserStatus) else status,
        "avatar_color": avatar_color,
        "initials": _get_initials(full_name),
        "joined_at": joined_at or now.date(),
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user
    return user


def get_user(user_id: str) -> Optional[dict]:
    """Get a user by ID."""
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[dict]:
    """Get a user by email."""
    for user in _store["users"].values():
        if user["email"].lower() == email.lower():
            return user
    return None


def list_users(
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
) -> list[dict]:
    """List all users with optional filters."""
    users = list(_store["users"].values())

    if search:
        search_lower = search.lower()
        users = [
            u
            for u in users
            if search_lower in u["full_name"].lower()
            or search_lower in u["email"].lower()
        ]

    if role:
        users = [u for u in users if u["role"] == role]

    if status:
        users = [u for u in users if u["status"] == status]

    return sorted(users, key=lambda x: x["joined_at"])


def update_user(user_id: str, **kwargs) -> Optional[dict]:
    """Update a user."""
    user = _store["users"].get(user_id)
    if not user:
        return None

    for key, value in kwargs.items():
        if value is not None and key in user:
            if key == "role" and isinstance(value, UserRole):
                value = value.value
            elif key == "status" and isinstance(value, UserStatus):
                value = value.value
            user[key] = value

    if "full_name" in kwargs and kwargs["full_name"]:
        user["initials"] = _get_initials(kwargs["full_name"])

    user["updated_at"] = _now()
    return user


def delete_user(user_id: str) -> bool:
    """Delete a user and remove from all projects."""
    if user_id not in _store["users"]:
        return False

    # Remove from all projects
    for project_id, members in _store["project_members"].items():
        members.discard(user_id)

    # Unassign tasks
    for task in _store["tasks"].values():
        if task["assignee_id"] == user_id:
            task["assignee_id"] = None

    del _store["users"][user_id]
    return True


def get_user_projects(user_id: str) -> list[dict]:
    """Get all projects a user is assigned to."""
    project_ids = []
    for project_id, members in _store["project_members"].items():
        if user_id in members:
            project_ids.append(project_id)

    return [_store["projects"][pid] for pid in project_ids if pid in _store["projects"]]


def get_user_task_count(user_id: str) -> int:
    """Get the number of tasks assigned to a user."""
    return sum(1 for t in _store["tasks"].values() if t["assignee_id"] == user_id)


def update_user_projects(user_id: str, project_ids: list[str]) -> bool:
    """Update user's project assignments."""
    if user_id not in _store["users"]:
        return False

    # Remove user from all projects first
    for members in _store["project_members"].values():
        members.discard(user_id)

    # Add to new projects
    for project_id in project_ids:
        if project_id in _store["projects"]:
            if project_id not in _store["project_members"]:
                _store["project_members"][project_id] = set()
            _store["project_members"][project_id].add(user_id)

    return True


# ============ PROJECT CRUD ============


def create_project(
    name: str,
    description: Optional[str] = None,
    status: ProjectStatus = ProjectStatus.PLANNING,
    due_date: Optional[date] = None,
    member_ids: list[str] = None,
) -> dict:
    """Create a new project."""
    project_id = _generate_id()
    now = _now()
    project = {
        "id": project_id,
        "name": name,
        "description": description,
        "status": status.value if isinstance(status, ProjectStatus) else status,
        "due_date": due_date,
        "created_at": now,
        "updated_at": now,
    }
    _store["projects"][project_id] = project
    _store["project_members"][project_id] = set()

    # Add members
    if member_ids:
        for user_id in member_ids:
            if user_id in _store["users"]:
                _store["project_members"][project_id].add(user_id)

    return project


def get_project(project_id: str) -> Optional[dict]:
    """Get a project by ID."""
    return _store["projects"].get(project_id)


def list_projects(
    search: Optional[str] = None,
    status: Optional[str] = None,
) -> list[dict]:
    """List all projects with optional filters."""
    projects = list(_store["projects"].values())

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]

    if status:
        projects = [p for p in projects if p["status"] == status]

    return sorted(projects, key=lambda x: x["created_at"])


def update_project(project_id: str, **kwargs) -> Optional[dict]:
    """Update a project."""
    project = _store["projects"].get(project_id)
    if not project:
        return None

    member_ids = kwargs.pop("member_ids", None)

    for key, value in kwargs.items():
        if value is not None and key in project:
            if key == "status" and isinstance(value, ProjectStatus):
                value = value.value
            project[key] = value

    project["updated_at"] = _now()

    # Update members if provided
    if member_ids is not None:
        _store["project_members"][project_id] = set()
        for user_id in member_ids:
            if user_id in _store["users"]:
                _store["project_members"][project_id].add(user_id)

    return project


def delete_project(project_id: str) -> bool:
    """Delete a project and its tasks."""
    if project_id not in _store["projects"]:
        return False

    # Delete tasks
    task_ids_to_delete = [
        t["id"] for t in _store["tasks"].values() if t["project_id"] == project_id
    ]
    for task_id in task_ids_to_delete:
        del _store["tasks"][task_id]

    # Delete members mapping
    if project_id in _store["project_members"]:
        del _store["project_members"][project_id]

    del _store["projects"][project_id]
    return True


def get_project_members(project_id: str) -> list[dict]:
    """Get all members of a project."""
    member_ids = _store["project_members"].get(project_id, set())
    return [_store["users"][uid] for uid in member_ids if uid in _store["users"]]


def add_project_member(project_id: str, user_id: str) -> bool:
    """Add a member to a project."""
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return False

    if project_id not in _store["project_members"]:
        _store["project_members"][project_id] = set()

    _store["project_members"][project_id].add(user_id)
    return True


def remove_project_member(project_id: str, user_id: str) -> bool:
    """Remove a member from a project."""
    if project_id not in _store["project_members"]:
        return False

    _store["project_members"][project_id].discard(user_id)
    return True


def get_project_task_summary(project_id: str) -> TaskSummary:
    """Get task summary for a project."""
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    completed = sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED.value)
    in_progress = sum(1 for t in tasks if t["status"] == TaskStatus.IN_PROGRESS.value)
    overdue = sum(1 for t in tasks if t["status"] == TaskStatus.OVERDUE.value)

    return TaskSummary(
        completed=completed,
        in_progress=in_progress,
        overdue=overdue,
        total=len(tasks),
    )


def get_project_task_counts(project_id: str) -> tuple[int, int]:
    """Get (completed, total) task counts for a project."""
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    completed = sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED.value)
    return completed, len(tasks)


# ============ TASK CRUD ============


def create_task(
    title: str,
    project_id: str,
    status: TaskStatus = TaskStatus.TODO,
    assignee_id: Optional[str] = None,
    due_date: Optional[date] = None,
) -> dict:
    """Create a new task."""
    task_id = _generate_id()
    now = _now()
    task = {
        "id": task_id,
        "title": title,
        "project_id": project_id,
        "status": status.value if isinstance(status, TaskStatus) else status,
        "assignee_id": assignee_id,
        "due_date": due_date,
        "created_at": now,
    }
    _store["tasks"][task_id] = task
    return task


def list_tasks(project_id: Optional[str] = None) -> list[dict]:
    """List all tasks, optionally filtered by project."""
    tasks = list(_store["tasks"].values())
    if project_id:
        tasks = [t for t in tasks if t["project_id"] == project_id]
    return tasks


# ============ STATISTICS ============


def get_project_stats() -> dict:
    """Get project statistics."""
    projects = list(_store["projects"].values())
    total_tasks = len(_store["tasks"])

    return {
        "total": len(projects),
        "on_track": sum(1 for p in projects if p["status"] == ProjectStatus.ON_TRACK.value),
        "at_risk": sum(1 for p in projects if p["status"] == ProjectStatus.AT_RISK.value),
        "planning": sum(1 for p in projects if p["status"] == ProjectStatus.PLANNING.value),
        "overdue": sum(1 for p in projects if p["status"] == ProjectStatus.OVERDUE.value),
        "total_tasks": total_tasks,
    }


def get_user_stats() -> dict:
    """Get user statistics."""
    users = list(_store["users"].values())
    total_tasks = sum(1 for t in _store["tasks"].values() if t["assignee_id"])

    return {
        "total": len(users),
        "admins": sum(1 for u in users if u["role"] == UserRole.ADMIN.value),
        "members": sum(1 for u in users if u["role"] == UserRole.MEMBER.value),
        "active": sum(1 for u in users if u["status"] == UserStatus.ACTIVE.value),
        "pending": sum(1 for u in users if u["status"] == UserStatus.PENDING.value),
        "total_tasks": total_tasks,
    }


# ============ SEED DATA ============


def _seed():
    """Seed the store with initial data."""
    if _store["users"]:
        return  # Already seeded

    # Create users
    users_data = [
        ("You", "you@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, "#6366f1", date(2026, 7, 1)),
        ("Sarah Lin", "sarah@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, "#ec4899", date(2026, 7, 1)),
        ("James M.", "james@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, "#f59e0b", date(2026, 7, 3)),
        ("Kira P.", "kira@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, "#10b981", date(2026, 7, 5)),
        ("Tom R.", "tom@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, "#3b82f6", date(2026, 7, 8)),
        ("Nina B.", "nina@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, "#8b5cf6", date(2026, 7, 10)),
        ("Raj K.", "raj@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, "#ef4444", date(2026, 7, 12)),
        ("Amy L.", "amy@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, "#14b8a6", date(2026, 7, 14)),
        ("Dan M.", "dan@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, "#f97316", date(2026, 7, 16)),
        ("Pending invite", "alex@acme.com", UserRole.MEMBER, UserStatus.PENDING, None, date(2026, 7, 15)),
    ]

    user_map = {}
    for name, email, role, status, color, joined in users_data:
        user = create_user(name, email, role, status, color, joined)
        user_map[name] = user["id"]

    # Create projects with task data
    projects_data = [
        ("Website Redesign Q3", "Redesign the company website with updated branding and improved user experience.", ProjectStatus.ON_TRACK, date(2026, 9, 30), ["Sarah Lin", "James M."], 18, 29, 18, 7, 4),
        ("Mobile App v2", "Second version of the mobile application.", ProjectStatus.AT_RISK, date(2026, 8, 15), ["Kira P.", "Sarah Lin"], 7, 20, 7, 8, 5),
        ("Q3 Marketing Campaign", "Marketing campaign for Q3.", ProjectStatus.ON_TRACK, date(2026, 7, 31), ["James M.", "You"], 24, 30, 24, 4, 2),
        ("Brand Refresh", "Update brand guidelines and assets.", ProjectStatus.PLANNING, date(2026, 10, 15), ["You", "Kira P."], 3, 25, 3, 15, 7),
        ("API Integration v3", "Third version of API integrations.", ProjectStatus.ON_TRACK, date(2026, 11, 1), ["Sarah Lin", "Tom R."], 9, 34, 9, 20, 5),
        ("Customer Portal Redesign", "Redesign customer-facing portal.", ProjectStatus.AT_RISK, date(2026, 8, 30), ["James M.", "Nina B.", "Kira P."], 11, 22, 11, 8, 3),
        ("Data Analytics Dashboard", "Build analytics dashboard.", ProjectStatus.PLANNING, date(2026, 12, 1), ["Raj K.", "Sarah Lin"], 2, 18, 2, 12, 4),
        ("Onboarding Revamp", "Improve user onboarding flow.", ProjectStatus.ON_TRACK, date(2026, 9, 15), ["Amy L.", "James M."], 14, 20, 14, 4, 2),
        ("Security Audit 2026", "Annual security audit.", ProjectStatus.OVERDUE, date(2026, 7, 10), ["You", "Dan M."], 6, 15, 6, 6, 3),
        ("Internal Tools Platform", "Build internal tools platform.", ProjectStatus.ON_TRACK, date(2026, 10, 30), ["Kira P.", "Sarah Lin", "Tom R."], 20, 40, 20, 15, 5),
    ]

    for name, desc, status, due, members, completed, total, comp_count, in_prog, overdue_count in projects_data:
        member_ids = [user_map[m] for m in members if m in user_map]
        project = create_project(name, desc, status, due, member_ids)

        # Create tasks for this project
        for i in range(comp_count):
            assignee = member_ids[i % len(member_ids)] if member_ids else None
            create_task(f"Task {i+1} for {name}", project["id"], TaskStatus.COMPLETED, assignee)

        for i in range(in_prog):
            assignee = member_ids[i % len(member_ids)] if member_ids else None
            create_task(f"In Progress Task {i+1} for {name}", project["id"], TaskStatus.IN_PROGRESS, assignee)

        for i in range(overdue_count):
            assignee = member_ids[i % len(member_ids)] if member_ids else None
            create_task(f"Overdue Task {i+1} for {name}", project["id"], TaskStatus.OVERDUE, assignee)

        # Add remaining as TODO
        remaining = total - comp_count - in_prog - overdue_count
        for i in range(remaining):
            assignee = member_ids[i % len(member_ids)] if member_ids else None
            create_task(f"Todo Task {i+1} for {name}", project["id"], TaskStatus.TODO, assignee)


# Run seed on module load
_seed()
