import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    TaskStatusUpdateRequest
)


# Task Functions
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
    
    # Filter out tasks where project is deleted or step is deleted
    valid_project_ids = {p["id"] for p in store["projects"].values()}
    valid_step_ids = {s["id"] for s in store["steps"].values() if not s.get("is_deleted", False)}
    
    items = [
        i for i in items 
        if i.get("project_id") in valid_project_ids and i.get("step_id") in valid_step_ids
    ]
    
    # Search across client_name, project_name, step_name, task_type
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
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    # Check if project exists
    project = store["projects"].get(task.get("project_id"))
    if not project:
        return None
    
    # Check if step exists and is not deleted
    step = store["steps"].get(task.get("step_id"))
    if not step or step.get("is_deleted", False):
        return None
    
    return task


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdateRequest) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()
    return task


# Client Functions
def get_clients(store: dict[str, Any], search: str = None) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    return {
        "items": items,
        "total": len(items),
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def create_client(store: dict[str, Any], data: ClientCreateRequest) -> Optional[dict]:
    # Check name uniqueness
    for client in store["clients"].values():
        if client["name"].lower() == data.name.lower():
            return None
    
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


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[Any]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    
    # Check name uniqueness if name is being changed
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        for client in store["clients"].values():
            if client["id"] != client_id and client["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    del store["clients"][client_id]
    return True


# Project Functions
def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc by default
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store["projects"].get(project_id)


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    # Verify client exists
    client = store["clients"].get(data.client_id)
    if not client:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client["name"],
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    # Filter valid tasks
    valid_project_ids = {p["id"] for p in store["projects"].values()}
    valid_step_ids = {s["id"] for s in store["steps"].values() if not s.get("is_deleted", False)}
    
    tasks = [
        t for t in tasks 
        if t.get("project_id") in valid_project_ids and t.get("step_id") in valid_step_ids
    ]
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "Mark as completed")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "Completed")
    
    # Tasks by type
    by_type = {}
    for task in tasks:
        tt = task.get("task_type")
        by_type[tt] = by_type.get(tt, 0) + 1
    
    tasks_by_type = [
        {"task_type": tt, "count": count}
        for tt, count in by_type.items()
    ]
    
    # Tasks by client (top 5)
    by_client = {}
    for task in tasks:
        cn = task.get("client_name")
        by_client[cn] = by_client.get(cn, 0) + 1
    
    sorted_clients = sorted(by_client.items(), key=lambda x: x[1], reverse=True)[:5]
    tasks_by_client = [
        {"client_name": cn, "count": count}
        for cn, count in sorted_clients
    ]
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create Clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "industry": "Technology",
        "contact_email": "contact@acme.com",
        "contact_phone": "+1-555-0101",
        "status": "Active",
        "created_at": now,
        "updated_at": now,
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "industry": "Financial Services",
        "contact_email": "info@globalfinance.com",
        "contact_phone": "+1-555-0102",
        "status": "Active",
        "created_at": now,
        "updated_at": now,
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthCare Partners",
        "industry": "Healthcare",
        "contact_email": "admin@healthcarepartners.com",
        "contact_phone": "+1-555-0103",
        "status": "Active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Complete overhaul of legacy systems to modern cloud infrastructure",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "Active",
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=180),
        "created_at": now,
        "updated_at": now,
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Regulatory Compliance Update",
        "description": "Update systems to meet new financial regulations",
        "client_id": client2_id,
        "client_name": "Global Finance Inc",
        "status": "Active",
        "start_date": today - timedelta(days=15),
        "end_date": today + timedelta(days=90),
        "created_at": now,
        "updated_at": now,
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Patient Portal Development",
        "description": "New patient-facing portal for appointment scheduling and records",
        "client_id": client3_id,
        "client_name": "HealthCare Partners",
        "status": "On Hold",
        "start_date": today - timedelta(days=60),
        "end_date": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Mobile App Launch",
        "description": "Cross-platform mobile application for customers",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "Active",
        "start_date": today - timedelta(days=10),
        "end_date": today + timedelta(days=120),
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())
    
    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "name": "Onboarding Journey",
        "project_id": project1_id,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "name": "Compliance Journey",
        "project_id": project2_id,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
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
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Architecture Review",
        "project_id": project1_id,
        "journey_id": journey1_id,
        "sequence_order": 2,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Document Review",
        "project_id": project2_id,
        "journey_id": journey2_id,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Patient Data Migration",
        "project_id": project3_id,
        "journey_id": None,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "UI Design Approval",
        "project_id": project4_id,
        "journey_id": None,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create Tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "step_id": step1_id,
        "step_name": "Requirements Gathering",
        "task_type": "Review",
        "status": "Mark as completed",
        "assigned_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    store["tasks"][task2_id] = {
        "id": task2_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "step_id": step2_id,
        "step_name": "Architecture Review",
        "task_type": "Approve",
        "status": "Mark as completed",
        "assigned_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    store["tasks"][task3_id] = {
        "id": task3_id,
        "client_id": client2_id,
        "client_name": "Global Finance Inc",
        "project_id": project2_id,
        "project_name": "Regulatory Compliance Update",
        "step_id": step3_id,
        "step_name": "Document Review",
        "task_type": "Review",
        "status": "Completed",
        "assigned_at": now - timedelta(days=7),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=2),
    }
    
    store["tasks"][task4_id] = {
        "id": task4_id,
        "client_id": client3_id,
        "client_name": "HealthCare Partners",
        "project_id": project3_id,
        "project_name": "Patient Portal Development",
        "step_id": step4_id,
        "step_name": "Patient Data Migration",
        "task_type": "Input Required",
        "status": "Mark as completed",
        "assigned_at": now - timedelta(days=10),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    
    store["tasks"][task5_id] = {
        "id": task5_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project4_id,
        "project_name": "Mobile App Launch",
        "step_id": step5_id,
        "step_name": "UI Design Approval",
        "task_type": "Approve",
        "status": "Mark as completed",
        "assigned_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }