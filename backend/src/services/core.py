"""
In-memory storage and CRUD operations for Planify.
"""
import uuid
from datetime import datetime, date, timedelta
from typing import Optional

from src.schemas import (
    ProjectStatus, TaskStatus, UserRole, UserStatus,
    User, UserCreate, UserUpdate, UserWithDetails,
    Project, ProjectCreate, ProjectUpdate, ProjectWithDetails, ProjectSummary,
    Task, TaskCreate, TaskUpdate, TaskSummary,
    ProjectMember,
    DashboardStats, MemberSummary,
)

# In-memory store
_store: dict = {
    "users": {},
    "projects": {},
    "tasks": {},
    "project_members": {},
}


def _now() -> datetime:
    """Get current UTC datetime."""
    return datetime.utcnow()


def _generate_id() -> str:
    """Generate a new UUID string."""
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    """Get initials from full name."""
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif len(parts) == 1 and len(parts[0]) >= 2:
        return parts[0][:2].upper()
    elif len(parts) == 1:
        return parts[0][0].upper()
    return "??"


# ============== USER CRUD ==============

def create_user(data: UserCreate) -> User:
    """Create a new user."""
    now = _now()
    user_id = _generate_id()
    user_data = {
        "id": user_id,
        "full_name": data.full_name,
        "email": data.email,
        "role": data.role,
        "status": data.status,
        "avatar_color": data.avatar_color,
        "joined_at": now if data.status == UserStatus.ACTIVE else None,
        "created_at": now,
        "updated_at": now,
    }
    _store["users"][user_id] = user_data
    return User(**user_data)


def get_user(user_id: str) -> Optional[User]:
    """Get user by ID."""
    user_data = _store["users"].get(user_id)
    if user_data:
        return User(**user_data)
    return None


def get_user_by_email(email: str) -> Optional[User]:
    """Get user by email."""
    for user_data in _store["users"].values():
        if user_data["email"].lower() == email.lower():
            return User(**user_data)
    return None


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    """Update an existing user."""
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if value is not None:
            user_data[key] = value
    
    user_data["updated_at"] = _now()
    
    # Set joined_at if status changed to active
    if data.status == UserStatus.ACTIVE and user_data.get("joined_at") is None:
        user_data["joined_at"] = _now()
    
    _store["users"][user_id] = user_data
    return User(**user_data)


def delete_user(user_id: str) -> bool:
    """Delete a user and their project memberships."""
    if user_id not in _store["users"]:
        return False
    
    # Remove from all projects
    to_remove = [pm_id for pm_id, pm in _store["project_members"].items() if pm["user_id"] == user_id]
    for pm_id in to_remove:
        del _store["project_members"][pm_id]
    
    # Unassign tasks
    for task in _store["tasks"].values():
        if task.get("assigned_to") == user_id:
            task["assigned_to"] = None
    
    del _store["users"][user_id]
    return True


def list_users(
    search: Optional[str] = None,
    status: Optional[UserStatus] = None,
    role: Optional[UserRole] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[UserWithDetails], int]:
    """List users with optional filters and pagination."""
    users = list(_store["users"].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u["full_name"].lower() or search_lower in u["email"].lower()]
    
    if status:
        users = [u for u in users if u["status"] == status]
    
    if role:
        users = [u for u in users if u["role"] == role]
    
    total = len(users)
    
    # Sort by created_at desc
    users.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Pagination
    start = (page - 1) * page_size
    end = start + page_size
    paginated = users[start:end]
    
    # Enrich with details
    result = []
    for user_data in paginated:
        user = UserWithDetails(
            **user_data,
            assigned_projects=get_user_projects(user_data["id"]),
            task_count=get_user_task_count(user_data["id"]),
        )
        result.append(user)
    
    return result, total


def get_user_projects(user_id: str) -> list[ProjectSummary]:
    """Get projects assigned to a user."""
    project_ids = [
        pm["project_id"] for pm in _store["project_members"].values()
        if pm["user_id"] == user_id
    ]
    
    projects = []
    for pid in project_ids:
        project = _store["projects"].get(pid)
        if project:
            task_count = len([t for t in _store["tasks"].values() if t["project_id"] == pid])
            projects.append(ProjectSummary(
                id=project["id"],
                name=project["name"],
                status=project["status"],
                due_date=project.get("due_date"),
                task_count=task_count,
            ))
    
    return projects


def get_user_task_count(user_id: str) -> int:
    """Get number of tasks assigned to a user."""
    return len([t for t in _store["tasks"].values() if t.get("assigned_to") == user_id])


# ============== PROJECT CRUD ==============

def create_project(data: ProjectCreate, created_by: Optional[str] = None) -> Project:
    """Create a new project."""
    now = _now()
    project_id = _generate_id()
    project_data = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "created_by": created_by,
        "created_at": now,
        "updated_at": now,
    }
    _store["projects"][project_id] = project_data
    
    # Add members
    for user_id in data.member_ids:
        if user_id in _store["users"]:
            add_project_member(project_id, user_id, created_by)
    
    return Project(**project_data)


def get_project(project_id: str) -> Optional[Project]:
    """Get project by ID."""
    project_data = _store["projects"].get(project_id)
    if project_data:
        return Project(**project_data)
    return None


def update_project(project_id: str, data: ProjectUpdate) -> Optional[Project]:
    """Update an existing project."""
    project_data = _store["projects"].get(project_id)
    if not project_data:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Handle member_ids separately
    member_ids = update_dict.pop("member_ids", None)
    
    for key, value in update_dict.items():
        if value is not None:
            project_data[key] = value
    
    project_data["updated_at"] = _now()
    _store["projects"][project_id] = project_data
    
    # Update members if provided
    if member_ids is not None:
        # Remove existing members
        to_remove = [pm_id for pm_id, pm in _store["project_members"].items() if pm["project_id"] == project_id]
        for pm_id in to_remove:
            del _store["project_members"][pm_id]
        
        # Add new members
        for user_id in member_ids:
            if user_id in _store["users"]:
                add_project_member(project_id, user_id)
    
    return Project(**project_data)


def delete_project(project_id: str) -> bool:
    """Delete a project and all associated data."""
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


def list_projects(
    search: Optional[str] = None,
    status: Optional[ProjectStatus] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[ProjectWithDetails], int]:
    """List projects with optional filters and pagination."""
    projects = list(_store["projects"].values())
    
    # Apply filters
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]
    
    if status:
        projects = [p for p in projects if p["status"] == status]
    
    total = len(projects)
    
    # Sort by created_at desc
    projects.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Pagination
    start = (page - 1) * page_size
    end = start + page_size
    paginated = projects[start:end]
    
    # Enrich with details
    result = []
    for project_data in paginated:
        project = get_project_with_details(project_data["id"])
        if project:
            result.append(project)
    
    return result, total


def get_project_with_details(project_id: str) -> Optional[ProjectWithDetails]:
    """Get project with computed details."""
    project_data = _store["projects"].get(project_id)
    if not project_data:
        return None
    
    # Get members
    member_ids = [
        pm["user_id"] for pm in _store["project_members"].values()
        if pm["project_id"] == project_id
    ]
    
    members = []
    for uid in member_ids:
        user = _store["users"].get(uid)
        if user:
            members.append(MemberSummary(
                id=user["id"],
                full_name=user["full_name"],
                initials=_get_initials(user["full_name"]),
                avatar_color=user["avatar_color"],
            ))
    
    # Get task counts
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    total_tasks = len(tasks)
    completed_tasks = len([t for t in tasks if t["status"] == TaskStatus.COMPLETED])
    progress_percent = int((completed_tasks / total_tasks * 100) if total_tasks > 0 else 0)
    
    return ProjectWithDetails(
        **project_data,
        members=members,
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        progress_percent=progress_percent,
    )


def get_project_task_summary(project_id: str) -> TaskSummary:
    """Get task summary for a project."""
    tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    
    completed = len([t for t in tasks if t["status"] == TaskStatus.COMPLETED])
    in_progress = len([t for t in tasks if t["status"] == TaskStatus.IN_PROGRESS])
    overdue = len([t for t in tasks if t["status"] == TaskStatus.OVERDUE])
    total = len(tasks)
    
    return TaskSummary(
        completed=completed,
        in_progress=in_progress,
        overdue=overdue,
        total=total,
    )


# ============== PROJECT MEMBER CRUD ==============

def add_project_member(project_id: str, user_id: str, assigned_by: Optional[str] = None) -> Optional[ProjectMember]:
    """Add a member to a project."""
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return None
    
    # Check if already a member
    for pm in _store["project_members"].values():
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            return ProjectMember(**pm)
    
    pm_id = _generate_id()
    pm_data = {
        "id": pm_id,
        "project_id": project_id,
        "user_id": user_id,
        "assigned_at": _now(),
        "assigned_by": assigned_by,
    }
    _store["project_members"][pm_id] = pm_data
    return ProjectMember(**pm_data)


def remove_project_member(project_id: str, user_id: str) -> bool:
    """Remove a member from a project."""
    for pm_id, pm in list(_store["project_members"].items()):
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            del _store["project_members"][pm_id]
            return True
    return False


def get_project_members(project_id: str) -> list[MemberSummary]:
    """Get all members of a project."""
    member_ids = [
        pm["user_id"] for pm in _store["project_members"].values()
        if pm["project_id"] == project_id
    ]
    
    members = []
    for uid in member_ids:
        user = _store["users"].get(uid)
        if user:
            members.append(MemberSummary(
                id=user["id"],
                full_name=user["full_name"],
                initials=_get_initials(user["full_name"]),
                avatar_color=user["avatar_color"],
            ))
    
    return members


# ============== TASK CRUD ==============

def create_task(data: TaskCreate, created_by: Optional[str] = None) -> Optional[Task]:
    """Create a new task."""
    if data.project_id not in _store["projects"]:
        return None
    
    now = _now()
    task_id = _generate_id()
    task_data = {
        "id": task_id,
        "project_id": data.project_id,
        "title": data.title,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "assigned_to": data.assigned_to,
        "created_by": created_by,
        "created_at": now,
        "updated_at": now,
    }
    _store["tasks"][task_id] = task_data
    return Task(**task_data)


def get_task(task_id: str) -> Optional[Task]:
    """Get task by ID."""
    task_data = _store["tasks"].get(task_id)
    if task_data:
        return Task(**task_data)
    return None


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    """Update an existing task."""
    task_data = _store["tasks"].get(task_id)
    if not task_data:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if value is not None or key == "assigned_to":
            task_data[key] = value
    
    task_data["updated_at"] = _now()
    _store["tasks"][task_id] = task_data
    return Task(**task_data)


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


def list_tasks(
    project_id: Optional[str] = None,
    assigned_to: Optional[str] = None,
    status: Optional[TaskStatus] = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Task], int]:
    """List tasks with optional filters."""
    tasks = list(_store["tasks"].values())
    
    if project_id:
        tasks = [t for t in tasks if t["project_id"] == project_id]
    
    if assigned_to:
        tasks = [t for t in tasks if t.get("assigned_to") == assigned_to]
    
    if status:
        tasks = [t for t in tasks if t["status"] == status]
    
    total = len(tasks)
    
    # Sort by created_at desc
    tasks.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Pagination
    start = (page - 1) * page_size
    end = start + page_size
    paginated = tasks[start:end]
    
    return [Task(**t) for t in paginated], total


# ============== DASHBOARD ==============

def get_dashboard_stats() -> DashboardStats:
    """Get dashboard statistics."""
    projects = list(_store["projects"].values())
    users = list(_store["users"].values())
    tasks = list(_store["tasks"].values())
    
    return DashboardStats(
        total_projects=len(projects),
        on_track_projects=len([p for p in projects if p["status"] == ProjectStatus.ON_TRACK]),
        at_risk_projects=len([p for p in projects if p["status"] == ProjectStatus.AT_RISK]),
        planning_projects=len([p for p in projects if p["status"] == ProjectStatus.PLANNING]),
        overdue_projects=len([p for p in projects if p["status"] == ProjectStatus.OVERDUE]),
        total_tasks=len(tasks),
        total_users=len(users),
        admin_users=len([u for u in users if u["role"] == UserRole.ADMIN]),
        member_users=len([u for u in users if u["role"] == UserRole.MEMBER]),
        active_users=len([u for u in users if u["status"] == UserStatus.ACTIVE]),
        pending_users=len([u for u in users if u["status"] == UserStatus.PENDING]),
    )


# ============== SEED DATA ==============

