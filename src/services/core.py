import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ClientCreateRequest,
    ClientUpdateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    TaskUpdateRequest,
)
from src.database import get_store


# Client Functions
def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def get_clients(store: dict[str, Any], search: str = None) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    return {
        "items": items,
        "total": len(items),
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    projects_to_delete = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for project_id in projects_to_delete:
        delete_project(store, project_id)
    
    # Cascade delete tasks
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("client_id") == client_id]
    for task_id in tasks_to_delete:
        del store["tasks"][task_id]
    
    del store["clients"][client_id]
    return True


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    # Validate client exists
    if data.client_id not in store["clients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by client_id
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Enrich with client_name and task_count
    enriched_items = [_enrich_project(store, i) for i in items]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "client_name":
        enriched_items.sort(key=lambda i: i.get("client_name", "") or "", reverse=reverse)
    else:
        enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in steps_to_delete:
        del store["steps"][step_id]
    
    # Cascade delete journeys
    journeys_to_delete = [j["id"] for j in store["journeys"].values() if j.get("project_id") == project_id]
    for journey_id in journeys_to_delete:
        del store["journeys"][journey_id]
    
    # Cascade delete tasks
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for task_id in tasks_to_delete:
        del store["tasks"][task_id]
    
    del store["projects"][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id", ""))
    client_name = client.get("name", "") if client else ""
    task_count = sum(1 for t in store["tasks"].values() if t.get("project_id") == project["id"])
    return {
        **project,
        "client_name": client_name,
        "task_count": task_count,
    }


# Task Functions
def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: str = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    # Exclude tasks where project/step/journey is deleted
    valid_items = []
    for task in items:
        project = store["projects"].get(task.get("project_id", ""))
        step = store["steps"].get(task.get("step_id", ""))
        if not project or not step:
            continue
        if task.get("journey_id") and task["journey_id"] not in store["journeys"]:
            continue
        valid_items.append(task)
    
    items = valid_items
    
    # Enrich tasks
    enriched_items = [_enrich_task(store, i) for i in items]
    
    # Search across client_name, project_name, step_name, task_type
    if search:
        search_lower = search.lower()
        enriched_items = [
            i for i in enriched_items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]
    
    # Filter by client_id
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") == client_id]
    
    # Filter by project_id
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") == project_id]
    
    # Filter by task_type
    if task_type:
        enriched_items = [i for i in enriched_items if i.get("task_type") == task_type]
    
    # Filter by status
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    new_status = data.status
    old_status = record.get("status")
    
    record["status"] = new_status
    record["updated_at"] = datetime.utcnow()
    
    # Handle completed_at based on status change
    if new_status == "Completed" and old_status != "Completed":
        record["completed_at"] = datetime.utcnow()
    elif new_status == "Mark as completed" and old_status == "Completed":
        record["completed_at"] = None
    
    return _enrich_task(store, record)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    client = store["clients"].get(task.get("client_id", ""))
    project = store["projects"].get(task.get("project_id", ""))
    step = store["steps"].get(task.get("step_id", ""))
    journey = store["journeys"].get(task.get("journey_id", "")) if task.get("journey_id") else None
    
    return {
        **task,
        "client_name": client.get("name", "") if client else "",
        "project_name": project.get("name", "") if project else "",
        "step_name": step.get("name", "") if step else "",
        "journey_name": journey.get("name") if journey else None,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "Mark as completed")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "Completed")
    
    review_count = sum(1 for t in tasks if t.get("task_type") == "Review")
    approve_count = sum(1 for t in tasks if t.get("task_type") == "Approve")
    input_required_count = sum(1 for t in tasks if t.get("task_type") == "Input Required")
    
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    active_clients = sum(1 for c in clients if c.get("status") == "Active")
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_type": {
            "review": review_count,
            "approve": approve_count,
            "input_required": input_required_count,
        },
        "active_projects": active_projects,
        "active_clients": active_clients,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create Clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "contact_email": "contact@acme.com",
        "contact_phone": "+1-555-0100",
        "status": "Active",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Innovative startup accelerator",
        "contact_email": "hello@techstart.io",
        "contact_phone": "+1-555-0200",
        "status": "Active",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Ltd",
        "description": "International financial services",
        "contact_email": "info@globalfinance.com",
        "contact_phone": "+1-555-0300",
        "status": "Active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create Projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Complete digital overhaul of legacy systems",
        "client_id": client1_id,
        "status": "Active",
        "start_date": (now - timedelta(days=30)).date(),
        "end_date": (now + timedelta(days=180)).date(),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Cross-platform mobile application",
        "client_id": client2_id,
        "status": "Active",
        "start_date": (now - timedelta(days=15)).date(),
        "end_date": (now + timedelta(days=90)).date(),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Security Audit",
        "description": "Comprehensive security assessment",
        "client_id": client3_id,
        "status": "On Hold",
        "start_date": (now - timedelta(days=10)).date(),
        "end_date": (now + timedelta(days=60)).date(),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Cloud Migration",
        "description": "AWS cloud infrastructure migration",
        "client_id": client1_id,
        "status": "Active",
        "start_date": (now - timedelta(days=45)).date(),
        "end_date": (now + timedelta(days=120)).date(),
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create Journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())
    
    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "name": "Customer Onboarding",
        "project_id": project1_id,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=10),
    }
    
    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "name": "User Registration Flow",
        "project_id": project2_id,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create Steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "project_id": project1_id,
        "journey_id": journey1_id,
        "order_index": 0,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=20),
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Review",
        "project_id": project1_id,
        "journey_id": journey1_id,
        "order_index": 1,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=15),
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "UI/UX Mockups",
        "project_id": project2_id,
        "journey_id": journey2_id,
        "order_index": 0,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=8),
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Security Assessment",
        "project_id": project3_id,
        "journey_id": None,
        "order_index": 0,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=5),
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Infrastructure Setup",
        "project_id": project4_id,
        "journey_id": None,
        "order_index": 0,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create Tasks
    user_id = str(uuid.uuid4())
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "client_id": client1_id,
        "project_id": project1_id,
        "step_id": step1_id,
        "journey_id": journey1_id,
        "task_type": "Review",
        "status": "Mark as completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    
    store["tasks"][task2_id] = {
        "id": task2_id,
        "client_id": client1_id,
        "project_id": project1_id,
        "step_id": step2_id,
        "journey_id": journey1_id,
        "task_type": "Approve",
        "status": "Mark as completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    
    store["tasks"][task3_id] = {
        "id": task3_id,
        "client_id": client2_id,
        "project_id": project2_id,
        "step_id": step3_id,
        "journey_id": journey2_id,
        "task_type": "Input Required",
        "status": "Completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=7),
        "completed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=2),
    }
    
    store["tasks"][task4_id] = {
        "id": task4_id,
        "client_id": client3_id,
        "project_id": project3_id,
        "step_id": step4_id,
        "journey_id": None,
        "task_type": "Review",
        "status": "Mark as completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    
    store["tasks"][task5_id] = {
        "id": task5_id,
        "client_id": client1_id,
        "project_id": project4_id,
        "step_id": step5_id,
        "journey_id": None,
        "task_type": "Approve",
        "status": "Completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=10),
        "completed_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }