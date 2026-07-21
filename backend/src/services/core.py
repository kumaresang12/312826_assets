"""In-memory storage and CRUD operations for Planify."""
from datetime import date, datetime, timedelta
from typing import Optional
import uuid

from src.schemas import (
    User, UserCreate, UserUpdate, UserWithDetails, UserRole, UserStatus,
    Project, ProjectCreate, ProjectUpdate, ProjectWithDetails, ProjectMember, ProjectStatus,
    Task, TaskCreate, TaskUpdate, TaskStatus, TaskSummary,
    ProjectMemberAssignment,
    ProjectStats, UserStats
)


# ============ IN-MEMORY STORE ============

_store: dict = {
    "users": {},           # id -> User dict
    "projects": {},        # id -> Project dict
    "tasks": {},           # id -> Task dict
    "project_members": [], # list of {id, project_id, user_id, assigned_at}
}


def _now() -> datetime:
    return datetime.utcnow()


def _generate_id() -> str:
    return str(uuid.uuid4())


def _get_initials(full_name: str) -> str:
    """Generate initials from full name (max 2 chars)."""
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif parts:
        return parts[0][:2].upper()
    return "??"


# ============ USER OPERATIONS ============

def get_all_users() -> list[UserWithDetails]:
    """Get all users with their project assignments and task counts."""
    users = []
    for user_data in _store["users"].values():
        user_details = _get_user_details(user_data)
        users.append(user_details)
    return users


def get_user_by_id(user_id: str) -> Optional[UserWithDetails]:
    """Get a single user by ID with details."""
    user_data = _store["users"].get(user_id)
    if not user_data:
        return None
    return _get_user_details(user_data)


def _get_user_details(user_data: dict) -> UserWithDetails:
    """Enrich user data with project assignments and task count."""
    user_id = user_data["id"]
    
    # Get assigned projects
    assigned_project_ids = [
        pm["project_id"] for pm in _store["project_members"]
        if pm["user_id"] == user_id
    ]
    assigned_projects = [
        _store["projects"][pid]["name"]
        for pid in assigned_project_ids
        if pid in _store["projects"]
    ]
    
    # Count tasks assigned to user
    task_count = sum(
        1 for task in _store["tasks"].values()
        if task.get("assignee_id") == user_id
    )
    
    return UserWithDetails(
        **user_data,
        assigned_projects=assigned_projects,
        assigned_project_ids=assigned_project_ids,
        task_count=task_count
    )


