"""In-memory data store and CRUD operations for Planify."""
import uuid
from datetime import date, timedelta
from typing import Optional

from src.schemas import (
    ProjectStatus,
    TaskStatus,
    UserRole,
    UserStatus,
    ProjectMember,
    TaskSummary,
)

# ============== In-Memory Store ==============

_store: dict = {
    "users": {},
    "projects": {},
    "tasks": {},
    "project_members": {},  # project_id -> set of user_ids
}


def _generate_id() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    """Extract initials from full name."""
    parts = full_name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif parts:
        return parts[0][:2].upper()
    return "??"


# ============== User CRUD ==============

def create_user(
    full_name: str,
    email: str,
    role: UserRole = UserRole.MEMBER,
    status: UserStatus = UserStatus.ACTIVE,
    avatar_color: str = "#6366F1",
    joined_at: Optional[date] = None,
) -> dict:
    """Create a new user."""
    user_id = _generate_id()
    user = {
        "id": user_id,
        "full_name": full_name,
        "email": email,
        "role": role.value if isinstance(role, UserRole) else role,
        "status": status.value if isinstance(status, UserStatus) else status,
        "avatar_color": avatar_color,
        "joined_at": joined_at or date.today(),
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


def list_users(search: Optional[str] = None) -> list[dict]:
    """List all users with optional search filter."""
    users = list(_store["users"].values())
    
    if search:
        search_lower = search.lower()
        users = [
            u for u in users
            if search_lower in u["full_name"].lower() or search_lower in u["email"].lower()
        ]
    
    # Sort by joined_at desc, then by name
    users.sort(key=lambda u: (u["joined_at"], u["full_name"]), reverse=True)
    return users


def update_user(user_id: str, updates: dict) -> Optional[dict]:
    """Update a user."""
    user = _store["users"].get(user_id)
    if not user:
        return None
    
    for key, value in updates.items():
        if value is not None and key in user:
            if hasattr(value, "value"):
                user[key] = value.value
            else:
                user[key] = value
    
    return user


def delete_user(user_id: str) -> bool:
    """Delete a user."""
    if user_id not in _store["users"]:
        return False
    
    # Remove from all projects
    for project_id, member_ids in _store["project_members"].items():
        member_ids.discard(user_id)
    
    # Remove from task assignments
    for task in _store["tasks"].values():
        if user_id in task.get("assignee_ids", []):
            task["assignee_ids"].remove(user_id)
    
    del _store["users"][user_id]
    return True


def get_user_with_computed_fields(user_id: str) -> Optional[dict]:
    """Get user with task count and project IDs."""
    user = get_user(user_id)
    if not user:
        return None
    
    # Count tasks assigned to user
    task_count = sum(
        1 for task in _store["tasks"].values()
        if user_id in task.get("assignee_ids", [])
    )
    
    # Get project IDs
    project_ids = [
        pid for pid, members in _store["project_members"].items()
        if user_id in members
    ]
    
    return {
        **user,
        "task_count": task_count,
        "project_ids": project_ids,
    }


def list_users_with_computed_fields(search: Optional[str] = None) -> list[dict]:
    """List all users with computed fields."""
    users = list_users(search)
    result = []
    for user in users:
        computed = get_user_with_computed_fields(user["id"])
        if computed:
            result.append(computed)
    return result


# ============== Project CRUD ==============

def create_project(
    name: str,
    description: Optional[str] = None,
    status: ProjectStatus = ProjectStatus.PLANNING,
    due_date: Optional[date] = None,
    member_ids: Optional[list[str]] = None,
    created_at: Optional[date] = None,
) -> dict:
    """Create a new project."""
    project_id = _generate_id()
    project = {
        "id": project_id,
        "name": name,
        "description": description,
        "status": status.value if isinstance(status, ProjectStatus) else status,
        "due_date": due_date,
        "created_at": created_at or date.today(),
    }
    _store["projects"][project_id] = project
    _store["project_members"][project_id] = set(member_ids or [])
    return project


def get_project(project_id: str) -> Optional[dict]:
    """Get a project by ID."""
    return _store["projects"].get(project_id)


def list_projects(search: Optional[str] = None) -> list[dict]:
    """List all projects with optional search filter."""
    projects = list(_store["projects"].values())
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]
    
    # Sort by due_date asc (nulls last), then name
    projects.sort(key=lambda p: (p["due_date"] is None, p["due_date"] or date.max, p["name"]))
    return projects


