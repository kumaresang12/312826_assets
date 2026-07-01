import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate
)
from src.database import get_store

PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"
TEAM_MEMBERS_COLLECTION = "team_members"


# Task number counter
_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter = len(store[TASKS_COLLECTION]) + 1
    return f"TASK-{_task_counter:03d}"


def _get_task_count_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id)


def _get_assigned_task_count(store: dict[str, Any], member_id: str) -> int:
    return sum(1 for t in store[TASKS_COLLECTION].values() if t.get("assignee_id") == member_id)


def _is_overdue(task: dict) -> bool:
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    project = store[PROJECTS_COLLECTION].get(task.get("project_id"))
    enriched["project_name"] = project["name"] if project else ""
    
    assignee_id = task.get("assignee_id")
    if assignee_id:
        member = store[TEAM_MEMBERS_COLLECTION].get(assignee_id)
        enriched["assignee_name"] = member["name"] if member else None
    else:
        enriched["assignee_name"] = None
    
    enriched["is_overdue"] = _is_overdue(task)
    return enriched


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    result = dict(record)
    result["task_count"] = 0
    return result


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    result = dict(project)
    result["task_count"] = _get_task_count_for_project(store, project_id)
    return result


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort - handle None values for due_date
    reverse = (order == "desc")
    if sort_by == "due_date":
        items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add task_count to each project
    enriched = []
    for p in paginated:
        proj = dict(p)
        proj["task_count"] = _get_task_count_for_project(store, p["id"])
        enriched.append(proj)
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["task_count"] = _get_task_count_for_project(store, project_id)
    return result


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete all tasks in this project
    tasks_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("project_id") == project_id
    ]
    for task_id in tasks_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Sort - handle None values and priority ordering
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"urgent": 4, "high": 3, "medium": 2, "low": 1}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Team Member Functions
def email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for member_id, member in store[TEAM_MEMBERS_COLLECTION].items():
        if member.get("email", "").lower() == email.lower():
            if exclude_id and member_id == exclude_id:
                continue
            return True
    return False


def get_team_member_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for member in store[TEAM_MEMBERS_COLLECTION].values():
        if member.get("email", "").lower() == email.lower():
            return member
    return None


def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    result = dict(record)
    result["assigned_task_count"] = 0
    return result


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not member:
        return None
    result = dict(member)
    result["assigned_task_count"] = _get_assigned_task_count(store, member_id)
    return result


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower() or
               search_lower in str(i.get("email", "")).lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = []
    for m in paginated:
        member = dict(m)
        member["assigned_task_count"] = _get_assigned_task_count(store, m["id"])
        enriched.append(member)
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["assigned_task_count"] = _get_assigned_task_count(store, member_id)
    return result


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set assignee_id to None for all tasks assigned to this member
    for task in store[TASKS_COLLECTION].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    projects = list(store[PROJECTS_COLLECTION].values())
    tasks = list(store[TASKS_COLLECTION].values())
    members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_tasks = len(tasks)
    total_team_members = len(members)
    
    tasks_by_status = {
        "todo": 0,
        "in_progress": 0,
        "in_review": 0,
        "done": 0
    }
    for task in tasks:
        status = task.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    overdue_tasks = sum(1 for t in tasks if _is_overdue(t))
    
    # Recent tasks (5 most recently created)
    sorted_tasks = sorted(tasks, key=lambda t: t.get("created_at") or "", reverse=True)
    recent_tasks = [_enrich_task(store, t) for t in sorted_tasks[:5]]
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "overdue_tasks": overdue_tasks,
        "total_team_members": total_team_members,
        "recent_tasks": recent_tasks
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PROJECTS_COLLECTION]:
        return  # Already seeded
    
    # Create team members first
    member1_data = TeamMemberCreate(
        name="Alice Johnson",
        email="alice.johnson@example.com",
        role="manager",
        avatar_url=None
    )
    member1 = create_team_member(store, member1_data)
    
    member2_data = TeamMemberCreate(
        name="Bob Smith",
        email="bob.smith@example.com",
        role="developer",
        avatar_url=None
    )
    member2 = create_team_member(store, member2_data)
    
    member3_data = TeamMemberCreate(
        name="Carol Williams",
        email="carol.williams@example.com",
        role="designer",
        avatar_url=None
    )
    member3 = create_team_member(store, member3_data)
    
    member4_data = TeamMemberCreate(
        name="David Brown",
        email="david.brown@example.com",
        role="qa",
        avatar_url=None
    )
    member4 = create_team_member(store, member4_data)
    
    # Create projects
    project1_data = ProjectCreate(
        name="Website Redesign",
        description="Complete redesign of the company website with modern UI/UX",
        status="active",
        due_date=date.today() + timedelta(days=60)
    )
    project1 = create_project(store, project1_data)
    
    project2_data = ProjectCreate(
        name="Mobile App Development",
        description="Develop a cross-platform mobile application for customers",
        status="active",
        due_date=date.today() + timedelta(days=90)
    )
    project2 = create_project(store, project2_data)
    
    project3_data = ProjectCreate(
        name="Database Migration",
        description="Migrate legacy database to new cloud infrastructure",
        status="on_hold",
        due_date=date.today() + timedelta(days=30)
    )
    project3 = create_project(store, project3_data)
    
    project4_data = ProjectCreate(
        name="API Integration",
        description="Integrate third-party payment and shipping APIs",
        status="completed",
        due_date=date.today() - timedelta(days=10)
    )
    project4 = create_project(store, project4_data)
    
    # Create tasks
    task1_data = TaskCreate(
        title="Design homepage mockup",
        description="Create wireframes and high-fidelity mockups for the new homepage",
        project_id=project1["id"],
        assignee_id=member3["id"],
        status="in_progress",
        priority="high",
        due_date=date.today() + timedelta(days=7)
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        title="Set up React project structure",
        description="Initialize the frontend project with React and configure build tools",
        project_id=project1["id"],
        assignee_id=member2["id"],
        status="done",
        priority="medium",
        due_date=date.today() - timedelta(days=5)
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        title="Implement user authentication",
        description="Build login, registration, and password reset functionality",
        project_id=project2["id"],
        assignee_id=member2["id"],
        status="in_progress",
        priority="urgent",
        due_date=date.today() + timedelta(days=14)
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        title="Create API documentation",
        description="Document all API endpoints with examples and schemas",
        project_id=project2["id"],
        assignee_id=member1["id"],
        status="todo",
        priority="low",
        due_date=date.today() + timedelta(days=21)
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        title="Test payment integration",
        description="Write and execute test cases for payment processing",
        project_id=project4["id"],
        assignee_id=member4["id"],
        status="in_review",
        priority="high",
        due_date=date.today() - timedelta(days=3)
    )
    create_task(store, task5_data)
    
    task6_data = TaskCreate(
        title="Database schema review",
        description="Review and optimize the new database schema before migration",
        project_id=project3["id"],
        assignee_id=None,
        status="todo",
        priority="medium",
        due_date=date.today() + timedelta(days=10)
    )
    create_task(store, task6_data)