def create_user(data: UserCreate) -> User:
    """Create a new user."""
    now = _now()
    user_id = _generate_id()
    user_data = {
        "id": user_id,
        "full_name": data.full_name,
        "email": data.email,
        "role": data.role.value,
        "status": data.status.value,
        "avatar_color": data.avatar_color,
        "joined_at": now,
        "created_at": now,
        "updated_at": now,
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
        if value is not None:
            if isinstance(value, (UserRole, UserStatus)):
                user_data[key] = value.value
            else:
                user_data[key] = value
    
    user_data["updated_at"] = _now()
    return User(**user_data)


def delete_user(user_id: str) -> bool:
    """Delete a user and remove all project assignments."""
    if user_id not in _store["users"]:
        return False
    
    # Remove from all projects
    _store["project_members"] = [
        pm for pm in _store["project_members"]
        if pm["user_id"] != user_id
    ]
    
    # Unassign from all tasks
    for task in _store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
    
    del _store["users"][user_id]
    return True


def get_user_by_email(email: str) -> Optional[User]:
    """Find a user by email."""
    for user_data in _store["users"].values():
        if user_data["email"].lower() == email.lower():
            return User(**user_data)
    return None


def update_user_project_assignments(user_id: str, project_ids: list[str]) -> bool:
    """Update the list of projects a user is assigned to."""
    if user_id not in _store["users"]:
        return False
    
    # Remove all current assignments for this user
    _store["project_members"] = [
        pm for pm in _store["project_members"]
        if pm["user_id"] != user_id
    ]
    
    # Add new assignments
    now = _now()
    for project_id in project_ids:
        if project_id in _store["projects"]:
            _store["project_members"].append({
                "id": _generate_id(),
                "project_id": project_id,
                "user_id": user_id,
                "assigned_at": now
            })
    
    return True


def get_user_stats() -> UserStats:
    """Get aggregated user statistics."""
    users = list(_store["users"].values())
    total_tasks = sum(
        1 for task in _store["tasks"].values()
        if task.get("assignee_id")
    )
    
    return UserStats(
        total=len(users),
        admins=sum(1 for u in users if u["role"] == "Admin"),
        members=sum(1 for u in users if u["role"] == "Member"),
        active=sum(1 for u in users if u["status"] == "Active"),
        pending=sum(1 for u in users if u["status"] == "Pending"),
        total_tasks=total_tasks
    )


# ============ PROJECT OPERATIONS ============

def get_all_projects() -> list[ProjectWithDetails]:
    """Get all projects with details."""
    projects = []
    for project_data in _store["projects"].values():
        project_details = _get_project_details(project_data)
        projects.append(project_details)
    return projects


def get_project_by_id(project_id: str) -> Optional[ProjectWithDetails]:
    """Get a single project by ID with details."""
    project_data = _store["projects"].get(project_id)
    if not project_data:
        return None
    return _get_project_details(project_data)


def _get_project_details(project_data: dict) -> ProjectWithDetails:
    """Enrich project data with members and task summary."""
    project_id = project_data["id"]
    
    # Get members
    member_ids = [
        pm["user_id"] for pm in _store["project_members"]
        if pm["project_id"] == project_id
    ]
    members = []
    for uid in member_ids:
        user_data = _store["users"].get(uid)
        if user_data:
            members.append(ProjectMember(
                id=uid,
                initials=_get_initials(user_data["full_name"]),
                full_name=user_data["full_name"],
                avatar_color=user_data["avatar_color"]
            ))
    
    # Get task summary
    project_tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    completed = sum(1 for t in project_tasks if t["status"] == TaskStatus.COMPLETED.value)
    in_progress = sum(1 for t in project_tasks if t["status"] == TaskStatus.IN_PROGRESS.value)
    
    # Count overdue tasks (not completed and past due date)
    today = date.today()
    overdue = sum(
        1 for t in project_tasks
        if t["status"] != TaskStatus.COMPLETED.value and t.get("due_date") and t["due_date"] < today
    )
    
    task_summary = TaskSummary(
        completed=completed,
        in_progress=in_progress,
        overdue=overdue,
        total=len(project_tasks)
    )
    
    # Calculate progress percentage
    progress = int((completed / len(project_tasks) * 100)) if project_tasks else 0
    
    return ProjectWithDetails(
        **project_data,
        members=members,
        task_summary=task_summary,
        progress=progress
    )


def create_project(data: ProjectCreate) -> Project:
    """Create a new project with optional members."""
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
            _store["project_members"].append({
                "id": _generate_id(),
                "project_id": project_id,
                "user_id": user_id,
                "assigned_at": now
            })
    
    return Project(**project_data)


def update_project(project_id: str, data: ProjectUpdate) -> Optional[Project]:
    """Update an existing project."""
    if project_id not in _store["projects"]:
        return None
    
    project_data = _store["projects"][project_id]
    update_dict = data.model_dump(exclude_unset=True)
    
    # Handle member_ids separately
    member_ids = update_dict.pop("member_ids", None)
    
    for key, value in update_dict.items():
        if value is not None:
            if isinstance(value, ProjectStatus):
                project_data[key] = value.value
            else:
                project_data[key] = value
    
    # Update members if provided
    if member_ids is not None:
        # Remove all current members
        _store["project_members"] = [
            pm for pm in _store["project_members"]
            if pm["project_id"] != project_id
        ]
        # Add new members
        now = _now()
        for user_id in member_ids:
            if user_id in _store["users"]:
                _store["project_members"].append({
                    "id": _generate_id(),
                    "project_id": project_id,
                    "user_id": user_id,
                    "assigned_at": now
                })
    
    project_data["updated_at"] = _now()
    return Project(**project_data)


def delete_project(project_id: str) -> bool:
    """Delete a project and all its tasks and member assignments."""
    if project_id not in _store["projects"]:
        return False
    
    # Remove all tasks
    _store["tasks"] = {
        tid: t for tid, t in _store["tasks"].items()
        if t["project_id"] != project_id
    }
    
    # Remove all member assignments
    _store["project_members"] = [
        pm for pm in _store["project_members"]
        if pm["project_id"] != project_id
    ]
    
    del _store["projects"][project_id]
    return True


def get_project_task_summary(project_id: str) -> Optional[TaskSummary]:
    """Get task summary for a specific project."""
    if project_id not in _store["projects"]:
        return None
    
    project_tasks = [t for t in _store["tasks"].values() if t["project_id"] == project_id]
    completed = sum(1 for t in project_tasks if t["status"] == TaskStatus.COMPLETED.value)
    in_progress = sum(1 for t in project_tasks if t["status"] == TaskStatus.IN_PROGRESS.value)
    
    today = date.today()
    overdue = sum(
        1 for t in project_tasks
        if t["status"] != TaskStatus.COMPLETED.value and t.get("due_date") and t["due_date"] < today
    )
    
    return TaskSummary(
        completed=completed,
        in_progress=in_progress,
        overdue=overdue,
        total=len(project_tasks)
    )


def add_project_member(project_id: str, user_id: str) -> bool:
    """Add a member to a project."""
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return False
    
    # Check if already a member
    for pm in _store["project_members"]:
        if pm["project_id"] == project_id and pm["user_id"] == user_id:
            return True  # Already a member
    
    _store["project_members"].append({
        "id": _generate_id(),
        "project_id": project_id,
        "user_id": user_id,
        "assigned_at": _now()
    })
    return True


def remove_project_member(project_id: str, user_id: str) -> bool:
    """Remove a member from a project."""
    initial_len = len(_store["project_members"])
    _store["project_members"] = [
        pm for pm in _store["project_members"]
        if not (pm["project_id"] == project_id and pm["user_id"] == user_id)
    ]
    return len(_store["project_members"]) < initial_len


def get_project_stats() -> ProjectStats:
    """Get aggregated project statistics."""
    projects = list(_store["projects"].values())
    total_tasks = len(_store["tasks"])
    
    return ProjectStats(
        total=len(projects),
        on_track=sum(1 for p in projects if p["status"] == "On track"),
        at_risk=sum(1 for p in projects if p["status"] == "At risk"),
        planning=sum(1 for p in projects if p["status"] == "Planning"),
        overdue=sum(1 for p in projects if p["status"] == "Overdue"),
        total_tasks=total_tasks
    )


# ============ TASK OPERATIONS ============

def create_task(data: TaskCreate) -> Optional[Task]:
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
        "status": data.status.value,
        "due_date": data.due_date,
        "assignee_id": data.assignee_id,
        "created_at": now,
        "updated_at": now,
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
        if value is not None:
            if isinstance(value, TaskStatus):
                task_data[key] = value.value
            else:
                task_data[key] = value
    
    task_data["updated_at"] = _now()
    return Task(**task_data)


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id not in _store["tasks"]:
        return False
    del _store["tasks"][task_id]
    return True


# ============ SEED DATA ============

def _seed():
    """Populate store with initial seed data based on Figma designs."""
    if _store["users"] or _store["projects"]:
        return  # Already seeded
    
    now = _now()
    base_date = datetime(2026, 7, 1)
    
    # ============ USERS ============
    users_data = [
        {"id": "user-1", "full_name": "You", "email": "you@acme.com", "role": "Admin", "status": "Active", "avatar_color": "#6366F1", "joined_at": base_date},
        {"id": "user-2", "full_name": "Sarah Lin", "email": "sarah@acme.com", "role": "Admin", "status": "Active", "avatar_color": "#EC4899", "joined_at": base_date},
        {"id": "user-3", "full_name": "James M.", "email": "james@acme.com", "role": "Member", "status": "Active", "avatar_color": "#F59E0B", "joined_at": datetime(2026, 7, 3)},
        {"id": "user-4", "full_name": "Kira P.", "email": "kira@acme.com", "role": "Member", "status": "Active", "avatar_color": "#10B981", "joined_at": datetime(2026, 7, 5)},
        {"id": "user-5", "full_name": "Tom R.", "email": "tom@acme.com", "role": "Member", "status": "Active", "avatar_color": "#3B82F6", "joined_at": datetime(2026, 7, 8)},
        {"id": "user-6", "full_name": "Nina B.", "email": "nina@acme.com", "role": "Member", "status": "Active", "avatar_color": "#8B5CF6", "joined_at": datetime(2026, 7, 10)},
        {"id": "user-7", "full_name": "Raj K.", "email": "raj@acme.com", "role": "Member", "status": "Active", "avatar_color": "#EF4444", "joined_at": datetime(2026, 7, 12)},
        {"id": "user-8", "full_name": "Amy L.", "email": "amy@acme.com", "role": "Member", "status": "Active", "avatar_color": "#06B6D4", "joined_at": datetime(2026, 7, 14)},
        {"id": "user-9", "full_name": "Dan M.", "email": "dan@acme.com", "role": "Member", "status": "Active", "avatar_color": "#84CC16", "joined_at": datetime(2026, 7, 16)},
        {"id": "user-10", "full_name": "Pending invite", "email": "alex@acme.com", "role": "Member", "status": "Pending", "avatar_color": "#6B7280", "joined_at": datetime(2026, 7, 15)},
    ]
    
    for u in users_data:
        _store["users"][u["id"]] = {
            **u,
            "created_at": now,
            "updated_at": now,
        }
    
    # ============ PROJECTS ============
    projects_data = [
        {"id": "proj-1", "name": "Website Redesign Q3", "description": "Redesign the company website with updated branding and improved user experience.", "status": "On track", "due_date": date(2026, 9, 30)},
        {"id": "proj-2", "name": "Mobile App v2", "description": "Major version update for the mobile application.", "status": "At risk", "due_date": date(2026, 8, 15)},
        {"id": "proj-3", "name": "Q3 Marketing Campaign", "description": "Q3 marketing initiatives and campaigns.", "status": "On track", "due_date": date(2026, 7, 31)},
        {"id": "proj-4", "name": "Brand Refresh", "description": "Update company branding and visual identity.", "status": "Planning", "due_date": date(2026, 10, 15)},
        {"id": "proj-5", "name": "API Integration v3", "description": "Third version of API integrations with partners.", "status": "On track", "due_date": date(2026, 11, 1)},
        {"id": "proj-6", "name": "Customer Portal Redesign", "description": "Redesign the customer-facing portal.", "status": "At risk", "due_date": date(2026, 8, 30)},
        {"id": "proj-7", "name": "Data Analytics Dashboard", "description": "Build a comprehensive analytics dashboard.", "status": "Planning", "due_date": date(2026, 12, 1)},
        {"id": "proj-8", "name": "Onboarding Revamp", "description": "Improve the user onboarding experience.", "status": "On track", "due_date": date(2026, 9, 15)},
        {"id": "proj-9", "name": "Security Audit 2026", "description": "Annual security audit and compliance review.", "status": "Overdue", "due_date": date(2026, 7, 10)},
        {"id": "proj-10", "name": "Internal Tools Platform", "description": "Platform for internal tools and automation.", "status": "On track", "due_date": date(2026, 10, 30)},
    ]
    
    for p in projects_data:
        _store["projects"][p["id"]] = {
            **p,
            "created_at": now,
            "updated_at": now,
        }
    
    # ============ PROJECT MEMBERS ============
    # Based on Figma: Website Redesign has SL, JM; Mobile App has KP, SL; etc.
    project_members_data = [
        # Website Redesign Q3 - SL, JM (and user-1 YO based on users screen)
        ("proj-1", "user-1"), ("proj-1", "user-2"), ("proj-1", "user-3"),
        # Mobile App v2 - KP, SL
        ("proj-2", "user-4"), ("proj-2", "user-2"),
        # Q3 Marketing Campaign - JM, YO
        ("proj-3", "user-3"), ("proj-3", "user-1"),
        # Brand Refresh - YO, KP (and user-8 based on users screen)
        ("proj-4", "user-1"), ("proj-4", "user-4"), ("proj-4", "user-8"),
        # API Integration v3 - SL, TR
        ("proj-5", "user-2"), ("proj-5", "user-5"),
        # Customer Portal Redesign - JM, NB, KP
        ("proj-6", "user-3"), ("proj-6", "user-6"), ("proj-6", "user-4"),
        # Data Analytics Dashboard - RK, SL
        ("proj-7", "user-7"), ("proj-7", "user-2"),
        # Onboarding Revamp - AL, JM
        ("proj-8", "user-8"), ("proj-8", "user-3"),
        # Security Audit 2026 - YO, DM, RK
        ("proj-9", "user-1"), ("proj-9", "user-9"), ("proj-9", "user-7"),
        # Internal Tools Platform - PR(user-10 is pending), KP, SL
        ("proj-10", "user-4"), ("proj-10", "user-2"), ("proj-10", "user-5"),
    ]
    
    for proj_id, user_id in project_members_data:
        _store["project_members"].append({
            "id": _generate_id(),
            "project_id": proj_id,
            "user_id": user_id,
            "assigned_at": now
        })
    
    # ============ TASKS ============
    # Create tasks based on the Figma data (tasks/total per project)
    tasks_config = [
        ("proj-1", 29, 18),  # Website Redesign Q3: 18/29, 7 in progress, 4 overdue
        ("proj-2", 20, 7),   # Mobile App v2: 7/20
        ("proj-3", 30, 24),  # Q3 Marketing Campaign: 24/30
        ("proj-4", 25, 3),   # Brand Refresh: 3/25
        ("proj-5", 34, 9),   # API Integration v3: 9/34
        ("proj-6", 22, 11),  # Customer Portal Redesign: 11/22
        ("proj-7", 18, 2),   # Data Analytics Dashboard: 2/18
        ("proj-8", 20, 14),  # Onboarding Revamp: 14/20
        ("proj-9", 15, 6),   # Security Audit 2026: 6/15
        ("proj-10", 40, 20), # Internal Tools Platform: 20/40
    ]
    
    # Get members for each project for assignment
    def get_project_member_ids(proj_id: str) -> list[str]:
        return [pm["user_id"] for pm in _store["project_members"] if pm["project_id"] == proj_id]
    
    task_counter = 0
    for proj_id, total, completed in tasks_config:
        members = get_project_member_ids(proj_id)
        project = _store["projects"][proj_id]
        project_due = project.get("due_date", date(2026, 12, 31))
        
        for i in range(total):
            task_counter += 1
            
            # Determine status
            if i < completed:
                status = TaskStatus.COMPLETED.value
            elif i < completed + (total - completed) // 2:
                status = TaskStatus.IN_PROGRESS.value
            else:
                status = TaskStatus.TODO.value
            
            # Assign to a member if available
            assignee_id = members[i % len(members)] if members else None
            
            # Set due date (some overdue for incomplete tasks)
            task_due = None
            if proj_id == "proj-1" and status != TaskStatus.COMPLETED.value and i < completed + 4:
                # 4 overdue tasks for Website Redesign
                task_due = date(2026, 6, 15)
            elif project_due:
                task_due = project_due - timedelta(days=(total - i))
            
            _store["tasks"][f"task-{task_counter}"] = {
                "id": f"task-{task_counter}",
                "project_id": proj_id,
                "title": f"Task {i + 1} for {project['name']}",
                "description": None,
                "status": status,
                "due_date": task_due,
                "assignee_id": assignee_id,
                "created_at": now,
                "updated_at": now,
            }


# Run seed on module load
_seed()
