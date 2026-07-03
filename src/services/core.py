import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
    TeamMemberCreate, TeamMemberUpdate
)
from src.database import get_store


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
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


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if record:
        return _enrich_project(store, record)
    return None


def list_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["projects"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: (i.get("name") or "").lower(), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with task_count
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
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
    # Cascade delete all tasks in this project
    tasks_to_delete = [tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    task_count = sum(1 for t in store["tasks"].values() if t.get("project_id") == project["id"])
    return {**project, "task_count": task_count}


# Task functions
def _next_task_number(store: dict[str, Any]) -> str:
    existing_numbers = []
    for task in store["tasks"].values():
        tn = task.get("task_number", "")
        if tn.startswith("TASK-"):
            try:
                num = int(tn.split("-")[1])
                existing_numbers.append(num)
            except (ValueError, IndexError):
                pass
    next_num = max(existing_numbers, default=0) + 1
    return f"TASK-{next_num:03d}"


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
    store["tasks"][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if record:
        return _enrich_task(store, record)
    return None


def list_tasks(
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
    items = list(store["tasks"].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Project filter
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Assignee filter
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Sort
    reverse = (order == "desc")
    priority_order = {"urgent": 4, "high": 3, "medium": 2, "low": 1}
    if sort_by == "title":
        items.sort(key=lambda i: (i.get("title") or "").lower(), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    elif sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority"), 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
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
    assignee_name = None
    if task.get("assignee_id"):
        member = store["team_members"].get(task["assignee_id"])
        assignee_name = member["name"] if member else None
    
    # Calculate is_overdue
    is_overdue = False
    task_due_date = task.get("due_date")
    if task_due_date and task.get("status") != "done":
        if isinstance(task_due_date, date):
            is_overdue = task_due_date < date.today()
    
    return {
        **task,
        "project_name": project_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue
    }


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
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


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if record:
        return _enrich_team_member(store, record)
    return None


def list_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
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
    
    # Sort by name
    items.sort(key=lambda i: (i.get("name") or "").lower())
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich
    enriched = [_enrich_team_member(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store["team_members"]:
        return False
    del store["team_members"][member_id]
    # Set assignee_id to None for all tasks assigned to this member
    for task in store["tasks"].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    return True


def email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    email_lower = email.lower()
    for member_id, member in store["team_members"].items():
        if exclude_id and member_id == exclude_id:
            continue
        if member.get("email", "").lower() == email_lower:
            return True
    return False


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    assigned_tasks_count = sum(1 for t in store["tasks"].values() if t.get("assignee_id") == member["id"])
    return {**member, "assigned_tasks_count": assigned_tasks_count}


# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store["projects"].values())
    tasks = list(store["tasks"].values())
    team_members = list(store["team_members"].values())
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_tasks = len(tasks)
    total_team_members = len(team_members)
    
    # Tasks by status
    tasks_by_status = {"todo": 0, "in_progress": 0, "review": 0, "done": 0}
    for task in tasks:
        status = task.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    # Tasks by priority
    tasks_by_priority = {"low": 0, "medium": 0, "high": 0, "urgent": 0}
    for task in tasks:
        priority = task.get("priority", "medium")
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
    
    # Overdue tasks
    today = date.today()
    overdue_tasks = 0
    for task in tasks:
        task_due_date = task.get("due_date")
        if task_due_date and task.get("status") != "done":
            if isinstance(task_due_date, date) and task_due_date < today:
                overdue_tasks += 1
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "overdue_tasks": overdue_tasks,
        "total_team_members": total_team_members
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["projects"]:
        return  # Already seeded
    
    from datetime import timedelta
    
    # Create team members first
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
        name="Eva Martinez",
        email="eva.martinez@company.com",
        role="developer",
        is_active=False
    ))
    
    # Create projects
    today = date.today()
    
    project1 = create_project(store, ProjectCreate(
        name="Website Redesign",
        description="Complete overhaul of the company website with modern UI/UX",
        status="active",
        due_date=today + timedelta(days=60)
    ))
    
    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        description="Develop iOS and Android mobile applications",
        status="active",
        due_date=today + timedelta(days=90)
    ))
    
    project3 = create_project(store, ProjectCreate(
        name="API Integration",
        description="Integrate third-party payment and analytics APIs",
        status="on_hold",
        due_date=today + timedelta(days=30)
    ))
    
    project4 = create_project(store, ProjectCreate(
        name="Documentation Update",
        description="Update all technical documentation and user guides",
        status="completed",
        due_date=today - timedelta(days=10)
    ))
    
    # Create tasks
    # Website Redesign tasks
    create_task(store, TaskCreate(
        title="Design homepage mockups",
        description="Create wireframes and visual mockups for the new homepage",
        project_id=project1["id"],
        assignee_id=member3["id"],
        status="done",
        priority="high",
        due_date=today - timedelta(days=5)
    ))
    
    create_task(store, TaskCreate(
        title="Implement responsive navigation",
        description="Build mobile-friendly navigation component",
        project_id=project1["id"],
        assignee_id=member2["id"],
        status="in_progress",
        priority="high",
        due_date=today + timedelta(days=7)
    ))
    
    create_task(store, TaskCreate(
        title="SEO optimization",
        description="Optimize all pages for search engines",
        project_id=project1["id"],
        assignee_id=None,
        status="todo",
        priority="medium",
        due_date=today + timedelta(days=30)
    ))
    
    # Mobile App tasks
    create_task(store, TaskCreate(
        title="Setup React Native project",
        description="Initialize project with proper folder structure and dependencies",
        project_id=project2["id"],
        assignee_id=member2["id"],
        status="done",
        priority="urgent",
        due_date=today - timedelta(days=14)
    ))
    
    create_task(store, TaskCreate(
        title="Design app icon and splash screen",
        description="Create branded app icon and loading screen",
        project_id=project2["id"],
        assignee_id=member3["id"],
        status="review",
        priority="medium",
        due_date=today + timedelta(days=3)
    ))
    
    create_task(store, TaskCreate(
        title="Implement user authentication",
        description="Add login, signup, and password reset functionality",
        project_id=project2["id"],
        assignee_id=member2["id"],
        status="in_progress",
        priority="high",
        due_date=today + timedelta(days=14)
    ))
    
    create_task(store, TaskCreate(
        title="QA testing for login flow",
        description="Test all authentication scenarios on both platforms",
        project_id=project2["id"],
        assignee_id=member4["id"],
        status="todo",
        priority="medium",
        due_date=today + timedelta(days=21)
    ))
    
    # API Integration tasks
    create_task(store, TaskCreate(
        title="Research payment gateway options",
        description="Compare Stripe, PayPal, and other payment providers",
        project_id=project3["id"],
        assignee_id=member1["id"],
        status="done",
        priority="high",
        due_date=today - timedelta(days=20)
    ))
    
    create_task(store, TaskCreate(
        title="Implement Stripe integration",
        description="Add Stripe payment processing to checkout flow",
        project_id=project3["id"],
        assignee_id=member2["id"],
        status="todo",
        priority="urgent",
        due_date=today - timedelta(days=2)  # Overdue task
    ))
    
    # Documentation tasks
    create_task(store, TaskCreate(
        title="Update API documentation",
        description="Document all new endpoints and deprecate old ones",
        project_id=project4["id"],
        assignee_id=member1["id"],
        status="done",
        priority="medium",
        due_date=today - timedelta(days=15)
    ))