"""Core service with in-memory storage and CRUD operations."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    MemberSummary,
    Project,
    ProjectCreate,
    ProjectStatus,
    ProjectsSummary,
    ProjectSummary,
    ProjectUpdate,
    Task,
    TaskCreate,
    TaskStats,
    TaskStatus,
    TaskUpdate,
    User,
    UserCreate,
    UserListItem,
    UserRole,
    UsersSummary,
    UserStatus,
    UserUpdate,
)

# In-memory storage
_store: dict = {
    "projects": {},
    "users": {},
    "tasks": {},
    "project_members": {},  # project_id -> set of user_ids
}


def _generate_id() -> str:
    """Generate a unique ID."""
    return str(uuid.uuid4())


def _now() -> datetime:
    """Get current datetime."""
    return datetime.utcnow()


def _get_initials(full_name: str) -> str:
    """Generate initials from full name."""
    parts = full_name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif parts:
        return parts[0][:2].upper()
    return "??"


# Project colors for display
PROJECT_COLORS = [
    "#6366F1", "#F472B6", "#34D399", "#FBBF24", "#60A5FA",
    "#A78BFA", "#F97316", "#10B981", "#EF4444", "#8B5CF6"
]


def _get_project_color(project_id: str) -> str:
    """Get a consistent color for a project based on its ID."""
    idx = hash(project_id) % len(PROJECT_COLORS)
    return PROJECT_COLORS[idx]


def _calculate_task_stats(project_id: str) -> TaskStats:
    """Calculate task statistics for a project."""
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    today = date.today()
    
    completed = sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED.value)
    in_progress = sum(1 for t in tasks if t["status"] == TaskStatus.IN_PROGRESS.value)
    overdue = sum(
        1 for t in tasks 
        if t["status"] not in [TaskStatus.COMPLETED.value] 
        and t.get("due_date") and t["due_date"] < today
    )
    
    return TaskStats(
        total=len(tasks),
        completed=completed,
        in_progress=in_progress,
        overdue=overdue
    )


def _get_project_members(project_id: str) -> list[MemberSummary]:
    """Get members for a project."""
    member_ids = _store["project_members"].get(project_id, set())
    members = []
    for uid in member_ids:
        user = _store["users"].get(uid)
        if user:
            members.append(MemberSummary(
                id=uid,
                name=user["full_name"],
                initials=_get_initials(user["full_name"]),
                avatar_color=user["avatar_color"]
            ))
    return members


def _build_project(project_id: str, data: dict) -> Project:
    """Build a Project response object from stored data."""
    task_stats = _calculate_task_stats(project_id)
    progress = int((task_stats.completed / task_stats.total * 100) if task_stats.total > 0 else 0)
    
    return Project(
        id=project_id,
        name=data["name"],
        description=data.get("description"),
        status=data["status"],
        due_date=data["due_date"],
        members=_get_project_members(project_id),
        task_stats=task_stats,
        progress=progress,
        created_at=data["created_at"],
        updated_at=data["updated_at"]
    )


def _get_user_projects(user_id: str) -> list[ProjectSummary]:
    """Get projects assigned to a user."""
    projects = []
    for project_id, member_ids in _store["project_members"].items():
        if user_id in member_ids:
            project = _store["projects"].get(project_id)
            if project:
                task_count = sum(1 for t in _store["tasks"].values() if t["project_id"] == project_id)
                projects.append(ProjectSummary(
                    id=project_id,
                    name=project["name"],
                    status=project["status"],
                    due_date=project["due_date"],
                    task_count=task_count,
                    color=_get_project_color(project_id)
                ))
    return projects


def _get_user_task_count(user_id: str) -> int:
    """Count tasks assigned to a user."""
    return sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == user_id)


def _build_user_list_item(user_id: str, data: dict) -> UserListItem:
    """Build a UserListItem response object from stored data."""
    return UserListItem(
        id=user_id,
        full_name=data["full_name"],
        email=data["email"],
        initials=_get_initials(data["full_name"]),
        avatar_color=data["avatar_color"],
        role=data["role"],
        status=data["status"],
        assigned_projects=_get_user_projects(user_id),
        task_count=_get_user_task_count(user_id),
        joined_at=data.get("joined_at")
    )


def _build_user(user_id: str, data: dict) -> User:
    """Build a User response object from stored data."""
    return User(
        id=user_id,
        full_name=data["full_name"],
        email=data["email"],
        role=data["role"],
        status=data["status"],
        avatar_color=data["avatar_color"],
        assigned_projects=_get_user_projects(user_id),
        task_count=_get_user_task_count(user_id),
        joined_at=data.get("joined_at"),
        created_at=data["created_at"],
        updated_at=data["updated_at"]
    )


# CRUD Operations for Projects

def get_projects(search: Optional[str] = None) -> tuple[list[Project], ProjectsSummary]:
    """Get all projects with optional search filter."""
    projects = []
    for pid, pdata in _store["projects"].items():
        if search and search.lower() not in pdata["name"].lower():
            continue
        projects.append(_build_project(pid, pdata))
    
    # Sort by name
    projects.sort(key=lambda p: p.name.lower())
    
    # Calculate summary
    all_projects = [_build_project(pid, pdata) for pid, pdata in _store["projects"].items()]
    summary = ProjectsSummary(
        total_projects=len(all_projects),
        on_track=sum(1 for p in all_projects if p.status == ProjectStatus.ON_TRACK),
        at_risk=sum(1 for p in all_projects if p.status == ProjectStatus.AT_RISK),
        overdue=sum(1 for p in all_projects if p.status == ProjectStatus.OVERDUE),
        planning=sum(1 for p in all_projects if p.status == ProjectStatus.PLANNING),
        total_tasks=sum(p.task_stats.total for p in all_projects)
    )
    
    return projects, summary


def get_project(project_id: str) -> Optional[Project]:
    """Get a single project by ID."""
    data = _store["projects"].get(project_id)
    if not data:
        return None
    return _build_project(project_id, data)


def create_project(payload: ProjectCreate) -> Project:
    """Create a new project."""
    project_id = _generate_id()
    now = _now()
    
    data = {
        "name": payload.name,
        "description": payload.description,
        "status": payload.status.value,
        "due_date": payload.due_date,
        "created_at": now,
        "updated_at": now
    }
    
    _store["projects"][project_id] = data
    _store["project_members"][project_id] = set(payload.member_ids)
    
    return _build_project(project_id, data)


def update_project(project_id: str, payload: ProjectUpdate) -> Optional[Project]:
    """Update a project."""
    data = _store["projects"].get(project_id)
    if not data:
        return None
    
    if payload.name is not None:
        data["name"] = payload.name
    if payload.description is not None:
        data["description"] = payload.description
    if payload.status is not None:
        data["status"] = payload.status.value
    if payload.due_date is not None:
        data["due_date"] = payload.due_date
    if payload.member_ids is not None:
        _store["project_members"][project_id] = set(payload.member_ids)
    
    data["updated_at"] = _now()
    
    return _build_project(project_id, data)


def delete_project(project_id: str) -> bool:
    """Delete a project and its tasks."""
    if project_id not in _store["projects"]:
        return False
    
    del _store["projects"][project_id]
    _store["project_members"].pop(project_id, None)
    
    # Delete associated tasks
    task_ids_to_delete = [
        tid for tid, t in _store["tasks"].items() 
        if t["project_id"] == project_id
    ]
    for tid in task_ids_to_delete:
        del _store["tasks"][tid]
    
    return True


# CRUD Operations for Users

def get_users(search: Optional[str] = None) -> tuple[list[UserListItem], UsersSummary]:
    """Get all users with optional search filter."""
    users = []
    for uid, udata in _store["users"].items():
        if search:
            search_lower = search.lower()
            if search_lower not in udata["full_name"].lower() and search_lower not in udata["email"].lower():
                continue
        users.append(_build_user_list_item(uid, udata))
    
    # Sort: active users first, then by name
    users.sort(key=lambda u: (u.status != UserStatus.ACTIVE, u.full_name.lower()))
    
    # Calculate summary
    all_users = [_build_user_list_item(uid, udata) for uid, udata in _store["users"].items()]
    total_tasks = sum(u.task_count for u in all_users)
    
    summary = UsersSummary(
        total_users=len(all_users),
        admins=sum(1 for u in all_users if u.role == UserRole.ADMIN),
        members=sum(1 for u in all_users if u.role == UserRole.MEMBER),
        active=sum(1 for u in all_users if u.status == UserStatus.ACTIVE),
        pending=sum(1 for u in all_users if u.status == UserStatus.PENDING),
        total_tasks=total_tasks
    )
    
    return users, summary


def get_user(user_id: str) -> Optional[User]:
    """Get a single user by ID."""
    data = _store["users"].get(user_id)
    if not data:
        return None
    return _build_user(user_id, data)


def get_user_by_email(email: str) -> Optional[User]:
    """Get a user by email."""
    for uid, udata in _store["users"].items():
        if udata["email"].lower() == email.lower():
            return _build_user(uid, udata)
    return None


def create_user(payload: UserCreate) -> User:
    """Create a new user."""
    user_id = _generate_id()
    now = _now()
    
    data = {
        "full_name": payload.full_name,
        "email": payload.email.lower(),
        "role": payload.role.value,
        "status": payload.status.value,
        "avatar_color": payload.avatar_color,
        "joined_at": now if payload.status == UserStatus.ACTIVE else None,
        "created_at": now,
        "updated_at": now
    }
    
    _store["users"][user_id] = data
    
    # Add user to projects
    for project_id in payload.project_ids:
        if project_id in _store["project_members"]:
            _store["project_members"][project_id].add(user_id)
    
    return _build_user(user_id, data)


def update_user(user_id: str, payload: UserUpdate) -> Optional[User]:
    """Update a user."""
    data = _store["users"].get(user_id)
    if not data:
        return None
    
    if payload.full_name is not None:
        data["full_name"] = payload.full_name
    if payload.email is not None:
        data["email"] = payload.email.lower()
    if payload.role is not None:
        data["role"] = payload.role.value
    if payload.status is not None:
        old_status = data["status"]
        data["status"] = payload.status.value
        # Set joined_at when becoming active
        if old_status == UserStatus.PENDING.value and payload.status == UserStatus.ACTIVE:
            data["joined_at"] = _now()
    if payload.avatar_color is not None:
        data["avatar_color"] = payload.avatar_color
    
    if payload.project_ids is not None:
        # Remove from all projects first
        for project_id in _store["project_members"]:
            _store["project_members"][project_id].discard(user_id)
        # Add to specified projects
        for project_id in payload.project_ids:
            if project_id in _store["project_members"]:
                _store["project_members"][project_id].add(user_id)
    
    data["updated_at"] = _now()
    
    return _build_user(user_id, data)


def delete_user(user_id: str) -> bool:
    """Delete a user."""
    if user_id not in _store["users"]:
        return False
    
    del _store["users"][user_id]
    
    # Remove from all projects
    for project_id in _store["project_members"]:
        _store["project_members"][project_id].discard(user_id)
    
    # Unassign tasks
    for task in _store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
    
    return True


def resend_invite(user_id: str) -> bool:
    """Resend invitation to a pending user."""
    data = _store["users"].get(user_id)
    if not data or data["status"] != UserStatus.PENDING.value:
        return False
    # In a real app, this would send an email
    data["updated_at"] = _now()
    return True


def revoke_invite(user_id: str) -> bool:
    """Revoke invitation for a pending user."""
    data = _store["users"].get(user_id)
    if not data or data["status"] != UserStatus.PENDING.value:
        return False
    return delete_user(user_id)


# CRUD Operations for Tasks

def get_project_tasks(project_id: str) -> list[Task]:
    """Get all tasks for a project."""
    tasks = []
    for tid, tdata in _store["tasks"].items():
        if tdata["project_id"] == project_id:
            tasks.append(Task(
                id=tid,
                project_id=tdata["project_id"],
                title=tdata["title"],
                description=tdata.get("description"),
                status=tdata["status"],
                assignee_id=tdata.get("assignee_id"),
                due_date=tdata.get("due_date"),
                created_at=tdata["created_at"],
                updated_at=tdata["updated_at"]
            ))
    return tasks


def create_task(payload: TaskCreate) -> Optional[Task]:
    """Create a new task."""
    if payload.project_id not in _store["projects"]:
        return None
    
    task_id = _generate_id()
    now = _now()
    
    data = {
        "project_id": payload.project_id,
        "title": payload.title,
        "description": payload.description,
        "status": payload.status.value,
        "assignee_id": payload.assignee_id,
        "due_date": payload.due_date,
        "created_at": now,
        "updated_at": now
    }
    
    _store["tasks"][task_id] = data
    
    return Task(
        id=task_id,
        **{k: v for k, v in data.items() if k != "created_at" and k != "updated_at"},
        created_at=now,
        updated_at=now
    )


def update_task(task_id: str, payload: TaskUpdate) -> Optional[Task]:
    """Update a task."""
    data = _store["tasks"].get(task_id)
    if not data:
        return None
    
    if payload.title is not None:
        data["title"] = payload.title
    if payload.description is not None:
        data["description"] = payload.description
    if payload.status is not None:
        data["status"] = payload.status.value
    if payload.assignee_id is not None:
        data["assignee_id"] = payload.assignee_id
    if payload.due_date is not None:
        data["due_date"] = payload.due_date
    
    data["updated_at"] = _now()
    
    return Task(
        id=task_id,
        project_id=data["project_id"],
        title=data["title"],
        description=data.get("description"),
        status=data["status"],
        assignee_id=data.get("assignee_id"),
        due_date=data.get("due_date"),
        created_at=data["created_at"],
        updated_at=data["updated_at"]
    )


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


# Seed data
def _seed():
    """Seed the database with initial data."""
    if _store["users"]:
        return  # Already seeded
    
    now = _now()
    base_date = date.today()
    
    # Create users
    users_data = [
        {"id": "user_1", "full_name": "You", "email": "you@acme.com", "role": UserRole.ADMIN.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#6366F1", "joined_at": now - timedelta(days=14)},
        {"id": "user_2", "full_name": "Sarah Lin", "email": "sarah@acme.com", "role": UserRole.ADMIN.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#818CF8", "joined_at": now - timedelta(days=14)},
        {"id": "user_3", "full_name": "James M.", "email": "james@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#F472B6", "joined_at": now - timedelta(days=12)},
        {"id": "user_4", "full_name": "Kira P.", "email": "kira@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#34D399", "joined_at": now - timedelta(days=10)},
        {"id": "user_5", "full_name": "Tom R.", "email": "tom@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#60A5FA", "joined_at": now - timedelta(days=7)},
        {"id": "user_6", "full_name": "Nina B.", "email": "nina@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#A78BFA", "joined_at": now - timedelta(days=5)},
        {"id": "user_7", "full_name": "Raj K.", "email": "raj@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#F97316", "joined_at": now - timedelta(days=3)},
        {"id": "user_8", "full_name": "Amy L.", "email": "amy@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#10B981", "joined_at": now - timedelta(days=1)},
        {"id": "user_9", "full_name": "Dan M.", "email": "dan@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.ACTIVE.value, "avatar_color": "#EF4444", "joined_at": now},
        {"id": "user_10", "full_name": "Pending invite", "email": "alex@acme.com", "role": UserRole.MEMBER.value, "status": UserStatus.PENDING.value, "avatar_color": "#9CA3AF", "joined_at": None},
    ]
    
    for u in users_data:
        _store["users"][u["id"]] = {
            "full_name": u["full_name"],
            "email": u["email"],
            "role": u["role"],
            "status": u["status"],
            "avatar_color": u["avatar_color"],
            "joined_at": u["joined_at"],
            "created_at": now,
            "updated_at": now
        }
    
    # Create projects with members and tasks
    projects_data = [
        {"id": "proj_1", "name": "Website Redesign Q3", "description": "Redesign the company website with updated branding and improved user experience.", "status": ProjectStatus.ON_TRACK.value, "due_date": base_date + timedelta(days=75), "members": ["user_2", "user_3"], "tasks": {"completed": 18, "in_progress": 7, "todo": 4}},
        {"id": "proj_2", "name": "Mobile App v2", "description": "Build version 2 of the mobile application.", "status": ProjectStatus.AT_RISK.value, "due_date": base_date + timedelta(days=30), "members": ["user_4", "user_2"], "tasks": {"completed": 7, "in_progress": 8, "todo": 5}},
        {"id": "proj_3", "name": "Q3 Marketing Campaign", "description": "Marketing campaign for Q3.", "status": ProjectStatus.ON_TRACK.value, "due_date": base_date + timedelta(days=15), "members": ["user_3", "user_1"], "tasks": {"completed": 24, "in_progress": 4, "todo": 2}},
        {"id": "proj_4", "name": "Brand Refresh", "description": "Update brand guidelines and assets.", "status": ProjectStatus.PLANNING.value, "due_date": base_date + timedelta(days=90), "members": ["user_1", "user_4"], "tasks": {"completed": 3, "in_progress": 2, "todo": 20}},
        {"id": "proj_5", "name": "API Integration v3", "description": "Third version of API integrations.", "status": ProjectStatus.ON_TRACK.value, "due_date": base_date + timedelta(days=105), "members": ["user_2", "user_5"], "tasks": {"completed": 9, "in_progress": 15, "todo": 10}},
        {"id": "proj_6", "name": "Customer Portal Redesign", "description": "Redesign the customer-facing portal.", "status": ProjectStatus.AT_RISK.value, "due_date": base_date + timedelta(days=45), "members": ["user_3", "user_6", "user_4"], "tasks": {"completed": 11, "in_progress": 6, "todo": 5}},
        {"id": "proj_7", "name": "Data Analytics Dashboard", "description": "Build a data analytics dashboard.", "status": ProjectStatus.PLANNING.value, "due_date": base_date + timedelta(days=135), "members": ["user_7", "user_2"], "tasks": {"completed": 2, "in_progress": 4, "todo": 12}},
        {"id": "proj_8", "name": "Onboarding Revamp", "description": "Revamp the user onboarding flow.", "status": ProjectStatus.ON_TRACK.value, "due_date": base_date + timedelta(days=60), "members": ["user_8", "user_3"], "tasks": {"completed": 14, "in_progress": 4, "todo": 2}},
        {"id": "proj_9", "name": "Security Audit 2026", "description": "Annual security audit.", "status": ProjectStatus.OVERDUE.value, "due_date": base_date - timedelta(days=5), "members": ["user_1", "user_9"], "tasks": {"completed": 6, "in_progress": 5, "todo": 4}},
        {"id": "proj_10", "name": "Internal Tools Platform", "description": "Platform for internal tools.", "status": ProjectStatus.ON_TRACK.value, "due_date": base_date + timedelta(days=100), "members": ["user_4", "user_2"], "tasks": {"completed": 20, "in_progress": 12, "todo": 8}},
    ]
    
    for p in projects_data:
        _store["projects"][p["id"]] = {
            "name": p["name"],
            "description": p["description"],
            "status": p["status"],
            "due_date": p["due_date"],
            "created_at": now,
            "updated_at": now
        }
        _store["project_members"][p["id"]] = set(p["members"])
        
        # Create tasks for the project
        task_statuses = (
            [TaskStatus.COMPLETED.value] * p["tasks"]["completed"] +
            [TaskStatus.IN_PROGRESS.value] * p["tasks"]["in_progress"] +
            [TaskStatus.TODO.value] * p["tasks"]["todo"]
        )
        
        for i, status in enumerate(task_statuses):
            task_id = f"{p['id']}_task_{i+1}"
            assignee = p["members"][i % len(p["members"])] if p["members"] else None
            _store["tasks"][task_id] = {
                "project_id": p["id"],
                "title": f"Task {i+1} for {p['name']}",
                "description": f"Description for task {i+1}",
                "status": status,
                "assignee_id": assignee,
                "due_date": p["due_date"] - timedelta(days=i % 30),
                "created_at": now,
                "updated_at": now
            }


# Run seed on module load
_seed()
