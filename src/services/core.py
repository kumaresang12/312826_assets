import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest
)
from src.database import get_store

TASKS_COLLECTION = "tasks"
PROJECTS_COLLECTION = "projects"
TEAM_MEMBERS_COLLECTION = "team_members"


def _next_task_number(store: dict[str, Any]) -> str:
    """Generate the next task number in sequence TASK-NNN."""
    count = len(store[TASKS_COLLECTION])
    return f"TASK-{count + 1:03d}"


def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    """Get team member name by ID."""
    if not assignee_id:
        return None
    member = store[TEAM_MEMBERS_COLLECTION].get(assignee_id)
    return member["name"] if member else None


def _get_project_name(store: dict[str, Any], project_id: Optional[str]) -> Optional[str]:
    """Get project name by ID."""
    if not project_id:
        return None
    project = store[PROJECTS_COLLECTION].get(project_id)
    return project["name"] if project else None


def _compute_is_overdue(task: dict) -> bool:
    """Check if task is overdue."""
    if not task.get("due_date"):
        return False
    if task.get("status") in ["done", "cancelled"]:
        return False
    due = task["due_date"]
    if isinstance(due, str):
        due = date.fromisoformat(due)
    return due < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to task."""
    enriched = task.copy()
    enriched["assignee_name"] = _get_assignee_name(store, task.get("assignee_id"))
    enriched["project_name"] = _get_project_name(store, task.get("project_id"))
    enriched["is_overdue"] = _compute_is_overdue(task)
    return enriched


def _compute_task_count(store: dict[str, Any], project_id: str) -> int:
    """Count tasks belonging to a project."""
    return sum(1 for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to project."""
    enriched = project.copy()
    enriched["task_count"] = _compute_task_count(store, project["id"])
    return enriched


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    """Create a new task."""
    title = data.title.strip()
    if not title:
        return {"error": "Task title cannot be empty or whitespace-only"}
    
    if data.assignee_id:
        if data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "Assignee not found"}
    
    if data.project_id:
        if data.project_id not in store[PROJECTS_COLLECTION]:
            return {"error": "Project not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    tags = data.tags or []
    tags = list(set(tag.lower().strip() for tag in tags if tag.strip()))[:10]
    
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        "title": title,
        "description": data.description,
        "status": data.status,
        "priority": data.priority,
        "assignee_id": data.assignee_id,
        "project_id": data.project_id,
        "due_date": data.due_date,
        "tags": tags,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a task by ID."""
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    project_id: Optional[str] = None,
    tags: Optional[List[str]] = None,
    due_before: Optional[date] = None,
    due_after: Optional[date] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List tasks with filtering, sorting, and pagination."""
    items = list(store[TASKS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if tags:
        tags_lower = [t.lower() for t in tags]
        items = [
            i for i in items
            if any(tag in tags_lower for tag in (i.get("tags") or []))
        ]
    
    if due_before:
        items = [
            i for i in items
            if i.get("due_date") and (
                i["due_date"] if isinstance(i["due_date"], date)
                else date.fromisoformat(str(i["due_date"]))
            ) <= due_before
        ]
    
    if due_after:
        items = [
            i for i in items
            if i.get("due_date") and (
                i["due_date"] if isinstance(i["due_date"], date)
                else date.fromisoformat(str(i["due_date"]))
            ) >= due_after
        ]
    
    priority_order = {"urgent": 4, "high": 3, "medium": 2, "low": 1}
    status_order = {"todo": 1, "in_progress": 2, "in_review": 3, "done": 4, "cancelled": 5}
    
    reverse = (order == "desc")
    
    if sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: status_order.get(i.get("status", "todo"), 1), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(
            key=lambda i: (
                i.get("due_date") if isinstance(i.get("due_date"), date)
                else (date.fromisoformat(str(i["due_date"])) if i.get("due_date") else date.max)
            ),
            reverse=reverse
        )
    elif sort_by == "title":
        items.sort(key=lambda i: str(i.get("title", "")).lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    """Update an existing task."""
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "title" in update_data:
        title = update_data["title"].strip() if update_data["title"] else ""
        if not title:
            return {"error": "Task title cannot be empty or whitespace-only"}
        update_data["title"] = title
    
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "Assignee not found"}
    
    if "project_id" in update_data and update_data["project_id"]:
        if update_data["project_id"] not in store[PROJECTS_COLLECTION]:
            return {"error": "Project not found"}
    
    if "tags" in update_data and update_data["tags"] is not None:
        tags = list(set(tag.lower().strip() for tag in update_data["tags"] if tag.strip()))[:10]
        update_data["tags"] = tags
    
    for field, value in update_data.items():
        task[field] = value
    
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    """Quick update task status."""
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    """Create a new project."""
    name = data.name.strip()
    if not name:
        return {"error": "Project name cannot be empty or whitespace-only"}
    
    name_lower = name.lower()
    for existing in store[PROJECTS_COLLECTION].values():
        if existing["name"].lower() == name_lower:
            return {"error": "Project name must be unique"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": name,
        "description": data.description,
        "status": data.status,
        "color": data.color,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get a project by ID."""
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """List projects with filtering, sorting, and pagination."""
    items = list(store[PROJECTS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    if sort_by == "task_count":
        items.sort(key=lambda i: _compute_task_count(store, i["id"]), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: str(i.get("name", "")).lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    """Update an existing project."""
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        name = update_data["name"].strip() if update_data["name"] else ""
        if not name:
            return {"error": "Project name cannot be empty or whitespace-only"}
        
        name_lower = name.lower()
        for pid, existing in store[PROJECTS_COLLECTION].items():
            if pid != project_id and existing["name"].lower() == name_lower:
                return {"error": "Project name must be unique"}
        update_data["name"] = name
    
    for field, value in update_data.items():
        project[field] = value
    
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and orphan its tasks."""
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    for task in store[TASKS_COLLECTION].values():
        if task.get("project_id") == project_id:
            task["project_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[PROJECTS_COLLECTION][project_id]
    return True


# Team Member Functions
def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50
) -> dict:
    """List team members with filtering and pagination."""
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    items.sort(key=lambda i: str(i.get("name", "")).lower())
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Tag Functions
def get_tags(store: dict[str, Any]) -> dict:
    """Get all unique tags used across tasks."""
    all_tags = set()
    for task in store[TASKS_COLLECTION].values():
        for tag in task.get("tags", []):
            all_tags.add(tag)
    
    return {"items": sorted(list(all_tags))}


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[TEAM_MEMBERS_COLLECTION]:
        return
    
    team_member_1_id = str(uuid.uuid4())
    team_member_2_id = str(uuid.uuid4())
    team_member_3_id = str(uuid.uuid4())
    team_member_4_id = str(uuid.uuid4())
    
    store[TEAM_MEMBERS_COLLECTION][team_member_1_id] = {
        "id": team_member_1_id,
        "name": "Alice Johnson",
        "email": "alice.johnson@company.com",
        "avatar_url": None
    }
    store[TEAM_MEMBERS_COLLECTION][team_member_2_id] = {
        "id": team_member_2_id,
        "name": "Bob Smith",
        "email": "bob.smith@company.com",
        "avatar_url": None
    }
    store[TEAM_MEMBERS_COLLECTION][team_member_3_id] = {
        "id": team_member_3_id,
        "name": "Carol Davis",
        "email": "carol.davis@company.com",
        "avatar_url": None
    }
    store[TEAM_MEMBERS_COLLECTION][team_member_4_id] = {
        "id": team_member_4_id,
        "name": "David Wilson",
        "email": "david.wilson@company.com",
        "avatar_url": None
    }
    
    project_1_id = str(uuid.uuid4())
    project_2_id = str(uuid.uuid4())
    project_3_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[PROJECTS_COLLECTION][project_1_id] = {
        "id": project_1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of the company website with modern design and improved UX",
        "status": "active",
        "color": "#6366f1",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store[PROJECTS_COLLECTION][project_2_id] = {
        "id": project_2_id,
        "name": "Mobile App Development",
        "description": "Native mobile application for iOS and Android platforms",
        "status": "active",
        "color": "#10b981",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2),
    }
    store[PROJECTS_COLLECTION][project_3_id] = {
        "id": project_3_id,
        "name": "API Integration",
        "description": "Third-party API integrations for payment and analytics",
        "status": "on_hold",
        "color": "#f59e0b",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    task_1_id = str(uuid.uuid4())
    task_2_id = str(uuid.uuid4())
    task_3_id = str(uuid.uuid4())
    task_4_id = str(uuid.uuid4())
    task_5_id = str(uuid.uuid4())
    
    store[TASKS_COLLECTION][task_1_id] = {
        "id": task_1_id,
        "task_number": "TASK-001",
        "title": "Design homepage wireframes",
        "description": "Create detailed wireframes for the new homepage layout including hero section, features, and testimonials",
        "status": "in_progress",
        "priority": "high",
        "assignee_id": team_member_1_id,
        "project_id": project_1_id,
        "due_date": date.today() + timedelta(days=7),
        "tags": ["design", "ux", "homepage"],
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    store[TASKS_COLLECTION][task_2_id] = {
        "id": task_2_id,
        "task_number": "TASK-002",
        "title": "Implement user authentication",
        "description": "Set up JWT-based authentication with login, registration, and password reset functionality",
        "status": "todo",
        "priority": "urgent",
        "assignee_id": team_member_2_id,
        "project_id": project_2_id,
        "due_date": date.today() + timedelta(days=3),
        "tags": ["backend", "security", "authentication"],
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    store[TASKS_COLLECTION][task_3_id] = {
        "id": task_3_id,
        "task_number": "TASK-003",
        "title": "Write unit tests for payment module",
        "description": "Comprehensive test coverage for all payment processing functions",
        "status": "in_review",
        "priority": "medium",
        "assignee_id": team_member_3_id,
        "project_id": project_3_id,
        "due_date": date.today() - timedelta(days=2),
        "tags": ["testing", "payment", "backend"],
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=3),
    }
    store[TASKS_COLLECTION][task_4_id] = {
        "id": task_4_id,
        "task_number": "TASK-004",
        "title": "Optimize database queries",
        "description": "Review and optimize slow database queries identified in performance monitoring",
        "status": "done",
        "priority": "high",
        "assignee_id": team_member_4_id,
        "project_id": project_1_id,
        "due_date": date.today() - timedelta(days=5),
        "tags": ["backend", "performance", "database"],
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=6),
    }
    store[TASKS_COLLECTION][task_5_id] = {
        "id": task_5_id,
        "task_number": "TASK-005",
        "title": "Create API documentation",
        "description": "Document all REST API endpoints with request/response examples using OpenAPI specification",
        "status": "todo",
        "priority": "low",
        "assignee_id": None,
        "project_id": project_2_id,
        "due_date": date.today() + timedelta(days=14),
        "tags": ["documentation", "api"],
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }