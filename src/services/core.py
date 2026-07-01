import uuid
from datetime import datetime
from typing import Any, Optional, Tuple

from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    StepCreateRequest, StepUpdateRequest,
    TaskStatusUpdateRequest
)


# Helper functions
def _get_client_project_count(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p["client_id"] == client_id)


def _get_project_step_count(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for s in store["steps"].values() if s["project_id"] == project_id)


def _get_project_task_count(store: dict[str, Any], project_id: str) -> int:
    step_ids = {s["id"] for s in store["steps"].values() if s["project_id"] == project_id}
    return sum(1 for t in store["tasks"].values() if t["step_id"] in step_ids)


def _get_step_task_count(store: dict[str, Any], step_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t["step_id"] == step_id)


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _get_project_info(store: dict[str, Any], project_id: str) -> dict:
    project = store["projects"].get(project_id)
    if not project:
        return {"name": "", "client_id": "", "client_name": ""}
    return {
        "name": project["name"],
        "client_id": project["client_id"],
        "client_name": _get_client_name(store, project["client_id"])
    }


def _get_step_info(store: dict[str, Any], step_id: str) -> dict:
    step = store["steps"].get(step_id)
    if not step:
        return {"name": "", "project_id": ""}
    return {"name": step["name"], "project_id": step["project_id"]}


# Client Service
def get_clients(store: dict[str, Any], search: Optional[str] = None) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c["name"].lower()]
    
    result_items = []
    for client in items:
        result_items.append({
            **client,
            "project_count": _get_client_project_count(store, client["id"])
        })
    
    return {"items": result_items, "total": len(result_items)}


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return {
        **client,
        "project_count": _get_client_project_count(store, client_id)
    }


def create_client(store: dict[str, Any], data: ClientCreateRequest) -> Optional[dict]:
    # Check for duplicate name (case-insensitive)
    name_lower = data.name.lower()
    for client in store["clients"].values():
        if client["name"].lower() == name_lower:
            return None
    
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "created_at": now,
        "updated_at": now
    }
    store["clients"][record_id] = record
    return {**record, "project_count": 0}


def update_client(
    store: dict[str, Any], 
    client_id: str, 
    data: ClientUpdateRequest
) -> Tuple[Optional[dict], Optional[str]]:
    client = store["clients"].get(client_id)
    if not client:
        return None, "not_found"
    
    # Check for duplicate name if name is being changed
    if data.name is not None:
        name_lower = data.name.lower()
        for c in store["clients"].values():
            if c["id"] != client_id and c["name"].lower() == name_lower:
                return None, "duplicate_name"
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    
    return {**client, "project_count": _get_client_project_count(store, client_id)}, None


def delete_client(store: dict[str, Any], client_id: str) -> Tuple[bool, Optional[str]]:
    if client_id not in store["clients"]:
        return False, "not_found"
    
    # Check for associated projects
    if _get_client_project_count(store, client_id) > 0:
        return False, "has_projects"
    
    del store["clients"][client_id]
    return True, None


# Project Service
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["projects"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p["name"].lower()]
    
    # Filter by client_id
    if client_id:
        items = [p for p in items if p["client_id"] == client_id]
    
    # Filter by status
    if status:
        items = [p for p in items if p["status"] == status]
    
    # Enrich with computed fields
    enriched_items = []
    for project in items:
        enriched_items.append({
            **project,
            "client_name": _get_client_name(store, project["client_id"]),
            "step_count": _get_project_step_count(store, project["id"]),
            "task_count": _get_project_task_count(store, project["id"])
        })
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "client_name":
        enriched_items.sort(key=lambda p: p.get("client_name", "").lower(), reverse=reverse)
    else:
        enriched_items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    # Get steps ordered by order_index
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    steps.sort(key=lambda s: s.get("order_index", 0))
    
    enriched_steps = []
    for step in steps:
        enriched_steps.append({
            **step,
            "task_count": _get_step_task_count(store, step["id"])
        })
    
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "steps": enriched_steps
    }


