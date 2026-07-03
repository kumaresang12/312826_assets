import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ProjectCreate,
    ProjectUpdate,
    TaskCreate,
    TaskUpdate,
    TeamMemberCreate,
    TeamMemberUpdate,
)

# Task number counter
_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _compute_task_counts(store: dict[str, Any], project_id: str) -> tuple[int, int]:
    tasks = list(store["tasks"].values())
    project_tasks = [t for t in tasks if t.get("project_id") == project_id]
    task_count = len(project_tasks)
    completed_task_count = sum(1 for t in project_tasks if t.get("status") == "done")
    return task_count, completed_task_count


def _compute_is_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if not due_date or status == "done":
        return False
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    project = store["projects"].get(task.get("project_id"), {})
    project_name = project.get("name", "")
    assignee_id = task.get("assignee_id")
    assignee_name = None
    if assignee_id:
        assignee = store["team_members"].get(assignee_id)
        if assignee:
            assignee_name = assignee.get("name")
    is_overdue = _compute_is_overdue(task)
    return {
        **task,
        "project_name": project_name,
        "assignee_name": assignee_name,
        "is_overdue": is_overdue,
    }


def _compute_assigned_task_count(store: dict[str, Any], member_id: str) -> int:
    tasks = list(store["tasks"].values())
    return sum(1 for t in tasks if t.get("assignee_id") == member_id)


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
    store["projects"][record_id] = record
    task_count, completed_task_count = _compute_task_counts(store, record_id)
    return {
        **record,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    task_count, completed_task_count = _compute_task_counts(store, project_id)
    return {
        **record,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


def list_projects(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched = []
    for p in paginated:
        task_count, completed_task_count = _compute_task_counts(store, p["id"])
        enriched.append({
            **p,
            "task_count": task_count,
            "completed_task_count": completed_task_count,
        })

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
    task_count, completed_task_count = _compute_task_counts(store, project_id)
    return {
        **record,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    tasks_to_delete = [
        tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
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
    store["tasks"][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def list_tasks(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    status: str = None,
    priority: str = None,
    assignee_id: str = None,
    due_before: date = None,
    due_after: date = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["tasks"].values())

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

    if due_before:
        filtered = []
        for i in items:
            due = i.get("due_date")
            if due:
                if isinstance(due, str):
                    due = datetime.fromisoformat(due).date()
                elif isinstance(due, datetime):
                    due = due.date()
                if due <= due_before:
                    filtered.append(i)
        items = filtered

    if due_after:
        filtered = []
        for i in items:
            due = i.get("due_date")
            if due:
                if isinstance(due, str):
                    due = datetime.fromisoformat(due).date()
                elif isinstance(due, datetime):
                    due = due.date()
                if due >= due_after:
                    filtered.append(i)
        items = filtered

    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    reverse = order == "desc"
    if sort_by == "priority":
        items.sort(
            key=lambda i: priority_order.get(i.get("priority", "medium"), 2),
            reverse=reverse,
        )
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched = [_enrich_task(store, t) for t in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def list_project_tasks(
    store: dict[str, Any],
    project_id: str,
    status: str = None,
    priority: str = None,
) -> dict:
    items = [t for t in store["tasks"].values() if t.get("project_id") == project_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    enriched = [_enrich_task(store, t) for t in items]

    return {
        "items": enriched,
        "total": len(enriched),
        "page": 1,
        "page_size": len(enriched),
        "total_pages": 1 if enriched else 0,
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


# Team Member Functions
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
    assigned_task_count = _compute_assigned_task_count(store, record_id)
    return {
        **record,
        "assigned_task_count": assigned_task_count,
    }


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None
    assigned_task_count = _compute_assigned_task_count(store, member_id)
    return {
        **record,
        "assigned_task_count": assigned_task_count,
    }


def get_team_member_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for member in store["team_members"].values():
        if member.get("email", "").lower() == email.lower():
            return member
    return None


def list_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    is_active: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["team_members"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]

    if role:
        items = [i for i in items if i.get("role") == role]

    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched = []
    for m in paginated:
        assigned_task_count = _compute_assigned_task_count(store, m["id"])
        enriched.append({
            **m,
            "assigned_task_count": assigned_task_count,
        })

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(
    store: dict[str, Any], member_id: str, data: TeamMemberUpdate
) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    assigned_task_count = _compute_assigned_task_count(store, member_id)
    return {
        **record,
        "assigned_task_count": assigned_task_count,
    }


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store["team_members"]:
        return False
    del store["team_members"][member_id]
    for task in store["tasks"].values():
        if task.get("assignee_id") == member_id:
            task["assignee_id"] = None
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store["projects"].values())
    tasks = list(store["tasks"].values())
    team_members = list(store["team_members"].values())

    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")

    total_tasks = len(tasks)
    tasks_todo = sum(1 for t in tasks if t.get("status") == "todo")
    tasks_in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    tasks_in_review = sum(1 for t in tasks if t.get("status") == "in_review")
    tasks_done = sum(1 for t in tasks if t.get("status") == "done")
    overdue_tasks = sum(1 for t in tasks if _compute_is_overdue(t))

    total_team_members = len(team_members)
    active_team_members = sum(1 for m in team_members if m.get("is_active"))

    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "tasks_todo": tasks_todo,
        "tasks_in_progress": tasks_in_progress,
        "tasks_in_review": tasks_in_review,
        "tasks_done": tasks_done,
        "overdue_tasks": overdue_tasks,
        "total_team_members": total_team_members,
        "active_team_members": active_team_members,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    global _task_counter
    store = get_store()

    if store["projects"]:
        return

    from datetime import timedelta

    # Create team members
    member1 = create_team_member(
        store,
        TeamMemberCreate(
            name="Alice Johnson",
            email="alice@example.com",
            role="admin",
            is_active=True,
        ),
    )
    member2 = create_team_member(
        store,
        TeamMemberCreate(
            name="Bob Smith",
            email="bob@example.com",
            role="developer",
            is_active=True,
        ),
    )
    member3 = create_team_member(
        store,
        TeamMemberCreate(
            name="Carol Davis",
            email="carol@example.com",
            role="designer",
            is_active=True,
        ),
    )
    member4 = create_team_member(
        store,
        TeamMemberCreate(
            name="David Wilson",
            email="david@example.com",
            role="manager",
            is_active=False,
        ),
    )

    # Create projects
    project1 = create_project(
        store,
        ProjectCreate(
            name="Website Redesign",
            description="Complete overhaul of the company website with modern design",
            status="active",
            color="#3B82F6",
        ),
    )
    project2 = create_project(
        store,
        ProjectCreate(
            name="Mobile App Development",
            description="Build a cross-platform mobile application",
            status="active",
            color="#10B981",
        ),
    )
    project3 = create_project(
        store,
        ProjectCreate(
            name="API Integration",
            description="Integrate third-party APIs for payment processing",
            status="on_hold",
            color="#F59E0B",
        ),
    )
    project4 = create_project(
        store,
        ProjectCreate(
            name="Legacy System Migration",
            description="Migrate old system to new infrastructure",
            status="archived",
            color="#EF4444",
        ),
    )

    today = date.today()

    # Create tasks for Website Redesign
    create_task(
        store,
        TaskCreate(
            title="Design homepage mockup",
            description="Create wireframes and mockups for the new homepage",
            status="done",
            priority="high",
            due_date=today - timedelta(days=5),
            project_id=project1["id"],
            assignee_id=member3["id"],
        ),
    )
    create_task(
        store,
        TaskCreate(
            title="Implement responsive navigation",
            description="Build mobile-friendly navigation menu",
            status="in_progress",
            priority="high",
            due_date=today + timedelta(days=3),
            project_id=project1["id"],
            assignee_id=member2["id"],
        ),
    )
    create_task(
        store,
        TaskCreate(
            title="Optimize images for web",
            description="Compress and optimize all website images",
            status="todo",
            priority="medium",
            due_date=today + timedelta(days=7),
            project_id=project1["id"],
            assignee_id=member3["id"],
        ),
    )
    create_task(
        store,
        TaskCreate(
            title="Write SEO content",
            description="Create SEO-optimized content for main pages",
            status="in_review",
            priority="medium",
            due_date=today - timedelta(days=2),
            project_id=project1["id"],
            assignee_id=member1["id"],
        ),
    )

    # Create tasks for Mobile App Development
    create_task(
        store,
        TaskCreate(
            title="Setup React Native project",
            description="Initialize the mobile app project structure",
            status="done",
            priority="urgent",
            due_date=today - timedelta(days=10),
            project_id=project2["id"],
            assignee_id=member2["id"],
        ),
    )
    create_task(
        store,
        TaskCreate(
            title="Implement user authentication",
            description="Add login and registration functionality",
            status="in_progress",
            priority="urgent",
            due_date=today + timedelta(days=5),
            project_id=project2["id"],
            assignee_id=member2["id"],
        ),
    )
    create_task(
        store,
        TaskCreate(
            title="Design app icons",
            description="Create app icons for iOS and Android",
            status="todo",
            priority="low",
            due_date=today + timedelta(days=14),
            project_id=project2["id"],
            assignee_id=member3["id"],
        ),
    )

    # Create tasks for API Integration
    create_task(
        store,
        TaskCreate(
            title="Research payment gateways",
            description="Compare Stripe, PayPal, and Square APIs",
            status="done",
            priority="high",
            due_date=today - timedelta(days=15),
            project_id=project3["id"],
            assignee_id=member1["id"],
        ),
    )
    create_task(
        store,
        TaskCreate(
            title="Implement Stripe integration",
            description="Add Stripe payment processing to the checkout flow",
            status="todo",
            priority="high",
            due_date=today + timedelta(days=21),
            project_id=project3["id"],
            assignee_id=None,
        ),
    )

    # Create tasks for Legacy System Migration
    create_task(
        store,
        TaskCreate(
            title="Document existing system",
            description="Create comprehensive documentation of the legacy system",
            status="done",
            priority="medium",
            due_date=today - timedelta(days=30),
            project_id=project4["id"],
            assignee_id=member1["id"],
        ),
    )