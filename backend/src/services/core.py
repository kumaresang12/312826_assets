"""In-memory data store and CRUD operations for Planify."""

import uuid
from datetime import date, datetime, timedelta
from typing import Any

from src.schemas import (
    Project,
    ProjectCreate,
    ProjectStats,
    ProjectStatus,
    ProjectSummary,
    ProjectUpdate,
    Task,
    TaskCreate,
    TaskStats,
    TaskStatus,
    TaskUpdate,
    User,
    UserCreate,
    UserRole,
    UserStats,
    UserStatus,
    UserSummary,
    UserUpdate,
    UserWithProjects,
)

# In-memory data store
_store: dict[str, dict[str, Any]] = {
    "users": {},
    "projects": {},
    "tasks": {},
    "project_members": {},  # {project_id: [user_id, ...]}
}


def _now() -> datetime:
    """Get current UTC datetime."""
    return datetime.utcnow()


def _gen_id() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    """Extract initials from full name (max 2 chars)."""
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif parts:
        return parts[0][:2].upper()
    return "??"


# ==================== USER CRUD ====================


def get_users(search: str | None = None) -> list[UserWithProjects]:
    """Get all users, optionally filtered by search."""
    users = []
    for user_data in _store["users"].values():
        user = _build_user_with_projects(user_data)
        if search:
            search_lower = search.lower()
            if (
                search_lower not in user.full_name.lower()
                and search_lower not in user.email.lower()
            ):
                continue
        users.append(user)
    return sorted(users, key=lambda u: u.joined_at)


def get_user(user_id: str) -> UserWithProjects | None:
    """Get a single user by ID."""
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    return _build_user_with_projects(user_data)


