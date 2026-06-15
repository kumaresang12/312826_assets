import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    TaskCreate,
    TaskStatusUpdateRequest,
    ClientCreate,
    ProjectCreate,
    JourneyCreate,
    StepCreate,
)
from src.database import get_store

# Collection keys
CLIENTS = "clients"
PROJECTS = "projects"
JOURNEYS = "journeys"
STEPS = "steps"
TASKS = "tasks"


# Client functions
def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLIENTS][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store[CLIENTS].get(client_id)


def get_clients(store: dict[str, Any], search: str = None) -> dict:
    items = list(store[CLIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("name", "").lower())
    
    return {"items": items}


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store[PROJECTS].get(project_id)


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None) -> dict:
    items = list(store[PROJECTS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    items.sort(key=lambda i: i.get("name", "").lower())
    
    return {"items": items}


# Journey functions
def create_journey(store: dict[str, Any], data: JourneyCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[JOURNEYS][record_id] = record
    return record


def get_journey(store: dict[str, Any], journey_id: str) -> Optional[dict]:
    return store[JOURNEYS].get(journey_id)


# Step functions
def create_step(store: dict[str, Any], data: StepCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STEPS][record_id] = record
    return record


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store[STEPS].get(step_id)


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS][record_id] = record
    return record


def _is_task_valid(store: dict[str, Any], task: dict) -> bool:
    """Check if task's related entities still exist."""
    # Check project exists
    if not store[PROJECTS].get(task.get("project_id")):
        return False
    
    # Check step exists
    if not store[STEPS].get(task.get("step_id")):
        return False
    
    # Check client exists
    if not store[CLIENTS].get(task.get("client_id")):
        return False
    
    # Check journey exists if set
    journey_id = task.get("journey_id")
    if journey_id and not store[JOURNEYS].get(journey_id):
        return False
    
    return True


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS].get(task_id)
    if not task:
        return None
    
    # Validate task's related entities exist
    if not _is_task_valid(store, task):
        return None
    
    return task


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
    items = list(store[TASKS].values())
    
    # Filter out tasks with deleted related entities
    items = [i for i in items if _is_task_valid(store, i)]
    
    # Search across project_name, client_name, step_name, task_type
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if (
                search_lower in str(i.get("project_name", "")).lower() or
                search_lower in str(i.get("client_name", "")).lower() or
                search_lower in str(i.get("step_name", "")).lower() or
                search_lower in str(i.get("task_type", "")).lower()
            )
        ]
    
    # Filter by client_id
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    # Filter by project_id
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    # Filter by task_type
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return "" if isinstance(item.get("project_name"), str) else datetime.min
        if isinstance(value, datetime):
            return value
        return str(value).lower()
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_task_status(
    store: dict[str, Any],
    task_id: str,
    data: TaskStatusUpdateRequest,
) -> Optional[dict]:
    task = store[TASKS].get(task_id)
    if not task:
        return None
    
    now = datetime.utcnow()
    task["status"] = data.status
    task["updated_at"] = now
    
    # Set or clear completed_at based on status
    if data.status == "Completed":
        task["completed_at"] = now
    else:
        task["completed_at"] = None
    
    return task


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CLIENTS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    user_id = str(uuid.uuid4())  # Simulated current user
    
    # Create clients
    client1 = create_client(store, ClientCreate(name="Acme Corporation"))
    client2 = create_client(store, ClientCreate(name="Global Industries"))
    client3 = create_client(store, ClientCreate(name="Tech Innovations Ltd"))
    
    # Create projects
    project1 = create_project(store, ProjectCreate(
        name="Website Redesign",
        client_id=client1["id"]
    ))
    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        client_id=client1["id"]
    ))
    project3 = create_project(store, ProjectCreate(
        name="Data Migration",
        client_id=client2["id"]
    ))
    project4 = create_project(store, ProjectCreate(
        name="Cloud Infrastructure Setup",
        client_id=client3["id"]
    ))
    
    # Create journeys
    journey1 = create_journey(store, JourneyCreate(
        name="User Onboarding Flow",
        project_id=project1["id"]
    ))
    journey2 = create_journey(store, JourneyCreate(
        name="Payment Processing",
        project_id=project2["id"]
    ))
    journey3 = create_journey(store, JourneyCreate(
        name="Data Validation Pipeline",
        project_id=project3["id"]
    ))
    
    # Create steps
    step1 = create_step(store, StepCreate(
        name="Design Review",
        project_id=project1["id"],
        journey_id=journey1["id"]
    ))
    step2 = create_step(store, StepCreate(
        name="Content Approval",
        project_id=project1["id"],
        journey_id=journey1["id"]
    ))
    step3 = create_step(store, StepCreate(
        name="API Integration",
        project_id=project2["id"],
        journey_id=journey2["id"]
    ))
    step4 = create_step(store, StepCreate(
        name="Schema Mapping",
        project_id=project3["id"],
        journey_id=journey3["id"]
    ))
    step5 = create_step(store, StepCreate(
        name="Security Assessment",
        project_id=project4["id"],
        journey_id=None
    ))
    
    # Create tasks
    task_data = [
        {
            "client_id": client1["id"],
            "client_name": client1["name"],
            "project_id": project1["id"],
            "project_name": project1["name"],
            "step_id": step1["id"],
            "step_name": step1["name"],
            "journey_id": journey1["id"],
            "journey_name": journey1["name"],
            "task_type": "Review",
            "status": "Mark as completed",
            "assigned_to_user_id": user_id,
            "assigned_at": now - timedelta(days=2),
            "completed_at": None,
        },
        {
            "client_id": client1["id"],
            "client_name": client1["name"],
            "project_id": project1["id"],
            "project_name": project1["name"],
            "step_id": step2["id"],
            "step_name": step2["name"],
            "journey_id": journey1["id"],
            "journey_name": journey1["name"],
            "task_type": "Approve",
            "status": "Mark as completed",
            "assigned_to_user_id": user_id,
            "assigned_at": now - timedelta(days=1),
            "completed_at": None,
        },
        {
            "client_id": client1["id"],
            "client_name": client1["name"],
            "project_id": project2["id"],
            "project_name": project2["name"],
            "step_id": step3["id"],
            "step_name": step3["name"],
            "journey_id": journey2["id"],
            "journey_name": journey2["name"],
            "task_type": "Provide Input",
            "status": "Completed",
            "assigned_to_user_id": user_id,
            "assigned_at": now - timedelta(days=5),
            "completed_at": now - timedelta(days=3),
        },
        {
            "client_id": client2["id"],
            "client_name": client2["name"],
            "project_id": project3["id"],
            "project_name": project3["name"],
            "step_id": step4["id"],
            "step_name": step4["name"],
            "journey_id": journey3["id"],
            "journey_name": journey3["name"],
            "task_type": "Review",
            "status": "Mark as completed",
            "assigned_to_user_id": user_id,
            "assigned_at": now - timedelta(hours=6),
            "completed_at": None,
        },
        {
            "client_id": client3["id"],
            "client_name": client3["name"],
            "project_id": project4["id"],
            "project_name": project4["name"],
            "step_id": step5["id"],
            "step_name": step5["name"],
            "journey_id": None,
            "journey_name": None,
            "task_type": "Approve",
            "status": "Mark as completed",
            "assigned_to_user_id": user_id,
            "assigned_at": now - timedelta(hours=2),
            "completed_at": None,
        },
    ]
    
    for td in task_data:
        create_task(store, TaskCreate(**td))