def create_project(
    store: dict[str, Any], 
    data: ProjectCreateRequest
) -> Tuple[Optional[dict], Optional[str]]:
    # Verify client exists
    if data.client_id not in store["clients"]:
        return None, "client_not_found"
    
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "client_id": data.client_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][record_id] = record
    
    return {
        **record,
        "client_name": _get_client_name(store, data.client_id),
        "step_count": 0,
        "task_count": 0
    }, None


def update_project(
    store: dict[str, Any], 
    project_id: str, 
    data: ProjectUpdateRequest
) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "step_count": _get_project_step_count(store, project_id),
        "task_count": _get_project_task_count(store, project_id)
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Get step IDs for this project
    step_ids = [s["id"] for s in store["steps"].values() if s["project_id"] == project_id]
    
    # Delete associated tasks
    task_ids_to_delete = [t["id"] for t in store["tasks"].values() if t["step_id"] in step_ids]
    for task_id in task_ids_to_delete:
        del store["tasks"][task_id]
    
    # Delete associated steps
    for step_id in step_ids:
        del store["steps"][step_id]
    
    # Delete project
    del store["projects"][project_id]
    return True


# Step Service
def get_project_steps(
    store: dict[str, Any], 
    project_id: str
) -> Tuple[Optional[dict], Optional[str]]:
    if project_id not in store["projects"]:
        return None, "project_not_found"
    
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    steps.sort(key=lambda s: s.get("order_index", 0))
    
    enriched_steps = []
    for step in steps:
        enriched_steps.append({
            **step,
            "task_count": _get_step_task_count(store, step["id"])
        })
    
    return {"items": enriched_steps, "total": len(enriched_steps)}, None


def create_step(
    store: dict[str, Any], 
    project_id: str, 
    data: StepCreateRequest
) -> Tuple[Optional[dict], Optional[str]]:
    if project_id not in store["projects"]:
        return None, "project_not_found"
    
    # Auto-set order_index if not provided
    order_index = data.order_index
    if order_index is None:
        existing_steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
        order_index = max((s.get("order_index", 0) for s in existing_steps), default=-1) + 1
    
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "order_index": order_index,
        "project_id": project_id,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][record_id] = record
    
    return {**record, "task_count": 0}, None


def update_step(
    store: dict[str, Any], 
    step_id: str, 
    data: StepUpdateRequest
) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        step[field] = value
    step["updated_at"] = datetime.utcnow()
    
    return {**step, "task_count": _get_step_task_count(store, step_id)}


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    
    # Delete associated tasks
    task_ids_to_delete = [t["id"] for t in store["tasks"].values() if t["step_id"] == step_id]
    for task_id in task_ids_to_delete:
        del store["tasks"][task_id]
    
    del store["steps"][step_id]
    return True


