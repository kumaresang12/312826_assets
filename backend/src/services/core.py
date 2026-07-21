"""In-memory storage and CRUD operations."""

import uuid
from datetime import date, timedelta
from typing import Optional

from src.schemas import (
    BarChartData,
    ChartDataPoint,
    DashboardData,
    LineChartData,
    MetricCard,
    Owner,
    Priority,
    Project,
    SourceSession,
    Task,
    TaskCreate,
    TaskUpdate,
)

# In-memory storage
_store: dict = {
    "tasks": {},
    "projects": {},
    "owners": {},
    "metrics": [],
    "sources": [],
    "bar_chart": None,
    "line_chart": None,
}

# Task key counter
_task_counter: int = 123


def _seed() -> None:
    """Seed the in-memory store with initial data."""
    global _task_counter

    if _store["projects"]:
        return  # Already seeded

    # Seed owners
    owners_data = [
        {"name": "Helena", "email": "helena@example.com"},
        {"name": "Oscar", "email": "oscar@example.com"},
        {"name": "Daniel", "email": "daniel@example.com"},
        {"name": "Daniel Jay Park", "email": "daniel.park@example.com"},
        {"name": "Mark Rojas", "email": "mark.rojas@example.com"},
    ]
    for owner_data in owners_data:
        owner_id = str(uuid.uuid4())
        _store["owners"][owner_id] = Owner(
            id=owner_id,
            name=owner_data["name"],
            email=owner_data["email"],
            avatar_url=None,
        )

    owner_ids = list(_store["owners"].keys())

    # Seed projects
    projects_data = [
        "Project 1",
        "Acme GTM",
        "Website launch",
        "Design backlog",
        "Bug fixes",
    ]
    for project_name in projects_data:
        project_id = str(uuid.uuid4())
        _store["projects"][project_id] = Project(id=project_id, name=project_name)

    project_ids = list(_store["projects"].keys())
    project_names = {p.id: p.name for p in _store["projects"].values()}

    # Seed tasks
    tasks_data = [
        {"title": "Task 1", "project": "Project 1", "priority": Priority.HIGH},
        {"title": "Task 2", "project": "Acme GTM", "priority": Priority.LOW},
        {"title": "Write blog post for demo day", "project": "Acme GTM", "priority": Priority.HIGH},
        {"title": "Publish blog page", "project": "Website launch", "priority": Priority.LOW},
        {"title": "Add gradients to design system", "project": "Design backlog", "priority": Priority.MEDIUM},
        {"title": "Responsive behavior doesn't work on Android", "project": "Bug fixes", "priority": Priority.MEDIUM},
        {"title": "Confirmation states not rendering properly", "project": "Bug fixes", "priority": Priority.MEDIUM},
        {"title": "Text wrapping is awkward on older iPhones", "project": "Bug fixes", "priority": Priority.LOW},
        {"title": "Revise copy on About page", "project": "Website launch", "priority": Priority.LOW},
        {"title": "Publish HackerNews post", "project": "Acme GTM", "priority": Priority.LOW},
        {"title": "Review image licensing for header section images", "project": "Website launch", "priority": Priority.HIGH},
        {"title": "Accessibility focused state for input fields", "project": "Design backlog", "priority": Priority.HIGH},
        {"title": "Header IA revision to support addition of blog page", "project": "Design backlog", "priority": Priority.HIGH},
        {"title": "Press outbound", "project": "Acme GTM", "priority": Priority.MEDIUM},
        {"title": "GIFs flicker when looping back more than 3 times on the header images", "project": "Bug fixes", "priority": Priority.LOW},
        {"title": "Editorial format for blog posts on website", "project": "Design backlog", "priority": Priority.HIGH},
    ]

    for i, task_data in enumerate(tasks_data):
        task_id = str(uuid.uuid4())
        task_key = f"FIG-{_task_counter - i}"
        _store["tasks"][task_id] = Task(
            id=task_id,
            task_key=task_key,
            title=task_data["title"],
            project=task_data["project"],
            priority=task_data["priority"],
            due_date=date(2024, 12, 5),
            owner_id=owner_ids[i % len(owner_ids)],
        )

    # Seed metrics
    _store["metrics"] = [
        MetricCard(id=str(uuid.uuid4()), title="Revenue", value="$45,678.90", change="+20% month over month"),
        MetricCard(id=str(uuid.uuid4()), title="Users", value="2,405", change="+33% month over month"),
        MetricCard(id=str(uuid.uuid4()), title="Sessions", value="10,353", change="-8% month over month"),
    ]

    # Seed sources
    sources_data = [
        ("website.net", 4321, "+84%"),
        ("website.net", 4033, "-8%"),
        ("website.net", 3128, "+2%"),
        ("website.net", 2104, "+33%"),
        ("website.net", 2003, "+30%"),
        ("website.net", 1894, "+15%"),
        ("website.net", 405, "-12%"),
    ]
    for source, sessions, change in sources_data:
        _store["sources"].append(
            SourceSession(id=str(uuid.uuid4()), source=source, sessions=sessions, change=change)
        )

    # Seed bar chart data (monthly revenue)
    bar_data = [
        ("Jan", 38000), ("Feb", 46000), ("Mar", 38000), ("Apr", 35000),
        ("May", 52000), ("Jun", 80000), ("Jul", 53000), ("Aug", 65000),
        ("Sep", 47000), ("Oct", 40000), ("Nov", 35000), ("Dec", 10000),
    ]
    _store["bar_chart"] = BarChartData(
        title="Monthly Revenue",
        data=[ChartDataPoint(label=label, value=value) for label, value in bar_data],
    )

    # Seed line chart data (daily data Nov 23-30)
    line_data = [
        ("23 Nov", 30000), ("24", 35000), ("25", 38000), ("26", 42000),
        ("27", 40000), ("28", 45000), ("29", 43000), ("30", 48000),
    ]
    _store["line_chart"] = LineChartData(
        title="Daily Trend",
        data=[ChartDataPoint(label=label, value=value) for label, value in line_data],
    )


