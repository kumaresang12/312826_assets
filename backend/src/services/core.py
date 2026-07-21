"""In-memory storage service with CRUD operations and seed data."""

import uuid
from datetime import date, datetime, timedelta
from typing import Optional

from src.schemas import (
    Invitation,
    InvitationCreate,
    Project,
    ProjectCreate,
    ProjectMember,
    ProjectStats,
    ProjectStatus,
    ProjectUpdate,
    ProjectWithStats,
    Task,
    TaskCreate,
    TaskStatus,
    TaskSummary,
    TaskUpdate,
    User,
    UserCreate,
    UserRole,
    UserStats,
    UserStatus,
    UserUpdate,
    UserWithStats,
    ProjectAssignment,
)

# In-memory storage
_store: dict = {
    "users": {},
    "projects": {},
    "tasks": {},
    "invitations": {},
    "project_members": {},  # {project_id: set(user_ids)}
}


def _now() -> datetime:
    return datetime.utcnow()


def _generate_id() -> str:
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    parts = full_name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    return full_name[:2].upper()


# User CRUD
def create_user(data: UserCreate) -> User:
    user_id = _generate_id()
    now = _now()
    user = User(
        id=user_id,
        full_name=data.full_name,
        email=data.email,
        role=data.role,
        status=data.status,
        avatar_color=data.avatar_color,
        joined_at=now if data.status == UserStatus.ACTIVE else None,
        created_at=now,
        updated_at=now,
    )
    _store["users"][user_id] = user
    return user


def get_user(user_id: str) -> Optional[User]:
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    for user in _store["users"].values():
        if user.email.lower() == email.lower():
            return user
    return None


def get_users(search: Optional[str] = None) -> list[User]:
    users = list(_store["users"].values())
    if search:
        search_lower = search.lower()
        users = [
            u for u in users
            if search_lower in u.full_name.lower() or search_lower in u.email.lower()
        ]
    return sorted(users, key=lambda u: u.created_at)


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    user = _store["users"].get(user_id)
    if not user:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(user, key, value)
    user.updated_at = _now()
    _store["users"][user_id] = user
    return user


def delete_user(user_id: str) -> bool:
    if user_id not in _store["users"]:
        return False
    # Remove user from all projects
    for project_id, member_ids in _store["project_members"].items():
        member_ids.discard(user_id)
    # Unassign user from all tasks
    for task in _store["tasks"].values():
        if task.assigned_to == user_id:
            task.assigned_to = None
    del _store["users"][user_id]
    return True


def get_user_with_stats(user_id: str) -> Optional[UserWithStats]:
    user = get_user(user_id)
    if not user:
        return None
    
    # Get assigned projects
    assigned_projects = []
    task_count = 0
    
    for project_id, member_ids in _store["project_members"].items():
        if user_id in member_ids:
            project = _store["projects"].get(project_id)
            if project:
                assigned_projects.append({
                    "id": project.id,
                    "name": project.name,
                    "status": project.status.value,
                    "color": _get_project_color(project.name),
                })
    
    # Count tasks assigned to user
    for task in _store["tasks"].values():
        if task.assigned_to == user_id:
            task_count += 1
    
    return UserWithStats(
        **user.model_dump(),
        assigned_projects=assigned_projects,
        task_count=task_count,
    )


def get_users_with_stats(search: Optional[str] = None) -> list[UserWithStats]:
    users = get_users(search)
    return [get_user_with_stats(u.id) for u in users if get_user_with_stats(u.id)]


def _get_project_color(name: str) -> str:
    # Hash-based color assignment for consistency
    colors = ["#6366F1", "#F472B6", "#34D399", "#FBBF24", "#60A5FA", "#A78BFA", "#F97316", "#10B981", "#EF4444", "#8B5CF6"]
    return colors[hash(name) % len(colors)]


