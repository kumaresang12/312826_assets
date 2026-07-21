import uuid
from datetime import datetime, date, timedelta
from typing import Optional

from src.schemas import (
    User, UserCreate, UserUpdate, UserRole, UserStatus, UserSummary, UserWithProjects, UserStats,
    Project, ProjectCreate, ProjectUpdate, ProjectStatus, ProjectSummary, ProjectWithDetails, ProjectStats,
    Task, TaskCreate, TaskUpdate, TaskStatus,
    ProjectMember
)


# In-memory store
_store: dict = {
    "users": {},
    "projects": {},
    "tasks": {},
    "project_members": {}
}


def get_initials(full_name: str) -> str:
    """Get initials from a full name."""
    parts = full_name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif parts:
        return parts[0][:2].upper()
    return "??"


# --- User CRUD ---

def get_users(search: Optional[str] = None) -> list[UserWithProjects]:
    """Get all users with optional search filter."""
    users = []
    for user_data in _store["users"].values():
        user = UserWithProjects(**user_data, assigned_projects=[], task_count=0)
        
        # Get assigned projects
        project_ids = set()
        for pm in _store["project_members"].values():
            if pm["user_id"] == user.id:
                project_ids.add(pm["project_id"])
        
        for pid in project_ids:
            if pid in _store["projects"]:
                proj = _store["projects"][pid]
                task_count = sum(1 for t in _store["tasks"].values() if t["project_id"] == pid)
                completed = sum(1 for t in _store["tasks"].values() if t["project_id"] == pid and t["status"] == TaskStatus.COMPLETED)
                user.assigned_projects.append(ProjectSummary(
                    id=proj["id"],
                    name=proj["name"],
                    status=proj["status"],
                    due_date=proj.get("due_date"),
                    task_count=task_count,
                    completed_task_count=completed
                ))
        
        # Get task count for this user
        user.task_count = sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == user.id)
        
        # Apply search filter
        if search:
            search_lower = search.lower()
            if search_lower not in user.full_name.lower() and search_lower not in user.email.lower():
                continue
        
        users.append(user)
    
    return sorted(users, key=lambda u: u.joined_at)


def get_user(user_id: str) -> Optional[UserWithProjects]:
    """Get a single user by ID."""
    if user_id not in _store["users"]:
        return None
    
    user_data = _store["users"][user_id]
    user = UserWithProjects(**user_data, assigned_projects=[], task_count=0)
    
    # Get assigned projects
    project_ids = set()
    for pm in _store["project_members"].values():
        if pm["user_id"] == user.id:
            project_ids.add(pm["project_id"])
    
    for pid in project_ids:
        if pid in _store["projects"]:
            proj = _store["projects"][pid]
            task_count = sum(1 for t in _store["tasks"].values() if t["project_id"] == pid)
            completed = sum(1 for t in _store["tasks"].values() if t["project_id"] == pid and t["status"] == TaskStatus.COMPLETED)
            user.assigned_projects.append(ProjectSummary(
                id=proj["id"],
                name=proj["name"],
                status=proj["status"],
                due_date=proj.get("due_date"),
                task_count=task_count,
                completed_task_count=completed
            ))
    
    user.task_count = sum(1 for t in _store["tasks"].values() if t.get("assignee_id") == user.id)
    
    return user


def create_user(data: UserCreate) -> User:
    """Create a new user."""
    now = datetime.utcnow()
    user_id = str(uuid.uuid4())
    
    user_data = {
        "id": user_id,
        "full_name": data.full_name,
        "email": data.email,
        "role": data.role,
        "status": data.status,
        "avatar_color": data.avatar_color,
        "joined_at": now,
        "created_at": now,
        "updated_at": now
    }
    
    _store["users"][user_id] = user_data
    return User(**user_data)


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    """Update an existing user."""
    if user_id not in _store["users"]:
        return None
    
    user_data = _store["users"][user_id]
    update_dict = data.model_dump(exclude_unset=True)
    
    for key, value in update_dict.items():
        user_data[key] = value
    
    user_data["updated_at"] = datetime.utcnow()
    _store["users"][user_id] = user_data
    
    return User(**user_data)


