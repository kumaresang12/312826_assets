import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate,
)


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Enrich with task counts
    enriched = [_enrich_project(store, p) for p in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    # Cascade delete tasks
    tasks_to_delete = [
        tid for tid, t in store["tasks"].items()
        if t.get("project_id") == project_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    tasks = list(store["tasks"].values())
    project_tasks = [t for t in tasks if t.get("project_id") == project["id"]]
    task_count = len(project_tasks)
    completed_task_count = len([t for t in project_tasks if t.get("status") == "completed"])
    return {
        **project,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


# Task Functions
def _next_task_number(store: dict[str, Any]) -> str:
    tasks = store["tasks"].values()
    max_num = 0
    for t in tasks:
        tn = t.get("task_number", "TASK-000")
        try:
            num = int(tn.split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            pass
    return f"TASK-{max_num + 1:03d}"


def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify project exists
    if data.project_id not in store["projects"]:
        return None

    # Verify assignee if provided
    if data.assignee_id:
        member = store["team_members"].get(data.assignee_id)
        if not member or not member.get("is_active", False):
            return {"error": "assignee_not_found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        "title": data.title,
        "description": data.description,
        "project_id": data.project_id,
        "assignee_id": data.assignee_id,
        "status": data.status,
        "priority": data.priority,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["tasks"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Project filter
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Assignee filter
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Enrich tasks
    enriched = [_enrich_task(store, t) for t in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Verify project if changed
    if "project_id" in update_data:
        if update_data["project_id"] not in store["projects"]:
            return {"error": "project_not_found"}

    # Verify assignee if changed
    if "assignee_id" in update_data and update_data["assignee_id"] is not None:
        member = store["team_members"].get(update_data["assignee_id"])
        if not member or not member.get("is_active", False):
            return {"error": "assignee_not_found"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    # Get project name
    project = store["projects"].get(task.get("project_id"))
    project_name = project.get("name", "") if project else ""

    # Get assignee name
    assignee_name = None
    if task.get("assignee_id"):
        member = store["team_members"].get(task["assignee_id"])
        if member:
            assignee_name = member.get("name")

    # Calculate is_overdue
    is_overdue = False
    if task.get("due_date") and task.get("status") != "completed":
        due = task["due_date"]
        if isinstance(due, date):
            is_overdue = due < date.today()

    return {
        **task,
        "project_name": project_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue,
    }


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    # Check email uniqueness
    for member in store["team_members"].values():
        if member.get("email", "").lower() == data.email.lower():
            return {"error": "email_exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "avatar_url": data.avatar_url,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return _enrich_team_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None
    return _enrich_team_member(store, record)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["team_members"].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]

    # Role filter
    if role:
        items = [i for i in items if i.get("role") == role]

    # Active filter
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    # Enrich members
    enriched = [_enrich_team_member(store, m) for m in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check email uniqueness if changed
    if "email" in update_data:
        for mid, member in store["team_members"].items():
            if mid != member_id and member.get("email", "").lower() == update_data["email"].lower():
                return {"error": "email_exists"}

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    record = store["team_members"].get(member_id)
    if not record:
        return False
    # Soft delete
    record["is_active"] = False
    record["updated_at"] = datetime.utcnow()
    return True


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    # Count assigned non-completed tasks
    tasks = store["tasks"].values()
    assigned_count = len([
        t for t in tasks
        if t.get("assignee_id") == member["id"] and t.get("status") != "completed"
    ])
    return {
        **member,
        "assigned_task_count": assigned_count,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store["projects"].values())
    tasks = list(store["tasks"].values())
    members = list(store["team_members"].values())

    total_projects = len(projects)
    active_projects = len([p for p in projects if p.get("status") == "active"])

    total_tasks = len(tasks)
    tasks_todo = len([t for t in tasks if t.get("status") == "todo"])
    tasks_in_progress = len([t for t in tasks if t.get("status") == "in_progress"])
    tasks_completed = len([t for t in tasks if t.get("status") == "completed"])

    today = date.today()
    overdue_tasks = 0
    for t in tasks:
        due = t.get("due_date")
        if due and t.get("status") != "completed":
            if isinstance(due, date) and due < today:
                overdue_tasks += 1

    total_team_members = len(members)
    active_team_members = len([m for m in members if m.get("is_active")])

    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_todo": tasks_todo,
        "tasks_in_progress": tasks_in_progress,
        "tasks_completed": tasks_completed,
        "overdue_tasks": overdue_tasks,
        "total_team_members": total_team_members,
        "active_team_members": active_team_members,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    # Check if already seeded
    if store.get("projects") or store.get("tasks") or store.get("team_members"):
        return

    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Alice Johnson",
        email="alice.johnson@company.com",
        role="manager",
        avatar_url=None
    ))

    member2 = create_team_member(store, TeamMemberCreate(
        name="Bob Smith",
        email="bob.smith@company.com",
        role="developer",
        avatar_url=None
    ))

    member3 = create_team_member(store, TeamMemberCreate(
        name="Carol Williams",
        email="carol.williams@company.com",
        role="designer",
        avatar_url=None
    ))

    member4 = create_team_member(store, TeamMemberCreate(
        name="David Brown",
        email="david.brown@company.com",
        role="qa",
        avatar_url=None
    ))

    # Create projects
    from datetime import timedelta
    today = date.today()

    project1 = create_project(store, ProjectCreate(
        name="Website Redesign",
        description="Complete overhaul of the company website with modern design",
        status="active",
        due_date=today + timedelta(days=60)
    ))

    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        description="Native mobile application for iOS and Android platforms",
        status="active",
        due_date=today + timedelta(days=90)
    ))

    project3 = create_project(store, ProjectCreate(
        name="API Integration",
        description="Third-party API integration for payment processing",
        status="on_hold",
        due_date=today + timedelta(days=30)
    ))

    project4 = create_project(store, ProjectCreate(
        name="Legacy System Migration",
        description="Migration from legacy systems to cloud infrastructure",
        status="completed",
        due_date=today - timedelta(days=10)
    ))

    # Create tasks
    create_task(store, TaskCreate(
        title="Design homepage mockup",
        description="Create initial design mockups for the new homepage",
        project_id=project1["id"],
        assignee_id=member3["id"],
        status="in_progress",
        priority="high",
        due_date=today + timedelta(days=7)
    ))

    create_task(store, TaskCreate(
        title="Implement user authentication",
        description="Set up OAuth2 authentication system",
        project_id=project1["id"],
        assignee_id=member2["id"],
        status="todo",
        priority="urgent",
        due_date=today + timedelta(days=14)
    ))

    create_task(store, TaskCreate(
        title="Setup CI/CD pipeline",
        description="Configure automated deployment pipeline",
        project_id=project2["id"],
        assignee_id=member2["id"],
        status="completed",
        priority="medium",
        due_date=today - timedelta(days=5)
    ))

    create_task(store, TaskCreate(
        title="Write API documentation",
        description="Document all REST API endpoints",
        project_id=project2["id"],
        assignee_id=member1["id"],
        status="review",
        priority="medium",
        due_date=today + timedelta(days=3)
    ))

    create_task(store, TaskCreate(
        title="QA testing for mobile app",
        description="Complete regression testing for mobile application",
        project_id=project2["id"],
        assignee_id=member4["id"],
        status="todo",
        priority="high",
        due_date=today + timedelta(days=21)
    ))

    create_task(store, TaskCreate(
        title="Payment gateway integration",
        description="Integrate Stripe payment processing",
        project_id=project3["id"],
        assignee_id=member2["id"],
        status="todo",
        priority="urgent",
        due_date=today - timedelta(days=2)
    ))

    create_task(store, TaskCreate(
        title="Database migration scripts",
        description="Write migration scripts for legacy database",
        project_id=project4["id"],
        assignee_id=member2["id"],
        status="completed",
        priority="high",
        due_date=today - timedelta(days=15)
    ))