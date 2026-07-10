import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import UserCreate, UserUpdate, ProjectCreate, ProjectUpdate, TaskCreate, TaskUpdate
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
PROJECTS_COLLECTION = "projects" 
TASKS_COLLECTION = "tasks"

# User CRUD operations
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check for unique email
    for user in store[USERS_COLLECTION].values():
        if user.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def get_users(store: dict[str, Any], search: str = None, role: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Reassign owned projects to first admin user
    admin_users = [u for u in store[USERS_COLLECTION].values() if u.get("role") == "admin"]
    if admin_users:
        admin_id = admin_users[0]["id"]
        for project in store[PROJECTS_COLLECTION].values():
            if project.get("owner_id") == user_id:
                project["owner_id"] = admin_id
                project["updated_at"] = datetime.utcnow()
    
    # Remove assignee from tasks
    for task in store[TASKS_COLLECTION].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[USERS_COLLECTION][user_id]
    return True

# Project CRUD operations
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    # Validate owner exists
    if not store[USERS_COLLECTION].get(data.owner_id):
        raise ValueError("Owner not found")
    
    # Validate owner role
    owner = store[USERS_COLLECTION][data.owner_id]
    if owner.get("role") not in ["admin", "project_manager"]:
        raise ValueError("Project owner must be admin or project_manager")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return _enrich_project(store, record)

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)

def get_projects(store: dict[str, Any], search: str = None, status: str = None,
                 owner_id: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by owner
    if owner_id:
        items = [i for i in items if i.get("owner_id") == owner_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_project(store, item) for item in paginated]
    
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Delete related tasks
    task_ids_to_delete = [
        task_id for task_id, task in store[TASKS_COLLECTION].items()
        if task.get("project_id") == project_id
    ]
    for task_id in task_ids_to_delete:
        del store[TASKS_COLLECTION][task_id]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True

def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    """Add computed fields to project."""
    # Get owner details
    owner = store[USERS_COLLECTION].get(project["owner_id"])
    if not owner:
        owner = {"id": project["owner_id"], "first_name": "Unknown", "last_name": "User", "email": "unknown@example.com"}
    
    # Calculate task counts
    project_tasks = [t for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project["id"]]
    task_count = len(project_tasks)
    completed_tasks = len([t for t in project_tasks if t.get("status") == "done"])
    progress_percentage = (completed_tasks / task_count * 100) if task_count > 0 else 0
    
    return {
        **project,
        "owner": {
            "id": owner["id"],
            "first_name": owner["first_name"], 
            "last_name": owner["last_name"],
            "email": owner["email"],
            "avatar_url": owner.get("avatar_url")
        },
        "task_count": task_count,
        "completed_tasks": completed_tasks,
        "progress_percentage": progress_percentage
    }

# Task CRUD operations
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    # Validate project exists
    if not store[PROJECTS_COLLECTION].get(data.project_id):
        raise ValueError("Project not found")
    
    # Validate assignee exists and has proper role
    if data.assignee_id:
        assignee = store[USERS_COLLECTION].get(data.assignee_id)
        if not assignee:
            raise ValueError("Assignee not found")
        if assignee.get("role") not in ["developer", "project_manager"]:
            raise ValueError("Assignee must be developer or project_manager")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)

def get_tasks(store: dict[str, Any], search: str = None, project_id: str = None,
              assignee_id: str = None, status: str = None, priority: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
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
    if sort_by == "title":
        items.sort(key=lambda i: i.get("title", "").lower(), reverse=reverse)
    elif sort_by == "priority":
        priority_order = {"low": 0, "medium": 1, "high": 2, "critical": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 1), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_task(store, item) for item in paginated]
    
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # Validate assignee if provided
    if data.assignee_id is not None:
        if data.assignee_id:  # Not empty string
            assignee = store[USERS_COLLECTION].get(data.assignee_id)
            if not assignee:
                raise ValueError("Assignee not found")
            if assignee.get("role") not in ["developer", "project_manager"]:
                raise ValueError("Assignee must be developer or project_manager")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True

