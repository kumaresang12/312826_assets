"""Core service module with in-memory storage and CRUD operations."""

import uuid
from datetime import datetime, date
from typing import Optional

from ..schemas import (
    ProjectStatus,
    NotificationType,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    ProjectSummary,
    ProjectDetailResponse,
    ProjectListResponse,
    PaginationInfo,
    MemberSummary,
    MemberResponse,
    MemberListResponse,
    TaskSummary,
    UserSummary,
    UserListResponse,
    NotificationResponse,
    NotificationListResponse,
)

# In-memory storage
_store: dict = {
    "projects": {},
    "users": {},
    "project_members": {},  # project_id -> list of member assignments
    "tasks": {},  # project_id -> list of tasks
    "notifications": {},
}


def _get_initials(name: str) -> str:
    """Generate initials from a name."""
    parts = name.strip().split()
    if len(parts) >= 2:
        return (parts[0][0] + parts[1][0]).upper()
    elif len(parts) == 1 and parts[0]:
        return parts[0][0].upper()
    return ""


def _seed() -> None:
    """Seed initial data. Idempotent."""
    if _store["users"]:
        return  # Already seeded

    # Create users
    users = [
        {"id": str(uuid.uuid4()), "name": "Sarah Lee", "email": "sarah.lee@example.com", "avatar_url": None},
        {"id": str(uuid.uuid4()), "name": "John Miller", "email": "john.miller@example.com", "avatar_url": None},
        {"id": str(uuid.uuid4()), "name": "Kevin Park", "email": "kevin.park@example.com", "avatar_url": None},
        {"id": str(uuid.uuid4()), "name": "Yuki Ono", "email": "yuki.ono@example.com", "avatar_url": None},
    ]
    for user in users:
        user["initials"] = _get_initials(user["name"])
        _store["users"][user["id"]] = user

    user_ids = list(_store["users"].keys())
    now = datetime.utcnow()

    # Create projects with seed data matching Figma design
    projects_data = [
        {
            "name": "Website Redesign Q3",
            "description": "Redesign the company website with updated branding and improved user experience.",
            "status": ProjectStatus.ON_TRACK,
            "due_date": date(2026, 9, 30),
            "tasks_completed": 18,
            "tasks_total": 29,
            "member_ids": [user_ids[0], user_ids[1]],  # SL, JM
        },
        {
            "name": "Mobile App v2",
            "description": "Version 2 of the mobile application with new features.",
            "status": ProjectStatus.AT_RISK,
            "due_date": date(2026, 8, 15),
            "tasks_completed": 7,
            "tasks_total": 20,
            "member_ids": [user_ids[2]],  # KP
        },
        {
            "name": "Q3 Marketing Campaign",
            "description": "Marketing campaign for Q3 product launches.",
            "status": ProjectStatus.ON_TRACK,
            "due_date": date(2026, 7, 31),
            "tasks_completed": 24,
            "tasks_total": 30,
            "member_ids": [user_ids[1]],  # JM
        },
        {
            "name": "Brand Refresh",
            "description": "Complete brand refresh including logo and style guide.",
            "status": ProjectStatus.PLANNING,
            "due_date": date(2026, 10, 15),
            "tasks_completed": 3,
            "tasks_total": 25,
            "member_ids": [user_ids[3], user_ids[2]],  # YO, KP
        },
    ]

    for proj_data in projects_data:
        project_id = str(uuid.uuid4())
        tasks_completed = proj_data.pop("tasks_completed")
        tasks_total = proj_data.pop("tasks_total")
        member_ids = proj_data.pop("member_ids")

        progress = int((tasks_completed / tasks_total) * 100) if tasks_total > 0 else 0

        project = {
            "id": project_id,
            "name": proj_data["name"],
            "description": proj_data["description"],
            "status": proj_data["status"],
            "due_date": proj_data["due_date"],
            "created_at": now,
            "updated_at": now,
            "created_by": user_ids[0],
        }
        _store["projects"][project_id] = project

        # Add members
        _store["project_members"][project_id] = []
        for mid in member_ids:
            _store["project_members"][project_id].append({
                "user_id": mid,
                "assigned_at": now,
                "assigned_by": user_ids[0],
            })

        # Add tasks to match counts
        _store["tasks"][project_id] = []
        for i in range(tasks_total):
            task_status = "completed" if i < tasks_completed else "pending"
            _store["tasks"][project_id].append({
                "id": str(uuid.uuid4()),
                "project_id": project_id,
                "status": task_status,
                "due_date": None,
                "created_at": now,
                "updated_at": now,
            })


# Seed on module load
_seed()