def create_user(data: UserCreate) -> UserWithProjects:
    """Create a new user."""
    user_id = _gen_id()
    now = _now()
    user_data = {
        "id": user_id,
        "full_name": data.full_name,
        "email": data.email.lower(),
        "role": data.role,
        "status": data.status,
        "avatar_color": data.avatar_color,
        "initials": _get_initials(data.full_name),
        "joined_at": now,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user_data

    # Assign to projects
    for project_id in data.project_ids:
        if project_id in _store["projects"]:
            if project_id not in _store["project_members"]:
                _store["project_members"][project_id] = []
            if user_id not in _store["project_members"][project_id]:
                _store["project_members"][project_id].append(user_id)

    return _build_user_with_projects(user_data)


def update_user(user_id: str, data: UserUpdate) -> UserWithProjects | None:
    """Update an existing user."""
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None

    if data.full_name is not None:
        user_data["full_name"] = data.full_name
        user_data["initials"] = _get_initials(data.full_name)
    if data.email is not None:
        user_data["email"] = data.email.lower()
    if data.role is not None:
        user_data["role"] = data.role
    if data.status is not None:
        user_data["status"] = data.status
    if data.avatar_color is not None:
        user_data["avatar_color"] = data.avatar_color

    user_data["updated_at"] = _now()

    # Update project assignments if provided
    if data.project_ids is not None:
        # Remove from all projects first
        for project_id, members in _store["project_members"].items():
            if user_id in members:
                members.remove(user_id)
        # Add to specified projects
        for project_id in data.project_ids:
            if project_id in _store["projects"]:
                if project_id not in _store["project_members"]:
                    _store["project_members"][project_id] = []
                if user_id not in _store["project_members"][project_id]:
                    _store["project_members"][project_id].append(user_id)

    return _build_user_with_projects(user_data)


def delete_user(user_id: str) -> bool:
    """Delete a user and unassign from all projects/tasks."""
    if user_id not in _store["users"]:
        return False

    # Remove from all projects
    for members in _store["project_members"].values():
        if user_id in members:
            members.remove(user_id)

    # Unassign from all tasks
    for task in _store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None

    del _store["users"][user_id]
    return True


def _build_user_with_projects(user_data: dict) -> UserWithProjects:
    """Build UserWithProjects from raw data."""
    user_id = user_data["id"]
    assigned_projects = []
    task_count = 0

    for project_id, members in _store["project_members"].items():
        if user_id in members:
            project_data = _store["projects"].get(project_id)
            if project_data:
                task_stats = _get_project_task_stats(project_id)
                assigned_projects.append(
                    ProjectSummary(
                        id=project_id,
                        name=project_data["name"],
                        status=project_data["status"],
                        due_date=project_data.get("due_date"),
                        task_stats=task_stats,
                    )
                )

    # Count tasks assigned to this user
    for task in _store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task_count += 1

    return UserWithProjects(
        id=user_data["id"],
        full_name=user_data["full_name"],
        email=user_data["email"],
        role=user_data["role"],
        status=user_data["status"],
        avatar_color=user_data["avatar_color"],
        initials=user_data["initials"],
        joined_at=user_data["joined_at"],
        created_at=user_data["created_at"],
        updated_at=user_data["updated_at"],
        assigned_projects=assigned_projects,
        task_count=task_count,
    )


def get_user_stats() -> UserStats:
    """Get user statistics."""
    stats = UserStats()
    for user in _store["users"].values():
        stats.total += 1
        if user["role"] == UserRole.ADMIN:
            stats.admins += 1
        else:
            stats.members += 1
        if user["status"] == UserStatus.ACTIVE:
            stats.active += 1
        elif user["status"] == UserStatus.PENDING:
            stats.pending += 1

    # Count all assigned tasks
    for task in _store["tasks"].values():
        if task.get("assignee_id"):
            stats.total_tasks += 1

    return stats


# ==================== PROJECT CRUD ====================


def get_projects(search: str | None = None) -> list[Project]:
    """Get all projects, optionally filtered by search."""
    projects = []
    for project_data in _store["projects"].values():
        project = _build_project(project_data)
        if search:
            if search.lower() not in project.name.lower():
                continue
        projects.append(project)
    return sorted(projects, key=lambda p: p.created_at)


def get_project(project_id: str) -> Project | None:
    """Get a single project by ID."""
    project_data = _store["projects"].get(project_id)
    if not project_data:
        return None
    return _build_project(project_data)


def create_project(data: ProjectCreate) -> Project:
    """Create a new project."""
    project_id = _gen_id()
    now = _now()
    project_data = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    _store["projects"][project_id] = project_data
    _store["project_members"][project_id] = []

    # Add members
    for member_id in data.member_ids:
        if member_id in _store["users"]:
            _store["project_members"][project_id].append(member_id)

    return _build_project(project_data)


def update_project(project_id: str, data: ProjectUpdate) -> Project | None:
    """Update an existing project."""
    project_data = _store["projects"].get(project_id)
    if not project_data:
        return None

    if data.name is not None:
        project_data["name"] = data.name
    if data.description is not None:
        project_data["description"] = data.description
    if data.status is not None:
        project_data["status"] = data.status
    if data.due_date is not None:
        project_data["due_date"] = data.due_date

    project_data["updated_at"] = _now()

    # Update members if provided
    if data.member_ids is not None:
        _store["project_members"][project_id] = [
            mid for mid in data.member_ids if mid in _store["users"]
        ]

    return _build_project(project_data)


def delete_project(project_id: str) -> bool:
    """Delete a project and all its tasks."""
    if project_id not in _store["projects"]:
        return False

    # Delete all tasks for this project
    tasks_to_delete = [
        tid for tid, t in _store["tasks"].items() if t["project_id"] == project_id
    ]
    for tid in tasks_to_delete:
        del _store["tasks"][tid]

    # Remove project members
    if project_id in _store["project_members"]:
        del _store["project_members"][project_id]

    del _store["projects"][project_id]
    return True


def _build_project(project_data: dict) -> Project:
    """Build Project from raw data."""
    project_id = project_data["id"]
    member_ids = _store["project_members"].get(project_id, [])
    members = []
    for mid in member_ids:
        user_data = _store["users"].get(mid)
        if user_data:
            members.append(
                UserSummary(
                    id=mid,
                    full_name=user_data["full_name"],
                    initials=user_data["initials"],
                    avatar_color=user_data["avatar_color"],
                )
            )

    task_stats = _get_project_task_stats(project_id)
    progress = 0
    if task_stats.total > 0:
        progress = int((task_stats.completed / task_stats.total) * 100)

    return Project(
        id=project_id,
        name=project_data["name"],
        description=project_data.get("description"),
        status=project_data["status"],
        due_date=project_data.get("due_date"),
        members=members,
        task_stats=task_stats,
        progress=progress,
        created_at=project_data["created_at"],
        updated_at=project_data["updated_at"],
    )


def _get_project_task_stats(project_id: str) -> TaskStats:
    """Get task statistics for a project."""
    stats = TaskStats()
    for task in _store["tasks"].values():
        if task["project_id"] == project_id:
            stats.total += 1
            status = task["status"]
            if status == TaskStatus.COMPLETED:
                stats.completed += 1
            elif status == TaskStatus.IN_PROGRESS:
                stats.in_progress += 1
            elif status == TaskStatus.OVERDUE:
                stats.overdue += 1
    return stats


def get_project_stats() -> ProjectStats:
    """Get project statistics."""
    stats = ProjectStats()
    for project in _store["projects"].values():
        stats.total += 1
        status = project["status"]
        if status == ProjectStatus.ON_TRACK:
            stats.on_track += 1
        elif status == ProjectStatus.AT_RISK:
            stats.at_risk += 1
        elif status == ProjectStatus.PLANNING:
            stats.planning += 1
        elif status == ProjectStatus.OVERDUE:
            stats.overdue += 1

    stats.total_tasks = len(_store["tasks"])
    return stats


# ==================== TASK CRUD ====================


def get_tasks(project_id: str | None = None) -> list[Task]:
    """Get all tasks, optionally filtered by project."""
    tasks = []
    for task_data in _store["tasks"].values():
        if project_id and task_data["project_id"] != project_id:
            continue
        tasks.append(_build_task(task_data))
    return sorted(tasks, key=lambda t: t.created_at)


def get_task(task_id: str) -> Task | None:
    """Get a single task by ID."""
    task_data = _store["tasks"].get(task_id)
    if not task_data:
        return None
    return _build_task(task_data)


def create_task(data: TaskCreate) -> Task | None:
    """Create a new task."""
    if data.project_id not in _store["projects"]:
        return None

    task_id = _gen_id()
    now = _now()
    task_data = {
        "id": task_id,
        "project_id": data.project_id,
        "assignee_id": data.assignee_id if data.assignee_id in _store["users"] else None,
        "title": data.title,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    _store["tasks"][task_id] = task_data
    return _build_task(task_data)


def update_task(task_id: str, data: TaskUpdate) -> Task | None:
    """Update an existing task."""
    task_data = _store["tasks"].get(task_id)
    if not task_data:
        return None

    if data.title is not None:
        task_data["title"] = data.title
    if data.description is not None:
        task_data["description"] = data.description
    if data.status is not None:
        task_data["status"] = data.status
    if data.due_date is not None:
        task_data["due_date"] = data.due_date
    if data.assignee_id is not None:
        task_data["assignee_id"] = (
            data.assignee_id if data.assignee_id in _store["users"] else None
        )

    task_data["updated_at"] = _now()
    return _build_task(task_data)


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


def _build_task(task_data: dict) -> Task:
    """Build Task from raw data."""
    assignee = None
    if task_data.get("assignee_id"):
        user_data = _store["users"].get(task_data["assignee_id"])
        if user_data:
            assignee = UserSummary(
                id=user_data["id"],
                full_name=user_data["full_name"],
                initials=user_data["initials"],
                avatar_color=user_data["avatar_color"],
            )

    return Task(
        id=task_data["id"],
        project_id=task_data["project_id"],
        assignee_id=task_data.get("assignee_id"),
        assignee=assignee,
        title=task_data["title"],
        description=task_data.get("description"),
        status=task_data["status"],
        due_date=task_data.get("due_date"),
        created_at=task_data["created_at"],
        updated_at=task_data["updated_at"],
    )


# ==================== SEED DATA ====================


def _seed() -> None:
    """Seed the database with initial data. Idempotent."""
    if _store["users"]:
        return  # Already seeded

    now = _now()
    base_date = date(2026, 7, 1)

    # Avatar colors from Figma design
    colors = [
        "#6366F1",  # Indigo (current user)
        "#818CF8",  # Light indigo (SL)
        "#F472B6",  # Pink (JM)
        "#34D399",  # Emerald (KP)
        "#60A5FA",  # Blue (TR)
        "#A78BFA",  # Purple (NB)
        "#F97316",  # Orange (RK)
        "#10B981",  # Green (AL)
        "#EF4444",  # Red (DM)
        "#FBBF24",  # Amber (YO)
    ]

    # Create users
    users_data = [
        ("You", "you@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, colors[9], base_date),
        ("Sarah Lin", "sarah@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, colors[1], base_date),
        ("James M.", "james@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[2], base_date + timedelta(days=2)),
        ("Kira P.", "kira@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[3], base_date + timedelta(days=4)),
        ("Tom R.", "tom@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[4], base_date + timedelta(days=7)),
        ("Nina B.", "nina@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[5], base_date + timedelta(days=9)),
        ("Raj K.", "raj@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[6], base_date + timedelta(days=11)),
        ("Amy L.", "amy@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[7], base_date + timedelta(days=13)),
        ("Dan M.", "dan@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[8], base_date + timedelta(days=15)),
        ("Pending invite", "alex@acme.com", UserRole.MEMBER, UserStatus.PENDING, "#9CA3AF", base_date + timedelta(days=14)),
    ]

    user_ids = []
    for name, email, role, status, color, joined in users_data:
        uid = _gen_id()
        user_ids.append(uid)
        joined_dt = datetime.combine(joined, datetime.min.time())
        _store["users"][uid] = {
            "id": uid,
            "full_name": name,
            "email": email,
            "role": role,
            "status": status,
            "avatar_color": color,
            "initials": _get_initials(name),
            "joined_at": joined_dt,
            "created_at": joined_dt,
            "updated_at": joined_dt,
        }

    # User ID mapping by name for easy reference
    user_map = {users_data[i][0]: user_ids[i] for i in range(len(users_data))}

    # Create projects
    projects_data = [
        ("Website Redesign Q3", "Redesign the company website with updated branding and improved user experience.", ProjectStatus.ON_TRACK, date(2026, 9, 30), ["Sarah Lin", "James M."]),
        ("Mobile App v2", "Second version of our mobile application.", ProjectStatus.AT_RISK, date(2026, 8, 15), ["Kira P.", "Sarah Lin"]),
        ("Q3 Marketing Campaign", "Marketing initiative for Q3.", ProjectStatus.ON_TRACK, date(2026, 7, 31), ["James M.", "You"]),
        ("Brand Refresh", "Update brand guidelines and assets.", ProjectStatus.PLANNING, date(2026, 10, 15), ["You", "Kira P."]),
        ("API Integration v3", "Third version of API integrations.", ProjectStatus.ON_TRACK, date(2026, 11, 1), ["Sarah Lin", "Tom R."]),
        ("Customer Portal Redesign", "Redesign customer-facing portal.", ProjectStatus.AT_RISK, date(2026, 8, 30), ["James M.", "Nina B.", "Kira P."]),
        ("Data Analytics Dashboard", "Build analytics dashboard.", ProjectStatus.PLANNING, date(2026, 12, 1), ["Raj K.", "Sarah Lin"]),
        ("Onboarding Revamp", "Improve user onboarding flow.", ProjectStatus.ON_TRACK, date(2026, 9, 15), ["Amy L.", "James M."]),
        ("Security Audit 2026", "Annual security audit.", ProjectStatus.OVERDUE, date(2026, 7, 10), ["You", "Dan M."]),
        ("Internal Tools Platform", "Platform for internal tools.", ProjectStatus.ON_TRACK, date(2026, 10, 30), ["Raj K.", "Kira P.", "Sarah Lin"]),
    ]

    project_ids = []
    for name, desc, status, due, members in projects_data:
        pid = _gen_id()
        project_ids.append(pid)
        _store["projects"][pid] = {
            "id": pid,
            "name": name,
            "description": desc,
            "status": status,
            "due_date": due,
            "created_at": now,
            "updated_at": now,
        }
        _store["project_members"][pid] = [user_map[m] for m in members if m in user_map]

    # Project ID mapping
    project_map = {projects_data[i][0]: project_ids[i] for i in range(len(projects_data))}

    # Create tasks (matching the Figma stats)
    task_configs = [
        # Website Redesign Q3: 18/29 (18 completed, 7 in progress, 4 overdue)
        ("Website Redesign Q3", 18, 7, 4, ["Sarah Lin", "James M."]),
        # Mobile App v2: 7/20
        ("Mobile App v2", 7, 10, 3, ["Kira P.", "Sarah Lin"]),
        # Q3 Marketing Campaign: 24/30
        ("Q3 Marketing Campaign", 24, 4, 2, ["James M.", "You"]),
        # Brand Refresh: 3/25
        ("Brand Refresh", 3, 15, 7, ["You", "Kira P."]),
        # API Integration v3: 9/34
        ("API Integration v3", 9, 20, 5, ["Sarah Lin", "Tom R."]),
        # Customer Portal Redesign: 11/22
        ("Customer Portal Redesign", 11, 8, 3, ["James M.", "Nina B.", "Kira P."]),
        # Data Analytics Dashboard: 2/18
        ("Data Analytics Dashboard", 2, 12, 4, ["Raj K.", "Sarah Lin"]),
        # Onboarding Revamp: 14/20
        ("Onboarding Revamp", 14, 5, 1, ["Amy L.", "James M."]),
        # Security Audit 2026: 6/15
        ("Security Audit 2026", 6, 3, 6, ["You", "Dan M."]),
        # Internal Tools Platform: 20/40
        ("Internal Tools Platform", 20, 15, 5, ["Raj K.", "Kira P.", "Sarah Lin"]),
    ]

    for project_name, completed, in_progress, overdue, assignees in task_configs:
        pid = project_map[project_name]
        
        # Create completed tasks
        for i in range(completed):
            tid = _gen_id()
            assignee = user_map.get(assignees[i % len(assignees)])
            _store["tasks"][tid] = {
                "id": tid,
                "project_id": pid,
                "assignee_id": assignee,
                "title": f"{project_name} Task {i + 1}",
                "description": f"Completed task {i + 1}",
                "status": TaskStatus.COMPLETED,
                "due_date": base_date + timedelta(days=i),
                "created_at": now,
                "updated_at": now,
            }

        # Create in-progress tasks
        for i in range(in_progress):
            tid = _gen_id()
            assignee = user_map.get(assignees[i % len(assignees)])
            _store["tasks"][tid] = {
                "id": tid,
                "project_id": pid,
                "assignee_id": assignee,
                "title": f"{project_name} In Progress {i + 1}",
                "description": f"In progress task {i + 1}",
                "status": TaskStatus.IN_PROGRESS,
                "due_date": base_date + timedelta(days=30 + i),
                "created_at": now,
                "updated_at": now,
            }

        # Create overdue tasks
        for i in range(overdue):
            tid = _gen_id()
            assignee = user_map.get(assignees[i % len(assignees)])
            _store["tasks"][tid] = {
                "id": tid,
                "project_id": pid,
                "assignee_id": assignee,
                "title": f"{project_name} Overdue {i + 1}",
                "description": f"Overdue task {i + 1}",
                "status": TaskStatus.OVERDUE,
                "due_date": base_date - timedelta(days=i + 1),
                "created_at": now,
                "updated_at": now,
            }


# Run seed on module load
_seed()