def update_project(project_id: str, updates: dict) -> Optional[dict]:
    """Update a project."""
    project = _store["projects"].get(project_id)
    if not project:
        return None
    
    for key, value in updates.items():
        if key == "member_ids" and value is not None:
            _store["project_members"][project_id] = set(value)
        elif value is not None and key in project:
            if hasattr(value, "value"):
                project[key] = value.value
            else:
                project[key] = value
    
    return project


def delete_project(project_id: str) -> bool:
    """Delete a project and its tasks."""
    if project_id not in _store["projects"]:
        return False
    
    # Delete all tasks for this project
    task_ids_to_delete = [
        tid for tid, task in _store["tasks"].items()
        if task["project_id"] == project_id
    ]
    for tid in task_ids_to_delete:
        del _store["tasks"][tid]
    
    # Delete project members
    if project_id in _store["project_members"]:
        del _store["project_members"][project_id]
    
    del _store["projects"][project_id]
    return True


def get_project_members(project_id: str) -> list[ProjectMember]:
    """Get members of a project."""
    member_ids = _store["project_members"].get(project_id, set())
    members = []
    for uid in member_ids:
        user = _store["users"].get(uid)
        if user:
            members.append(ProjectMember(
                id=user["id"],
                full_name=user["full_name"],
                initials=_get_initials(user["full_name"]),
                avatar_color=user["avatar_color"],
            ))
    return members


def get_task_summary(project_id: str) -> TaskSummary:
    """Get task summary for a project."""
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    
    completed = sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED.value)
    in_progress = sum(1 for t in tasks if t["status"] == TaskStatus.IN_PROGRESS.value)
    overdue = sum(1 for t in tasks if t["status"] == TaskStatus.OVERDUE.value)
    total = len(tasks)
    
    return TaskSummary(
        completed=completed,
        in_progress=in_progress,
        overdue=overdue,
        total=total,
    )


def get_project_with_computed_fields(project_id: str) -> Optional[dict]:
    """Get project with members and task summary."""
    project = get_project(project_id)
    if not project:
        return None
    
    members = get_project_members(project_id)
    task_summary = get_task_summary(project_id)
    
    progress = 0
    if task_summary.total > 0:
        progress = int((task_summary.completed / task_summary.total) * 100)
    
    return {
        **project,
        "members": [m.model_dump() for m in members],
        "task_summary": task_summary.model_dump(),
        "progress": progress,
    }


def list_projects_with_computed_fields(search: Optional[str] = None) -> list[dict]:
    """List all projects with computed fields."""
    projects = list_projects(search)
    result = []
    for project in projects:
        computed = get_project_with_computed_fields(project["id"])
        if computed:
            result.append(computed)
    return result


def add_project_member(project_id: str, user_id: str) -> bool:
    """Add a member to a project."""
    if project_id not in _store["projects"]:
        return False
    if user_id not in _store["users"]:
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


# ============== Task CRUD ==============

def create_task(
    title: str,
    project_id: str,
    description: Optional[str] = None,
    status: TaskStatus = TaskStatus.TODO,
    due_date: Optional[date] = None,
    assignee_ids: Optional[list[str]] = None,
    created_at: Optional[date] = None,
) -> Optional[dict]:
    """Create a new task."""
    if project_id not in _store["projects"]:
        return None
    
    task_id = _generate_id()
    task = {
        "id": task_id,
        "title": title,
        "project_id": project_id,
        "description": description,
        "status": status.value if isinstance(status, TaskStatus) else status,
        "due_date": due_date,
        "assignee_ids": list(assignee_ids or []),
        "created_at": created_at or date.today(),
    }
    _store["tasks"][task_id] = task
    return task


def get_task(task_id: str) -> Optional[dict]:
    """Get a task by ID."""
    return _store["tasks"].get(task_id)


def list_tasks(project_id: Optional[str] = None) -> list[dict]:
    """List tasks, optionally filtered by project."""
    tasks = list(_store["tasks"].values())
    
    if project_id:
        tasks = [t for t in tasks if t["project_id"] == project_id]
    
    tasks.sort(key=lambda t: (t["due_date"] is None, t["due_date"] or date.max, t["title"]))
    return tasks


