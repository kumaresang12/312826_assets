"""Core business logic with in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    UserCreate, UserUpdate,
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate
)
from src.database import get_store


# User Functions
def create_user(store: dict[str, Any], data: UserCreate) -> Optional[dict]:
    """Create a new user."""
    # Check email uniqueness
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "status": data.status or "pending",
        "department": data.department,
        "avatar_url": data.avatar_url,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get a user by ID."""
    return store["users"].get(user_id)


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List users with filtering, sorting, and pagination."""
    items = list(store["users"].values())
    
    # Search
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
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[Union[dict, str]]:
    """Update a user."""
    record = store["users"].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing
    if "email" in update_data and update_data["email"]:
        for uid, user in store["users"].items():
            if uid != user_id and user["email"].lower() == update_data["email"].lower():
                return "email_exists"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record


def delete_user(store: dict[str, Any], user_id: str) -> Union[bool, str]:
    """Delete a user."""
    if user_id not in store["users"]:
        return "not_found"
    
    # Check if user owns any projects
    for project in store["projects"].values():
        if project.get("owner_id") == user_id:
            return "owns_projects"
    
    # Set assignee_id to null for tasks assigned to this user
    for task in store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store["users"][user_id]
    return True


# Project Functions
def _get_owner_name(store: dict[str, Any], owner_id: str) -> str:
    """Get owner name from user ID."""
    user = store["users"].get(owner_id)
    return user["name"] if user else "Unknown"


def _get_task_count(store: dict[str, Any], project_id: str) -> int:
    """Count tasks for a project."""
    return sum(1 for task in store["tasks"].values() if task.get("project_id") == project_id)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to project."""
    return {
        **project,
        "owner_name": _get_owner_name(store, project["owner_id"]),
        "task_count": _get_task_count(store, project["id"])
    }