# Project CRUD
def create_project(data: ProjectCreate, created_by: Optional[str] = None) -> Project:
    project_id = _generate_id()
    now = _now()
    project = Project(
        id=project_id,
        name=data.name,
        description=data.description,
        status=data.status,
        due_date=data.due_date,
        created_by=created_by,
        created_at=now,
        updated_at=now,
    )
    _store["projects"][project_id] = project
    _store["project_members"][project_id] = set(data.member_ids)
    return project


def get_project(project_id: str) -> Optional[Project]:
    return _store["projects"].get(project_id)


def get_projects(search: Optional[str] = None) -> list[Project]:
    projects = list(_store["projects"].values())
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.name.lower()]
    return sorted(projects, key=lambda p: p.created_at)


def update_project(project_id: str, data: ProjectUpdate) -> Optional[Project]:
    project = _store["projects"].get(project_id)
    if not project:
        return None
    update_data = data.model_dump(exclude_unset=True)
    
    # Handle member_ids separately
    if "member_ids" in update_data:
        _store["project_members"][project_id] = set(update_data.pop("member_ids"))
    
    for key, value in update_data.items():
        setattr(project, key, value)
    project.updated_at = _now()
    _store["projects"][project_id] = project
    return project


def delete_project(project_id: str) -> bool:
    if project_id not in _store["projects"]:
        return False
    # Delete all tasks for this project
    task_ids_to_delete = [
        t_id for t_id, task in _store["tasks"].items()
        if task.project_id == project_id
    ]
    for t_id in task_ids_to_delete:
        del _store["tasks"][t_id]
    # Remove project members
    if project_id in _store["project_members"]:
        del _store["project_members"][project_id]
    del _store["projects"][project_id]
    return True


def get_project_members(project_id: str) -> list[ProjectMember]:
    member_ids = _store["project_members"].get(project_id, set())
    members = []
    for user_id in member_ids:
        user = get_user(user_id)
        if user:
            members.append(ProjectMember(
                user_id=user.id,
                full_name=user.full_name,
                initials=_get_initials(user.full_name),
                avatar_color=user.avatar_color,
            ))
    return members


def add_project_member(project_id: str, user_id: str) -> bool:
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return False
    if project_id not in _store["project_members"]:
        _store["project_members"][project_id] = set()
    _store["project_members"][project_id].add(user_id)
    return True


def remove_project_member(project_id: str, user_id: str) -> bool:
    if project_id not in _store["project_members"]:
        return False
    _store["project_members"][project_id].discard(user_id)
    return True


def get_task_summary(project_id: str) -> TaskSummary:
    tasks = [t for t in _store["tasks"].values() if t.project_id == project_id]
    completed = sum(1 for t in tasks if t.status == TaskStatus.COMPLETED)
    in_progress = sum(1 for t in tasks if t.status == TaskStatus.IN_PROGRESS)
    overdue = sum(1 for t in tasks if t.status == TaskStatus.OVERDUE)
    return TaskSummary(
        completed=completed,
        in_progress=in_progress,
        overdue=overdue,
        total=len(tasks),
    )


def get_project_with_stats(project_id: str) -> Optional[ProjectWithStats]:
    project = get_project(project_id)
    if not project:
        return None
    
    members = get_project_members(project_id)
    task_summary = get_task_summary(project_id)
    progress = 0
    if task_summary.total > 0:
        progress = int((task_summary.completed / task_summary.total) * 100)
    
    return ProjectWithStats(
        **project.model_dump(),
        members=members,
        task_summary=task_summary,
        progress_percent=progress,
    )


def get_projects_with_stats(search: Optional[str] = None) -> list[ProjectWithStats]:
    projects = get_projects(search)
    return [get_project_with_stats(p.id) for p in projects if get_project_with_stats(p.id)]


# Task CRUD
def create_task(data: TaskCreate) -> Optional[Task]:
    if data.project_id not in _store["projects"]:
        return None
    task_id = _generate_id()
    now = _now()
    task = Task(
        id=task_id,
        project_id=data.project_id,
        assigned_to=data.assigned_to,
        title=data.title,
        description=data.description,
        status=data.status,
        due_date=data.due_date,
        created_at=now,
        updated_at=now,
    )
    _store["tasks"][task_id] = task
    return task


