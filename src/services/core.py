import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store

# Demo user ID for simulation
DEMO_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def _can_complete(status: str) -> bool:
    return status in ("review", "input_required", "approval")


def _get_step_with_project_client(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    project = store["projects"].get(step.get("project_id"))
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    return {
        "step": step,
        "project": project,
        "client": client,
    }


def get_worklist(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    statuses: Optional[list[str]] = None,
    page: int = 1,
    page_size: int = 10,
    view: str = "hierarchical",
) -> dict:
    user_id = DEMO_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    enriched_tasks = []
    for task in tasks:
        hierarchy = _get_step_with_project_client(store, task.get("step_id"))
        if not hierarchy:
            continue
        step = hierarchy["step"]
        project = hierarchy["project"]
        client = hierarchy["client"]
        if not client:
            continue
        
        enriched_tasks.append({
            "task": task,
            "step": step,
            "project": project,
            "client": client,
        })
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            et for et in enriched_tasks
            if search_lower in et["client"].get("name", "").lower()
            or search_lower in et["project"].get("name", "").lower()
            or search_lower in et["step"].get("name", "").lower()
        ]
    
    # Apply client filter
    if client_ids:
        enriched_tasks = [et for et in enriched_tasks if et["client"].get("id") in client_ids]
    
    # Apply project filter
    if project_ids:
        enriched_tasks = [et for et in enriched_tasks if et["project"].get("id") in project_ids]
    
    # Apply status filter
    if statuses:
        enriched_tasks = [et for et in enriched_tasks if et["task"].get("status") in statuses]
    
    total_tasks = len(enriched_tasks)
    unique_clients = set(et["client"]["id"] for et in enriched_tasks)
    total_clients = len(unique_clients)
    
    # Calculate tasks by status
    tasks_by_status = {}
    for et in enriched_tasks:
        status = et["task"].get("status")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    summary = {
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "tasks_by_status": tasks_by_status,
    }
    
    if view == "flat":
        # Flat view - paginate by tasks
        start = (page - 1) * page_size
        paginated_tasks = enriched_tasks[start:start + page_size]
        
        flat_items = []
        for et in paginated_tasks:
            flat_items.append({
                "task_id": et["task"]["id"],
                "task_name": et["task"]["name"],
                "step_id": et["step"]["id"],
                "step_name": et["step"]["name"],
                "project_id": et["project"]["id"],
                "project_name": et["project"]["name"],
                "client_id": et["client"]["id"],
                "client_name": et["client"]["name"],
                "status": et["task"]["status"],
                "can_complete": _can_complete(et["task"]["status"]),
                "due_date": et["task"].get("due_date"),
            })
        
        total_pages = (total_tasks + page_size - 1) // page_size if total_tasks > 0 else 0
        
        return {
            "items": [],
            "flat_items": flat_items,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total_tasks,
                "total_pages": total_pages,
            },
            "summary": summary,
        }
    
    # Hierarchical view - group by client, then project
    client_groups = {}
    for et in enriched_tasks:
        client_id = et["client"]["id"]
        project_id = et["project"]["id"]
        
        if client_id not in client_groups:
            client_groups[client_id] = {
                "client_id": client_id,
                "client_name": et["client"]["name"],
                "projects": {},
            }
        
        if project_id not in client_groups[client_id]["projects"]:
            client_groups[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": et["project"]["name"],
                "steps": set(),
                "tasks": [],
            }
        
        client_groups[client_id]["projects"][project_id]["steps"].add(et["step"]["id"])
        client_groups[client_id]["projects"][project_id]["tasks"].append({
            "task_id": et["task"]["id"],
            "task_name": et["task"]["name"],
            "step_id": et["step"]["id"],
            "step_name": et["step"]["name"],
            "status": et["task"]["status"],
            "can_complete": _can_complete(et["task"]["status"]),
            "due_date": et["task"].get("due_date"),
        })
    
    # Convert to list format
    items = []
    for client_id, client_data in client_groups.items():
        projects = []
        total_client_tasks = 0
        for project_id, project_data in client_data["projects"].items():
            project_tasks = project_data["tasks"]
            total_client_tasks += len(project_tasks)
            projects.append({
                "project_id": project_id,
                "project_name": project_data["project_name"],
                "step_count": len(project_data["steps"]),
                "task_count": len(project_tasks),
                "tasks": project_tasks,
            })
        
        items.append({
            "client_id": client_id,
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": total_client_tasks,
            "projects": projects,
        })
    
    # Paginate by clients
    total_client_count = len(items)
    start = (page - 1) * page_size
    paginated_items = items[start:start + page_size]
    total_pages = (total_client_count + page_size - 1) // page_size if total_client_count > 0 else 0
    
    return {
        "items": paginated_items,
        "flat_items": None,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_client_count,
            "total_pages": total_pages,
        },
        "summary": summary,
    }


