import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate
)
from src.database import get_store


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for project in store["projects"].values():
        if project["name"].lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["projects"].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if record is None:
        return None
    return _enrich_project(store, record)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[Union[dict, str]]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if changed (case-insensitive)
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for pid, project in store["projects"].items():
            if pid != project_id and project["name"].lower() == name_lower:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete all associated tasks
    tasks_to_delete = [
        tid for tid, task in store["tasks"].items()
        if task.get("project_id") == project_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    
    del store["projects"][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    project_id = project["id"]
    tasks = [t for t in store["tasks"].values() if t.get("project_id") == project_id]
    task_count = len(tasks)
    completed_task_count = len([t for t in tasks if t.get("status") == "done"])
    
    return {
        **project,
        "task_count": task_count,
        "completed_task_count": completed_task_count
    }


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Union[dict, str]:
    # Verify project exists
    if data.project_id not in store["projects"]:
        return "project_not_found"
    
    # Verify assignee exists if provided
    if data.assignee_id and data.assignee_id not in store["team_members"]:
        return "assignee_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    due_date_from: Optional[date] = None,
    due_date_to: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["tasks"].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Filter by due_date range
    if due_date_from:
        items = [i for i in items if i.get("due_date") and i["due_date"] >= due_date_from]
    
    if due_date_to:
        items = [i for i in items if i.get("due_date") and i["due_date"] <= due_date_to]
    
    # Sort
    reverse = (order == "desc")
    priority_order = {"urgent": 4, "high": 3, "medium": 2, "low": 1}
    status_order = {"done": 4, "review": 3, "in_progress": 2, "todo": 1}
    
    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 0)
        elif sort_by == "status":
            return status_order.get(val, 0)
        elif val is None:
            return "" if sort_by == "title" else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if record is None:
        return None
    return _enrich_task(store, record)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Union[dict, str]]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new project exists if changed
    if "project_id" in update_data and update_data["project_id"] not in store["projects"]:
        return "project_not_found"
    
    # Verify new assignee exists if changed
    if "assignee_id" in update_data and update_data["assignee_id"] is not None:
        if update_data["assignee_id"] not in store["team_members"]:
            return "assignee_not_found"
    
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
    project_name = project["name"] if project else None
    
    # Get assignee name
    assignee = store["team_members"].get(task.get("assignee_id"))
    assignee_name = assignee["name"] if assignee else None
    
    # Compute is_overdue
    is_overdue = False
    if task.get("due_date") and task.get("status") != "done":
        due = task["due_date"]
        if isinstance(due, date):
            is_overdue = due < date.today()
    
    return {
        **task,
        "project_name": project_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue
    }


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    # Check for unique email (case-insensitive)
    email_lower = data.email.lower()
    for member in store["team_members"].values():
        if member["email"].lower() == email_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["team_members"][record_id] = record
    return _enrich_team_member(store, record)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["team_members"].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by is_active
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_team_member(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_team_member(store: dict[str, Any], team_member_id: str) -> Optional[dict]:
    record = store["team_members"].get(team_member_id)
    if record is None:
        return None
    return _enrich_team_member(store, record)


def update_team_member(store: dict[str, Any], team_member_id: str, data: TeamMemberUpdate) -> Optional[Union[dict, str]]:
    record = store["team_members"].get(team_member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique email if changed (case-insensitive)
    if "email" in update_data:
        email_lower = update_data["email"].lower()
        for mid, member in store["team_members"].items():
            if mid != team_member_id and member["email"].lower() == email_lower:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], team_member_id: str) -> bool:
    if team_member_id not in store["team_members"]:
        return False
    
    # Set assignee_id to NULL on all assigned tasks
    for task in store["tasks"].values():
        if task.get("assignee_id") == team_member_id:
            task["assignee_id"] = None
    
    del store["team_members"][team_member_id]
    return True


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    member_id = member["id"]
    assigned_task_count = len([
        t for t in store["tasks"].values()
        if t.get("assignee_id") == member_id
    ])
    
    return {
        **member,
        "assigned_task_count": assigned_task_count
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store["projects"].values())
    tasks = list(store["tasks"].values())
    team_members = list(store["team_members"].values())
    
    total_projects = len(projects)
    active_projects = len([p for p in projects if p.get("status") == "active"])
    total_tasks = len(tasks)
    team_member_count = len(team_members)
    
    # Tasks by status
    tasks_by_status = {
        "todo": 0,
        "in_progress": 0,
        "review": 0,
        "done": 0
    }
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    # Tasks by priority
    tasks_by_priority = {
        "low": 0,
        "medium": 0,
        "high": 0,
        "urgent": 0
    }
    for task in tasks:
        priority = task.get("priority")
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
    
    # Overdue tasks
    today = date.today()
    overdue_tasks = 0
    for task in tasks:
        due = task.get("due_date")
        if due and task.get("status") != "done":
            if isinstance(due, date) and due < today:
                overdue_tasks += 1
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "overdue_tasks": overdue_tasks,
        "team_member_count": team_member_count
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["projects"] or store["tasks"] or store["team_members"]:
        return  # Already seeded
    
    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Alice Johnson",
        email="alice.johnson@company.com",
        role="manager",
        is_active=True
    ))
    member2 = create_team_member(store, TeamMemberCreate(
        name="Bob Smith",
        email="bob.smith@company.com",
        role="developer",
        is_active=True
    ))
    member3 = create_team_member(store, TeamMemberCreate(
        name="Carol Williams",
        email="carol.williams@company.com",
        role="designer",
        is_active=True
    ))
    member4 = create_team_member(store, TeamMemberCreate(
        name="David Brown",
        email="david.brown@company.com",
        role="qa",
        is_active=True
    ))
    member5 = create_team_member(store, TeamMemberCreate(
        name="Eve Davis",
        email="eve.davis@company.com",
        role="developer",
        is_active=False
    ))
    
    # Create projects
    project1 = create_project(store, ProjectCreate(
        name="Website Redesign",
        description="Complete overhaul of the company website with modern design principles",
        status="active",
        due_date=date.today() + timedelta(days=60)
    ))
    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        description="Build a cross-platform mobile application for customer engagement",
        status="active",
        due_date=date.today() + timedelta(days=90)
    ))
    project3 = create_project(store, ProjectCreate(
        name="Database Migration",
        description="Migrate legacy database to cloud-based solution",
        status="on_hold",
        due_date=date.today() + timedelta(days=30)
    ))
    project4 = create_project(store, ProjectCreate(
        name="Security Audit",
        description="Comprehensive security review of all systems",
        status="completed",
        due_date=date.today() - timedelta(days=10)
    ))
    
    # Create tasks
    create_task(store, TaskCreate(
        title="Design homepage mockups",
        description="Create wireframes and high-fidelity mockups for the new homepage",
        status="in_progress",
        priority="high",
        project_id=project1["id"],
        assignee_id=member3["id"],
        due_date=date.today() + timedelta(days=7)
    ))
    create_task(store, TaskCreate(
        title="Implement responsive navigation",
        description="Build mobile-first responsive navigation component",
        status="todo",
        priority="medium",
        project_id=project1["id"],
        assignee_id=member2["id"],
        due_date=date.today() + timedelta(days=14)
    ))
    create_task(store, TaskCreate(
        title="Set up React Native project",
        description="Initialize the React Native project with proper folder structure",
        status="done",
        priority="high",
        project_id=project2["id"],
        assignee_id=member2["id"],
        due_date=date.today() - timedelta(days=5)
    ))
    create_task(store, TaskCreate(
        title="Design app onboarding flow",
        description="Create user onboarding screens and animations",
        status="review",
        priority="medium",
        project_id=project2["id"],
        assignee_id=member3["id"],
        due_date=date.today() + timedelta(days=3)
    ))
    create_task(store, TaskCreate(
        title="Write unit tests for auth module",
        description="Comprehensive test coverage for authentication functionality",
        status="todo",
        priority="urgent",
        project_id=project2["id"],
        assignee_id=member4["id"],
        due_date=date.today() - timedelta(days=2)
    ))
    create_task(store, TaskCreate(
        title="Document migration plan",
        description="Create detailed documentation for the database migration process",
        status="todo",
        priority="low",
        project_id=project3["id"],
        assignee_id=member1["id"],
        due_date=date.today() + timedelta(days=20)
    ))
    create_task(store, TaskCreate(
        title="Final security report",
        description="Compile final report with all findings and recommendations",
        status="done",
        priority="high",
        project_id=project4["id"],
        assignee_id=member1["id"],
        due_date=date.today() - timedelta(days=12)
    ))