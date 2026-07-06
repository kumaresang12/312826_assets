import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    TaskStatusUpdate, FavoriteCreate
)

# Default user ID for the "current user" simulation
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _now() -> datetime:
    return datetime.utcnow()


def _now_iso() -> str:
    return _now().isoformat() + "Z"


# ============== USER SERVICES ==============

def create_user(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(DEFAULT_USER_ID)
    if not user:
        return {
            "id": DEFAULT_USER_ID,
            "user_name": "Demo User",
            "email": "demo@example.com",
            "role": "Analyst",
            "avatar_url": None,
        }
    return user


# ============== CLIENT SERVICES ==============

def create_client(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    task_count = 0
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            for step in store["steps"].values():
                if step.get("project_id") == project["id"]:
                    task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    
    return {
        **client,
        "project_count": project_count,
        "task_count": task_count,
    }


def get_clients(store: dict[str, Any], search: str = None) -> List[dict]:
    clients = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("client_name", "").lower()]
    
    result = []
    for client in clients:
        project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
        task_count = 0
        for project in store["projects"].values():
            if project.get("client_id") == client["id"]:
                for step in store["steps"].values():
                    if step.get("project_id") == project["id"]:
                        task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
        
        result.append({
            **client,
            "project_count": project_count,
            "task_count": task_count,
        })
    
    return result


# ============== PROJECT SERVICES ==============

def create_project(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id", ""), {})
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    
    step_responses = []
    total_task_count = 0
    for step in steps:
        task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
        total_task_count += task_count
        step_responses.append({
            **step,
            "task_count": task_count,
        })
    
    return {
        **project,
        "client_name": client.get("client_name", ""),
        "step_count": len(steps),
        "task_count": total_task_count,
        "steps": step_responses,
    }


def get_projects(store: dict[str, Any], client_id: str = None, search: str = None) -> List[dict]:
    projects = list(store["projects"].values())
    
    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("project_name", "").lower()]
    
    result = []
    for project in projects:
        client = store["clients"].get(project.get("client_id", ""), {})
        steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
        task_count = 0
        for step in steps:
            task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
        
        result.append({
            **project,
            "client_name": client.get("client_name", ""),
            "step_count": len(steps),
            "task_count": task_count,
        })
    
    return result


# ============== STEP SERVICES ==============

def create_step(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


def get_steps(store: dict[str, Any], project_id: str = None, search: str = None) -> List[dict]:
    steps = list(store["steps"].values())
    
    if project_id:
        steps = [s for s in steps if s.get("project_id") == project_id]
    
    if search:
        search_lower = search.lower()
        steps = [s for s in steps if 
                 search_lower in s.get("step_name", "").lower() or 
                 search_lower in s.get("phase_name", "").lower()]
    
    result = []
    for step in steps:
        task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
        result.append({
            **step,
            "task_count": task_count,
        })
    
    return result


# ============== TASK SERVICES ==============

def create_task(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return record


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id", ""), {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    
    return {
        **task,
        "step_name": step.get("step_name", ""),
        "phase_name": step.get("phase_name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("project_name", ""),
        "client_id": client.get("id", ""),
        "client_name": client.get("client_name", ""),
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = data.status
    task["updated_at"] = _now()
    
    return _enrich_task(store, task)


def get_recent_tasks(store: dict[str, Any], limit: int = 5) -> List[dict]:
    tasks = list(store["tasks"].values())
    tasks.sort(key=lambda t: t.get("updated_at", datetime.min), reverse=True)
    
    result = []
    for task in tasks[:limit]:
        result.append(_enrich_task(store, task))
    
    return result


# ============== WORKLIST SERVICES ==============

def get_worklist(
    store: dict[str, Any],
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    statuses: List[str] = None,
    view: str = "hierarchical",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    
    enriched_tasks = []
    for task in tasks:
        enriched = _enrich_task(store, task)
        enriched_tasks.append(enriched)
    
    # Apply filters
    if search:
        search_lower = search.lower()
        enriched_tasks = [t for t in enriched_tasks if 
                         search_lower in t.get("client_name", "").lower() or
                         search_lower in t.get("project_name", "").lower() or
                         search_lower in t.get("step_name", "").lower() or
                         search_lower in t.get("phase_name", "").lower() or
                         search_lower in t.get("task_name", "").lower()]
    
    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") in client_ids]
    
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") in project_ids]
    
    if statuses:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") in statuses]
    
    # Build summary
    unique_clients = set(t.get("client_id") for t in enriched_tasks if t.get("client_id"))
    tasks_by_status = {}
    for task in enriched_tasks:
        status = task.get("status", "")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    summary = {
        "total_tasks": len(enriched_tasks),
        "total_clients": len(unique_clients),
        "tasks_by_status": tasks_by_status,
    }
    
    # Build flat items
    flat_items = []
    for task in enriched_tasks:
        step_display = f"{task.get('phase_name', '')} / {task.get('step_name', '')}"
        flat_items.append({
            "task_id": task["id"],
            "task_name": task.get("task_name", ""),
            "status": task.get("status", ""),
            "step_name": task.get("step_name", ""),
            "phase_name": task.get("phase_name", ""),
            "step_display": step_display,
            "project_id": task.get("project_id", ""),
            "project_name": task.get("project_name", ""),
            "client_id": task.get("client_id", ""),
            "client_name": task.get("client_name", ""),
            "created_at": task.get("created_at"),
            "updated_at": task.get("updated_at"),
        })
    
    if view == "flat":
        # Paginate flat items
        total = len(flat_items)
        start = (page - 1) * page_size
        paginated_flat = flat_items[start:start + page_size]
        
        return {
            "items": [],
            "flat_items": paginated_flat,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total,
                "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
            },
            "summary": summary,
        }
    
    # Build hierarchical view
    clients_dict = {}
    for task in enriched_tasks:
        client_id = task.get("client_id", "")
        project_id = task.get("project_id", "")
        
        if client_id not in clients_dict:
            clients_dict[client_id] = {
                "client_id": client_id,
                "client_name": task.get("client_name", ""),
                "projects": {},
            }
        
        if project_id not in clients_dict[client_id]["projects"]:
            clients_dict[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task.get("project_name", ""),
                "tasks": [],
            }
        
        step_display = f"{task.get('phase_name', '')} / {task.get('step_name', '')}"
        clients_dict[client_id]["projects"][project_id]["tasks"].append({
            "task_id": task["id"],
            "task_name": task.get("task_name", ""),
            "status": task.get("status", ""),
            "step_name": task.get("step_name", ""),
            "phase_name": task.get("phase_name", ""),
            "step_display": step_display,
            "project_id": project_id,
            "project_name": task.get("project_name", ""),
            "client_id": client_id,
            "client_name": task.get("client_name", ""),
            "created_at": task.get("created_at"),
            "updated_at": task.get("updated_at"),
        })
    
    # Convert to list format
    hierarchical_items = []
    for client_id, client_data in clients_dict.items():
        projects_list = []
        total_client_tasks = 0
        unique_steps = set()
        
        for project_id, project_data in client_data["projects"].items():
            project_tasks = project_data["tasks"]
            total_client_tasks += len(project_tasks)
            for t in project_tasks:
                unique_steps.add(t.get("step_name", ""))
            
            projects_list.append({
                "project_id": project_id,
                "project_name": project_data["project_name"],
                "step_count": len(set(t.get("step_name") for t in project_tasks)),
                "task_count": len(project_tasks),
                "tasks": project_tasks,
            })
        
        hierarchical_items.append({
            "client_id": client_id,
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": total_client_tasks,
            "projects": projects_list,
        })
    
    # Paginate by client for hierarchical view
    total_clients = len(hierarchical_items)
    start = (page - 1) * page_size
    paginated_items = hierarchical_items[start:start + page_size]
    
    return {
        "items": paginated_items,
        "flat_items": [],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        },
        "summary": summary,
    }


def get_worklist_summary(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    unique_clients = set()
    tasks_by_status = {}
    
    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched.get("client_id"):
            unique_clients.add(enriched["client_id"])
        
        status = task.get("status", "")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    return {
        "total_tasks": len(tasks),
        "total_clients": len(unique_clients),
        "tasks_by_status": tasks_by_status,
    }


# ============== FILTER SERVICES ==============

def get_filter_options(store: dict[str, Any]) -> dict:
    clients = []
    for client in store["clients"].values():
        clients.append({
            "id": client["id"],
            "name": client.get("client_name", ""),
        })
    
    projects = []
    for project in store["projects"].values():
        projects.append({
            "id": project["id"],
            "name": project.get("project_name", ""),
            "client_id": project.get("client_id", ""),
        })
    
    statuses = ["Review", "Approval", "Completed", "Input Required"]
    
    return {
        "clients": clients,
        "projects": projects,
        "statuses": statuses,
    }


# ============== DASHBOARD SERVICES ==============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    total_tasks = len(tasks)
    tasks_pending_review = sum(1 for t in tasks if t.get("status") == "Review")
    tasks_pending_approval = sum(1 for t in tasks if t.get("status") == "Approval")
    tasks_input_required = sum(1 for t in tasks if t.get("status") == "Input Required")
    tasks_completed = sum(1 for t in tasks if t.get("status") == "Completed")
    
    total_clients = len(store["clients"])
    total_projects = len(store["projects"])
    
    # Tasks by client
    client_task_counts = {}
    for task in tasks:
        enriched = _enrich_task(store, task)
        client_name = enriched.get("client_name", "Unknown")
        client_task_counts[client_name] = client_task_counts.get(client_name, 0) + 1
    
    tasks_by_client = [
        {"client_name": name, "task_count": count}
        for name, count in client_task_counts.items()
    ]
    
    # Recent completions (last 7 days)
    seven_days_ago = _now() - timedelta(days=7)
    recent_completions = sum(
        1 for t in tasks
        if t.get("status") == "Completed" and 
        t.get("updated_at") and t["updated_at"] > seven_days_ago
    )
    
    return {
        "total_tasks": total_tasks,
        "tasks_pending_review": tasks_pending_review,
        "tasks_pending_approval": tasks_pending_approval,
        "tasks_input_required": tasks_input_required,
        "tasks_completed": tasks_completed,
        "total_clients": total_clients,
        "total_projects": total_projects,
        "tasks_by_client": tasks_by_client,
        "recent_completions": recent_completions,
    }


# ============== MARKETPLACE SERVICES ==============

def create_marketplace_item(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in (i.get("description") or "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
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
        },
    }


# ============== FAVORITE SERVICES ==============

def create_favorite(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def _get_entity_name(store: dict[str, Any], entity_type: str, entity_id: str) -> Optional[str]:
    if entity_type == "project":
        entity = store["projects"].get(entity_id)
        return entity.get("project_name") if entity else None
    elif entity_type == "client":
        entity = store["clients"].get(entity_id)
        return entity.get("client_name") if entity else None
    elif entity_type == "task":
        entity = store["tasks"].get(entity_id)
        return entity.get("task_name") if entity else None
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
        return entity.get("name") if entity else None
    return None


def _entity_exists(store: dict[str, Any], entity_type: str, entity_id: str) -> bool:
    if entity_type == "project":
        return entity_id in store["projects"]
    elif entity_type == "client":
        return entity_id in store["clients"]
    elif entity_type == "task":
        return entity_id in store["tasks"]
    elif entity_type == "marketplace_item":
        return entity_id in store["marketplace_items"]
    return False


def get_favorites(store: dict[str, Any], entity_type: str = None) -> List[dict]:
    favorites = list(store["favorites"].values())
    
    if entity_type:
        favorites = [f for f in favorites if f.get("entity_type") == entity_type]
    
    result = []
    for fav in favorites:
        entity_name = _get_entity_name(store, fav.get("entity_type", ""), fav.get("entity_id", ""))
        result.append({
            **fav,
            "entity_name": entity_name or "",
        })
    
    return result


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Any:
    entity_type = data.entity_type
    entity_id = data.entity_id
    
    # Check if entity exists
    if not _entity_exists(store, entity_type, entity_id):
        return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if fav.get("entity_type") == entity_type and fav.get("entity_id") == entity_id:
            return "duplicate"
    
    favorite = create_favorite(store, {
        "user_id": DEFAULT_USER_ID,
        "entity_type": entity_type,
        "entity_id": entity_id,
    })
    
    entity_name = _get_entity_name(store, entity_type, entity_id)
    return {
        **favorite,
        "entity_name": entity_name or "",
    }


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============== SEED DATA ==============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    # Create default user
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "user_name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Senior Analyst",
        "avatar_url": None,
        "created_at": _now(),
        "updated_at": _now(),
    }
    
    # Create clients
    client1 = create_client(store, {"client_name": "Acme Corporation"})
    client2 = create_client(store, {"client_name": "Global Industries Ltd"})
    client3 = create_client(store, {"client_name": "TechStart Solutions"})
    
    # Create projects
    project1 = create_project(store, {
        "project_name": "Annual Audit 2024",
        "client_id": client1["id"],
    })
    project2 = create_project(store, {
        "project_name": "Tax Compliance Review",
        "client_id": client1["id"],
    })
    project3 = create_project(store, {
        "project_name": "Financial Due Diligence",
        "client_id": client2["id"],
    })
    project4 = create_project(store, {
        "project_name": "IPO Readiness Assessment",
        "client_id": client3["id"],
    })
    
    # Create steps
    step1 = create_step(store, {
        "step_name": "Documentation Review",
        "phase_name": "Planning",
        "project_id": project1["id"],
    })
    step2 = create_step(store, {
        "step_name": "Control Testing",
        "phase_name": "Execution",
        "project_id": project1["id"],
    })
    step3 = create_step(store, {
        "step_name": "Tax Document Collection",
        "phase_name": "Preparation",
        "project_id": project2["id"],
    })
    step4 = create_step(store, {
        "step_name": "Financial Analysis",
        "phase_name": "Analysis",
        "project_id": project3["id"],
    })
    step5 = create_step(store, {
        "step_name": "Governance Review",
        "phase_name": "Assessment",
        "project_id": project4["id"],
    })
    
    # Create tasks
    create_task(store, {
        "task_name": "Review bank reconciliations",
        "status": "Review",
        "step_id": step1["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Verify accounts receivable aging",
        "status": "Approval",
        "step_id": step1["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Test inventory controls",
        "status": "Input Required",
        "step_id": step2["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Evaluate revenue recognition",
        "status": "Review",
        "step_id": step2["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Collect W-2 forms",
        "status": "Completed",
        "step_id": step3["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Review 1099 documentation",
        "status": "Review",
        "step_id": step3["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Analyze cash flow statements",
        "status": "Approval",
        "step_id": step4["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Review working capital trends",
        "status": "Input Required",
        "step_id": step4["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Assess board composition",
        "status": "Review",
        "step_id": step5["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    create_task(store, {
        "task_name": "Review compliance policies",
        "status": "Completed",
        "step_id": step5["id"],
        "assigned_user_id": DEFAULT_USER_ID,
    })
    
    # Create marketplace items
    create_marketplace_item(store, {
        "name": "Financial Statement Template",
        "description": "Comprehensive template for preparing financial statements with built-in validation rules.",
        "category": "Templates",
        "tags": ["finance", "reporting", "compliance"],
        "rating": 4.5,
        "download_count": 1250,
        "thumbnail_url": None,
    })
    create_marketplace_item(store, {
        "name": "Audit Workpaper Accelerator",
        "description": "Pre-built workpapers for common audit procedures to speed up engagement completion.",
        "category": "Accelerators",
        "tags": ["audit", "workpapers", "efficiency"],
        "rating": 4.8,
        "download_count": 890,
        "thumbnail_url": None,
    })
    create_marketplace_item(store, {
        "name": "Risk Assessment Matrix",
        "description": "Interactive component for documenting and scoring engagement risks.",
        "category": "Components",
        "tags": ["risk", "assessment", "planning"],
        "rating": 4.2,
        "download_count": 567,
        "thumbnail_url": None,
    })
    create_marketplace_item(store, {
        "name": "SAP Data Connector",
        "description": "Integration module for extracting financial data directly from SAP systems.",
        "category": "Integrations",
        "tags": ["SAP", "data", "integration"],
        "rating": 4.6,
        "download_count": 423,
        "thumbnail_url": None,
    })
    create_marketplace_item(store, {
        "name": "Tax Calculation Engine",
        "description": "Automated tax calculation component supporting multiple jurisdictions.",
        "category": "Components",
        "tags": ["tax", "calculation", "automation"],
        "rating": 4.4,
        "download_count": 678,
        "thumbnail_url": None,
    })