def delete_user(user_id: str) -> bool:
    """Delete a user."""
    if user_id not in _store["users"]:
        return False
    
    # Remove from project members
    to_remove = [pm_id for pm_id, pm in _store["project_members"].items() if pm["user_id"] == user_id]
    for pm_id in to_remove:
        del _store["project_members"][pm_id]
    
    # Unassign from tasks
    for task in _store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
    
    del _store["users"][user_id]
    return True


def get_user_stats() -> UserStats:
    """Get user statistics."""
    users = list(_store["users"].values())
    return UserStats(
        total_users=len(users),
        admins=sum(1 for u in users if u["role"] == UserRole.ADMIN),
        members=sum(1 for u in users if u["role"] == UserRole.MEMBER),
        active=sum(1 for u in users if u["status"] == UserStatus.ACTIVE),
        pending=sum(1 for u in users if u["status"] == UserStatus.PENDING),
        total_tasks=len(_store["tasks"])
    )


def resend_invite(user_id: str) -> bool:
    """Resend invitation to a pending user."""
    if user_id not in _store["users"]:
        return False
    user = _store["users"][user_id]
    if user["status"] != UserStatus.PENDING:
        return False
    # In a real app, this would send an email
    return True


def revoke_invite(user_id: str) -> bool:
    """Revoke invitation for a pending user."""
    if user_id not in _store["users"]:
        return False
    user = _store["users"][user_id]
    if user["status"] != UserStatus.PENDING:
        return False
    return delete_user(user_id)


# --- Project CRUD ---

def get_projects(search: Optional[str] = None) -> list[ProjectWithDetails]:
    """Get all projects with optional search filter."""
    projects = []
    
    for proj_data in _store["projects"].values():
        # Get members
        members = []
        for pm in _store["project_members"].values():
            if pm["project_id"] == proj_data["id"]:
                if pm["user_id"] in _store["users"]:
                    u = _store["users"][pm["user_id"]]
                    members.append(UserSummary(
                        id=u["id"],
                        full_name=u["full_name"],
                        email=u["email"],
                        avatar_color=u["avatar_color"],
                        initials=get_initials(u["full_name"])
                    ))
        
        # Get task counts
        project_tasks = [t for t in _store["tasks"].values() if t["project_id"] == proj_data["id"]]
        completed = sum(1 for t in project_tasks if t["status"] == TaskStatus.COMPLETED)
        in_progress = sum(1 for t in project_tasks if t["status"] == TaskStatus.IN_PROGRESS)
        overdue = sum(1 for t in project_tasks if t["status"] == TaskStatus.OVERDUE)
        total = len(project_tasks)
        progress = int((completed / total * 100) if total > 0 else 0)
        
        project = ProjectWithDetails(
            **proj_data,
            members=members,
            completed_tasks=completed,
            in_progress_tasks=in_progress,
            overdue_tasks=overdue,
            total_tasks=total,
            progress=progress
        )
        
        # Apply search filter
        if search:
            if search.lower() not in project.name.lower():
                continue
        
        projects.append(project)
    
    return sorted(projects, key=lambda p: p.created_at)


def get_project(project_id: str) -> Optional[ProjectWithDetails]:
    """Get a single project by ID."""
    if project_id not in _store["projects"]:
        return None
    
    proj_data = _store["projects"][project_id]
    
    # Get members
    members = []
    for pm in _store["project_members"].values():
        if pm["project_id"] == project_id:
            if pm["user_id"] in _store["users"]:
                u = _store["users"][pm["user_id"]]
                members.append(UserSummary(
                    id=u["id"],
                    full_name=u["full_name"],
                    email=u["email"],
                    avatar_color=u["avatar_color"],
                    initials=get_initials(u["full_name"])
                ))
    
    # Get task counts
    project_tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    completed = sum(1 for t in project_tasks if t["status"] == TaskStatus.COMPLETED)
    in_progress = sum(1 for t in project_tasks if t["status"] == TaskStatus.IN_PROGRESS)
    overdue = sum(1 for t in project_tasks if t["status"] == TaskStatus.OVERDUE)
    total = len(project_tasks)
    progress = int((completed / total * 100) if total > 0 else 0)
    
    return ProjectWithDetails(
        **proj_data,
        members=members,
        completed_tasks=completed,
        in_progress_tasks=in_progress,
        overdue_tasks=overdue,
        total_tasks=total,
        progress=progress
    )