def _calculate_task_summary(project_id: str) -> TaskSummary:
    """Calculate task summary for a project."""
    tasks = _store["tasks"].get(project_id, [])
    total = len(tasks)
    completed = sum(1 for t in tasks if t["status"] == "completed")
    in_progress = sum(1 for t in tasks if t["status"] == "in_progress")
    today = date.today()
    overdue = sum(
        1 for t in tasks
        if t["status"] != "completed" and t["due_date"] and t["due_date"] < today
    )
    return TaskSummary(total=total, completed=completed, in_progress=in_progress, overdue=overdue)


def _calculate_progress(project_id: str) -> int:
    """Calculate progress percentage for a project."""
    tasks = _store["tasks"].get(project_id, [])
    total = len(tasks)
    if total == 0:
        return 0
    completed = sum(1 for t in tasks if t["status"] == "completed")
    return int((completed / total) * 100)


def _get_project_members(project_id: str) -> list[MemberSummary]:
    """Get member summaries for a project."""
    members = []
    for assignment in _store["project_members"].get(project_id, []):
        user = _store["users"].get(assignment["user_id"])
        if user:
            members.append(MemberSummary(
                id=user["id"],
                name=user["name"],
                initials=user["initials"],
                avatar_url=user.get("avatar_url"),
            ))
    return members


def _get_project_members_full(project_id: str) -> list[MemberResponse]:
    """Get full member responses for a project."""
    members = []
    for assignment in _store["project_members"].get(project_id, []):
        user = _store["users"].get(assignment["user_id"])
        if user:
            members.append(MemberResponse(
                id=user["id"],
                name=user["name"],
                email=user["email"],
                initials=user["initials"],
                avatar_url=user.get("avatar_url"),
                assigned_at=assignment["assigned_at"],
                assigned_by=assignment.get("assigned_by"),
            ))
    return members


def list_projects(
    search: Optional[str] = None,
    status: Optional[ProjectStatus] = None,
    sort_by: Optional[str] = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> ProjectListResponse:
    """List projects with filtering, sorting, and pagination."""
    projects = list(_store["projects"].values())

    # Filter by search
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]

    # Filter by status
    if status:
        projects = [p for p in projects if p["status"] == status]

    # Sort
    if sort_by:
        reverse = order == "desc"
        if sort_by == "name":
            projects.sort(key=lambda p: p["name"].lower(), reverse=reverse)
        elif sort_by == "status":
            projects.sort(key=lambda p: p["status"].value, reverse=reverse)
        elif sort_by == "due_date":
            projects.sort(key=lambda p: (p["due_date"] is None, p["due_date"]), reverse=reverse)
        elif sort_by == "progress":
            projects.sort(key=lambda p: _calculate_progress(p["id"]), reverse=reverse)
        elif sort_by == "created_at":
            projects.sort(key=lambda p: p["created_at"], reverse=reverse)
        elif sort_by == "updated_at":
            projects.sort(key=lambda p: p["updated_at"], reverse=reverse)

    # Pagination
    total_items = len(projects)
    total_pages = (total_items + page_size - 1) // page_size if total_items > 0 else 0
    start = (page - 1) * page_size
    end = start + page_size
    paginated = projects[start:end]

    # Build response
    items = []
    for p in paginated:
        task_summary = _calculate_task_summary(p["id"])
        items.append(ProjectSummary(
            id=p["id"],
            name=p["name"],
            status=p["status"],
            due_date=p["due_date"],
            members=_get_project_members(p["id"]),
            tasks_completed=task_summary.completed,
            tasks_total=task_summary.total,
            progress=_calculate_progress(p["id"]),
            created_at=p["created_at"],
            updated_at=p["updated_at"],
        ))

    return ProjectListResponse(
        items=items,
        pagination=PaginationInfo(
            page=page,
            page_size=page_size,
            total_items=total_items,
            total_pages=total_pages,
        ),
    )


def get_project(project_id: str) -> Optional[ProjectDetailResponse]:
    """Get a project by ID."""
    project = _store["projects"].get(project_id)
    if not project:
        return None

    return ProjectDetailResponse(
        id=project["id"],
        name=project["name"],
        description=project.get("description"),
        status=project["status"],
        due_date=project.get("due_date"),
        members=_get_project_members_full(project["id"]),
        task_summary=_calculate_task_summary(project["id"]),
        progress=_calculate_progress(project["id"]),
        created_at=project["created_at"],
        updated_at=project["updated_at"],
        created_by=project.get("created_by"),
    )


def create_project(data: ProjectCreateRequest) -> ProjectDetailResponse:
    """Create a new project."""
    now = datetime.utcnow()
    project_id = str(uuid.uuid4())

    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
        "created_by": None,
    }
    _store["projects"][project_id] = project
    _store["project_members"][project_id] = []
    _store["tasks"][project_id] = []

    # Add members
    if data.member_ids:
        for mid in data.member_ids:
            if mid in _store["users"]:
                _store["project_members"][project_id].append({
                    "user_id": mid,
                    "assigned_at": now,
                    "assigned_by": None,
                })

    return get_project(project_id)  # type: ignore


