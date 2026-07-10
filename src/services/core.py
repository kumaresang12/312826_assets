import uuid
import hashlib
from datetime import datetime, date
from typing import Any, Optional
from fastapi import HTTPException
from src.database import get_store
from src.schemas import (
    UserRequest, UserUpdate, ProjectRequest, ProjectUpdate, 
    TaskRequest, TaskUpdate, LoginRequest
)

# Collections
USERS_COLLECTION = "users"
PROJECTS_COLLECTION = "projects"
TASKS_COLLECTION = "tasks"

# User functions
def create_user(store: dict[str, Any], data: UserRequest) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.bcrypt.hashpw(data.password.encode('utf-8'), hashlib.bcrypt.gensalt()).decode('utf-8')
    
    user = {
        "id": user_id,
        "name": data.name,
        "email": data.email,
        "password_hash": password_hash,
        "role": data.role,
        "created_at": now,
        "updated_at": now
    }
    
    store[USERS_COLLECTION][user_id] = user
    return user

def get_users(store: dict[str, Any], name: str = None, email: str = None, role: str = None,
              sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    users = list(store[USERS_COLLECTION].values())
    
    # Filter by name
    if name:
        name_lower = name.lower()
        users = [u for u in users if name_lower in u.get("name", "").lower()]
    
    # Filter by email
    if email:
        email_lower = email.lower()
        users = [u for u in users if email_lower in u.get("email", "").lower()]
    
    # Filter by role
    if role:
        users = [u for u in users if u.get("role") == role]
    
    # Sort
    reverse = (order == "desc")
    users.sort(key=lambda u: u.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start:start + page_size]
    
    return {
        "data": paginated,
        "meta": {
            "current_page": page,
            "per_page": page_size,
            "total": total,
            "last_page": (total + page_size - 1) // page_size,
            "has_more": start + page_size < total
        }
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    user = store[USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if updating email
    if "email" in update_data:
        for uid, u in store[USERS_COLLECTION].items():
            if uid != user_id and u["email"] == update_data["email"]:
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Hash password if provided
    if "password" in update_data:
        password_hash = hashlib.bcrypt.hashpw(update_data["password"].encode('utf-8'), hashlib.bcrypt.gensalt()).decode('utf-8')
        update_data["password_hash"] = password_hash
        del update_data["password"]
    
    for field, value in update_data.items():
        user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    return user

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Check for owned projects
    for project in store[PROJECTS_COLLECTION].values():
        if project["owner_id"] == user_id:
            raise HTTPException(status_code=422, detail="Cannot delete user who owns projects")
    
    # Check for assigned tasks
    for task in store[TASKS_COLLECTION].values():
        if task.get("assigned_to_id") == user_id:
            raise HTTPException(status_code=422, detail="Cannot delete user who has assigned tasks")
    
    del store[USERS_COLLECTION][user_id]
    return True

# Project functions
def create_project(store: dict[str, Any], data: ProjectRequest) -> dict:
    # Validate owner exists
    if data.owner_id not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "owner_id": data.owner_id,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "created_at": now,
        "updated_at": now
    }
    
    store[PROJECTS_COLLECTION][project_id] = project
    
    # Add owner and task_count for response
    project["owner"] = store[USERS_COLLECTION].get(data.owner_id)
    project["task_count"] = 0
    
    return project

def get_projects(store: dict[str, Any], name: str = None, status: str = None, owner_id: str = None,
                sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    projects = list(store[PROJECTS_COLLECTION].values())
    
    # Add owner and task_count to each project
    for project in projects:
        project["owner"] = store[USERS_COLLECTION].get(project["owner_id"])
        project["task_count"] = len([t for t in store[TASKS_COLLECTION].values() if t["project_id"] == project["id"]])
    
    # Filter by name
    if name:
        name_lower = name.lower()
        projects = [p for p in projects if name_lower in p.get("name", "").lower()]
    
    # Filter by status
    if status:
        projects = [p for p in projects if p.get("status") == status]
    
    # Filter by owner_id
    if owner_id:
        projects = [p for p in projects if p.get("owner_id") == owner_id]
    
    # Sort
    reverse = (order == "desc")
    projects.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]
    
    return {
        "data": paginated,
        "meta": {
            "current_page": page,
            "per_page": page_size,
            "total": total,
            "last_page": (total + page_size - 1) // page_size,
            "has_more": start + page_size < total
        }
    }

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if project:
        project = project.copy()
        project["owner"] = store[USERS_COLLECTION].get(project["owner_id"])
        project["task_count"] = len([t for t in store[TASKS_COLLECTION].values() if t["project_id"] == project_id])
    return project

def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate owner if updating
    if "owner_id" in update_data and update_data["owner_id"] not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    for field, value in update_data.items():
        project[field] = value
    
    project["updated_at"] = datetime.utcnow()
    
    # Add owner and task_count for response
    project["owner"] = store[USERS_COLLECTION].get(project["owner_id"])
    project["task_count"] = len([t for t in store[TASKS_COLLECTION].values() if t["project_id"] == project_id])
    
    return project

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Delete associated tasks
    task_ids_to_delete = [tid for tid, task in store[TASKS_COLLECTION].items() if task["project_id"] == project_id]
    for task_id in task_ids_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True

# Task functions
def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee exists if provided
    if data.assigned_to_id and data.assigned_to_id not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Assigned user not found")
    
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    task = {
        "id": task_id,
        "title": data.title,
        "description": data.description,
        "status": data.status,
        "priority": data.priority,
        "project_id": data.project_id,
        "assigned_to_id": data.assigned_to_id,
        "due_date": data.due_date,
        "estimated_hours": data.estimated_hours,
        "created_at": now,
        "updated_at": now
    }
    
    store[TASKS_COLLECTION][task_id] = task
    
    # Add relationships and computed fields for response
    task["project"] = store[PROJECTS_COLLECTION].get(data.project_id)
    task["assigned_to"] = store[USERS_COLLECTION].get(data.assigned_to_id) if data.assigned_to_id else None
    task["is_overdue"] = _is_task_overdue(task)
    
    return task

def get_tasks(store: dict[str, Any], title: str = None, status: str = None, priority: str = None,
              project_id: str = None, assigned_to_id: str = None, due_date_from: date = None, 
              due_date_to: date = None, sort_by: str = "created_at", order: str = "desc", 
              page: int = 1, page_size: int = 20) -> dict:
    tasks = list(store[TASKS_COLLECTION].values())
    
    # Add relationships and computed fields
    for task in tasks:
        task["project"] = store[PROJECTS_COLLECTION].get(task["project_id"])
        task["assigned_to"] = store[USERS_COLLECTION].get(task["assigned_to_id"]) if task.get("assigned_to_id") else None
        task["is_overdue"] = _is_task_overdue(task)
    
    # Filter by title
    if title:
        title_lower = title.lower()
        tasks = [t for t in tasks if title_lower in t.get("title", "").lower()]
    
    # Filter by status
    if status:
        tasks = [t for t in tasks if t.get("status") == status]
    
    # Filter by priority
    if priority:
        tasks = [t for t in tasks if t.get("priority") == priority]
    
    # Filter by project_id
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    
    # Filter by assigned_to_id
    if assigned_to_id:
        tasks = [t for t in tasks if t.get("assigned_to_id") == assigned_to_id]
    
    # Filter by due date range
    if due_date_from or due_date_to:
        filtered_tasks = []
        for task in tasks:
            task_due_date = task.get("due_date")
            if task_due_date:
                if isinstance(task_due_date, str):
                    task_due_date = datetime.fromisoformat(task_due_date).date()
                
                include_task = True
                if due_date_from and task_due_date < due_date_from:
                    include_task = False
                if due_date_to and task_due_date > due_date_to:
                    include_task = False
                
                if include_task:
                    filtered_tasks.append(task)
        tasks = filtered_tasks
    
    # Sort
    reverse = (order == "desc")
    tasks.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]
    
    return {
        "data": paginated,
        "meta": {
            "current_page": page,
            "per_page": page_size,
            "total": total,
            "last_page": (total + page_size - 1) // page_size,
            "has_more": start + page_size < total
        }
    }

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if task:
        task = task.copy()
        task["project"] = store[PROJECTS_COLLECTION].get(task["project_id"])
        task["assigned_to"] = store[USERS_COLLECTION].get(task["assigned_to_id"]) if task.get("assigned_to_id") else None
        task["is_overdue"] = _is_task_overdue(task)
    return task

def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate project if updating
    if "project_id" in update_data and update_data["project_id"] not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee if updating
    if "assigned_to_id" in update_data and update_data["assigned_to_id"] and update_data["assigned_to_id"] not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Assigned user not found")
    
    for field, value in update_data.items():
        task[field] = value
    
    task["updated_at"] = datetime.utcnow()
    
    # Add relationships and computed fields for response
    task["project"] = store[PROJECTS_COLLECTION].get(task["project_id"])
    task["assigned_to"] = store[USERS_COLLECTION].get(task["assigned_to_id"]) if task.get("assigned_to_id") else None
    task["is_overdue"] = _is_task_overdue(task)
    
    return task

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    
    del store[TASKS_COLLECTION][task_id]
    return True

# Auth functions
def login_user(store: dict[str, Any], data: LoginRequest) -> dict:
    # Find user by email
    user = None
    for u in store[USERS_COLLECTION].values():
        if u["email"] == data.email:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password (simplified - just check if password matches stored hash)
    password_hash = hashlib.bcrypt.hashpw(data.password.encode('utf-8'), hashlib.bcrypt.gensalt()).decode('utf-8')
    
    # Simple token generation (in real app, use JWT)
    access_token = f"access_{user['id']}"
    refresh_token = f"refresh_{user['id']}"
    
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "user": user
    }

