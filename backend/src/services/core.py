"""In-memory store and CRUD operations for AIRE Worklist."""
import uuid
from datetime import date, datetime
from typing import Optional

from src.schemas import (
    MemberSummary,
    ProjectCreate,
    ProjectMember,
    ProjectStats,
    ProjectStatus,
    ProjectUpdate,
    ProjectWithDetails,
    TaskCreate,
    Task,
    TaskStatus,
    TaskSummary,
    User,
    UserCreate,
    UserRole,
    UserStats,
    UserStatus,
    UserUpdate,
    UserWithProjects,
    ProjectSummary,
)


# In-memory stores
_store: dict[str, dict[str, dict]] = {
    "users": {},
    "projects": {},
    "tasks": {},
    "project_members": {},
}


def _get_initials(full_name: str) -> str:
    """Get initials from full name."""
    parts = full_name.split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[-1][0]).upper()
    elif len(parts) == 1 and len(parts[0]) >= 2:
        return parts[0][:2].upper()
    return "??"


def _now() -> datetime:
    """Get current datetime."""
    return datetime.utcnow()


# ========== User Operations ==========

def create_user(data: UserCreate) -> User:
    """Create a new user."""
    user_id = str(uuid.uuid4())
    now = _now()
    user_data = {
        "id": user_id,
        "fullName": data.fullName,
        "email": data.email,
        "role": data.role,
        "status": data.status,
        "avatarColor": data.avatarColor,
        "joinedAt": now,
        "createdAt": now,
        "updatedAt": now,
    }
    _store["users"][user_id] = user_data
    return User(**user_data)


def get_user(user_id: str) -> Optional[User]:
    """Get a user by ID."""
    data = _store["users"].get(user_id)
    if data:
        return User(**data)
    return None


def get_user_with_projects(user_id: str) -> Optional[UserWithProjects]:
    """Get a user with project assignments."""
    data = _store["users"].get(user_id)
    if not data:
        return None
    
    # Get assigned projects
    assigned_projects = []
    task_count = 0
    for pm in _store["project_members"].values():
        if pm["userId"] == user_id:
            project = _store["projects"].get(pm["projectId"])
            if project:
                project_tasks = [t for t in _store["tasks"].values() if t["projectId"] == project["id"]]
                completed = sum(1 for t in project_tasks if t["status"] == TaskStatus.COMPLETED)
                user_tasks = sum(1 for t in project_tasks if t.get("assigneeId") == user_id)
                task_count += user_tasks
                assigned_projects.append(ProjectSummary(
                    id=project["id"],
                    name=project["name"],
                    status=project["status"],
                    dueDate=project["dueDate"],
                    taskCount=len(project_tasks),
                    completedTaskCount=completed,
                ))
    
    return UserWithProjects(
        **data,
        assignedProjects=assigned_projects,
        taskCount=task_count,
    )


def list_users(search: Optional[str] = None) -> list[UserWithProjects]:
    """List all users with optional search filter."""
    users = []
    for user_id, data in _store["users"].items():
        if search:
            search_lower = search.lower()
            if (search_lower not in data["fullName"].lower() and 
                search_lower not in data["email"].lower()):
                continue
        user_with_projects = get_user_with_projects(user_id)
        if user_with_projects:
            users.append(user_with_projects)
    return users


def update_user(user_id: str, data: UserUpdate) -> Optional[User]:
    """Update a user."""
    if user_id not in _store["users"]:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    if update_data:
        update_data["updatedAt"] = _now()
        _store["users"][user_id].update(update_data)
    
    return User(**_store["users"][user_id])


def delete_user(user_id: str) -> bool:
    """Delete a user."""
    if user_id not in _store["users"]:
        return False
    
    # Remove from project members
    to_delete = [pm_id for pm_id, pm in _store["project_members"].items() if pm["userId"] == user_id]
    for pm_id in to_delete:
        del _store["project_members"][pm_id]
    
    # Unassign from tasks
    for task in _store["tasks"].values():
        if task.get("assigneeId") == user_id:
            task["assigneeId"] = None
    
    del _store["users"][user_id]
    return True


def get_user_stats() -> UserStats:
    """Get user statistics."""
    users = list(_store["users"].values())
    
    # Count tasks per user
    total_tasks = 0
    for user_id in _store["users"]:
        for task in _store["tasks"].values():
            if task.get("assigneeId") == user_id:
                total_tasks += 1
    
    return UserStats(
        total=len(users),
        admins=sum(1 for u in users if u["role"] == UserRole.ADMIN),
        members=sum(1 for u in users if u["role"] == UserRole.MEMBER),
        active=sum(1 for u in users if u["status"] == UserStatus.ACTIVE),
        pending=sum(1 for u in users if u["status"] == UserStatus.PENDING),
        totalTasks=total_tasks,
    )


def resend_invite(user_id: str) -> bool:
    """Resend invitation to a pending user."""
    user = _store["users"].get(user_id)
    if user and user["status"] == UserStatus.PENDING:
        # In a real app, would send email here
        return True
    return False


def revoke_invite(user_id: str) -> bool:
    """Revoke invitation for a pending user."""
    user = _store["users"].get(user_id)
    if user and user["status"] == UserStatus.PENDING:
        return delete_user(user_id)
    return False


# ========== Project Operations ==========

def create_project(data: ProjectCreate) -> ProjectWithDetails:
    """Create a new project."""
    project_id = str(uuid.uuid4())
    now = _now()
    project_data = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "dueDate": data.dueDate,
        "createdAt": now,
        "updatedAt": now,
    }
    _store["projects"][project_id] = project_data
    
    # Add members
    for user_id in data.memberIds:
        if user_id in _store["users"]:
            add_project_member(project_id, user_id)
    
    return get_project_with_details(project_id)


def get_project(project_id: str) -> Optional[ProjectWithDetails]:
    """Get a project by ID."""
    return get_project_with_details(project_id)