def update_task(task_id: str, updates: dict) -> Optional[dict]:
    """Update a task."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    
    for key, value in updates.items():
        if value is not None:
            if key == "assignee_ids":
                task[key] = list(value)
            elif hasattr(value, "value"):
                task[key] = value.value
            elif key in task:
                task[key] = value
    
    return task


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


# ============== Statistics ==============

def get_project_stats() -> dict:
    """Get project statistics."""
    projects = list(_store["projects"].values())
    tasks = list(_store["tasks"].values())
    
    return {
        "total": len(projects),
        "on_track": sum(1 for p in projects if p["status"] == ProjectStatus.ON_TRACK.value),
        "at_risk": sum(1 for p in projects if p["status"] == ProjectStatus.AT_RISK.value),
        "overdue": sum(1 for p in projects if p["status"] == ProjectStatus.OVERDUE.value),
        "planning": sum(1 for p in projects if p["status"] == ProjectStatus.PLANNING.value),
        "total_tasks": len(tasks),
    }


def get_user_stats() -> dict:
    """Get user statistics."""
    users = list(_store["users"].values())
    tasks = list(_store["tasks"].values())
    
    # Count total assigned tasks (unique)
    total_assigned = sum(len(t.get("assignee_ids", [])) for t in tasks)
    
    return {
        "total": len(users),
        "admins": sum(1 for u in users if u["role"] == UserRole.ADMIN.value),
        "members": sum(1 for u in users if u["role"] == UserRole.MEMBER.value),
        "active": sum(1 for u in users if u["status"] == UserStatus.ACTIVE.value),
        "pending": sum(1 for u in users if u["status"] == UserStatus.PENDING.value),
        "total_tasks": total_assigned,
    }


# ============== Seed Data ==============

def _seed() -> None:
    """Seed initial data for development."""
    if _store["users"]:
        return  # Already seeded
    
    # Create users matching Figma design
    users_data = [
        ("You", "you@acme.com", UserRole.ADMIN, "#818CF8", date(2026, 7, 1)),
        ("Sarah Lin", "sarah@acme.com", UserRole.ADMIN, "#818CF8", date(2026, 7, 1)),
        ("James M.", "james@acme.com", UserRole.MEMBER, "#F472B6", date(2026, 7, 3)),
        ("Kira P.", "kira@acme.com", UserRole.MEMBER, "#34D399", date(2026, 7, 5)),
        ("Tom R.", "tom@acme.com", UserRole.MEMBER, "#60A5FA", date(2026, 7, 8)),
        ("Nina B.", "nina@acme.com", UserRole.MEMBER, "#A78BFA", date(2026, 7, 10)),
        ("Raj K.", "raj@acme.com", UserRole.MEMBER, "#F97316", date(2026, 7, 12)),
        ("Amy L.", "amy@acme.com", UserRole.MEMBER, "#10B981", date(2026, 7, 14)),
        ("Dan M.", "dan@acme.com", UserRole.MEMBER, "#EF4444", date(2026, 7, 16)),
    ]
    
    user_ids = {}
    for name, email, role, color, joined in users_data:
        user = create_user(name, email, role, UserStatus.ACTIVE, color, joined)
        user_ids[name] = user["id"]
    
    # Create pending user
    pending_user = create_user(
        "Pending invite", "alex@acme.com", UserRole.MEMBER, 
        UserStatus.PENDING, "#F3F4F6", date(2026, 7, 15)
    )
    user_ids["Pending invite"] = pending_user["id"]
    
    # Create projects matching Figma design
    projects_data = [
        ("Website Redesign Q3", "Redesign the company website with updated branding and improved user experience.", 
         ProjectStatus.ON_TRACK, date(2026, 9, 30), ["Sarah Lin", "James M.", "Kira P."], "#6366F1"),
        ("Mobile App v2", "Version 2 of the mobile application with new features.", 
         ProjectStatus.AT_RISK, date(2026, 8, 15), ["Kira P.", "Sarah Lin"], "#F472B6"),
        ("Q3 Marketing Campaign", "Marketing campaign for Q3 2026.", 
         ProjectStatus.ON_TRACK, date(2026, 7, 31), ["James M.", "You", "Nina B."], "#34D399"),
        ("Brand Refresh", "Complete brand refresh including new logo and visual identity.", 
         ProjectStatus.PLANNING, date(2026, 10, 15), ["You", "Kira P.", "Amy L."], "#FBBF24"),
        ("API Integration v3", "Third version of API integration layer.", 
         ProjectStatus.ON_TRACK, date(2026, 11, 1), ["Sarah Lin", "Tom R."], "#60A5FA"),
        ("Customer Portal Redesign", "Redesign of the customer-facing portal.", 
         ProjectStatus.AT_RISK, date(2026, 8, 30), ["James M.", "Nina B.", "Kira P."], "#A78BFA"),
        ("Data Analytics Dashboard", "New analytics dashboard for internal use.", 
         ProjectStatus.PLANNING, date(2026, 12, 1), ["Raj K.", "Sarah Lin"], "#F97316"),
        ("Onboarding Revamp", "Revamp of the user onboarding flow.", 
         ProjectStatus.ON_TRACK, date(2026, 9, 15), ["Amy L.", "James M."], "#10B981"),
        ("Security Audit 2026", "Annual security audit and compliance review.", 
         ProjectStatus.OVERDUE, date(2026, 7, 10), ["You", "Dan M.", "Raj K."], "#EF4444"),
        ("Internal Tools Platform", "Platform for internal development tools.", 
         ProjectStatus.ON_TRACK, date(2026, 10, 30), ["Tom R.", "Kira P.", "Sarah Lin"], "#8B5CF6"),
    ]
    
    project_ids = {}
    for name, desc, status, due, members, color in projects_data:
        member_ids = [user_ids[m] for m in members if m in user_ids]
        project = create_project(name, desc, status, due, member_ids, date.today())
        project_ids[name] = project["id"]
    
    # Create tasks for each project to match the task counts in Figma
    tasks_config = [
        ("Website Redesign Q3", 29, 18),  # total, completed
        ("Mobile App v2", 20, 7),
        ("Q3 Marketing Campaign", 30, 24),
        ("Brand Refresh", 25, 3),
        ("API Integration v3", 34, 9),
        ("Customer Portal Redesign", 22, 11),
        ("Data Analytics Dashboard", 18, 2),
        ("Onboarding Revamp", 20, 14),
        ("Security Audit 2026", 15, 6),
        ("Internal Tools Platform", 40, 20),
    ]
    
    for project_name, total, completed in tasks_config:
        project_id = project_ids.get(project_name)
        if not project_id:
            continue
        
        member_ids = list(_store["project_members"].get(project_id, set()))
        
        # Create tasks with different statuses
        remaining = total - completed
        in_progress = min(remaining // 2, 10)
        overdue = min(remaining - in_progress, 5) if project_name == "Security Audit 2026" else min(remaining - in_progress, 4)
        todo = remaining - in_progress - overdue
        
        for i in range(completed):
            assignee = [member_ids[i % len(member_ids)]] if member_ids else []
            create_task(
                f"{project_name} Task {i+1}",
                project_id,
                status=TaskStatus.COMPLETED,
                assignee_ids=assignee,
            )
        
        for i in range(in_progress):
            assignee = [member_ids[(completed + i) % len(member_ids)]] if member_ids else []
            create_task(
                f"{project_name} In Progress {i+1}",
                project_id,
                status=TaskStatus.IN_PROGRESS,
                assignee_ids=assignee,
            )
        
        for i in range(overdue):
            assignee = [member_ids[(completed + in_progress + i) % len(member_ids)]] if member_ids else []
            create_task(
                f"{project_name} Overdue {i+1}",
                project_id,
                status=TaskStatus.OVERDUE,
                due_date=date.today() - timedelta(days=i+1),
                assignee_ids=assignee,
            )
        
        for i in range(todo):
            assignee = [member_ids[(completed + in_progress + overdue + i) % len(member_ids)]] if member_ids else []
            create_task(
                f"{project_name} Todo {i+1}",
                project_id,
                status=TaskStatus.TODO,
                assignee_ids=assignee,
            )


# Run seed on module import
_seed()
