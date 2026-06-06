import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from src.schemas import ProjectCreate, ProjectUpdate, FavoriteCreate
from src.database import get_store

_TASKS_COLLECTION = "tasks"
_PROJECTS_COLLECTION = "projects"
_FAVORITES_COLLECTION = "favorites"
_STEPS_COLLECTION = "steps"
_JOURNEYS_COLLECTION = "journeys"
_USERS_COLLECTION = "users"

# Task functions
def create_task(store: dict[str, Any], user_id: str, data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        **data,
        "assigned_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS_COLLECTION][record_id] = record
    return record

def get_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_name: Optional[List[str]] = None,
    project_name: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    view: str = "flat"
) -> dict:
    items = [t for t in store[_TASKS_COLLECTION].values() if t.get("user_id") == user_id]
    
    # Exclude tasks with deleted references
    valid_items = []
    for item in items:
        project_id = item.get("project_id")
        step_id = item.get("step_id")
        journey_id = item.get("journey_id")
        
        if project_id and project_id not in store[_PROJECTS_COLLECTION]:
            continue
        if step_id and step_id not in store[_STEPS_COLLECTION]:
            continue
        if journey_id and journey_id not in store[_JOURNEYS_COLLECTION]:
            continue
        
        valid_items.append(item)
    
    items = valid_items
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]
    
    # Filters
    if client_name:
        items = [i for i in items if i.get("client_name") in client_name]
    
    if project_name:
        items = [i for i in items if i.get("project_name") in project_name]
    
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }

def get_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    
    # Verify references
    project_id = task.get("project_id")
    step_id = task.get("step_id")
    journey_id = task.get("journey_id")
    
    if project_id and project_id not in store[_PROJECTS_COLLECTION]:
        return None
    if step_id and step_id not in store[_STEPS_COLLECTION]:
        return None
    if journey_id and journey_id not in store[_JOURNEYS_COLLECTION]:
        return None
    
    return task

def update_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    return task

def get_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_name: Optional[List[str]] = None,
    project_name: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None
) -> dict:
    # Get all valid tasks
    result = get_tasks(
        store, user_id, search, client_name, project_name, task_type,
        None, "assigned_at", "desc", 1, 999999, "flat"
    )
    items = result["items"]
    
    # Group by client and project
    client_map = {}
    for task in items:
        c_name = task.get("client_name")
        p_name = task.get("project_name")
        
        if c_name not in client_map:
            client_map[c_name] = {}
        
        if p_name not in client_map[c_name]:
            client_map[c_name][p_name] = []
        
        client_map[c_name][p_name].append(task)
    
    # Build response
    clients = []
    total_tasks = 0
    
    for c_name, projects_dict in client_map.items():
        projects = []
        client_total = 0
        
        for p_name, tasks in projects_dict.items():
            projects.append({
                "project_name": p_name,
                "tasks": tasks,
                "total_tasks": len(tasks)
            })
            client_total += len(tasks)
        
        clients.append({
            "client_name": c_name,
            "projects": projects,
            "total_tasks": client_total
        })
        total_tasks += client_total
    
    return {
        "clients": clients,
        "total_tasks": total_tasks
    }

def get_filter_options(store: dict[str, Any], user_id: str) -> dict:
    items = [t for t in store[_TASKS_COLLECTION].values() if t.get("user_id") == user_id]
    
    clients = sorted(set(i.get("client_name") for i in items if i.get("client_name")))
    projects = sorted(set(i.get("project_name") for i in items if i.get("project_name")))
    task_types = ["Review", "Approval", "Input Required"]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types
    }

# Project functions
def create_project(store: dict[str, Any], user_id: str, data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Validate dates
    if data.start_date and data.end_date and data.end_date < data.start_date:
        raise ValueError("end_date must be >= start_date")
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PROJECTS_COLLECTION][record_id] = record
    return record

def get_projects(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_name: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_PROJECTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter
    if client_name:
        items = [i for i in items if i.get("client_name") == client_name]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }

def get_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    return store[_PROJECTS_COLLECTION].get(project_id)

def update_project(store: dict[str, Any], project_id: str, user_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[_PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    
    # Validate dates if both are being set
    start_date = update_dict.get("start_date", record.get("start_date"))
    end_date = update_dict.get("end_date", record.get("end_date"))
    
    if start_date and end_date and end_date < start_date:
        raise ValueError("end_date must be >= start_date")
    
    for field, value in update_dict.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_project(store: dict[str, Any], project_id: str, user_id: str) -> bool:
    if project_id not in store[_PROJECTS_COLLECTION]:
        return False
    del store[_PROJECTS_COLLECTION][project_id]
    return True

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store[_TASKS_COLLECTION].values() if t.get("user_id") == user_id]
    projects = list(store[_PROJECTS_COLLECTION].values())
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    
    tasks_by_type = {
        "Review": sum(1 for t in tasks if t.get("task_type") == "Review"),
        "Approval": sum(1 for t in tasks if t.get("task_type") == "Approval"),
        "Input Required": sum(1 for t in tasks if t.get("task_type") == "Input Required"),
    }
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "tasks_by_type": tasks_by_type
    }

# Favorites functions
def get_favorites(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store[_FAVORITES_COLLECTION].values() if f.get("user_id") == user_id]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }

def add_favorite(store: dict[str, Any], user_id: str, item_type: str, item_id: str, item_name: str) -> dict:
    # Check for duplicate
    for fav in store[_FAVORITES_COLLECTION].values():
        if (fav.get("user_id") == user_id and 
            fav.get("item_type") == item_type and 
            fav.get("item_id") == item_id):
            return fav
    
    # Verify item exists
    if item_type == "project" and item_id not in store[_PROJECTS_COLLECTION]:
        raise ValueError("Project not found")
    if item_type == "task" and item_id not in store[_TASKS_COLLECTION]:
        raise ValueError("Task not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": item_type,
        "item_id": item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store[_FAVORITES_COLLECTION][record_id] = record
    return record

def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store[_FAVORITES_COLLECTION].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    del store[_FAVORITES_COLLECTION][favorite_id]
    return True

# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[_USERS_COLLECTION]:
        user_id = "default-user"
        store[_USERS_COLLECTION][user_id] = {
            "id": user_id,
            "name": "Default User",
            "email": "user@example.com"
        }
    
    # Seed steps
    if not store[_STEPS_COLLECTION]:
        step_ids = []
        for i, name in enumerate(["Requirements Review", "Design Approval", "Code Review", "Testing", "Deployment"]):
            step_id = str(uuid.uuid4())
            store[_STEPS_COLLECTION][step_id] = {
                "id": step_id,
                "name": name,
                "order": i + 1
            }
            step_ids.append(step_id)
    else:
        step_ids = list(store[_STEPS_COLLECTION].keys())
    
    # Seed journeys
    if not store[_JOURNEYS_COLLECTION]:
        journey_ids = []
        for name in ["Software Development", "Marketing Campaign", "Product Launch"]:
            journey_id = str(uuid.uuid4())
            store[_JOURNEYS_COLLECTION][journey_id] = {
                "id": journey_id,
                "name": name
            }
            journey_ids.append(journey_id)
    else:
        journey_ids = list(store[_JOURNEYS_COLLECTION].keys())
    
    # Seed projects
    if not store[_PROJECTS_COLLECTION]:
        project_data = [
            {
                "name": "E-Commerce Platform Redesign",
                "client_name": "TechCorp Inc",
                "description": "Complete redesign of the e-commerce platform with modern UI/UX",
                "status": "active",
                "start_date": date.today() - timedelta(days=30),
                "end_date": date.today() + timedelta(days=60)
            },
            {
                "name": "Mobile App Development",
                "client_name": "StartupXYZ",
                "description": "Native mobile application for iOS and Android",
                "status": "active",
                "start_date": date.today() - timedelta(days=15),
                "end_date": date.today() + timedelta(days=90)
            },
            {
                "name": "Data Migration Project",
                "client_name": "Enterprise Solutions Ltd",
                "description": "Migrate legacy data to new cloud infrastructure",
                "status": "on_hold",
                "start_date": date.today() - timedelta(days=45),
                "end_date": None
            },
            {
                "name": "Marketing Website",
                "client_name": "TechCorp Inc",
                "description": "New marketing website with CMS integration",
                "status": "completed",
                "start_date": date.today() - timedelta(days=90),
                "end_date": date.today() - timedelta(days=10)
            }
        ]
        
        project_ids = []
        for data in project_data:
            project = create_project(store, "default-user", ProjectCreate(**data))
            project_ids.append(project["id"])
    else:
        project_ids = list(store[_PROJECTS_COLLECTION].keys())
    
    # Seed tasks
    if not store[_TASKS_COLLECTION]:
        task_data = [
            {
                "client_name": "TechCorp Inc",
                "project_name": "E-Commerce Platform Redesign",
                "step_name": "Requirements Review",
                "task_type": "Review",
                "status": "pending",
                "project_id": project_ids[0] if len(project_ids) > 0 else str(uuid.uuid4()),
                "step_id": step_ids[0] if len(step_ids) > 0 else str(uuid.uuid4()),
                "journey_id": journey_ids[0] if len(journey_ids) > 0 else None
            },
            {
                "client_name": "TechCorp Inc",
                "project_name": "E-Commerce Platform Redesign",
                "step_name": "Design Approval",
                "task_type": "Approval",
                "status": "pending",
                "project_id": project_ids[0] if len(project_ids) > 0 else str(uuid.uuid4()),
                "step_id": step_ids[1] if len(step_ids) > 1 else str(uuid.uuid4()),
                "journey_id": journey_ids[0] if len(journey_ids) > 0 else None
            },
            {
                "client_name": "StartupXYZ",
                "project_name": "Mobile App Development",
                "step_name": "Code Review",
                "task_type": "Review",
                "status": "completed",
                "project_id": project_ids[1] if len(project_ids) > 1 else str(uuid.uuid4()),
                "step_id": step_ids[2] if len(step_ids) > 2 else str(uuid.uuid4()),
                "journey_id": journey_ids[0] if len(journey_ids) > 0 else None
            },
            {
                "client_name": "StartupXYZ",
                "project_name": "Mobile App Development",
                "step_name": "Testing",
                "task_type": "Input Required",
                "status": "pending",
                "project_id": project_ids[1] if len(project_ids) > 1 else str(uuid.uuid4()),
                "step_id": step_ids[3] if len(step_ids) > 3 else str(uuid.uuid4()),
                "journey_id": journey_ids[0] if len(journey_ids) > 0 else None
            },
            {
                "client_name": "Enterprise Solutions Ltd",
                "project_name": "Data Migration Project",
                "step_name": "Requirements Review",
                "task_type": "Review",
                "status": "pending",
                "project_id": project_ids[2] if len(project_ids) > 2 else str(uuid.uuid4()),
                "step_id": step_ids[0] if len(step_ids) > 0 else str(uuid.uuid4()),
                "journey_id": journey_ids[1] if len(journey_ids) > 1 else None
            }
        ]
        
        for data in task_data:
            create_task(store, "default-user", data)
    
    # Seed favorites
    if not store[_FAVORITES_COLLECTION] and project_ids:
        add_favorite(store, "default-user", "project", project_ids[0], "E-Commerce Platform Redesign")
        if len(project_ids) > 1:
            add_favorite(store, "default-user", "project", project_ids[1], "Mobile App Development")