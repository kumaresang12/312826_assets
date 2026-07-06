import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from decimal import Decimal

from src.schemas import (
    ProjectCreate, ProjectUpdate,
    UserCreate, UserUpdate, 
    DeploymentCreate
)

# Collection names
PROJECTS_COLLECTION = "projects"
USERS_COLLECTION = "users"
DEPLOYMENTS_COLLECTION = "deployments"

# User CRUD operations
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"].lower() == data.email.lower():
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def get_users(store: dict[str, Any], search: str = None, role: str = None, 
              status: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[USERS_COLLECTION].values())

    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("email", "")).lower()]

    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)
    elif sort_by == "email":
        items.sort(key=lambda i: i.get("email", ""), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    # Check email uniqueness if updating email
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        new_email = update_data["email"]
        for uid, user in store[USERS_COLLECTION].items():
            if uid != user_id and user["email"].lower() == new_email.lower():
                raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Check if user owns active projects
    active_projects = [p for p in store[PROJECTS_COLLECTION].values() 
                      if p.get("owner_id") == user_id and p.get("status") != "archived"]
    if active_projects:
        raise HTTPException(status_code=400, detail="Cannot delete user with active projects")
    
    del store[USERS_COLLECTION][user_id]
    return True

# Project CRUD operations
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    # Validate owner exists
    if data.owner_id not in store[USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Owner not found")
    
    # Check name uniqueness
    for project in store[PROJECTS_COLLECTION].values():
        if project["name"].strip().lower() == data.name.strip().lower():
            raise HTTPException(status_code=422, detail="Project name already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    # Add owner name for response
    owner = store[USERS_COLLECTION][data.owner_id]
    record["owner_name"] = owner["name"]
    
    store[PROJECTS_COLLECTION][record_id] = record
    return record

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if project and project.get("owner_id"):
        owner = store[USERS_COLLECTION].get(project["owner_id"])
        if owner:
            project = project.copy()
            project["owner_name"] = owner["name"]
    return project

def get_projects(store: dict[str, Any], search: str = None, status: str = None,
                owner: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[PROJECTS_COLLECTION].values())

    # Add owner names
    for item in items:
        if item.get("owner_id"):
            owner_record = store[USERS_COLLECTION].get(item["owner_id"])
            item["owner_name"] = owner_record["name"] if owner_record else "Unknown"

    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("name", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by owner
    if owner:
        items = [i for i in items if i.get("owner_id") == owner]

    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)
    elif sort_by == "deadline":
        items.sort(key=lambda i: i.get("deadline") or date.max, reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate owner exists if updating owner_id
    if "owner_id" in update_data:
        if update_data["owner_id"] not in store[USERS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Owner not found")
    
    # Check name uniqueness if updating name
    if "name" in update_data:
        new_name = update_data["name"].strip().lower()
        for pid, project in store[PROJECTS_COLLECTION].items():
            if pid != project_id and project["name"].strip().lower() == new_name:
                raise HTTPException(status_code=422, detail="Project name already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update owner name
    if record.get("owner_id"):
        owner = store[USERS_COLLECTION].get(record["owner_id"])
        record["owner_name"] = owner["name"] if owner else "Unknown"
    
    return record

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete deployments
    deployments_to_delete = [did for did, d in store[DEPLOYMENTS_COLLECTION].items() 
                           if d.get("project_id") == project_id]
    for did in deployments_to_delete:
        del store[DEPLOYMENTS_COLLECTION][did]
    
    del store[PROJECTS_COLLECTION][project_id]
    return True

# Deployment CRUD operations
def create_deployment(store: dict[str, Any], data: DeploymentCreate) -> dict:
    # Validate project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "duration_seconds": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add project name for response
    project = store[PROJECTS_COLLECTION][data.project_id]
    record["project_name"] = project["name"]
    
    store[DEPLOYMENTS_COLLECTION][record_id] = record
    return record

def get_deployment(store: dict[str, Any], deployment_id: str) -> Optional[dict]:
    deployment = store[DEPLOYMENTS_COLLECTION].get(deployment_id)
    if deployment and deployment.get("project_id"):
        project = store[PROJECTS_COLLECTION].get(deployment["project_id"])
        if project:
            deployment = deployment.copy()
            deployment["project_name"] = project["name"]
    return deployment

def get_deployments(store: dict[str, Any], project_id: str = None, environment: str = None,
                   status: str = None, sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DEPLOYMENTS_COLLECTION].values())

    # Add project names
    for item in items:
        if item.get("project_id"):
            project_record = store[PROJECTS_COLLECTION].get(item["project_id"])
            item["project_name"] = project_record["name"] if project_record else "Unknown"

    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Filter by environment
    if environment:
        items = [i for i in items if i.get("environment") == environment]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    if sort_by == "environment":
        items.sort(key=lambda i: i.get("environment", ""), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    projects = list(store[PROJECTS_COLLECTION].values())
    users = list(store[USERS_COLLECTION].values())
    deployments = list(store[DEPLOYMENTS_COLLECTION].values())
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_users = len(users)
    
    # Recent deployments (last 7 days)
    from datetime import datetime, timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    recent_deployments = sum(1 for d in deployments if d.get("created_at", datetime.min) > week_ago)
    
    # Success rate
    completed_deployments = [d for d in deployments if d.get("status") in ["success", "failed"]]
    success_rate = 0.0
    if completed_deployments:
        successful = sum(1 for d in completed_deployments if d.get("status") == "success")
        success_rate = successful / len(completed_deployments)
    
    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_users": total_users,
        "recent_deployments": recent_deployments,
        "success_rate": success_rate
    }

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[USERS_COLLECTION]:
        return  # Already seeded

    # Create sample users
    users_data = [
        {"name": "Alice Johnson", "email": "alice.johnson@company.com", "role": "admin", "status": "active"},
        {"name": "Bob Smith", "email": "bob.smith@company.com", "role": "manager", "status": "active"},
        {"name": "Carol Davis", "email": "carol.davis@company.com", "role": "developer", "status": "active"},
        {"name": "David Wilson", "email": "david.wilson@company.com", "role": "developer", "status": "inactive"},
        {"name": "Eve Brown", "email": "eve.brown@company.com", "role": "viewer", "status": "active"}
    ]
    
    created_users = []
    for user_data in users_data:
        user = create_user(store, UserCreate(**user_data))
        created_users.append(user)

    # Create sample projects
    today = date.today()
    projects_data = [
        {
            "name": "E-commerce Platform",
            "description": "Modern React-based e-commerce solution with microservices architecture",
            "owner_id": created_users[0]["id"],
            "status": "active",
            "deadline": today + timedelta(days=90),
            "budget": Decimal("150000.00")
        },
        {
            "name": "Customer Analytics Dashboard",
            "description": "Real-time analytics dashboard for customer behavior tracking",
            "owner_id": created_users[1]["id"],
            "status": "active",
            "deadline": today + timedelta(days=60),
            "budget": Decimal("75000.00")
        },
        {
            "name": "Mobile App Integration",
            "description": "Integration layer for mobile applications with existing backend services",
            "owner_id": created_users[2]["id"],
            "status": "completed",
            "deadline": today - timedelta(days=30),
            "budget": Decimal("50000.00")
        },
        {
            "name": "Legacy System Migration",
            "description": "Migration from legacy monolith to modern microservices architecture",
            "owner_id": created_users[0]["id"],
            "status": "archived",
            "deadline": today - timedelta(days=120),
            "budget": Decimal("200000.00")
        }
    ]
    
    created_projects = []
    for project_data in projects_data:
        project = create_project(store, ProjectCreate(**project_data))
        created_projects.append(project)

    # Create sample deployments
    deployments_data = [
        {
            "project_id": created_projects[0]["id"],
            "environment": "development",
            "version": "v1.2.3",
            "notes": "Initial development deployment with new authentication flow"
        },
        {
            "project_id": created_projects[0]["id"],
            "environment": "staging", 
            "version": "v1.2.2",
            "notes": "Pre-production testing for payment integration"
        },
        {
            "project_id": created_projects[1]["id"],
            "environment": "production",
            "version": "v2.1.0",
            "notes": "Production release with enhanced analytics features"
        },
        {
            "project_id": created_projects[1]["id"],
            "environment": "development",
            "version": "v2.2.0-alpha",
            "notes": "Development build with experimental features"
        },
        {
            "project_id": created_projects[2]["id"],
            "environment": "production",
            "version": "v1.0.5",
            "notes": "Final production deployment before project completion"
        }
    ]
    
    for deployment_data in deployments_data:
        deployment = create_deployment(store, DeploymentCreate(**deployment_data))
        # Simulate some completed deployments
        if deployment_data["environment"] == "production":
            deployment["status"] = "success"
            deployment["duration_seconds"] = 180
        elif deployment_data["version"] == "v2.2.0-alpha":
            deployment["status"] = "failed"
            deployment["duration_seconds"] = 45