def create_project(store: dict[str, Any], data: ProjectCreate) -> Union[dict, str]:
    """Create a new project."""
    # Validate owner exists
    if data.owner_id not in store["users"]:
        return "owner_not_found"
    
    # Validate dates
    if data.start_date and data.end_date and data.end_date < data.start_date:
        return "invalid_dates"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": data.status or "planning",
        "owner_id": data.owner_id,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get a project by ID."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    owner_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List projects with filtering, sorting, and pagination."""
    items = list(store["projects"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in i.get("name", "").lower() 
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by owner
    if owner_id:
        items = [i for i in items if i.get("owner_id") == owner_id]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    # Enrich with computed fields
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Union[dict, str]:
    """Update a project."""
    record = store["projects"].get(project_id)
    if not record:
        return "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate owner if changing
    if "owner_id" in update_data and update_data["owner_id"]:
        if update_data["owner_id"] not in store["users"]:
            return "owner_not_found"
    
    # Validate dates
    start = update_data.get("start_date", record.get("start_date"))
    end = update_data.get("end_date", record.get("end_date"))
    if start and end and end < start:
        return "invalid_dates"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and its tasks."""
    if project_id not in store["projects"]:
        return False
    
    # Delete all tasks for this project
    task_ids_to_delete = [
        tid for tid, task in store["tasks"].items() 
        if task.get("project_id") == project_id
    ]
    for tid in task_ids_to_delete:
        del store["tasks"][tid]
    
    del store["projects"][project_id]
    return True


# Task Functions
def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    """Get project name from project ID."""
    project = store["projects"].get(project_id)
    return project["name"] if project else "Unknown"


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    """Get assignee name from user ID."""
    if not assignee_id:
        return None
    user = store["users"].get(assignee_id)
    return user["name"] if user else None


def _is_overdue(task: dict) -> bool:
    """Check if a task is overdue."""
    if task.get("status") == "done":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    today = date.today()
    if isinstance(due_date, datetime):
        due_date = due_date.date()
    return due_date < today


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to task."""
    return {
        **task,
        "project_name": _get_project_name(store, task["project_id"]),
        "assignee_name": _get_assignee_name(store, task.get("assignee_id")),
        "is_overdue": _is_overdue(task)
    }


def create_task(store: dict[str, Any], data: TaskCreate) -> Union[dict, str]:
    """Create a new task."""
    # Validate project exists
    if data.project_id not in store["projects"]:
        return "project_not_found"
    
    # Validate assignee if provided
    if data.assignee_id and data.assignee_id not in store["users"]:
        return "assignee_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "project_id": data.project_id,
        "assignee_id": data.assignee_id,
        "status": data.status or "todo",
        "priority": data.priority or "medium",
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a task by ID."""
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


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
    page_size: int = 20
) -> dict:
    """List tasks with filtering, sorting, and pagination."""
    items = list(store["tasks"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Filter by project
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by assignee
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    # Enrich with computed fields
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Union[dict, str]:
    """Update a task."""
    record = store["tasks"].get(task_id)
    if not record:
        return "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate project if changing
    if "project_id" in update_data and update_data["project_id"]:
        if update_data["project_id"] not in store["projects"]:
            return "project_not_found"
    
    # Validate assignee if changing
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store["users"]:
            return "assignee_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    users = list(store["users"].values())
    projects = list(store["projects"].values())
    tasks = list(store["tasks"].values())
    
    total_users = len(users)
    total_projects = len(projects)
    total_tasks = len(tasks)
    
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    
    overdue_tasks = sum(1 for t in tasks if _is_overdue(t))
    
    tasks_by_status = {
        "todo": 0,
        "in_progress": 0,
        "review": 0,
        "done": 0
    }
    for task in tasks:
        status = task.get("status", "todo")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    tasks_by_priority = {
        "low": 0,
        "medium": 0,
        "high": 0,
        "urgent": 0
    }
    for task in tasks:
        priority = task.get("priority", "medium")
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
    
    return {
        "total_users": total_users,
        "total_projects": total_projects,
        "total_tasks": total_tasks,
        "active_projects": active_projects,
        "overdue_tasks": overdue_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create users
    user1_data = UserCreate(
        name="Alice Johnson",
        email="alice.johnson@acme.com",
        role="admin",
        status="active",
        department="Engineering"
    )
    user1 = create_user(store, user1_data)
    
    user2_data = UserCreate(
        name="Bob Smith",
        email="bob.smith@acme.com",
        role="manager",
        status="active",
        department="Product"
    )
    user2 = create_user(store, user2_data)
    
    user3_data = UserCreate(
        name="Carol Williams",
        email="carol.williams@acme.com",
        role="member",
        status="active",
        department="Engineering"
    )
    user3 = create_user(store, user3_data)
    
    user4_data = UserCreate(
        name="David Brown",
        email="david.brown@acme.com",
        role="member",
        status="pending",
        department="Marketing"
    )
    user4 = create_user(store, user4_data)
    
    user5_data = UserCreate(
        name="Eva Martinez",
        email="eva.martinez@acme.com",
        role="member",
        status="active",
        department="Design"
    )
    user5 = create_user(store, user5_data)
    
    # Create projects
    today = date.today()
    
    project1_data = ProjectCreate(
        name="Website Redesign",
        description="Complete redesign of the company website with modern UI/UX",
        status="active",
        owner_id=user1["id"],
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=60)
    )
    project1 = create_project(store, project1_data)
    
    project2_data = ProjectCreate(
        name="Mobile App Development",
        description="Native mobile application for iOS and Android platforms",
        status="planning",
        owner_id=user2["id"],
        start_date=today + timedelta(days=7),
        end_date=today + timedelta(days=120)
    )
    project2 = create_project(store, project2_data)
    
    project3_data = ProjectCreate(
        name="API Integration",
        description="Integration with third-party payment and analytics services",
        status="active",
        owner_id=user1["id"],
        start_date=today - timedelta(days=14),
        end_date=today + timedelta(days=30)
    )
    project3 = create_project(store, project3_data)
    
    project4_data = ProjectCreate(
        name="Marketing Campaign Q1",
        description="Digital marketing campaign for Q1 product launch",
        status="completed",
        owner_id=user2["id"],
        start_date=today - timedelta(days=90),
        end_date=today - timedelta(days=30)
    )
    project4 = create_project(store, project4_data)
    
    # Create tasks
    task1_data = TaskCreate(
        title="Design homepage mockups",
        description="Create wireframes and high-fidelity mockups for the new homepage",
        project_id=project1["id"],
        assignee_id=user5["id"],
        status="done",
        priority="high",
        due_date=today - timedelta(days=7)
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        title="Implement responsive navigation",
        description="Build responsive navigation component with mobile hamburger menu",
        project_id=project1["id"],
        assignee_id=user3["id"],
        status="in_progress",
        priority="high",
        due_date=today + timedelta(days=5)
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        title="Set up CI/CD pipeline",
        description="Configure automated testing and deployment pipeline",
        project_id=project1["id"],
        assignee_id=user1["id"],
        status="review",
        priority="medium",
        due_date=today + timedelta(days=3)
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        title="Write API documentation",
        description="Document all REST API endpoints with examples",
        project_id=project3["id"],
        assignee_id=user3["id"],
        status="todo",
        priority="medium",
        due_date=today + timedelta(days=14)
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        title="Payment gateway integration",
        description="Integrate Stripe payment processing",
        project_id=project3["id"],
        assignee_id=user1["id"],
        status="in_progress",
        priority="urgent",
        due_date=today - timedelta(days=2)
    )
    create_task(store, task5_data)
    
    task6_data = TaskCreate(
        title="User research interviews",
        description="Conduct user interviews for mobile app features",
        project_id=project2["id"],
        assignee_id=user5["id"],
        status="todo",
        priority="medium",
        due_date=today + timedelta(days=21)
    )
    create_task(store, task6_data)
    
    task7_data = TaskCreate(
        title="Define app architecture",
        description="Document technical architecture for mobile application",
        project_id=project2["id"],
        assignee_id=user1["id"],
        status="todo",
        priority="high",
        due_date=today + timedelta(days=10)
    )
    create_task(store, task7_data)
    
    task8_data = TaskCreate(
        title="Campaign analytics report",
        description="Compile final analytics report for Q1 campaign",
        project_id=project4["id"],
        assignee_id=user4["id"],
        status="done",
        priority="low",
        due_date=today - timedelta(days=25)
    )
    create_task(store, task8_data)