def _seed():
    """Seed the database with sample data."""
    if _store["users"]:
        return  # Already seeded
    
    # Avatar colors palette
    colors = ["#6366F1", "#8B5CF6", "#EC4899", "#F97316", "#10B981", "#06B6D4", "#EF4444", "#F59E0B"]
    
    # Create users
    users_data = [
        {"full_name": "You", "email": "you@acme.com", "role": UserRole.ADMIN, "status": UserStatus.ACTIVE, "avatar_color": colors[0]},
        {"full_name": "Sarah Lin", "email": "sarah@acme.com", "role": UserRole.ADMIN, "status": UserStatus.ACTIVE, "avatar_color": colors[1]},
        {"full_name": "James M.", "email": "james@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": colors[2]},
        {"full_name": "Kira P.", "email": "kira@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": colors[3]},
        {"full_name": "Tom R.", "email": "tom@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": colors[4]},
        {"full_name": "Nina B.", "email": "nina@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": colors[5]},
        {"full_name": "Raj K.", "email": "raj@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": colors[6]},
        {"full_name": "Amy L.", "email": "amy@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": colors[7]},
        {"full_name": "Dan M.", "email": "dan@acme.com", "role": UserRole.MEMBER, "status": UserStatus.ACTIVE, "avatar_color": colors[0]},
        {"full_name": "Pending invite", "email": "alex@acme.com", "role": UserRole.MEMBER, "status": UserStatus.PENDING, "avatar_color": colors[1]},
    ]
    
    user_ids = []
    for i, ud in enumerate(users_data):
        user = create_user(UserCreate(**ud))
        user_ids.append(user.id)
        # Set specific join dates
        _store["users"][user.id]["joined_at"] = datetime(2026, 7, 1 + i * 2) if ud["status"] == UserStatus.ACTIVE else None
    
    # Create projects
    projects_data = [
        {"name": "Website Redesign Q3", "description": "Redesign the company website with updated branding and improved user experience.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 9, 30), "member_ids": [user_ids[1], user_ids[2]]},
        {"name": "Mobile App v2", "description": "Next major version of mobile application.", "status": ProjectStatus.AT_RISK, "due_date": date(2026, 8, 15), "member_ids": [user_ids[3], user_ids[1]]},
        {"name": "Q3 Marketing Campaign", "description": "Marketing campaign for Q3 2026.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 7, 31), "member_ids": [user_ids[2], user_ids[0]]},
        {"name": "Brand Refresh", "description": "Refresh company brand and visual identity.", "status": ProjectStatus.PLANNING, "due_date": date(2026, 10, 15), "member_ids": [user_ids[0], user_ids[3]]},
        {"name": "API Integration v3", "description": "Third version of API integrations.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 11, 1), "member_ids": [user_ids[1], user_ids[4]]},
        {"name": "Customer Portal Redesign", "description": "Redesign customer-facing portal.", "status": ProjectStatus.AT_RISK, "due_date": date(2026, 8, 30), "member_ids": [user_ids[2], user_ids[5], user_ids[3]]},
        {"name": "Data Analytics Dashboard", "description": "Build analytics dashboard for business intelligence.", "status": ProjectStatus.PLANNING, "due_date": date(2026, 12, 1), "member_ids": [user_ids[6], user_ids[1]]},
        {"name": "Onboarding Revamp", "description": "Improve user onboarding experience.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 9, 15), "member_ids": [user_ids[7], user_ids[2]]},
        {"name": "Security Audit 2026", "description": "Annual security audit and compliance.", "status": ProjectStatus.OVERDUE, "due_date": date(2026, 7, 10), "member_ids": [user_ids[0], user_ids[8]]},
        {"name": "Internal Tools Platform", "description": "Build internal tools for team productivity.", "status": ProjectStatus.ON_TRACK, "due_date": date(2026, 10, 30), "member_ids": [user_ids[4], user_ids[3], user_ids[1]]},
    ]
    
    project_ids = []
    for pd in projects_data:
        project = create_project(ProjectCreate(**pd), created_by=user_ids[0])
        project_ids.append(project.id)
    
    # Create tasks for each project
    task_configs = [
        (29, 18),  # Website Redesign: 29 total, 18 completed
        (20, 7),   # Mobile App: 20 total, 7 completed
        (30, 24),  # Q3 Marketing: 30 total, 24 completed
        (25, 3),   # Brand Refresh: 25 total, 3 completed
        (34, 9),   # API Integration: 34 total, 9 completed
        (22, 11),  # Customer Portal: 22 total, 11 completed
        (18, 2),   # Data Analytics: 18 total, 2 completed
        (20, 14),  # Onboarding: 20 total, 14 completed
        (15, 6),   # Security Audit: 15 total, 6 completed
        (40, 20),  # Internal Tools: 40 total, 20 completed
    ]
    
    for i, (total, completed) in enumerate(task_configs):
        project_id = project_ids[i]
        for j in range(total):
            if j < completed:
                status = TaskStatus.COMPLETED
            elif j < completed + 3:
                status = TaskStatus.IN_PROGRESS
            elif j < completed + 5:
                status = TaskStatus.OVERDUE
            else:
                status = TaskStatus.TODO
            
            create_task(TaskCreate(
                project_id=project_id,
                title=f"Task {j+1} for project {i+1}",
                description=f"Description for task {j+1}",
                status=status,
                due_date=date(2026, 8, 1) if status == TaskStatus.OVERDUE else date(2026, 10, 1),
            ))


# Run seed on module load
_seed()