def get_task(task_id: str) -> Optional[Task]:
    return _store["tasks"].get(task_id)


def get_tasks(project_id: Optional[str] = None, assigned_to: Optional[str] = None) -> list[Task]:
    tasks = list(_store["tasks"].values())
    if project_id:
        tasks = [t for t in tasks if t.project_id == project_id]
    if assigned_to:
        tasks = [t for t in tasks if t.assigned_to == assigned_to]
    return sorted(tasks, key=lambda t: t.created_at)


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    task = _store["tasks"].get(task_id)
    if not task:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(task, key, value)
    task.updated_at = _now()
    _store["tasks"][task_id] = task
    return task


def delete_task(task_id: str) -> bool:
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


# Invitation CRUD
def create_invitation(data: InvitationCreate, invited_by: Optional[str] = None) -> Invitation:
    invitation_id = _generate_id()
    token = _generate_id()
    now = _now()
    invitation = Invitation(
        id=invitation_id,
        email=data.email,
        token=token,
        invited_by=invited_by,
        expires_at=now + timedelta(hours=24),
        created_at=now,
    )
    _store["invitations"][invitation_id] = invitation
    return invitation


def get_invitation(invitation_id: str) -> Optional[Invitation]:
    return _store["invitations"].get(invitation_id)


def get_invitation_by_token(token: str) -> Optional[Invitation]:
    for inv in _store["invitations"].values():
        if inv.token == token:
            return inv
    return None


def get_invitation_by_email(email: str) -> Optional[Invitation]:
    for inv in _store["invitations"].values():
        if inv.email.lower() == email.lower():
            return inv
    return None


def get_invitations() -> list[Invitation]:
    return sorted(_store["invitations"].values(), key=lambda i: i.created_at)


def delete_invitation(invitation_id: str) -> bool:
    if invitation_id not in _store["invitations"]:
        return False
    del _store["invitations"][invitation_id]
    return True


def delete_invitation_by_token(token: str) -> bool:
    invitation = get_invitation_by_token(token)
    if not invitation:
        return False
    return delete_invitation(invitation.id)


# Statistics
def get_project_stats() -> ProjectStats:
    projects = list(_store["projects"].values())
    tasks = list(_store["tasks"].values())
    
    return ProjectStats(
        total=len(projects),
        on_track=sum(1 for p in projects if p.status == ProjectStatus.ON_TRACK),
        at_risk=sum(1 for p in projects if p.status == ProjectStatus.AT_RISK),
        overdue=sum(1 for p in projects if p.status == ProjectStatus.OVERDUE),
        planning=sum(1 for p in projects if p.status == ProjectStatus.PLANNING),
        total_tasks=len(tasks),
    )


def get_user_stats() -> UserStats:
    users = list(_store["users"].values())
    invitations = list(_store["invitations"].values())
    tasks = list(_store["tasks"].values())
    
    # Count tasks assigned to any user
    assigned_tasks = sum(1 for t in tasks if t.assigned_to is not None)
    
    return UserStats(
        total=len(users) + len(invitations),
        admins=sum(1 for u in users if u.role == UserRole.ADMIN),
        members=sum(1 for u in users if u.role == UserRole.MEMBER),
        active=sum(1 for u in users if u.status == UserStatus.ACTIVE),
        pending=len(invitations),
        total_tasks=assigned_tasks,
    )


def get_user_project_assignments(user_id: str) -> list[ProjectAssignment]:
    """Get all projects assigned to a user with task stats."""
    assignments = []
    for project_id, member_ids in _store["project_members"].items():
        if user_id in member_ids:
            project = _store["projects"].get(project_id)
            if project:
                summary = get_task_summary(project_id)
                assignments.append(ProjectAssignment(
                    project_id=project.id,
                    name=project.name,
                    status=project.status,
                    due_date=project.due_date,
                    completed_tasks=summary.completed,
                    total_tasks=summary.total,
                ))
    return assignments


