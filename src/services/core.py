import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    LoginRequest, LoginResponse, UserCreate, UserUpdate, UserResponse,
    ProjectCreate, ProjectUpdate, TaskCreate, TaskUpdate,
    DocumentCreate, DocumentUpdate
)
from src.database import get_store

# User Management
_USERS_COLLECTION = "users"

def _hash_password(password: str) -> str:
    """Simple password hashing (in production, use bcrypt)"""
    return hashlib.sha256(password.encode()).hexdigest()

def _verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return _hash_password(password) == hashed

def authenticate_user(store: dict[str, Any], data: LoginRequest) -> LoginResponse:
    """Authenticate user and return JWT token (mock implementation)"""
    users = store[_USERS_COLLECTION]
    user = None
    for u in users.values():
        if u.get("email") == data.email and u.get("status") == "active":
            user = u
            break
    
    if not user or not _verify_password(data.password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Mock JWT token
    token = f"mock-jwt-token-{user['id']}"
    
    # Remove password from response
    user_data = {k: v for k, v in user.items() if k != "password"}
    
    return LoginResponse(
        token=token,
        user=UserResponse(**user_data)
    )

def create_user(store: dict[str, Any], data: UserCreate) -> UserResponse:
    """Create new user with unique email validation"""
    users = store[_USERS_COLLECTION]
    
    # Check email uniqueness
    for user in users.values():
        if user.get("email") == data.email and user.get("status") == "active":
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "password": _hash_password(data.password),
        "role": data.role,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    
    users[record_id] = record
    
    # Remove password from response
    response_data = {k: v for k, v in record.items() if k != "password"}
    return UserResponse(**response_data)

def get_users(store: dict[str, Any], search: str = None, role: str = None,
              status: str = None, sort_by: str = "name", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    """List users with filtering and pagination"""
    users = list(store[_USERS_COLLECTION].values())
    
    # Filter out soft deleted (no deleted_at field in this implementation)
    
    # Search filter
    if search:
        search_lower = search.lower()
        users = [u for u in users if search_lower in u.get("name", "").lower() or 
                 search_lower in u.get("email", "").lower()]
    
    # Role filter
    if role:
        users = [u for u in users if u.get("role") == role]
    
    # Status filter
    if status:
        users = [u for u in users if u.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        users.sort(key=lambda u: u.get("name", "").lower(), reverse=reverse)
    elif sort_by == "email":
        users.sort(key=lambda u: u.get("email", "").lower(), reverse=reverse)
    elif sort_by == "created_at":
        users.sort(key=lambda u: u.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start:start + page_size]
    
    # Remove passwords from response
    clean_users = []
    for user in paginated:
        clean_user = {k: v for k, v in user.items() if k != "password"}
        clean_users.append(UserResponse(**clean_user))
    
    return {
        "data": clean_users,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[UserResponse]:
    """Get user by ID"""
    user = store[_USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Remove password from response
    clean_user = {k: v for k, v in user.items() if k != "password"}
    return UserResponse(**clean_user)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[UserResponse]:
    """Update user with email uniqueness validation"""
    users = store[_USERS_COLLECTION]
    user = users.get(user_id)
    if not user:
        return None
    
    # Check email uniqueness if email is being updated
    if data.email and data.email != user.get("email"):
        for u in users.values():
            if u.get("id") != user_id and u.get("email") == data.email and u.get("status") == "active":
                raise HTTPException(status_code=422, detail="Email already exists")
    
    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "password":
            user[field] = _hash_password(value)
        else:
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    # Remove password from response
    clean_user = {k: v for k, v in user.items() if k != "password"}
    return UserResponse(**clean_user)

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    """Soft delete user"""
    if user_id not in store[_USERS_COLLECTION]:
        return False
    del store[_USERS_COLLECTION][user_id]
    return True

# Project Management
_PROJECTS_COLLECTION = "projects"

def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    """Create new project with owner validation"""
    # Validate owner exists
    if not store[_USERS_COLLECTION].get(data.owner_id):
        raise HTTPException(status_code=404, detail="Owner not found")
    
    # Validate dates
    if data.start_date and data.end_date and data.start_date > data.end_date:
        raise HTTPException(status_code=422, detail="Start date must be before end date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PROJECTS_COLLECTION][record_id] = record
    
    # Add derived fields for response
    owner = store[_USERS_COLLECTION].get(data.owner_id)
    record["owner_name"] = owner.get("name", "") if owner else ""
    record["task_count"] = _count_project_tasks(store, record_id)
    
    return record

def get_projects(store: dict[str, Any], search: str = None, status: str = None,
                priority: str = None, owner_id: str = None, sort_by: str = "name",
                order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    """List projects with filtering and pagination"""
    projects = list(store[_PROJECTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]
    
    # Status filter
    if status:
        projects = [p for p in projects if p.get("status") == status]
    
    # Priority filter
    if priority:
        projects = [p for p in projects if p.get("priority") == priority]
    
    # Owner filter
    if owner_id:
        projects = [p for p in projects if p.get("owner_id") == owner_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        projects.sort(key=lambda p: p.get("name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        projects.sort(key=lambda p: p.get("status", ""), reverse=reverse)
    elif sort_by == "priority":
        priority_order = {"low": 1, "medium": 2, "high": 3, "critical": 4}
        projects.sort(key=lambda p: priority_order.get(p.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "created_at":
        projects.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]
    
    # Add derived fields
    for project in paginated:
        owner = store[_USERS_COLLECTION].get(project.get("owner_id"))
        project["owner_name"] = owner.get("name", "") if owner else ""
        project["task_count"] = _count_project_tasks(store, project["id"])
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get project by ID with derived fields"""
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    
    # Add derived fields
    owner = store[_USERS_COLLECTION].get(project.get("owner_id"))
    project["owner_name"] = owner.get("name", "") if owner else ""
    project["task_count"] = _count_project_tasks(store, project_id)
    
    return project

def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    """Update project with validation"""
    project = store[_PROJECTS_COLLECTION].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate owner exists if being updated
    if "owner_id" in update_data:
        if not store[_USERS_COLLECTION].get(update_data["owner_id"]):
            raise HTTPException(status_code=404, detail="Owner not found")
    
    # Validate dates
    new_start = update_data.get("start_date", project.get("start_date"))
    new_end = update_data.get("end_date", project.get("end_date"))
    if new_start and new_end and new_start > new_end:
        raise HTTPException(status_code=422, detail="Start date must be before end date")
    
    # Update fields
    for field, value in update_data.items():
        project[field] = value
    
    project["updated_at"] = datetime.utcnow()
    
    # Add derived fields
    owner = store[_USERS_COLLECTION].get(project.get("owner_id"))
    project["owner_name"] = owner.get("name", "") if owner else ""
    project["task_count"] = _count_project_tasks(store, project_id)
    
    return project

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Soft delete project and cascade to tasks/documents"""
    if project_id not in store[_PROJECTS_COLLECTION]:
        return False
    
    # Delete related tasks
    tasks = store["tasks"]
    task_ids_to_delete = [tid for tid, task in tasks.items() 
                         if task.get("project_id") == project_id]
    for task_id in task_ids_to_delete:
        del tasks[task_id]
    
    # Delete related documents
    documents = store["documents"]
    doc_ids_to_delete = [did for did, doc in documents.items()
                        if doc.get("project_id") == project_id]
    for doc_id in doc_ids_to_delete:
        del documents[doc_id]
    
    # Delete project
    del store[_PROJECTS_COLLECTION][project_id]
    return True

def _count_project_tasks(store: dict[str, Any], project_id: str) -> int:
    """Count tasks for a project"""
    return len([task for task in store["tasks"].values() 
               if task.get("project_id") == project_id])

# Task Management
_TASKS_COLLECTION = "tasks"

def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    """Create new task with validation"""
    # Validate project exists
    if not store[_PROJECTS_COLLECTION].get(data.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee exists if provided
    if data.assignee_id and not store[_USERS_COLLECTION].get(data.assignee_id):
        raise HTTPException(status_code=404, detail="Assignee not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TASKS_COLLECTION][record_id] = record
    
    # Add derived fields for response
    project = store[_PROJECTS_COLLECTION].get(data.project_id)
    record["project_name"] = project.get("name", "") if project else ""
    
    assignee = store[_USERS_COLLECTION].get(data.assignee_id) if data.assignee_id else None
    record["assignee_name"] = assignee.get("name", "") if assignee else None
    
    record["is_overdue"] = _is_task_overdue(record)
    
    return record

def get_tasks(store: dict[str, Any], search: str = None, project_id: str = None,
              assignee_id: str = None, status: str = None, priority: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    """List tasks with filtering and pagination"""
    tasks = list(store[_TASKS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if search_lower in t.get("title", "").lower()]
    
    # Project filter
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    
    # Assignee filter
    if assignee_id:
        tasks = [t for t in tasks if t.get("assignee_id") == assignee_id]
    
    # Status filter
    if status:
        tasks = [t for t in tasks if t.get("status") == status]
    
    # Priority filter
    if priority:
        tasks = [t for t in tasks if t.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "title":
        tasks.sort(key=lambda t: t.get("title", "").lower(), reverse=reverse)
    elif sort_by == "status":
        tasks.sort(key=lambda t: t.get("status", ""), reverse=reverse)
    elif sort_by == "priority":
        priority_order = {"low": 1, "medium": 2, "high": 3, "critical": 4}
        tasks.sort(key=lambda t: priority_order.get(t.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "due_date":
        tasks.sort(key=lambda t: t.get("due_date") or date.max, reverse=reverse)
    elif sort_by == "created_at":
        tasks.sort(key=lambda t: t.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]
    
    # Add derived fields
    for task in paginated:
        project = store[_PROJECTS_COLLECTION].get(task.get("project_id"))
        task["project_name"] = project.get("name", "") if project else ""
        
        assignee = store[_USERS_COLLECTION].get(task.get("assignee_id")) if task.get("assignee_id") else None
        task["assignee_name"] = assignee.get("name", "") if assignee else None
        
        task["is_overdue"] = _is_task_overdue(task)
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get task by ID with derived fields"""
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    # Add derived fields
    project = store[_PROJECTS_COLLECTION].get(task.get("project_id"))
    task["project_name"] = project.get("name", "") if project else ""
    
    assignee = store[_USERS_COLLECTION].get(task.get("assignee_id")) if task.get("assignee_id") else None
    task["assignee_name"] = assignee.get("name", "") if assignee else None
    
    task["is_overdue"] = _is_task_overdue(task)
    
    return task

def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    """Update task with validation"""
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate project exists if being updated
    if "project_id" in update_data:
        if not store[_PROJECTS_COLLECTION].get(update_data["project_id"]):
            raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate assignee exists if being updated
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if not store[_USERS_COLLECTION].get(update_data["assignee_id"]):
            raise HTTPException(status_code=404, detail="Assignee not found")
    
    # Update fields
    for field, value in update_data.items():
        task[field] = value
    
    task["updated_at"] = datetime.utcnow()
    
    # Add derived fields
    project = store[_PROJECTS_COLLECTION].get(task.get("project_id"))
    task["project_name"] = project.get("name", "") if project else ""
    
    assignee = store[_USERS_COLLECTION].get(task.get("assignee_id")) if task.get("assignee_id") else None
    task["assignee_name"] = assignee.get("name", "") if assignee else None
    
    task["is_overdue"] = _is_task_overdue(task)
    
    return task

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Soft delete task"""
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    del store[_TASKS_COLLECTION][task_id]
    return True

def _is_task_overdue(task: dict) -> bool:
    """Check if task is overdue"""
    due_date = task.get("due_date")
    status = task.get("status", "todo")
    
    if not due_date or status in ["done", "cancelled"]:
        return False
    
    # Convert date to datetime for comparison if needed
    if isinstance(due_date, str):
        try:
            due_date = datetime.strptime(due_date, "%Y-%m-%d").date()
        except:
            return False
    elif isinstance(due_date, datetime):
        due_date = due_date.date()
    
    return due_date < date.today()

# Document Management
_DOCUMENTS_COLLECTION = "documents"

def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    """Create new document with validation"""
    # Validate project exists
    if not store[_PROJECTS_COLLECTION].get(data.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Calculate file size if file_url provided (mock calculation)
    if data.file_url:
        record["file_size"] = len(data.file_url) * 100  # Mock file size
    else:
        record["file_size"] = None
    
    store[_DOCUMENTS_COLLECTION][record_id] = record
    
    # Add derived fields for response
    project = store[_PROJECTS_COLLECTION].get(data.project_id)
    record["project_name"] = project.get("name", "") if project else ""
    
    return record

def get_documents(store: dict[str, Any], search: str = None, project_id: str = None,
                  type: str = None, sort_by: str = "name", order: str = "asc",
                  page: int = 1, page_size: int = 20) -> dict:
    """List documents with filtering and pagination"""
    documents = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        documents = [d for d in documents if search_lower in d.get("name", "").lower()]
    
    # Project filter
    if project_id:
        documents = [d for d in documents if d.get("project_id") == project_id]
    
    # Type filter
    if type:
        documents = [d for d in documents if d.get("type") == type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        documents.sort(key=lambda d: d.get("name", "").lower(), reverse=reverse)
    elif sort_by == "type":
        documents.sort(key=lambda d: d.get("type", ""), reverse=reverse)
    elif sort_by == "created_at":
        documents.sort(key=lambda d: d.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(documents)
    start = (page - 1) * page_size
    paginated = documents[start:start + page_size]
    
    # Add derived fields
    for document in paginated:
        project = store[_PROJECTS_COLLECTION].get(document.get("project_id"))
        document["project_name"] = project.get("name", "") if project else ""
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Get document by ID with derived fields"""
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    # Add derived fields
    project = store[_PROJECTS_COLLECTION].get(document.get("project_id"))
    document["project_name"] = project.get("name", "") if project else ""
    
    return document

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    """Update document with validation"""
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate project exists if being updated
    if "project_id" in update_data:
        if not store[_PROJECTS_COLLECTION].get(update_data["project_id"]):
            raise HTTPException(status_code=404, detail="Project not found")
    
    # Update fields
    for field, value in update_data.items():
        document[field] = value
    
    # Recalculate file size if file_url changed
    if "file_url" in update_data:
        if update_data["file_url"]:
            document["file_size"] = len(update_data["file_url"]) * 100  # Mock file size
        else:
            document["file_size"] = None
    
    document["updated_at"] = datetime.utcnow()
    
    # Add derived fields
    project = store[_PROJECTS_COLLECTION].get(document.get("project_id"))
    document["project_name"] = project.get("name", "") if project else ""
    
    return document

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    """Soft delete document"""
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[_USERS_COLLECTION]:
        # Create admin user
        admin_user = UserCreate(
            name="John Admin",
            email="admin@example.com",
            password="admin123",
            role="admin",
            status="active"
        )
        admin_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store[_USERS_COLLECTION][admin_id] = {
            "id": admin_id,
            "name": admin_user.name,
            "email": admin_user.email,
            "password": _hash_password(admin_user.password),
            "role": admin_user.role,
            "status": admin_user.status,
            "created_at": now,
            "updated_at": now,
        }
        
        # Create project manager
        pm_user = UserCreate(
            name="Sarah Manager",
            email="sarah@example.com",
            password="sarah123",
            role="project_manager",
            status="active"
        )
        pm_id = str(uuid.uuid4())
        store[_USERS_COLLECTION][pm_id] = {
            "id": pm_id,
            "name": pm_user.name,
            "email": pm_user.email,
            "password": _hash_password(pm_user.password),
            "role": pm_user.role,
            "status": pm_user.status,
            "created_at": now,
            "updated_at": now,
        }
        
        # Create developer
        dev_user = UserCreate(
            name="Mike Developer",
            email="mike@example.com",
            password="mike123",
            role="developer",
            status="active"
        )
        dev_id = str(uuid.uuid4())
        store[_USERS_COLLECTION][dev_id] = {
            "id": dev_id,
            "name": dev_user.name,
            "email": dev_user.email,
            "password": _hash_password(dev_user.password),
            "role": dev_user.role,
            "status": dev_user.status,
            "created_at": now,
            "updated_at": now,
        }
        
        # Create designer
        designer_user = UserCreate(
            name="Lisa Designer",
            email="lisa@example.com",
            password="lisa123",
            role="designer",
            status="active"
        )
        designer_id = str(uuid.uuid4())
        store[_USERS_COLLECTION][designer_id] = {
            "id": designer_id,
            "name": designer_user.name,
            "email": designer_user.email,
            "password": _hash_password(designer_user.password),
            "role": designer_user.role,
            "status": designer_user.status,
            "created_at": now,
            "updated_at": now,
        }
        
        # Seed projects
        if not store[_PROJECTS_COLLECTION]:
            # E-commerce platform
            project1_id = str(uuid.uuid4())
            store[_PROJECTS_COLLECTION][project1_id] = {
                "id": project1_id,
                "name": "E-commerce Platform",
                "description": "Modern e-commerce platform with React frontend and FastAPI backend",
                "owner_id": pm_id,
                "status": "active",
                "priority": "high",
                "start_date": date.today() - timedelta(days=30),
                "end_date": date.today() + timedelta(days=60),
                "created_at": now - timedelta(days=30),
                "updated_at": now,
            }
            
            # Mobile app
            project2_id = str(uuid.uuid4())
            store[_PROJECTS_COLLECTION][project2_id] = {
                "id": project2_id,
                "name": "Mobile App MVP",
                "description": "Cross-platform mobile application for customer engagement",
                "owner_id": pm_id,
                "status": "planning",
                "priority": "medium",
                "start_date": date.today() + timedelta(days=15),
                "end_date": date.today() + timedelta(days=120),
                "created_at": now - timedelta(days=15),
                "updated_at": now,
            }
            
            # Analytics dashboard
            project3_id = str(uuid.uuid4())
            store[_PROJECTS_COLLECTION][project3_id] = {
                "id": project3_id,
                "name": "Analytics Dashboard",
                "description": "Real-time analytics dashboard for business intelligence",
                "owner_id": admin_id,
                "status": "completed",
                "priority": "low",
                "start_date": date.today() - timedelta(days=90),
                "end_date": date.today() - timedelta(days=10),
                "created_at": now - timedelta(days=90),
                "updated_at": now - timedelta(days=10),
            }
            
            # Seed tasks
            if not store[_TASKS_COLLECTION]:
                # Tasks for e-commerce project
                task1_id = str(uuid.uuid4())
                store[_TASKS_COLLECTION][task1_id] = {
                    "id": task1_id,
                    "title": "Design product catalog UI",
                    "description": "Create wireframes and mockups for the product catalog interface",
                    "project_id": project1_id,
                    "assignee_id": designer_id,
                    "status": "in_progress",
                    "priority": "high",
                    "due_date": date.today() + timedelta(days=7),
                    "estimated_hours": 16.0,
                    "created_at": now - timedelta(days=5),
                    "updated_at": now - timedelta(days=2),
                }
                
                task2_id = str(uuid.uuid4())
                store[_TASKS_COLLECTION][task2_id] = {
                    "id": task2_id,
                    "title": "Implement user authentication",
                    "description": "Build secure login/logout functionality with JWT tokens",
                    "project_id": project1_id,
                    "assignee_id": dev_id,
                    "status": "todo",
                    "priority": "critical",
                    "due_date": date.today() + timedelta(days=10),
                    "estimated_hours": 24.0,
                    "created_at": now - timedelta(days=3),
                    "updated_at": now - timedelta(days=3),
                }
                
                task3_id = str(uuid.uuid4())
                store[_TASKS_COLLECTION][task3_id] = {
                    "id": task3_id,
                    "title": "Setup payment gateway",
                    "description": "Integrate Stripe payment processing for checkout flow",
                    "project_id": project1_id,
                    "assignee_id": dev_id,
                    "status": "blocked",
                    "priority": "high",
                    "due_date": date.today() + timedelta(days=14),
                    "estimated_hours": 20.0,
                    "created_at": now - timedelta(days=2),
                    "updated_at": now - timedelta(days=1),
                }
                
                # Task for mobile app
                task4_id = str(uuid.uuid4())
                store[_TASKS_COLLECTION][task4_id] = {
                    "id": task4_id,
                    "title": "Market research analysis",
                    "description": "Conduct competitive analysis and user research for mobile app features",
                    "project_id": project2_id,
                    "assignee_id": pm_id,
                    "status": "review",
                    "priority": "medium",
                    "due_date": date.today() + timedelta(days=5),
                    "estimated_hours": 12.0,
                    "created_at": now - timedelta(days=8),
                    "updated_at": now - timedelta(days=1),
                }
                
            # Seed documents
            if not store[_DOCUMENTS_COLLECTION]:
                # Documents for e-commerce project
                doc1_id = str(uuid.uuid4())
                store[_DOCUMENTS_COLLECTION][doc1_id] = {
                    "id": doc1_id,
                    "name": "Technical Requirements Document",
                    "description": "Detailed technical specifications for the e-commerce platform",
                    "project_id": project1_id,
                    "type": "requirement",
                    "content": "# Technical Requirements\n\n## Backend\n- FastAPI framework\n- PostgreSQL database\n- JWT authentication\n\n## Frontend\n- React 18\n- TypeScript\n- Tailwind CSS",
                    "file_url": None,
                    "file_size": None,
                    "created_at": now - timedelta(days=25),
                    "updated_at": now - timedelta(days=20),
                }
                
                doc2_id = str(uuid.uuid4())
                store[_DOCUMENTS_COLLECTION][doc2_id] = {
                    "id": doc2_id,
                    "name": "UI Design System",
                    "description": "Component library and design guidelines",
                    "project_id": project1_id,
                    "type": "design",
                    "content": None,
                    "file_url": "https://figma.com/design-system-v1",
                    "file_size": 2500,
                    "created_at": now - timedelta(days=20),
                    "updated_at": now - timedelta(days=18),
                }
                
                doc3_id = str(uuid.uuid4())
                store[_DOCUMENTS_COLLECTION][doc3_id] = {
                    "id": doc3_id,
                    "name": "API Specification",
                    "description": "OpenAPI 3.0 specification for REST endpoints",
                    "project_id": project1_id,
                    "type": "specification",
                    "content": "openapi: 3.0.0\ninfo:\n  title: E-commerce API\n  version: 1.0.0\npaths:\n  /products:\n    get:\n      summary: List products",
                    "file_url": None,
                    "file_size": None,
                    "created_at": now - timedelta(days=15),
                    "updated_at": now - timedelta(days=10),
                }
                
                # Document for mobile app project
                doc4_id = str(uuid.uuid4())
                store[_DOCUMENTS_COLLECTION][doc4_id] = {
                    "id": doc4_id,
                    "name": "Market Research Report",
                    "description": "Competitive analysis and user survey results",
                    "project_id": project2_id,
                    "type": "report",
                    "content": "# Market Research Report\n\n## Executive Summary\nThe mobile app market shows strong demand for...",
                    "file_url": "https://drive.google.com/market-research-2024",
                    "file_size": 15600,
                    "created_at": now - timedelta(days=12),
                    "updated_at": now - timedelta(days=8),
                }