def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields and relationships to task."""
    # Get project details
    project = store[PROJECTS_COLLECTION].get(task["project_id"])
    if not project:
        project = {"id": task["project_id"], "name": "Unknown Project", "status": "planning"}
    
    # Get assignee details
    assignee = None
    if task.get("assignee_id"):
        assignee_record = store[USERS_COLLECTION].get(task["assignee_id"])
        if assignee_record:
            assignee = {
                "id": assignee_record["id"],
                "first_name": assignee_record["first_name"],
                "last_name": assignee_record["last_name"], 
                "email": assignee_record["email"],
                "avatar_url": assignee_record.get("avatar_url")
            }
    
    # Calculate is_overdue
    is_overdue = False
    if task.get("due_date") and task.get("status") != "done":
        due_date = task["due_date"] if isinstance(task["due_date"], date) else datetime.fromisoformat(task["due_date"]).date()
        is_overdue = due_date < date.today()
    
    return {
        **task,
        "project": {
            "id": project["id"],
            "name": project["name"],
            "status": project["status"]
        },
        "assignee": assignee,
        "is_overdue": is_overdue
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[USERS_COLLECTION]:
        admin = create_user(store, UserCreate(
            email="admin@company.com",
            first_name="Admin",
            last_name="User", 
            role="admin"
        ))
        
        pm = create_user(store, UserCreate(
            email="john.doe@company.com",
            first_name="John",
            last_name="Doe",
            role="project_manager"
        ))
        
        dev1 = create_user(store, UserCreate(
            email="jane.smith@company.com", 
            first_name="Jane",
            last_name="Smith",
            role="developer"
        ))
        
        dev2 = create_user(store, UserCreate(
            email="bob.wilson@company.com",
            first_name="Bob", 
            last_name="Wilson",
            role="developer"
        ))
        
        viewer = create_user(store, UserCreate(
            email="viewer@company.com",
            first_name="View",
            last_name="Only",
            role="viewer"
        ))
        
        # Seed projects
        today = date.today()
        project1 = create_project(store, ProjectCreate(
            name="Website Redesign",
            description="Complete redesign of company website with modern UI/UX",
            status="active",
            owner_id=pm["id"],
            due_date=today + timedelta(days=90),
            budget=50000.00
        ))
        
        project2 = create_project(store, ProjectCreate(
            name="Mobile App Development", 
            description="Native mobile app for iOS and Android platforms",
            status="planning",
            owner_id=pm["id"],
            due_date=today + timedelta(days=120),
            budget=75000.00
        ))
        
        project3 = create_project(store, ProjectCreate(
            name="Database Migration",
            description="Migrate legacy database to modern cloud infrastructure",
            status="on_hold", 
            owner_id=admin["id"],
            due_date=today + timedelta(days=60),
            budget=25000.00
        ))
        
        # Seed tasks
        create_task(store, TaskCreate(
            title="Design Homepage Mockups",
            description="Create wireframes and high-fidelity mockups for new homepage",
            status="done",
            priority="high",
            project_id=project1["id"],
            assignee_id=dev1["id"],
            due_date=today - timedelta(days=5),
            estimated_hours=16
        ))
        
        create_task(store, TaskCreate(
            title="Implement User Authentication", 
            description="Build secure login/logout functionality with JWT tokens",
            status="in_progress",
            priority="critical",
            project_id=project1["id"],
            assignee_id=dev2["id"],
            due_date=today + timedelta(days=10),
            estimated_hours=24
        ))
        
        create_task(store, TaskCreate(
            title="Setup Development Environment",
            description="Configure local development environment and CI/CD pipeline", 
            status="todo",
            priority="medium",
            project_id=project2["id"],
            assignee_id=dev1["id"],
            due_date=today + timedelta(days=7),
            estimated_hours=8
        ))
        
        create_task(store, TaskCreate(
            title="Research Database Options",
            description="Evaluate PostgreSQL, MongoDB, and cloud database solutions",
            status="review", 
            priority="low",
            project_id=project3["id"],
            due_date=today + timedelta(days=14),
            estimated_hours=12
        ))
        
        create_task(store, TaskCreate(
            title="Performance Testing",
            description="Load test current system before migration",
            status="todo",
            priority="medium", 
            project_id=project3["id"],
            assignee_id=dev2["id"],
            due_date=today + timedelta(days=21),
            estimated_hours=20
        ))