def get_all_project_assignments() -> list[dict]:
    """Get all projects with their assignment info for user assignment UI."""
    result = []
    for project in _store["projects"].values():
        summary = get_task_summary(project.id)
        result.append({
            "id": project.id,
            "name": project.name,
            "status": project.status.value,
            "due_date": project.due_date.isoformat(),
            "completed_tasks": summary.completed,
            "total_tasks": summary.total,
        })
    return result


def get_user_assigned_project_ids(user_id: str) -> list[str]:
    """Get list of project IDs that a user is assigned to."""
    project_ids = []
    for project_id, member_ids in _store["project_members"].items():
        if user_id in member_ids:
            project_ids.append(project_id)
    return project_ids


def update_user_project_assignments(user_id: str, project_ids: list[str]) -> bool:
    """Update user's project assignments (replace all assignments)."""
    if user_id not in _store["users"]:
        return False
    
    # Remove user from all projects
    for pid, member_ids in _store["project_members"].items():
        member_ids.discard(user_id)
    
    # Add user to specified projects
    for pid in project_ids:
        if pid in _store["projects"]:
            if pid not in _store["project_members"]:
                _store["project_members"][pid] = set()
            _store["project_members"][pid].add(user_id)
    
    return True


# Seed data
def _seed() -> None:
    if _store["users"]:
        return  # Already seeded
    
    # Create users with specific avatar colors from Figma
    users_data = [
        ("You", "you@acme.com", UserRole.ADMIN, "#6366F1", "YO"),
        ("Sarah Lin", "sarah@acme.com", UserRole.ADMIN, "#818CF8", "SL"),
        ("James M.", "james@acme.com", UserRole.MEMBER, "#F472B6", "JM"),
        ("Kira P.", "kira@acme.com", UserRole.MEMBER, "#34D399", "KP"),
        ("Tom R.", "tom@acme.com", UserRole.MEMBER, "#60A5FA", "TR"),
        ("Nina B.", "nina@acme.com", UserRole.MEMBER, "#A78BFA", "NB"),
        ("Raj K.", "raj@acme.com", UserRole.MEMBER, "#F97316", "RK"),
        ("Amy L.", "amy@acme.com", UserRole.MEMBER, "#10B981", "AL"),
        ("Dan M.", "dan@acme.com", UserRole.MEMBER, "#EF4444", "DM"),
    ]
    
    user_ids = {}
    base_date = datetime(2026, 7, 1)
    for i, (name, email, role, color, initials) in enumerate(users_data):
        user_id = _generate_id()
        joined_date = base_date + timedelta(days=i * 2)
        user = User(
            id=user_id,
            full_name=name,
            email=email,
            role=role,
            status=UserStatus.ACTIVE,
            avatar_color=color,
            joined_at=joined_date,
            created_at=joined_date,
            updated_at=joined_date,
        )
        _store["users"][user_id] = user
        user_ids[initials] = user_id
    
    # Create pending invitation
    inv = create_invitation(InvitationCreate(email="alex@acme.com"), invited_by=user_ids["YO"])
    
    # Create projects with members matching Figma design
    projects_data = [
        ("Website Redesign Q3", "Redesign the company website with updated branding and improved user experience.", ProjectStatus.ON_TRACK, date(2026, 9, 30), ["SL", "JM"], 18, 29, 7, 4),
        ("Mobile App v2", "Mobile application version 2 with new features.", ProjectStatus.AT_RISK, date(2026, 8, 15), ["KP", "SL"], 7, 20, 8, 5),
        ("Q3 Marketing Campaign", "Marketing campaign for Q3.", ProjectStatus.ON_TRACK, date(2026, 7, 31), ["JM", "YO"], 24, 30, 4, 2),
        ("Brand Refresh", "Company brand refresh initiative.", ProjectStatus.PLANNING, date(2026, 10, 15), ["YO", "KP"], 3, 25, 15, 7),
        ("API Integration v3", "Third version of API integrations.", ProjectStatus.ON_TRACK, date(2026, 11, 1), ["SL", "TR"], 9, 34, 18, 7),
        ("Customer Portal Redesign", "Redesign of customer portal.", ProjectStatus.AT_RISK, date(2026, 8, 30), ["JM", "NB", "KP"], 11, 22, 7, 4),
        ("Data Analytics Dashboard", "Analytics dashboard for data visualization.", ProjectStatus.PLANNING, date(2026, 12, 1), ["RK", "SL"], 2, 18, 10, 6),
        ("Onboarding Revamp", "Revamp of user onboarding experience.", ProjectStatus.ON_TRACK, date(2026, 9, 15), ["AL", "JM"], 14, 20, 4, 2),
        ("Security Audit 2026", "Annual security audit.", ProjectStatus.OVERDUE, date(2026, 7, 10), ["YO", "DM"], 6, 15, 5, 4),
        ("Internal Tools Platform", "Internal tools and utilities platform.", ProjectStatus.ON_TRACK, date(2026, 10, 30), ["PR", "KP", "SL"], 20, 40, 12, 8),
    ]
    
    # Note: "PR" doesn't exist, we'll skip that member or add them
    # Let's add a PR user
    pr_user_id = _generate_id()
    pr_user = User(
        id=pr_user_id,
        full_name="Paul R.",
        email="paul@acme.com",
        role=UserRole.MEMBER,
        status=UserStatus.ACTIVE,
        avatar_color="#8B5CF6",
        joined_at=base_date + timedelta(days=20),
        created_at=base_date + timedelta(days=20),
        updated_at=base_date + timedelta(days=20),
    )
    _store["users"][pr_user_id] = pr_user
    user_ids["PR"] = pr_user_id
    
    for name, desc, status, due, member_initials, completed, total, in_progress, overdue_count in projects_data:
        project_id = _generate_id()
        now = _now()
        project = Project(
            id=project_id,
            name=name,
            description=desc,
            status=status,
            due_date=due,
            created_by=user_ids["YO"],
            created_at=now,
            updated_at=now,
        )
        _store["projects"][project_id] = project
        
        # Add members
        member_user_ids = set()
        for initials in member_initials:
            if initials in user_ids:
                member_user_ids.add(user_ids[initials])
        _store["project_members"][project_id] = member_user_ids
        
        # Create tasks for this project
        # Distribute tasks among members
        member_list = list(member_user_ids)
        
        # Completed tasks
        for i in range(completed):
            task = Task(
                id=_generate_id(),
                project_id=project_id,
                assigned_to=member_list[i % len(member_list)] if member_list else None,
                title=f"Task {i+1} for {name}",
                status=TaskStatus.COMPLETED,
                due_date=due - timedelta(days=i),
                created_at=now,
                updated_at=now,
            )
            _store["tasks"][task.id] = task
        
        # In progress tasks
        for i in range(in_progress):
            task = Task(
                id=_generate_id(),
                project_id=project_id,
                assigned_to=member_list[i % len(member_list)] if member_list else None,
                title=f"In Progress Task {i+1} for {name}",
                status=TaskStatus.IN_PROGRESS,
                due_date=due + timedelta(days=i + 1),
                created_at=now,
                updated_at=now,
            )
            _store["tasks"][task.id] = task
        
        # Overdue tasks
        for i in range(overdue_count):
            task = Task(
                id=_generate_id(),
                project_id=project_id,
                assigned_to=member_list[i % len(member_list)] if member_list else None,
                title=f"Overdue Task {i+1} for {name}",
                status=TaskStatus.OVERDUE,
                due_date=date.today() - timedelta(days=i + 1),
                created_at=now,
                updated_at=now,
            )
            _store["tasks"][task.id] = task
        
        # Remaining TODO tasks
        remaining = total - completed - in_progress - overdue_count
        for i in range(remaining):
            task = Task(
                id=_generate_id(),
                project_id=project_id,
                assigned_to=member_list[i % len(member_list)] if member_list else None,
                title=f"Todo Task {i+1} for {name}",
                status=TaskStatus.TODO,
                due_date=due + timedelta(days=i + 10),
                created_at=now,
                updated_at=now,
            )
            _store["tasks"][task.id] = task


# Run seed on module load
_seed()
