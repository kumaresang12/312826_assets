import uuid
from datetime import datetime
from typing import Any, Optional, List

from src.database import get_store


# Collection keys
USERS = "users"
CLIENTS = "clients"
PROJECTS = "projects"
STEPS = "steps"
TASKS = "tasks"
FAVORITES = "favorites"
ACTIVITIES = "activities"
MARKETPLACE_ITEMS = "marketplace_items"


# User functions
def create_user(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS].get(user_id)


def get_users(store: dict[str, Any]) -> List[dict]:
    return list(store[USERS].values())


# Client functions
def create_client(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[CLIENTS][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store[CLIENTS].get(client_id)


def get_clients(store: dict[str, Any]) -> List[dict]:
    return list(store[CLIENTS].values())


# Project functions
def create_project(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store[PROJECTS].get(project_id)


def get_projects(store: dict[str, Any]) -> List[dict]:
    return list(store[PROJECTS].values())


# Step functions
def create_step(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[STEPS][record_id] = record
    return record


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store[STEPS].get(step_id)


def get_steps(store: dict[str, Any]) -> List[dict]:
    return list(store[STEPS].values())


# Task functions
def create_task(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS][record_id] = record
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store[TASKS].get(task_id)


def get_tasks(store: dict[str, Any]) -> List[dict]:
    return list(store[TASKS].values())


def update_task(store: dict[str, Any], task_id: str, data: dict) -> Optional[dict]:
    record = store[TASKS].get(task_id)
    if not record:
        return None
    for field, value in data.items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def complete_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS].get(task_id)
    if not task:
        return None
    
    task["status"] = "Completed"
    task["updated_at"] = datetime.utcnow()
    
    # Create activity record
    create_activity(store, {
        "user_id": task.get("assigned_user_id") or "",
        "activity_type": "task_completed",
        "description": f"Completed task: {task.get('task_name')}",
        "entity_type": "task",
        "entity_id": task_id,
        "entity_name": task.get("task_name", ""),
    })
    
    return task


# Activity functions
def create_activity(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "timestamp": now,
    }
    store[ACTIVITIES][record_id] = record
    return record


# Worklist functions
def get_worklist_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get worklist tasks with filtering, sorting, and pagination."""
    
    # Build flat list of tasks with joined data
    items = []
    
    for task in store[TASKS].values():
        step = store[STEPS].get(task.get("step_id"))
        if not step:
            continue
        
        project = store[PROJECTS].get(step.get("project_id"))
        if not project:
            continue
        
        client = store[CLIENTS].get(project.get("client_id"))
        if not client:
            continue
        
        item = {
            "task_id": task.get("id"),
            "task_name": task.get("task_name"),
            "task_type": task.get("task_type"),
            "status": task.get("status"),
            "step_id": step.get("id"),
            "step_name": step.get("step_name"),
            "project_id": project.get("id"),
            "project_name": project.get("project_name"),
            "client_id": client.get("id"),
            "client_name": client.get("client_name"),
        }
        items.append(item)
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
        ]
    
    # Apply client filter
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    # Apply project filter
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    # Apply task type filter
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_filters(store: dict[str, Any]) -> dict:
    """Get available filter options for worklist."""
    
    # Collect unique clients and projects that have tasks
    client_ids_with_tasks = set()
    project_ids_with_tasks = set()
    task_types_used = set()
    
    for task in store[TASKS].values():
        step = store[STEPS].get(task.get("step_id"))
        if not step:
            continue
        
        project = store[PROJECTS].get(step.get("project_id"))
        if not project:
            continue
        
        client = store[CLIENTS].get(project.get("client_id"))
        if not client:
            continue
        
        client_ids_with_tasks.add(client.get("id"))
        project_ids_with_tasks.add(project.get("id"))
        task_types_used.add(task.get("task_type"))
    
    # Build filter options
    clients = [
        {"id": c.get("id"), "name": c.get("client_name")}
        for c in store[CLIENTS].values()
        if c.get("id") in client_ids_with_tasks
    ]
    
    projects = [
        {"id": p.get("id"), "name": p.get("project_name")}
        for p in store[PROJECTS].values()
        if p.get("id") in project_ids_with_tasks
    ]
    
    # Sort alphabetically
    clients.sort(key=lambda x: x.get("name", "").lower())
    projects.sort(key=lambda x: x.get("name", "").lower())
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": sorted(list(task_types_used)),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[USERS]:
        return
    
    # Create users
    user1 = create_user(store, {
        "user_name": "Matthew Hogger",
        "email": "matthew.hogger@example.com",
        "role": "Solution Architect",
        "title": "Senior Solution Architect",
        "avatar_url": None,
    })
    
    user2 = create_user(store, {
        "user_name": "Sarah Johnson",
        "email": "sarah.johnson@example.com",
        "role": "Project Manager",
        "title": "Project Manager",
        "avatar_url": None,
    })
    
    user3 = create_user(store, {
        "user_name": "Michael Chen",
        "email": "michael.chen@example.com",
        "role": "Developer",
        "title": "Senior Developer",
        "avatar_url": None,
    })
    
    # Create clients
    client1 = create_client(store, {
        "client_name": "Acme Corporation",
        "description": "Global manufacturing and technology company",
    })
    
    client2 = create_client(store, {
        "client_name": "TechStart Inc",
        "description": "Innovative startup in the fintech space",
    })
    
    client3 = create_client(store, {
        "client_name": "Global Retail Group",
        "description": "International retail chain with e-commerce presence",
    })
    
    # Create projects
    project1 = create_project(store, {
        "project_name": "ERP Implementation",
        "client_id": client1["id"],
        "description": "Enterprise resource planning system deployment",
        "status": "Active",
    })
    
    project2 = create_project(store, {
        "project_name": "Mobile App Development",
        "client_id": client2["id"],
        "description": "Customer-facing mobile application",
        "status": "Active",
    })
    
    project3 = create_project(store, {
        "project_name": "E-commerce Platform Upgrade",
        "client_id": client3["id"],
        "description": "Modernizing the online shopping platform",
        "status": "Active",
    })
    
    project4 = create_project(store, {
        "project_name": "Data Analytics Dashboard",
        "client_id": client1["id"],
        "description": "Business intelligence reporting system",
        "status": "On Hold",
    })
    
    # Create steps
    step1 = create_step(store, {
        "step_name": "Requirements Gathering",
        "project_id": project1["id"],
        "phase_name": "Discovery",
        "order_index": 1,
    })
    
    step2 = create_step(store, {
        "step_name": "System Design",
        "project_id": project1["id"],
        "phase_name": "Design",
        "order_index": 2,
    })
    
    step3 = create_step(store, {
        "step_name": "UI/UX Design Review",
        "project_id": project2["id"],
        "phase_name": "Design",
        "order_index": 1,
    })
    
    step4 = create_step(store, {
        "step_name": "Backend Development",
        "project_id": project2["id"],
        "phase_name": "Development",
        "order_index": 2,
    })
    
    step5 = create_step(store, {
        "step_name": "Platform Assessment",
        "project_id": project3["id"],
        "phase_name": "Discovery",
        "order_index": 1,
    })
    
    step6 = create_step(store, {
        "step_name": "Migration Planning",
        "project_id": project3["id"],
        "phase_name": "Planning",
        "order_index": 2,
    })
    
    step7 = create_step(store, {
        "step_name": "Data Model Design",
        "project_id": project4["id"],
        "phase_name": "Design",
        "order_index": 1,
    })
    
    # Create tasks
    create_task(store, {
        "task_name": "Review business requirements document",
        "task_type": "Review",
        "status": "Pending",
        "step_id": step1["id"],
        "assigned_user_id": user1["id"],
        "description": "Review and approve the business requirements document",
    })
    
    create_task(store, {
        "task_name": "Approve stakeholder interviews",
        "task_type": "Approval",
        "status": "Pending",
        "step_id": step1["id"],
        "assigned_user_id": user1["id"],
        "description": "Approve the stakeholder interview schedule",
    })
    
    create_task(store, {
        "task_name": "Provide system architecture feedback",
        "task_type": "Input Required",
        "status": "Pending",
        "step_id": step2["id"],
        "assigned_user_id": user1["id"],
        "description": "Review and provide input on proposed architecture",
    })
    
    create_task(store, {
        "task_name": "Review wireframes",
        "task_type": "Review",
        "status": "Pending",
        "step_id": step3["id"],
        "assigned_user_id": user1["id"],
        "description": "Review mobile app wireframe designs",
    })
    
    create_task(store, {
        "task_name": "Approve API specifications",
        "task_type": "Approval",
        "status": "Completed",
        "step_id": step4["id"],
        "assigned_user_id": user1["id"],
        "description": "Approve the REST API specifications",
    })
    
    create_task(store, {
        "task_name": "Review platform audit report",
        "task_type": "Review",
        "status": "Pending",
        "step_id": step5["id"],
        "assigned_user_id": user2["id"],
        "description": "Review the e-commerce platform audit findings",
    })
    
    create_task(store, {
        "task_name": "Provide migration timeline input",
        "task_type": "Input Required",
        "status": "Pending",
        "step_id": step6["id"],
        "assigned_user_id": user2["id"],
        "description": "Provide input on migration timeline and resource needs",
    })
    
    create_task(store, {
        "task_name": "Approve data model design",
        "task_type": "Approval",
        "status": "Pending",
        "step_id": step7["id"],
        "assigned_user_id": user3["id"],
        "description": "Approve the data warehouse model design",
    })
    
    create_task(store, {
        "task_name": "Review security requirements",
        "task_type": "Review",
        "status": "Pending",
        "step_id": step2["id"],
        "assigned_user_id": user3["id"],
        "description": "Review security requirements for ERP system",
    })
    
    create_task(store, {
        "task_name": "Approve vendor selection",
        "task_type": "Approval",
        "status": "Pending",
        "step_id": step5["id"],
        "assigned_user_id": user1["id"],
        "description": "Approve the selected platform vendor",
    })