# Task Service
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
    page_size: int = 10
) -> dict:
    items = list(store["tasks"].values())
    
    # Enrich with denormalized data
    enriched_items = []
    for task in items:
        step_info = _get_step_info(store, task["step_id"])
        project_info = _get_project_info(store, step_info["project_id"])
        
        enriched_items.append({
            **task,
            "step_name": step_info["name"],
            "project_id": step_info["project_id"],
            "project_name": project_info["name"],
            "client_id": project_info["client_id"],
            "client_name": project_info["client_name"]
        })
    
    # Search across multiple fields
    if search:
        search_lower = search.lower()
        enriched_items = [
            t for t in enriched_items
            if search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_type", "").lower()
        ]
    
    # Filter by client_id
    if client_id:
        enriched_items = [t for t in enriched_items if t.get("client_id") == client_id]
    
    # Filter by project_id
    if project_id:
        enriched_items = [t for t in enriched_items if t.get("project_id") == project_id]
    
    # Filter by task_type
    if task_type:
        enriched_items = [t for t in enriched_items if t.get("task_type") == task_type]
    
    # Filter by status
    if status:
        enriched_items = [t for t in enriched_items if t.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by in ["project_name", "client_name", "step_name", "task_type"]:
        enriched_items.sort(key=lambda t: t.get(sort_by, "").lower(), reverse=reverse)
    else:
        enriched_items.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    step_info = _get_step_info(store, task["step_id"])
    project_info = _get_project_info(store, step_info["project_id"])
    
    return {
        **task,
        "step_name": step_info["name"],
        "project_id": step_info["project_id"],
        "project_name": project_info["name"],
        "client_id": project_info["client_id"],
        "client_name": project_info["client_name"]
    }


def update_task_status(
    store: dict[str, Any], 
    task_id: str, 
    data: TaskStatusUpdateRequest
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()
    
    step_info = _get_step_info(store, task["step_id"])
    project_info = _get_project_info(store, step_info["project_id"])
    
    return {
        **task,
        "step_name": step_info["name"],
        "project_id": step_info["project_id"],
        "project_name": project_info["name"],
        "client_id": project_info["client_id"],
        "client_name": project_info["client_name"]
    }


# Filter Options Service
def get_filter_options(store: dict[str, Any]) -> dict:
    clients = [{"id": c["id"], "name": c["name"]} for c in store["clients"].values()]
    projects = [{"id": p["id"], "name": p["name"]} for p in store["projects"].values()]
    task_types = ["Review", "Approve", "Input Required"]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types
    }


# Internal function to create a task (used by seed_data)
def _create_task(
    store: dict[str, Any],
    step_id: str,
    task_type: str,
    status: str = "Pending"
) -> dict:
    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_type": task_type,
        "status": status,
        "assigned_at": now,
        "step_id": step_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][record_id] = record
    return record


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    # Create clients
    now = datetime.utcnow()
    
    client1_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "A leading technology solutions provider",
        "created_at": now,
        "updated_at": now
    }
    
    client2_id = str(uuid.uuid4())
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Industries",
        "description": "Manufacturing and logistics company",
        "created_at": now,
        "updated_at": now
    }
    
    client3_id = str(uuid.uuid4())
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "StartUp Ventures",
        "description": "Innovative startup accelerator",
        "created_at": now,
        "updated_at": now
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of corporate website",
        "status": "Active",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "ERP Implementation",
        "description": "Enterprise resource planning system deployment",
        "status": "Active",
        "client_id": client2_id,
        "created_at": now,
        "updated_at": now
    }
    
    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Mobile App Development",
        "description": "iOS and Android app for customer engagement",
        "status": "On Hold",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    
    project4_id = str(uuid.uuid4())
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Market Research",
        "description": "Comprehensive market analysis for new product launch",
        "status": "Completed",
        "client_id": client3_id,
        "created_at": now,
        "updated_at": now
    }
    
    # Create steps for projects
    step1_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "description": "Collect and document all requirements",
        "status": "Completed",
        "order_index": 0,
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now
    }
    
    step2_id = str(uuid.uuid4())
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Phase",
        "description": "Create wireframes and mockups",
        "status": "In Progress",
        "order_index": 1,
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now
    }
    
    step3_id = str(uuid.uuid4())
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Development",
        "description": "Build the website",
        "status": "Not Started",
        "order_index": 2,
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now
    }
    
    step4_id = str(uuid.uuid4())
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "System Configuration",
        "description": "Configure ERP modules",
        "status": "In Progress",
        "order_index": 0,
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now
    }
    
    step5_id = str(uuid.uuid4())
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Data Migration",
        "description": "Migrate existing data to new system",
        "status": "Not Started",
        "order_index": 1,
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now
    }
    
    # Create tasks
    _create_task(store, step1_id, "Review", "Completed")
    _create_task(store, step1_id, "Approve", "Completed")
    _create_task(store, step2_id, "Review", "Pending")
    _create_task(store, step2_id, "Input Required", "Pending")
    _create_task(store, step3_id, "Approve", "Pending")
    _create_task(store, step4_id, "Review", "Pending")
    _create_task(store, step4_id, "Input Required", "Pending")
    _create_task(store, step5_id, "Approve", "Pending")