def get_worklist_summary(store: dict[str, Any]) -> dict:
    user_id = DEMO_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    unique_clients = set()
    tasks_by_status = {}
    
    for task in tasks:
        hierarchy = _get_step_with_project_client(store, task.get("step_id"))
        if hierarchy and hierarchy.get("client"):
            unique_clients.add(hierarchy["client"]["id"])
        
        status = task.get("status")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    return {
        "total_tasks": len(tasks),
        "total_clients": len(unique_clients),
        "tasks_by_status": tasks_by_status,
    }


def get_clients(store: dict[str, Any], search: Optional[str] = None) -> list[dict]:
    user_id = DEMO_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    client_stats = {}
    for task in tasks:
        hierarchy = _get_step_with_project_client(store, task.get("step_id"))
        if not hierarchy or not hierarchy.get("client"):
            continue
        
        client = hierarchy["client"]
        project = hierarchy["project"]
        client_id = client["id"]
        
        if client_id not in client_stats:
            client_stats[client_id] = {
                "client": client,
                "projects": set(),
                "task_count": 0,
            }
        
        client_stats[client_id]["projects"].add(project["id"])
        client_stats[client_id]["task_count"] += 1
    
    clients = []
    for client_id, stats in client_stats.items():
        client = stats["client"]
        
        if search:
            if search.lower() not in client.get("name", "").lower():
                continue
        
        clients.append({
            "id": client["id"],
            "name": client["name"],
            "project_count": len(stats["projects"]),
            "task_count": stats["task_count"],
            "created_at": client.get("created_at"),
            "updated_at": client.get("updated_at"),
        })
    
    return clients


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    user_id = DEMO_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    project_ids = set()
    task_count = 0
    
    for task in tasks:
        hierarchy = _get_step_with_project_client(store, task.get("step_id"))
        if hierarchy and hierarchy.get("client") and hierarchy["client"]["id"] == client_id:
            project_ids.add(hierarchy["project"]["id"])
            task_count += 1
    
    return {
        "id": client["id"],
        "name": client["name"],
        "project_count": len(project_ids),
        "task_count": task_count,
        "created_at": client.get("created_at"),
        "updated_at": client.get("updated_at"),
    }