# Task CRUD operations
def get_tasks(
    search: Optional[str] = None,
    project: Optional[str] = None,
    priority: Optional[Priority] = None,
) -> list[Task]:
    """Get all tasks with optional filtering."""
    tasks = list(_store["tasks"].values())

    if search:
        search_lower = search.lower()
        tasks = [
            t for t in tasks
            if search_lower in t.title.lower() or search_lower in t.task_key.lower()
        ]

    if project:
        tasks = [t for t in tasks if t.project == project]

    if priority:
        tasks = [t for t in tasks if t.priority == priority]

    # Sort by task_key descending (most recent first)
    tasks.sort(key=lambda t: int(t.task_key.split("-")[1]), reverse=True)

    return tasks


def get_task(task_id: str) -> Optional[Task]:
    """Get a task by ID."""
    return _store["tasks"].get(task_id)


def create_task(data: TaskCreate) -> Task:
    """Create a new task."""
    global _task_counter
    _task_counter += 1

    task_id = str(uuid.uuid4())
    task = Task(
        id=task_id,
        task_key=f"FIG-{_task_counter}",
        title=data.title,
        project=data.project,
        priority=data.priority,
        due_date=data.due_date,
        owner_id=data.owner_id,
    )
    _store["tasks"][task_id] = task
    return task


def update_task(task_id: str, data: TaskUpdate) -> Optional[Task]:
    """Update a task."""
    task = _store["tasks"].get(task_id)
    if not task:
        return None

    update_data = data.model_dump(exclude_unset=True)
    updated_task = task.model_copy(update=update_data)
    _store["tasks"][task_id] = updated_task
    return updated_task


def delete_task(task_id: str) -> bool:
    """Delete a task."""
    if task_id in _store["tasks"]:
        del _store["tasks"][task_id]
        return True
    return False


# Project operations
def get_projects() -> list[Project]:
    """Get all projects."""
    return list(_store["projects"].values())


# Owner operations
def get_owners() -> list[Owner]:
    """Get all owners."""
    return list(_store["owners"].values())


def get_owner(owner_id: str) -> Optional[Owner]:
    """Get owner by ID."""
    return _store["owners"].get(owner_id)


# Dashboard operations
def get_dashboard_data() -> DashboardData:
    """Get all dashboard data."""
    return DashboardData(
        metrics=_store["metrics"],
        bar_chart=_store["bar_chart"],
        line_chart=_store["line_chart"],
        sources=_store["sources"],
        people=list(_store["owners"].values()),
    )


# Seed data on module load
_seed()