def create_project(data: ProjectCreate) -> ProjectWithDetails:
    """Create a new project."""
    now = datetime.utcnow()
    project_id = str(uuid.uuid4())
    
    proj_data = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now
    }
    
    _store["projects"][project_id] = proj_data
    
    # Add members
    for user_id in data.member_ids:
        if user_id in _store["users"]:
            pm_id = str(uuid.uuid4())
            _store["project_members"][pm_id] = {
                "id": pm_id,
                "project_id": project_id,
                "user_id": user_id,
                "assigned_at": now
            }
    
    return get_project(project_id)


def update_project(project_id: str, data: ProjectUpdate) -> Optional[ProjectWithDetails]:
    """Update an existing project."""
    if project_id not in _store["projects"]:
        return None
    
    proj_data = _store["projects"][project_id]
    update_dict = data.model_dump(exclude_unset=True)
    
    # Handle member_ids separately
    member_ids = update_dict.pop("member_ids", None)
    
    for key, value in update_dict.items():
        proj_data[key] = value
    
    proj_data["updated_at"] = datetime.utcnow()
    _store["projects"][project_id] = proj_data
    
    # Update members if provided
    if member_ids is not None:
        # Remove existing members
        to_remove = [pm_id for pm_id, pm in _store["project_members"].items() if pm["project_id"] == project_id]
        for pm_id in to_remove:
            del _store["project_members"][pm_id]
        
        # Add new members
        now = datetime.utcnow()
        for user_id in member_ids:
            if user_id in _store["users"]:
                pm_id = str(uuid.uuid4())
                _store["project_members"][pm_id] = {
                    "id": pm_id,
                    "project_id": project_id,
                    "user_id": user_id,
                    "assigned_at": now
                }
    
    return get_project(project_id)


def delete_project(project_id: str) -> bool:
    """Delete a project."""
    if project_id not in _store["projects"]:
        return False
    
    # Remove project members
    to_remove = [pm_id for pm_id, pm in _store["project_members"].items() if pm["project_id"] == project_id]
    for pm_id in to_remove:
        del _store["project_members"][pm_id]
    
    # Remove tasks
    to_remove = [t_id for t_id, t in _store["tasks"].items() if t["project_id"] == project_id]
    for t_id in to_remove:
        del _store["tasks"][t_id]
    
    del _store["projects"][project_id]
    return True


def add_project_member(project_id: str, user_id: str) -> Optional[ProjectMember]:
    """Add a member to a project."""
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return None
    
    # Check if already a member
    for pm in _store["project_members"].values():
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            return ProjectMember(**pm)
    
    now = datetime.utcnow()
    pm_id = str(uuid.uuid4())
    pm_data = {
        "id": pm_id,
        "project_id": project_id,
        "user_id": user_id,
        "assigned_at": now
    }
    _store["project_members"][pm_id] = pm_data
    return ProjectMember(**pm_data)


def remove_project_member(project_id: str, user_id: str) -> bool:
    """Remove a member from a project."""
    to_remove = None
    for pm_id, pm in _store["project_members"].items():
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            to_remove = pm_id
            break
    
    if to_remove:
        del _store["project_members"][to_remove]
        return True
    return False


def get_project_stats() -> ProjectStats:
    """Get project statistics."""
    projects = list(_store["projects"].values())
    return ProjectStats(
        total_projects=len(projects),
        on_track=sum(1 for p in projects if p["status"] == ProjectStatus.ON_TRACK),
        at_risk=sum(1 for p in projects if p["status"] == ProjectStatus.AT_RISK),
        planning=sum(1 for p in projects if p["status"] == ProjectStatus.PLANNING),
        overdue=sum(1 for p in projects if p["status"] == ProjectStatus.OVERDUE),
        total_tasks=len(_store["tasks"])
    )


# --- Task CRUD ---

def get_project_tasks(project_id: str) -> list[Task]:
    """Get all tasks for a project."""
    tasks = [Task(**t) for t in _store["tasks"].values() if t["project_id"] == project_id]
    return sorted(tasks, key=lambda t: t.created_at)


def get_user_tasks(user_id: str) -> list[Task]:
    """Get all tasks assigned to a user."""
    tasks = [Task(**t) for t in _store["tasks"].values() if t.get("assignee_id") == user_id]
    return sorted(tasks, key=lambda t: t.created_at)


def create_task(data: TaskCreate) -> Optional[Task]:
    """Create a new task."""
    if data.project_id not in _store["projects"]:
        return None
    
    now = datetime.utcnow()
    task_id = str(uuid.uuid4())
    
    task_data = {
        "id": task_id,
        "title": data.title,
        "status": data.status,
        "project_id": data.project_id,
        "assignee_id": data.assignee_id,
        "created_at": now,
        "updated_at": now
    }
    
    _store["tasks"][task_id] = task_data
    return Task(**task_data)


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    """Update an existing task."""
    if task_id not in _store["tasks"]:
        return None
    
    task_data = _store["tasks"][task_id]
    update_dict = data.model_dump(exclude_unset=True)
    
    for key, value in update_dict.items():
        task_data[key] = value
    
    task_data["updated_at"] = datetime.utcnow()
    _store["tasks"][task_id] = task_data
    
    return Task(**task_data)


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


def assign_user_projects(user_id: str, project_ids: list[str]) -> bool:
    """Assign a user to multiple projects."""
    if user_id not in _store["users"]:
        return False
    
    # Remove existing assignments
    to_remove = [pm_id for pm_id, pm in _store["project_members"].items() if pm["user_id"] == user_id]
    for pm_id in to_remove:
        del _store["project_members"][pm_id]
    
    # Add new assignments
    now = datetime.utcnow()
    for project_id in project_ids:
        if project_id in _store["projects"]:
            pm_id = str(uuid.uuid4())
            _store["project_members"][pm_id] = {
                "id": pm_id,
                "project_id": project_id,
                "user_id": user_id,
                "assigned_at": now
            }
    
    return True


# --- Seed data ---