def get_projects(
    store: dict[str, Any],
    client_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[dict]:
    user_id = DEMO_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    project_stats = {}
    for task in tasks:
        hierarchy = _get_step_with_project_client(store, task.get("step_id"))
        if not hierarchy or not hierarchy.get("project"):
            continue
        
        project = hierarchy["project"]
        step = hierarchy["step"]
        client = hierarchy["client"]
        project_id = project["id"]
        
        if client_id and project.get("client_id") != client_id:
            continue
        
        if project_id not in project_stats:
            project_stats[project_id] = {
                "project": project,
                "client": client,
                "steps": set(),
                "task_count": 0,
            }
        
        project_stats[project_id]["steps"].add(step["id"])
        project_stats[project_id]["task_count"] += 1
    
    projects = []
    for project_id, stats in project_stats.items():
        project = stats["project"]
        client = stats["client"]
        
        if search:
            if search.lower() not in project.get("name", "").lower():
                continue
        
        projects.append({
            "id": project["id"],
            "name": project["name"],
            "client_id": project.get("client_id"),
            "client_name": client.get("name") if client else None,
            "step_count": len(stats["steps"]),
            "task_count": stats["task_count"],
            "created_at": project.get("created_at"),
            "updated_at": project.get("updated_at"),
        })
    
    return projects


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    
    user_id = DEMO_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    step_ids = set()
    task_count = 0
    
    for task in tasks:
        step = store["steps"].get(task.get("step_id"))
        if step and step.get("project_id") == project_id:
            step_ids.add(step["id"])
            task_count += 1
    
    return {
        "id": project["id"],
        "name": project["name"],
        "client_id": project.get("client_id"),
        "client_name": client.get("name") if client else None,
        "step_count": len(step_ids),
        "task_count": task_count,
        "created_at": project.get("created_at"),
        "updated_at": project.get("updated_at"),
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    step = store["steps"].get(task.get("step_id"))
    project = store["projects"].get(step.get("project_id")) if step else None
    client = store["clients"].get(project.get("client_id")) if project else None
    user = store["users"].get(task.get("assigned_user_id"))
    
    return {
        "id": task["id"],
        "name": task["name"],
        "step_id": task.get("step_id"),
        "step_name": step.get("name") if step else None,
        "project_id": project.get("id") if project else None,
        "project_name": project.get("name") if project else None,
        "client_id": client.get("id") if client else None,
        "client_name": client.get("name") if client else None,
        "assigned_user_id": task.get("assigned_user_id"),
        "assigned_user_name": user.get("name") if user else None,
        "status": task.get("status"),
        "can_complete": _can_complete(task.get("status")),
        "due_date": task.get("due_date"),
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at"),
    }


def mark_task_completed(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = "completed"
    task["updated_at"] = datetime.utcnow()
    
    return get_task(store, task_id)


def update_task_status(store: dict[str, Any], task_id: str, new_status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = new_status
    task["updated_at"] = datetime.utcnow()
    
    return get_task(store, task_id)


def get_filter_options(store: dict[str, Any]) -> dict:
    user_id = DEMO_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    client_counts = {}
    project_counts = {}
    status_counts = {}
    
    for task in tasks:
        hierarchy = _get_step_with_project_client(store, task.get("step_id"))
        if hierarchy:
            client = hierarchy.get("client")
            project = hierarchy.get("project")
            
            if client:
                client_id = client["id"]
                if client_id not in client_counts:
                    client_counts[client_id] = {"name": client["name"], "count": 0}
                client_counts[client_id]["count"] += 1
            
            if project:
                project_id = project["id"]
                if project_id not in project_counts:
                    project_counts[project_id] = {"name": project["name"], "count": 0}
                project_counts[project_id]["count"] += 1
        
        status = task.get("status")
        if status not in status_counts:
            status_counts[status] = 0
        status_counts[status] += 1
    
    clients = [
        {"value": cid, "label": data["name"], "count": data["count"]}
        for cid, data in client_counts.items()
    ]
    
    projects = [
        {"value": pid, "label": data["name"], "count": data["count"]}
        for pid, data in project_counts.items()
    ]
    
    status_labels = {
        "review": "Review",
        "completed": "Completed",
        "input_required": "Input Required",
        "approval": "Approval",
    }
    
    statuses = [
        {"value": status, "label": status_labels.get(status, status), "count": count}
        for status, count in status_counts.items()
    ]
    
    return {
        "clients": clients,
        "projects": projects,
        "statuses": statuses,
    }


def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(DEMO_USER_ID)
    if user:
        return user
    
    return {
        "id": DEMO_USER_ID,
        "name": "Matthew Hogger",
        "email": "matthew.hogger@example.com",
        "role": "Solution Architect",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create demo user
    store["users"][DEMO_USER_ID] = {
        "id": DEMO_USER_ID,
        "name": "Matthew Hogger",
        "email": "matthew.hogger@example.com",
        "role": "Solution Architect",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Industries",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Cloud Migration",
        "client_id": client2_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Data Analytics Platform",
        "client_id": client3_id,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    step6_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "project_id": project1_id,
        "phase_description": "Initial phase",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Review",
        "project_id": project1_id,
        "phase_description": "Design phase",
        "display_order": 2,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "API Development",
        "project_id": project2_id,
        "phase_description": "Development phase",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Infrastructure Setup",
        "project_id": project3_id,
        "phase_description": "Setup phase",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Data Pipeline Design",
        "project_id": project4_id,
        "phase_description": "Architecture phase",
        "display_order": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step6_id] = {
        "id": step6_id,
        "name": "Dashboard Development",
        "project_id": project4_id,
        "phase_description": "Development phase",
        "display_order": 2,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create tasks
    tasks_data = [
        {
            "name": "Review stakeholder feedback",
            "step_id": step1_id,
            "status": "review",
            "due_date": today + timedelta(days=3),
        },
        {
            "name": "Document functional requirements",
            "step_id": step1_id,
            "status": "input_required",
            "due_date": today + timedelta(days=5),
        },
        {
            "name": "Approve homepage mockups",
            "step_id": step2_id,
            "status": "approval",
            "due_date": today + timedelta(days=7),
        },
        {
            "name": "Review color palette choices",
            "step_id": step2_id,
            "status": "review",
            "due_date": today + timedelta(days=4),
        },
        {
            "name": "Implement user authentication",
            "step_id": step3_id,
            "status": "input_required",
            "due_date": today + timedelta(days=10),
        },
        {
            "name": "Review API documentation",
            "step_id": step3_id,
            "status": "completed",
            "due_date": today - timedelta(days=2),
        },
        {
            "name": "Configure AWS VPC",
            "step_id": step4_id,
            "status": "review",
            "due_date": today + timedelta(days=6),
        },
        {
            "name": "Set up Kubernetes cluster",
            "step_id": step4_id,
            "status": "approval",
            "due_date": today + timedelta(days=8),
        },
        {
            "name": "Design ETL workflows",
            "step_id": step5_id,
            "status": "input_required",
            "due_date": today + timedelta(days=12),
        },
        {
            "name": "Review data schema",
            "step_id": step5_id,
            "status": "review",
            "due_date": today + timedelta(days=9),
        },
        {
            "name": "Build KPI dashboard",
            "step_id": step6_id,
            "status": "review",
            "due_date": today + timedelta(days=14),
        },
        {
            "name": "Implement data filters",
            "step_id": step6_id,
            "status": "input_required",
            "due_date": today + timedelta(days=11),
        },
    ]
    
    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "name": task_data["name"],
            "step_id": task_data["step_id"],
            "assigned_user_id": DEMO_USER_ID,
            "status": task_data["status"],
            "due_date": task_data["due_date"],
            "created_at": now,
            "updated_at": now,
        }