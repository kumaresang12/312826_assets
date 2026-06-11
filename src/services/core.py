import uuid
from datetime import datetime, date, timedelta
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


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def update_client(
    store: dict[str, Any], client_id: str, data: ClientUpdateRequest
) -> Optional[dict]:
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
    del store["clients"][client_id]
    return True


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    client_name = client["name"] if client else ""
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client_name,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    # Enrich with client_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else ""

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    if sort_by == "client_name":
        items.sort(key=lambda i: i.get("client_name", "") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else ""
    return project


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdateRequest
) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client["name"] if client else ""
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    return True


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    # Enrich tasks with related data
    enriched_items = []
    for task in items:
        project = store["projects"].get(task.get("project_id"))
        if not project:
            continue
        
        step = store["steps"].get(task.get("step_id"))
        if not step or step.get("is_deleted"):
            continue
        
        journey_id = task.get("journey_id")
        if journey_id:
            journey = store["journeys"].get(journey_id)
            if journey and journey.get("is_deleted"):
                continue

        client = store["clients"].get(project.get("client_id"))
        
        enriched_task = {
            **task,
            "project_name": project.get("name", ""),
            "client_id": project.get("client_id", ""),
            "client_name": client.get("name", "") if client else "",
            "step_name": step.get("name", "") if step else "",
        }
        enriched_items.append(enriched_task)

    items = enriched_items

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    if sort_by in ["project_name", "client_name", "step_name"]:
        items.sort(key=lambda i: i.get(sort_by, "") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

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

    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id"))
    client = store["clients"].get(project.get("client_id")) if project else None

    return {
        **task,
        "project_name": project.get("name", "") if project else "",
        "client_id": project.get("client_id", "") if project else "",
        "client_name": client.get("name", "") if client else "",
        "step_name": step.get("name", "") if step else "",
    }


def update_task(
    store: dict[str, Any], task_id: str, data: TaskUpdateRequest
) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()

    project = store["projects"].get(record.get("project_id"))
    step = store["steps"].get(record.get("step_id"))
    client = store["clients"].get(project.get("client_id")) if project else None

    return {
        **record,
        "project_name": project.get("name", "") if project else "",
        "client_id": project.get("client_id", "") if project else "",
        "client_name": client.get("name", "") if client else "",
        "step_name": step.get("name", "") if step else "",
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())

    pending_tasks = [t for t in tasks if t.get("status") == "Mark as completed"]
    total_pending = len(pending_tasks)

    review_count = sum(1 for t in pending_tasks if t.get("task_type") == "Review")
    approve_count = sum(1 for t in pending_tasks if t.get("task_type") == "Approve")
    input_required_count = sum(1 for t in pending_tasks if t.get("task_type") == "Input Required")

    today = date.today()
    completed_today = sum(
        1 for t in tasks
        if t.get("status") == "Completed"
        and t.get("updated_at")
        and t["updated_at"].date() == today
    )

    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    total_clients = len(clients)

    return {
        "total_pending_tasks": total_pending,
        "tasks_by_type": {
            "review": review_count,
            "approve": approve_count,
            "input_required": input_required_count,
        },
        "completed_today": completed_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return

    now = datetime.utcnow()
    today = date.today()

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
        "is_active": True,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }

    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Industries",
        "description": "Innovative startup accelerator",
        "contact_email": "hello@techstart.io",
        "contact_phone": "+1-555-0200",
        "is_active": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }

    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Partners",
        "description": "Financial services and consulting",
        "contact_email": "info@gfp.com",
        "contact_phone": "+1-555-0300",
        "is_active": True,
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
        "client_name": "Acme Corporation",
        "status": "Active",
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=180),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }

    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Cross-platform mobile application",
        "client_id": client2_id,
        "client_name": "TechStart Industries",
        "status": "Active",
        "start_date": today - timedelta(days=15),
        "end_date": today + timedelta(days=90),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }

    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Security Audit",
        "description": "Comprehensive security assessment",
        "client_id": client3_id,
        "client_name": "Global Finance Partners",
        "status": "On Hold",
        "start_date": today - timedelta(days=60),
        "end_date": today + timedelta(days=30),
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }

    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Cloud Migration",
        "description": "AWS cloud infrastructure migration",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "Active",
        "start_date": today - timedelta(days=7),
        "end_date": today + timedelta(days=120),
        "created_at": now - timedelta(days=7),
        "updated_at": now,
    }

    # Create Journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())

    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "name": "Customer Onboarding Journey",
        "project_id": project1_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=5),
    }

    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "name": "User Registration Flow",
        "project_id": project2_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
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
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=5),
    }

    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Review",
        "project_id": project1_id,
        "journey_id": journey1_id,
        "sequence_order": 2,
        "is_deleted": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }

    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "API Integration",
        "project_id": project2_id,
        "journey_id": journey2_id,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }

    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Security Assessment",
        "project_id": project3_id,
        "journey_id": None,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=10),
    }

    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Infrastructure Setup",
        "project_id": project4_id,
        "journey_id": None,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now - timedelta(days=5),
        "updated_at": now,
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
        "project_id": project1_id,
        "step_id": step1_id,
        "journey_id": journey1_id,
        "task_type": "Review",
        "status": "Mark as completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }

    store["tasks"][task2_id] = {
        "id": task2_id,
        "project_id": project1_id,
        "step_id": step2_id,
        "journey_id": journey1_id,
        "task_type": "Approve",
        "status": "Mark as completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=12),
    }

    store["tasks"][task3_id] = {
        "id": task3_id,
        "project_id": project2_id,
        "step_id": step3_id,
        "journey_id": journey2_id,
        "task_type": "Input Required",
        "status": "Mark as completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=6),
    }

    store["tasks"][task4_id] = {
        "id": task4_id,
        "project_id": project3_id,
        "step_id": step4_id,
        "journey_id": None,
        "task_type": "Review",
        "status": "Completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
        "updated_at": now,
    }

    store["tasks"][task5_id] = {
        "id": task5_id,
        "project_id": project4_id,
        "step_id": step5_id,
        "journey_id": None,
        "task_type": "Approve",
        "status": "Mark as completed",
        "assigned_to_user_id": user_id,
        "assigned_at": now - timedelta(hours=2),
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=1),
    }