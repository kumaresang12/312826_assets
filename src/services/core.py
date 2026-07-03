import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store

# Current user ID - simulates authenticated user
CURRENT_USER_ID = "11111111-1111-1111-1111-111111111111"


def create_user(store: dict[str, Any], data: dict) -> dict:
    record_id = data.get("id") or str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data["name"],
        "email": data["email"],
        "role": data["role"],
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    return store["users"].get(CURRENT_USER_ID)


def create_client(store: dict[str, Any], data: dict) -> dict:
    record_id = data.get("id") or str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "client_name": data["client_name"],
        "industry": data.get("industry"),
        "contact_info": data.get("contact_info"),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def create_project(store: dict[str, Any], data: dict) -> dict:
    record_id = data.get("id") or str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "project_name": data["project_name"],
        "client_id": data["client_id"],
        "description": data.get("description"),
        "status": data.get("status", "Active"),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store["projects"].get(project_id)


def create_step(store: dict[str, Any], data: dict) -> dict:
    record_id = data.get("id") or str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-set sequence_order if not provided
    sequence_order = data.get("sequence_order")
    if sequence_order is None:
        project_steps = [s for s in store["steps"].values() if s["project_id"] == data["project_id"]]
        max_order = max((s["sequence_order"] for s in project_steps), default=0)
        sequence_order = max_order + 1
    
    record = {
        "id": record_id,
        "step_name": data["step_name"],
        "project_id": data["project_id"],
        "sequence_order": sequence_order,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store["steps"].get(step_id)


def create_task(store: dict[str, Any], data: dict) -> dict:
    record_id = data.get("id") or str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_name": data["task_name"],
        "step_id": data["step_id"],
        "assigned_user_id": data["assigned_user_id"],
        "status": data.get("status", "Input Required"),
        "due_date": data.get("due_date"),
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def complete_task(store: dict[str, Any], task_id: str) -> Any:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    if task["status"] == "Completed":
        return "already_completed"
    
    task["status"] = "Completed"
    task["updated_at"] = datetime.utcnow()
    
    # Log activity
    create_activity_log(store, {
        "user_id": task["assigned_user_id"],
        "activity_type": "task_completed",
        "description": f"Completed task: {task['task_name']}",
        "entity_type": "task",
        "entity_id": task_id,
    })
    
    return task


def create_activity_log(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": data["user_id"],
        "activity_type": data["activity_type"],
        "description": data["description"],
        "entity_type": data.get("entity_type"),
        "entity_id": data.get("entity_id"),
        "timestamp": now,
    }
    store["activity_logs"][record_id] = record
    return record


def get_worklist_flat(
    store: dict[str, Any],
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    """Get flat worklist for current user with filtering, sorting, and pagination."""
    current_user_id = CURRENT_USER_ID
    
    # Build worklist items by joining Task -> Step -> Project -> Client
    items = []
    for task in store["tasks"].values():
        if task["assigned_user_id"] != current_user_id:
            continue
        
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        
        project = store["projects"].get(step["project_id"])
        if not project:
            continue
        
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        
        item = {
            "task_id": task["id"],
            "task_name": task["task_name"],
            "task_status": task["status"],
            "step_id": step["id"],
            "step_name": step["step_name"],
            "project_id": project["id"],
            "project_name": project["project_name"],
            "client_id": client["id"],
            "client_name": client["client_name"],
            "due_date": task.get("due_date"),
            "can_complete": task["status"] != "Completed",
        }
        items.append(item)
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i["client_name"].lower()
            or search_lower in i["project_name"].lower()
            or search_lower in i["step_name"].lower()
        ]
    
    # Apply multi-value filters
    if client_ids:
        items = [i for i in items if i["client_id"] in client_ids]
    
    if project_ids:
        items = [i for i in items if i["project_id"] in project_ids]
    
    if task_types:
        items = [i for i in items if i["task_status"] in task_types]
    
    # Sort
    sort_field_map = {
        "client_name": "client_name",
        "project_name": "project_name",
        "step_name": "step_name",
        "task_name": "task_name",
        "status": "task_status",
    }
    sort_field = sort_field_map.get(sort_by, "client_name")
    reverse = order == "desc"
    items.sort(key=lambda i: (i.get(sort_field) or "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_filter_options(store: dict[str, Any]) -> dict:
    """Get available filter options for the current user's worklist."""
    current_user_id = CURRENT_USER_ID
    
    # Find all tasks assigned to current user
    user_tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == current_user_id]
    
    # Collect distinct clients, projects, and task types
    client_ids = set()
    project_ids = set()
    task_types = set()
    
    for task in user_tasks:
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        
        project = store["projects"].get(step["project_id"])
        if not project:
            continue
        
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        
        client_ids.add(client["id"])
        project_ids.add(project["id"])
        if task["status"] != "Completed":
            task_types.add(task["status"])
    
    # Build filter options
    clients = [
        {"id": cid, "name": store["clients"][cid]["client_name"]}
        for cid in client_ids
    ]
    clients.sort(key=lambda c: c["name"].lower())
    
    projects = [
        {"id": pid, "name": store["projects"][pid]["project_name"]}
        for pid in project_ids
    ]
    projects.sort(key=lambda p: p["name"].lower())
    
    valid_task_types = ["Review", "Approval", "Input Required"]
    filtered_task_types = [t for t in valid_task_types if t in task_types]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": filtered_task_types,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create current user
    create_user(store, {
        "id": CURRENT_USER_ID,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Solution Architect",
    })
    
    # Create additional users
    user2 = create_user(store, {
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "Project Manager",
    })
    
    user3 = create_user(store, {
        "name": "Mike Wilson",
        "email": "mike.wilson@company.com",
        "role": "Consultant",
    })
    
    # Create clients
    client1 = create_client(store, {
        "client_name": "Acme Corporation",
        "industry": "Manufacturing",
        "contact_info": "contact@acme.com",
    })
    
    client2 = create_client(store, {
        "client_name": "TechStart Inc",
        "industry": "Technology",
        "contact_info": "info@techstart.io",
    })
    
    client3 = create_client(store, {
        "client_name": "Global Finance Partners",
        "industry": "Financial Services",
        "contact_info": "support@gfp.com",
    })
    
    # Create projects
    project1 = create_project(store, {
        "project_name": "ERP Implementation",
        "client_id": client1["id"],
        "description": "Full ERP system implementation for Acme",
        "status": "Active",
    })
    
    project2 = create_project(store, {
        "project_name": "Cloud Migration",
        "client_id": client2["id"],
        "description": "AWS cloud migration project",
        "status": "Active",
    })
    
    project3 = create_project(store, {
        "project_name": "Risk Assessment Platform",
        "client_id": client3["id"],
        "description": "Building a risk assessment tool",
        "status": "Active",
    })
    
    # Create steps for project 1
    step1_1 = create_step(store, {
        "step_name": "Requirements Gathering",
        "project_id": project1["id"],
        "sequence_order": 1,
    })
    
    step1_2 = create_step(store, {
        "step_name": "System Design",
        "project_id": project1["id"],
        "sequence_order": 2,
    })
    
    step1_3 = create_step(store, {
        "step_name": "Development Phase",
        "project_id": project1["id"],
        "sequence_order": 3,
    })
    
    # Create steps for project 2
    step2_1 = create_step(store, {
        "step_name": "Infrastructure Assessment",
        "project_id": project2["id"],
        "sequence_order": 1,
    })
    
    step2_2 = create_step(store, {
        "step_name": "Migration Planning",
        "project_id": project2["id"],
        "sequence_order": 2,
    })
    
    # Create steps for project 3
    step3_1 = create_step(store, {
        "step_name": "Risk Model Design",
        "project_id": project3["id"],
        "sequence_order": 1,
    })
    
    today = date.today()
    
    # Create tasks assigned to current user
    create_task(store, {
        "task_name": "Review business requirements document",
        "step_id": step1_1["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Review",
        "due_date": today + timedelta(days=3),
    })
    
    create_task(store, {
        "task_name": "Approve system architecture design",
        "step_id": step1_2["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Approval",
        "due_date": today + timedelta(days=7),
    })
    
    create_task(store, {
        "task_name": "Provide technical specifications",
        "step_id": step1_3["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Input Required",
        "due_date": today + timedelta(days=14),
    })
    
    create_task(store, {
        "task_name": "Review cloud infrastructure proposal",
        "step_id": step2_1["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Review",
        "due_date": today + timedelta(days=5),
    })
    
    create_task(store, {
        "task_name": "Approve migration timeline",
        "step_id": step2_2["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Approval",
        "due_date": today + timedelta(days=10),
    })
    
    create_task(store, {
        "task_name": "Review risk model specifications",
        "step_id": step3_1["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Review",
        "due_date": today + timedelta(days=8),
    })
    
    create_task(store, {
        "task_name": "Provide compliance requirements",
        "step_id": step3_1["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Input Required",
        "due_date": today + timedelta(days=12),
    })
    
    # Create some completed tasks
    completed_task = create_task(store, {
        "task_name": "Initial project kickoff meeting",
        "step_id": step1_1["id"],
        "assigned_user_id": CURRENT_USER_ID,
        "status": "Completed",
        "due_date": today - timedelta(days=5),
    })
    
    # Create tasks for other users
    create_task(store, {
        "task_name": "Prepare project timeline",
        "step_id": step1_1["id"],
        "assigned_user_id": user2["id"],
        "status": "Input Required",
        "due_date": today + timedelta(days=2),
    })
    
    create_task(store, {
        "task_name": "Conduct stakeholder interviews",
        "step_id": step2_1["id"],
        "assigned_user_id": user3["id"],
        "status": "Review",
        "due_date": today + timedelta(days=4),
    })