def get_project_with_details(project_id: str) -> Optional[ProjectWithDetails]:
    """Get a project with all details."""
    data = _store["projects"].get(project_id)
    if not data:
        return None
    
    # Get members
    members = []
    for pm in _store["project_members"].values():
        if pm["projectId"] == project_id:
            user = _store["users"].get(pm["userId"])
            if user:
                members.append(MemberSummary(
                    id=user["id"],
                    fullName=user["fullName"],
                    initials=_get_initials(user["fullName"]),
                    avatarColor=user["avatarColor"],
                ))
    
    # Get task summary
    tasks = [t for t in _store["tasks"].values() if t["projectId"] == project_id]
    completed = sum(1 for t in tasks if t["status"] == TaskStatus.COMPLETED)
    in_progress = sum(1 for t in tasks if t["status"] == TaskStatus.IN_PROGRESS)
    overdue = sum(1 for t in tasks if t["status"] == TaskStatus.OVERDUE)
    
    total_tasks = len(tasks)
    progress = (completed * 100 // total_tasks) if total_tasks > 0 else 0
    
    return ProjectWithDetails(
        **data,
        members=members,
        taskSummary=TaskSummary(
            completed=completed,
            inProgress=in_progress,
            overdue=overdue,
            total=total_tasks,
        ),
        completedTasks=completed,
        totalTasks=total_tasks,
        progressPercent=progress,
    )


def list_projects(search: Optional[str] = None) -> list[ProjectWithDetails]:
    """List all projects with optional search filter."""
    projects = []
    for project_id, data in _store["projects"].items():
        if search:
            search_lower = search.lower()
            if search_lower not in data["name"].lower():
                continue
        project_with_details = get_project_with_details(project_id)
        if project_with_details:
            projects.append(project_with_details)
    return projects


def update_project(project_id: str, data: ProjectUpdate) -> Optional[ProjectWithDetails]:
    """Update a project."""
    if project_id not in _store["projects"]:
        return None
    
    update_data = data.model_dump(exclude_unset=True, exclude={"memberIds"})
    if update_data:
        update_data["updatedAt"] = _now()
        _store["projects"][project_id].update(update_data)
    
    # Update members if provided
    if data.memberIds is not None:
        # Remove existing members
        to_delete = [pm_id for pm_id, pm in _store["project_members"].items() if pm["projectId"] == project_id]
        for pm_id in to_delete:
            del _store["project_members"][pm_id]
        
        # Add new members
        for user_id in data.memberIds:
            if user_id in _store["users"]:
                add_project_member(project_id, user_id)
    
    return get_project_with_details(project_id)


def delete_project(project_id: str) -> bool:
    """Delete a project."""
    if project_id not in _store["projects"]:
        return False
    
    # Remove project members
    to_delete = [pm_id for pm_id, pm in _store["project_members"].items() if pm["projectId"] == project_id]
    for pm_id in to_delete:
        del _store["project_members"][pm_id]
    
    # Remove tasks
    to_delete = [task_id for task_id, task in _store["tasks"].items() if task["projectId"] == project_id]
    for task_id in to_delete:
        del _store["tasks"][task_id]
    
    del _store["projects"][project_id]
    return True


def add_project_member(project_id: str, user_id: str) -> Optional[ProjectMember]:
    """Add a member to a project."""
    if project_id not in _store["projects"] or user_id not in _store["users"]:
        return None
    
    # Check if already a member
    for pm in _store["project_members"].values():
        if pm["projectId"] == project_id and pm["userId"] == user_id:
            return ProjectMember(**pm)
    
    pm_id = str(uuid.uuid4())
    pm_data = {
        "id": pm_id,
        "userId": user_id,
        "projectId": project_id,
        "assignedAt": _now(),
    }
    _store["project_members"][pm_id] = pm_data
    return ProjectMember(**pm_data)


def remove_project_member(project_id: str, user_id: str) -> bool:
    """Remove a member from a project."""
    for pm_id, pm in list(_store["project_members"].items()):
        if pm["projectId"] == project_id and pm["userId"] == user_id:
            del _store["project_members"][pm_id]
            return True
    return False


def get_project_stats() -> ProjectStats:
    """Get project statistics."""
    projects = list(_store["projects"].values())
    total_tasks = len(_store["tasks"])
    
    return ProjectStats(
        total=len(projects),
        onTrack=sum(1 for p in projects if p["status"] == ProjectStatus.ON_TRACK),
        atRisk=sum(1 for p in projects if p["status"] == ProjectStatus.AT_RISK),
        planning=sum(1 for p in projects if p["status"] == ProjectStatus.PLANNING),
        overdue=sum(1 for p in projects if p["status"] == ProjectStatus.OVERDUE),
        totalTasks=total_tasks,
    )


# ========== Task Operations ==========

def create_task(data: TaskCreate) -> Optional[Task]:
    """Create a new task."""
    if data.projectId not in _store["projects"]:
        return None
    
    task_id = str(uuid.uuid4())
    now = _now()
    task_data = {
        "id": task_id,
        "title": data.title,
        "status": data.status,
        "projectId": data.projectId,
        "assigneeId": data.assigneeId,
        "createdAt": now,
        "updatedAt": now,
    }
    _store["tasks"][task_id] = task_data
    return Task(**task_data)


def get_task(task_id: str) -> Optional[Task]:
    """Get a task by ID."""
    data = _store["tasks"].get(task_id)
    if data:
        return Task(**data)
    return None


def list_tasks(project_id: Optional[str] = None) -> list[Task]:
    """List all tasks with optional project filter."""
    tasks = []
    for data in _store["tasks"].values():
        if project_id and data["projectId"] != project_id:
            continue
        tasks.append(Task(**data))
    return tasks


# ========== Seed Data ==========

def _seed():
    """Seed the database with initial data."""
    if _store["users"]:
        return  # Already seeded
    
    # Avatar colors palette
    colors = ["#6366F1", "#818CF8", "#F472B6", "#34D399", "#FBBF24", "#60A5FA", "#EF4444", "#10B981", "#F97316", "#A78BFA", "#8B5CF6"]
    
    # Create users
    users_data = [
        ("You", "you@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, colors[0]),
        ("Sarah Lin", "sarah@acme.com", UserRole.ADMIN, UserStatus.ACTIVE, colors[1]),
        ("James M.", "james@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[2]),
        ("Kira P.", "kira@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[3]),
        ("Tom R.", "tom@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[5]),
        ("Nina B.", "nina@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[9]),
        ("Raj K.", "raj@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[8]),
        ("Amy L.", "amy@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[7]),
        ("Dan M.", "dan@acme.com", UserRole.MEMBER, UserStatus.ACTIVE, colors[6]),
        ("Pending invite", "alex@acme.com", UserRole.MEMBER, UserStatus.PENDING, "#D1D5DB"),
    ]
    
    user_ids = {}
    for name, email, role, status, color in users_data:
        user = create_user(UserCreate(
            fullName=name,
            email=email,
            role=role,
            status=status,
            avatarColor=color,
        ))
        user_ids[name] = user.id
    
    # Create projects with members
    projects_data = [
        ("Website Redesign Q3", "Redesign the company website with updated branding and improved user experience.", ProjectStatus.ON_TRACK, date(2026, 9, 30), ["Sarah Lin", "James M."]),
        ("Mobile App v2", "Develop version 2 of our mobile application.", ProjectStatus.AT_RISK, date(2026, 8, 15), ["Kira P.", "Sarah Lin"]),
        ("Q3 Marketing Campaign", "Execute marketing campaign for Q3.", ProjectStatus.ON_TRACK, date(2026, 7, 31), ["James M.", "You"]),
        ("Brand Refresh", "Update brand guidelines and assets.", ProjectStatus.PLANNING, date(2026, 10, 15), ["You", "Kira P."]),
        ("API Integration v3", "Integrate with third-party APIs.", ProjectStatus.ON_TRACK, date(2026, 11, 1), ["Sarah Lin", "Tom R."]),
        ("Customer Portal Redesign", "Redesign customer portal for better UX.", ProjectStatus.AT_RISK, date(2026, 8, 30), ["James M.", "Nina B.", "Kira P."]),
        ("Data Analytics Dashboard", "Build analytics dashboard for data insights.", ProjectStatus.PLANNING, date(2026, 12, 1), ["Raj K.", "Sarah Lin"]),
        ("Onboarding Revamp", "Improve user onboarding experience.", ProjectStatus.ON_TRACK, date(2026, 9, 15), ["Amy L.", "James M."]),
        ("Security Audit 2026", "Conduct annual security audit.", ProjectStatus.OVERDUE, date(2026, 7, 10), ["You", "Dan M."]),
        ("Internal Tools Platform", "Build internal tools platform.", ProjectStatus.ON_TRACK, date(2026, 10, 30), ["Sarah Lin", "Kira P.", "Tom R."]),  # PR added as placeholder
    ]
    
    project_ids = {}
    for name, desc, status, due, members in projects_data:
        member_ids = [user_ids[m] for m in members if m in user_ids]
        project = create_project(ProjectCreate(
            name=name,
            description=desc,
            status=status,
            dueDate=due,
            memberIds=member_ids,
        ))
        project_ids[name] = project.id
    
    # Create tasks for each project (matching the counts in Figma)
    task_distributions = [
        ("Website Redesign Q3", 18, 7, 4),  # completed, in progress, overdue = 29 total
        ("Mobile App v2", 7, 10, 3),  # 20 total
        ("Q3 Marketing Campaign", 24, 4, 2),  # 30 total
        ("Brand Refresh", 3, 15, 7),  # 25 total
        ("API Integration v3", 9, 20, 5),  # 34 total
        ("Customer Portal Redesign", 11, 8, 3),  # 22 total
        ("Data Analytics Dashboard", 2, 12, 4),  # 18 total
        ("Onboarding Revamp", 14, 4, 2),  # 20 total
        ("Security Audit 2026", 6, 5, 4),  # 15 total
        ("Internal Tools Platform", 20, 15, 5),  # 40 total
    ]
    
    # Get project member IDs for task assignment
    for proj_name, completed, in_progress, overdue in task_distributions:
        proj_id = project_ids.get(proj_name)
        if not proj_id:
            continue
        
        # Get members for this project
        proj_members = []
        for pm in _store["project_members"].values():
            if pm["projectId"] == proj_id:
                proj_members.append(pm["userId"])
        
        # Create completed tasks
        for i in range(completed):
            assignee = proj_members[i % len(proj_members)] if proj_members else None
            create_task(TaskCreate(
                title=f"{proj_name} task {i+1} - completed",
                status=TaskStatus.COMPLETED,
                projectId=proj_id,
                assigneeId=assignee,
            ))
        
        # Create in-progress tasks
        for i in range(in_progress):
            assignee = proj_members[i % len(proj_members)] if proj_members else None
            create_task(TaskCreate(
                title=f"{proj_name} task {completed+i+1} - in progress",
                status=TaskStatus.IN_PROGRESS,
                projectId=proj_id,
                assigneeId=assignee,
            ))
        
        # Create overdue tasks
        for i in range(overdue):
            assignee = proj_members[i % len(proj_members)] if proj_members else None
            create_task(TaskCreate(
                title=f"{proj_name} task {completed+in_progress+i+1} - overdue",
                status=TaskStatus.OVERDUE,
                projectId=proj_id,
                assigneeId=assignee,
            ))


# Run seed on module load
_seed()