def update_project(project_id: str, data: ProjectUpdateRequest) -> Optional[ProjectDetailResponse]:
    """Update an existing project."""
    project = _store["projects"].get(project_id)
    if not project:
        return None

    now = datetime.utcnow()

    if data.name is not None:
        project["name"] = data.name
    if data.description is not None:
        project["description"] = data.description
    if data.status is not None:
        project["status"] = data.status
    if data.due_date is not None:
        project["due_date"] = data.due_date

    project["updated_at"] = now

    # Update members if provided
    if data.member_ids is not None:
        _store["project_members"][project_id] = []
        for mid in data.member_ids:
            if mid in _store["users"]:
                _store["project_members"][project_id].append({
                    "user_id": mid,
                    "assigned_at": now,
                    "assigned_by": None,
                })

    return get_project(project_id)


def delete_project(project_id: str) -> bool:
    """Delete a project."""
    if project_id not in _store["projects"]:
        return False

    del _store["projects"][project_id]
    _store["project_members"].pop(project_id, None)
    _store["tasks"].pop(project_id, None)
    return True


def list_project_members(project_id: str) -> Optional[MemberListResponse]:
    """List members of a project."""
    if project_id not in _store["projects"]:
        return None
    return MemberListResponse(items=_get_project_members_full(project_id))


def add_project_member(project_id: str, user_id: str) -> Optional[MemberResponse]:
    """Add a member to a project."""
    if project_id not in _store["projects"]:
        return None
    if user_id not in _store["users"]:
        return None

    # Check if already a member
    for m in _store["project_members"].get(project_id, []):
        if m["user_id"] == user_id:
            return None  # Already a member

    now = datetime.utcnow()
    _store["project_members"].setdefault(project_id, []).append({
        "user_id": user_id,
        "assigned_at": now,
        "assigned_by": None,
    })

    user = _store["users"][user_id]
    return MemberResponse(
        id=user["id"],
        name=user["name"],
        email=user["email"],
        initials=user["initials"],
        avatar_url=user.get("avatar_url"),
        assigned_at=now,
        assigned_by=None,
    )


def remove_project_member(project_id: str, member_id: str) -> bool:
    """Remove a member from a project."""
    if project_id not in _store["projects"]:
        return False

    members = _store["project_members"].get(project_id, [])
    for i, m in enumerate(members):
        if m["user_id"] == member_id:
            members.pop(i)
            return True
    return False


def search_tenant_users(
    tenant_id: str,
    search: Optional[str] = None,
    limit: int = 10,
) -> UserListResponse:
    """Search users within a tenant."""
    users = list(_store["users"].values())

    if search:
        search_lower = search.lower()
        users = [
            u for u in users
            if search_lower in u["name"].lower() or search_lower in u["email"].lower()
        ]

    users = users[:limit]

    return UserListResponse(
        items=[
            UserSummary(
                id=u["id"],
                name=u["name"],
                email=u["email"],
                initials=u["initials"],
                avatar_url=u.get("avatar_url"),
            )
            for u in users
        ]
    )


def list_notifications(
    user_id: str,
    unread_only: bool = False,
    limit: int = 20,
) -> NotificationListResponse:
    """List notifications for a user."""
    notifications = [
        n for n in _store["notifications"].values()
        if n.get("user_id") == user_id
    ]

    if unread_only:
        notifications = [n for n in notifications if not n["is_read"]]

    notifications.sort(key=lambda n: n["created_at"], reverse=True)
    notifications = notifications[:limit]

    unread_count = sum(1 for n in _store["notifications"].values() if n.get("user_id") == user_id and not n["is_read"])

    return NotificationListResponse(
        items=[
            NotificationResponse(
                id=n["id"],
                type=n["type"],
                message=n["message"],
                is_read=n["is_read"],
                related_project_id=n.get("related_project_id"),
                created_at=n["created_at"],
            )
            for n in notifications
        ],
        unread_count=unread_count,
    )


def mark_notification_read(notification_id: str, user_id: str) -> Optional[NotificationResponse]:
    """Mark a notification as read."""
    notification = _store["notifications"].get(notification_id)
    if not notification or notification.get("user_id") != user_id:
        return None

    notification["is_read"] = True

    return NotificationResponse(
        id=notification["id"],
        type=notification["type"],
        message=notification["message"],
        is_read=notification["is_read"],
        related_project_id=notification.get("related_project_id"),
        created_at=notification["created_at"],
    )
