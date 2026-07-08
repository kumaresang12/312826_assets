import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from fastapi import HTTPException
from src.schemas import CreateProjectRequest, UpdateProjectRequest, CreateComponentRequest, UpdateComponentRequest, CreateTaskRequest, UpdateTaskRequest
from src.database import get_store

PROJECTS_COLLECTION = "projects"
COMPONENTS_COLLECTION = "components" 
TASKS_COLLECTION = "tasks"

# Project functions
def create_project(store: dict[str, Any], data: CreateProjectRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planning",
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS_COLLECTION][record_id] = record
    return record

def get_projects(store: dict[str, Any], status: str = None, organization: str = None, sort_by: str = "created_at", order: str = "desc") -> List[dict]:
    items = list(store[PROJECTS_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by organization
    if organization:
        items = [i for i in items if i.get("organization") == organization]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name") or "", reverse=reverse)
    elif sort_by == "target_completion":
        items.sort(key=lambda i: i.get("target_completion") or date.min, reverse=reverse)
    
    # Update progress percentage for each project
    for project in items:
        project["progress_percentage"] = _calculate_progress_percentage(store, project["id"])
    
    return items

def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if project:
        project["progress_percentage"] = _calculate_progress_percentage(store, project_id)
    return project

def update_project(store: dict[str, Any], project_id: str, data: UpdateProjectRequest) -> Optional[dict]:
    record = store[PROJECTS_COLLECTION].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate progress
    record["progress_percentage"] = _calculate_progress_percentage(store, project_id)
    
    return record

def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS_COLLECTION]:
        return False
    
    # Cascade delete components and tasks
    components_to_delete = [c["id"] for c in store[COMPONENTS_COLLECTION].values() if c.get("project_id") == project_id]
    for component_id in components_to_delete:
        delete_component(store, component_id)
    
    tasks_to_delete = [t["id"] for t in store[TASKS_COLLECTION].values() if t.get("project_id") == project_id]
    for task_id in tasks_to_delete:
        delete_task(store, task_id)
    
    del store[PROJECTS_COLLECTION][project_id]
    return True

def _calculate_progress_percentage(store: dict[str, Any], project_id: str) -> int:
    components = [c for c in store[COMPONENTS_COLLECTION].values() if c.get("project_id") == project_id]
    if not components:
        return 0
    
    completed_components = len([c for c in components if c.get("status") in ["deployed"]])
    return int((completed_components / len(components)) * 100)

# Component functions
def create_component(store: dict[str, Any], data: CreateComponentRequest) -> dict:
    # Validate project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "react_path": None,
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    
    # Update parent project progress
    _update_project_progress(store, data.project_id)
    
    return record

def get_components(store: dict[str, Any], project_id: str = None, status: str = None, component_type: str = None, complexity: str = None) -> List[dict]:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    return items

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[COMPONENTS_COLLECTION].get(component_id)

def update_component(store: dict[str, Any], component_id: str, data: UpdateComponentRequest) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    old_status = record.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update parent project progress if status changed
    if old_status != record.get("status"):
        _update_project_progress(store, record["project_id"])
    
    return record

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return False
    
    project_id = component["project_id"]
    
    # Cascade delete linked tasks
    tasks_to_delete = [t["id"] for t in store[TASKS_COLLECTION].values() if t.get("component_id") == component_id]
    for task_id in tasks_to_delete:
        delete_task(store, task_id)
    
    del store[COMPONENTS_COLLECTION][component_id]
    
    # Update parent project progress
    _update_project_progress(store, project_id)
    
    return True

def _update_project_progress(store: dict[str, Any], project_id: str) -> None:
    project = store[PROJECTS_COLLECTION].get(project_id)
    if project:
        project["progress_percentage"] = _calculate_progress_percentage(store, project_id)
        project["updated_at"] = datetime.utcnow()

# Task functions
def create_task(store: dict[str, Any], data: CreateTaskRequest) -> dict:
    # Validate project exists
    if data.project_id not in store[PROJECTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate component exists if provided
    if data.component_id and data.component_id not in store[COMPONENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Component not found")
    
    # Validate component belongs to same project if provided
    if data.component_id:
        component = store[COMPONENTS_COLLECTION][data.component_id]
        if component["project_id"] != data.project_id:
            raise HTTPException(status_code=422, detail="Component does not belong to the specified project")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "todo",
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return record

def get_tasks(store: dict[str, Any], project_id: str = None, component_id: str = None, status: str = None, assignee: str = None) -> List[dict]:
    items = list(store[TASKS_COLLECTION].values())
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by assignee
    if assignee:
        items = [i for i in items if i.get("assignee") == assignee]
    
    return items

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store[TASKS_COLLECTION].get(task_id)

def update_task(store: dict[str, Any], task_id: str, data: UpdateTaskRequest) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # If changing component_id, validate it exists and belongs to same project
    if hasattr(data, 'component_id') and data.component_id is not None:
        if data.component_id not in store[COMPONENTS_COLLECTION]:
            raise HTTPException(status_code=404, detail="Component not found")
        component = store[COMPONENTS_COLLECTION][data.component_id]
        if component["project_id"] != record["project_id"]:
            raise HTTPException(status_code=422, detail="Component does not belong to the same project")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed projects
    if not store[PROJECTS_COLLECTION]:
        today = date.today()
        
        project1 = create_project(store, CreateProjectRequest(
            name="E-commerce Platform Migration",
            description="Migrating legacy Angular e-commerce platform to React",
            organization="RetailCorp",
            codebase_size="large",
            angular_version="12.2.0",
            react_version="18.2.0",
            target_completion=today + timedelta(days=90)
        ))
        
        project2 = create_project(store, CreateProjectRequest(
            name="Admin Dashboard Upgrade",
            description="Modernizing admin dashboard from Angular to React",
            organization="TechStart Inc",
            codebase_size="medium",
            angular_version="14.1.0",
            react_version="18.2.0",
            target_completion=today + timedelta(days=60)
        ))
        
        project3 = create_project(store, CreateProjectRequest(
            name="Mobile App Portal",
            description="Converting mobile companion web app",
            organization="MobileTech",
            codebase_size="small",
            angular_version="15.0.0",
            react_version="18.2.0",
            target_completion=today + timedelta(days=45)
        ))
        
        # Seed components
        component1 = create_component(store, CreateComponentRequest(
            project_id=project1["id"],
            name="ProductCatalog",
            component_type="component",
            complexity="high",
            angular_path="/src/app/catalog/product-catalog.component.ts",
            estimated_hours=24,
            notes="Complex component with nested product filtering and search"
        ))
        
        component2 = create_component(store, CreateComponentRequest(
            project_id=project1["id"],
            name="CartService",
            component_type="service",
            complexity="medium",
            angular_path="/src/app/services/cart.service.ts",
            estimated_hours=16,
            notes="Handles shopping cart state management"
        ))
        
        component3 = create_component(store, CreateComponentRequest(
            project_id=project2["id"],
            name="UserManagement",
            component_type="component",
            complexity="high",
            angular_path="/src/app/admin/user-management.component.ts",
            estimated_hours=20,
            notes="Admin interface for user CRUD operations"
        ))
        
        component4 = create_component(store, CreateComponentRequest(
            project_id=project2["id"],
            name="AuthGuard",
            component_type="guard",
            complexity="low",
            angular_path="/src/app/guards/auth.guard.ts",
            estimated_hours=8,
            notes="Route protection for authenticated users"
        ))
        
        # Update some component statuses
        update_component(store, component2["id"], UpdateComponentRequest(
            status="migrated",
            react_path="/src/services/cartService.js",
            actual_hours=14
        ))
        
        # Seed tasks
        create_task(store, CreateTaskRequest(
            project_id=project1["id"],
            component_id=component1["id"],
            title="Analyze ProductCatalog dependencies",
            description="Review all dependencies and third-party integrations",
            priority="high",
            assignee="john.doe@retailcorp.com",
            due_date=today + timedelta(days=7),
            estimated_hours=4
        ))
        
        create_task(store, CreateTaskRequest(
            project_id=project1["id"],
            component_id=component1["id"],
            title="Create React ProductCatalog component",
            description="Implement the new React version with hooks and context",
            priority="high",
            assignee="jane.smith@retailcorp.com",
            due_date=today + timedelta(days=14),
            estimated_hours=16
        ))
        
        create_task(store, CreateTaskRequest(
            project_id=project2["id"],
            title="Setup project infrastructure",
            description="Configure build tools, linting, and testing framework",
            priority="medium",
            assignee="dev.lead@techstart.com",
            due_date=today + timedelta(days=3),
            estimated_hours=8
        ))
        
        create_task(store, CreateTaskRequest(
            project_id=project2["id"],
            component_id=component3["id"],
            title="Design React UserManagement interface",
            description="Create modern UI mockups and component architecture",
            priority="medium",
            assignee="ui.designer@techstart.com",
            due_date=today + timedelta(days=10),
            estimated_hours=12
        ))