def _seed():
    """Seed initial data for testing."""
    if _store["users"]:
        return  # Already seeded
    
    avatar_colors = ["#818CF8", "#F472B6", "#34D399", "#FBBF24", "#60A5FA", "#F87171", "#A78BFA", "#F97316", "#10B981", "#EF4444"]
    
    # Create users
    users_data = [
        ("You", "you@acme.com", UserRole.ADMIN, "#FBBF24"),
        ("Sarah Lin", "sarah@acme.com", UserRole.ADMIN, "#818CF8"),
        ("James M.", "james@acme.com", UserRole.MEMBER, "#F472B6"),
        ("Kira P.", "kira@acme.com", UserRole.MEMBER, "#34D399"),
        ("Tom R.", "tom@acme.com", UserRole.MEMBER, "#60A5FA"),
        ("Nina B.", "nina@acme.com", UserRole.MEMBER, "#A78BFA"),
        ("Raj K.", "raj@acme.com", UserRole.MEMBER, "#F97316"),
        ("Amy L.", "amy@acme.com", UserRole.MEMBER, "#10B981"),
        ("Dan M.", "dan@acme.com", UserRole.MEMBER, "#EF4444"),
    ]
    
    user_ids = {}
    base_date = datetime(2026, 7, 1)
    for i, (name, email, role, color) in enumerate(users_data):
        user_id = str(uuid.uuid4())
        join_date = base_date + timedelta(days=i*2)
        _store["users"][user_id] = {
            "id": user_id,
            "full_name": name,
            "email": email,
            "role": role,
            "status": UserStatus.ACTIVE,
            "avatar_color": color,
            "joined_at": join_date,
            "created_at": join_date,
            "updated_at": join_date
        }
        user_ids[name] = user_id
    
    # Add pending user
    pending_id = str(uuid.uuid4())
    _store["users"][pending_id] = {
        "id": pending_id,
        "full_name": "Pending invite",
        "email": "alex@acme.com",
        "role": UserRole.MEMBER,
        "status": UserStatus.PENDING,
        "avatar_color": "#D1D5DB",
        "joined_at": datetime(2026, 7, 15),
        "created_at": datetime(2026, 7, 15),
        "updated_at": datetime(2026, 7, 15)
    }
    
    # Create projects
    projects_data = [
        ("Website Redesign Q3", "Redesign the company website with updated branding and improved user experience.", ProjectStatus.ON_TRACK, date(2026, 9, 30), ["Sarah Lin", "James M."], 29, 18),
        ("Mobile App v2", "Mobile app version 2 development", ProjectStatus.AT_RISK, date(2026, 8, 15), ["Kira P.", "Sarah Lin"], 20, 7),
        ("Q3 Marketing Campaign", "Q3 marketing campaign", ProjectStatus.ON_TRACK, date(2026, 7, 31), ["James M.", "You"], 30, 24),
        ("Brand Refresh", "Brand refresh initiative", ProjectStatus.PLANNING, date(2026, 10, 15), ["You", "Kira P."], 25, 3),
        ("API Integration v3", "API integration version 3", ProjectStatus.ON_TRACK, date(2026, 11, 1), ["Sarah Lin", "Tom R."], 34, 9),
        ("Customer Portal Redesign", "Customer portal redesign", ProjectStatus.AT_RISK, date(2026, 8, 30), ["James M.", "Nina B.", "Kira P."], 22, 11),
        ("Data Analytics Dashboard", "Data analytics dashboard", ProjectStatus.PLANNING, date(2026, 12, 1), ["Raj K.", "Sarah Lin"], 18, 2),
        ("Onboarding Revamp", "Onboarding revamp", ProjectStatus.ON_TRACK, date(2026, 9, 15), ["Amy L.", "James M."], 20, 14),
        ("Security Audit 2026", "Security audit 2026", ProjectStatus.OVERDUE, date(2026, 7, 10), ["You", "Dan M."], 15, 6),
        ("Internal Tools Platform", "Internal tools platform", ProjectStatus.ON_TRACK, date(2026, 10, 30), ["Raj K.", "Kira P.", "Sarah Lin"], 40, 20),
    ]
    
    for name, desc, status, due, members, total_tasks, completed_tasks in projects_data:
        project_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        _store["projects"][project_id] = {
            "id": project_id,
            "name": name,
            "description": desc,
            "status": status,
            "due_date": due,
            "created_at": now,
            "updated_at": now
        }
        
        # Add members
        for member_name in members:
            if member_name in user_ids:
                pm_id = str(uuid.uuid4())
                _store["project_members"][pm_id] = {
                    "id": pm_id,
                    "project_id": project_id,
                    "user_id": user_ids[member_name],
                    "assigned_at": now
                }
        
        # Create tasks
        for i in range(total_tasks):
            task_id = str(uuid.uuid4())
            if i < completed_tasks:
                task_status = TaskStatus.COMPLETED
            elif i < completed_tasks + (total_tasks - completed_tasks) // 2:
                task_status = TaskStatus.IN_PROGRESS
            elif status == ProjectStatus.OVERDUE and i >= total_tasks - 4:
                task_status = TaskStatus.OVERDUE
            else:
                task_status = TaskStatus.PENDING
            
            # Assign to a member
            assignee_id = None
            if members:
                assignee_name = members[i % len(members)]
                if assignee_name in user_ids:
                    assignee_id = user_ids[assignee_name]
            
            _store["tasks"][task_id] = {
                "id": task_id,
                "title": f"Task {i+1} for {name}",
                "status": task_status,
                "project_id": project_id,
                "assignee_id": assignee_id,
                "created_at": now,
                "updated_at": now
            }


# Run seed on module import
_seed()