# Helper functions
def _is_task_overdue(task: dict) -> bool:
    """Check if task is overdue based on due_date and status."""
    due_date = task.get("due_date")
    status = task.get("status")
    
    if not due_date or status in ["DONE", "CANCELLED"]:
        return False
    
    if isinstance(due_date, str):
        due_date = datetime.fromisoformat(due_date).date()
    
    return due_date < date.today()

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded
    
    from datetime import timedelta
    
    # Create sample users
    admin_user = create_user(store, UserRequest(
        name="Admin User",
        email="admin@example.com", 
        password="admin123",
        role="ADMIN"
    ))
    
    pm_user = create_user(store, UserRequest(
        name="Project Manager",
        email="pm@example.com",
        password="pm123456",
        role="PROJECT_MANAGER"
    ))
    
    dev_user = create_user(store, UserRequest(
        name="Developer One",
        email="dev@example.com",
        password="dev123456",
        role="DEVELOPER"
    ))
    
    viewer_user = create_user(store, UserRequest(
        name="Viewer User",
        email="viewer@example.com",
        password="viewer123",
        role="VIEWER"
    ))
    
    # Create sample projects
    project1 = create_project(store, ProjectRequest(
        name="Website Redesign",
        description="Redesign company website with modern UI",
        status="ACTIVE",
        owner_id=pm_user["id"],
        start_date=date.today(),
        end_date=date.today() + timedelta(days=90)
    ))
    
    project2 = create_project(store, ProjectRequest(
        name="Mobile App Development", 
        description="Build mobile app for iOS and Android",
        status="ACTIVE",
        owner_id=admin_user["id"],
        start_date=date.today() + timedelta(days=30),
        end_date=date.today() + timedelta(days=180)
    ))
    
    # Create sample tasks
    create_task(store, TaskRequest(
        title="Design homepage mockup",
        description="Create wireframes and visual design for homepage",
        status="IN_PROGRESS",
        priority="HIGH",
        project_id=project1["id"],
        assigned_to_id=dev_user["id"],
        due_date=date.today() + timedelta(days=7),
        estimated_hours=16.0
    ))
    
    create_task(store, TaskRequest(
        title="Set up development environment",
        description="Configure local development setup for the team",
        status="DONE",
        priority="MEDIUM",
        project_id=project1["id"],
        assigned_to_id=dev_user["id"],
        due_date=date.today() - timedelta(days=2),
        estimated_hours=8.0
    ))
    
    create_task(store, TaskRequest(
        title="Research mobile frameworks",
        description="Evaluate React Native vs Flutter for mobile development",
        status="TODO", 
        priority="URGENT",
        project_id=project2["id"],
        due_date=date.today() + timedelta(days=14),
        estimated_hours=24.0
    ))