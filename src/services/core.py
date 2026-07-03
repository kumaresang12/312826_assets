import uuid
from datetime import datetime
from typing import Any, Optional
from src.schemas import ProjectCreate, ProjectUpdate, FavoriteCreate


def _now() -> datetime:
    return datetime.utcnow()


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Client functions
def get_clients(store: dict[str, Any], search: Optional[str] = None) -> dict:
    clients = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]
    
    # Compute counts
    for client in clients:
        client["project_count"] = len([
            p for p in store["projects"].values()
            if p.get("client_id") == client["id"]
        ])
        client["task_count"] = _count_tasks_for_client(store, client["id"])
    
    return {"items": clients}


def _count_tasks_for_client(store: dict[str, Any], client_id: str) -> int:
    project_ids = [
        p["id"] for p in store["projects"].values()
        if p.get("client_id") == client_id
    ]
    step_ids = [
        s["id"] for s in store["steps"].values()
        if s.get("project_id") in project_ids
    ]
    return len([
        t for t in store["tasks"].values()
        if t.get("step_id") in step_ids
    ])


# Project functions
def get_projects(
    store: dict[str, Any],
    client_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    projects = list(store["projects"].values())
    
    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]
    
    # Enrich with client name and counts
    for project in projects:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("name", "") if client else ""
        project["step_count"] = len([
            s for s in store["steps"].values()
            if s.get("project_id") == project["id"]
        ])
        project["task_count"] = _count_tasks_for_project(store, project["id"])
    
    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def _count_tasks_for_project(store: dict[str, Any], project_id: str) -> int:
    step_ids = [
        s["id"] for s in store["steps"].values()
        if s.get("project_id") == project_id
    ]
    return len([
        t for t in store["tasks"].values()
        if t.get("step_id") in step_ids
    ])


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name", "") if client else ""
    
    # Get steps with tasks
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
        step["tasks"] = tasks
        step["task_count"] = len(tasks)
    
    project["steps"] = steps
    project["step_count"] = len(steps)
    project["task_count"] = sum(s["task_count"] for s in steps)
    
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    project_id = str(uuid.uuid4())
    now = _now()
    
    client = store["clients"].get(data.client_id)
    client_name = client.get("name", "") if client else ""
    
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client_name,
        "status": "Active",
        "step_count": 0,
        "task_count": 0,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project_id] = project
    return project


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        project[field] = value
    project["updated_at"] = _now()
    
    # Recompute counts
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name", "") if client else ""
    project["step_count"] = len([
        s for s in store["steps"].values()
        if s.get("project_id") == project_id
    ])
    project["task_count"] = _count_tasks_for_project(store, project_id)
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps and tasks
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in step_ids:
        task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in task_ids:
            del store["tasks"][task_id]
        del store["steps"][step_id]
    
    del store["projects"][project_id]
    return True


# Task functions
def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    return _enrich_task(store, task)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id"))
    project = store["projects"].get(step.get("project_id")) if step else None
    client = store["clients"].get(project.get("client_id")) if project else None
    user = store["users"].get(task.get("assigned_user_id"))
    
    return {
        **task,
        "step_name": step.get("name", "") if step else "",
        "phase_name": step.get("phase_name") if step else None,
        "project_id": project.get("id", "") if project else "",
        "project_name": project.get("name", "") if project else "",
        "client_id": client.get("id", "") if client else "",
        "client_name": client.get("name", "") if client else "",
        "assigned_user_name": user.get("name", "") if user else ""
    }


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    return _enrich_task(store, task)


# Worklist functions
def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[list] = None,
    project_ids: Optional[list] = None,
    statuses: Optional[list] = None,
    view: str = "hierarchical",
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    # Get all tasks for user
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    # Enrich tasks
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
        ]
    
    # Apply filters
    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") in client_ids]
    
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") in project_ids]
    
    if statuses:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") in statuses]
    
    # Calculate summary
    summary = _calculate_summary(enriched_tasks)
    
    if view == "flat":
        # Sort
        reverse = (order == "desc")
        enriched_tasks.sort(key=lambda t: t.get(sort_by, "") or "", reverse=reverse)
        
        # Paginate tasks
        total = len(enriched_tasks)
        start = (page - 1) * page_size
        paginated = enriched_tasks[start:start + page_size]
        
        return {
            "items": None,
            "flat_items": paginated,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total,
                "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
            },
            "summary": summary
        }
    else:
        # Hierarchical view
        client_map = {}
        for task in enriched_tasks:
            client_id = task.get("client_id")
            project_id = task.get("project_id")
            
            if client_id not in client_map:
                client = store["clients"].get(client_id, {})
                client_map[client_id] = {
                    "id": client_id,
                    "name": client.get("name", ""),
                    "project_count": 0,
                    "task_count": 0,
                    "projects": {}
                }
            
            if project_id not in client_map[client_id]["projects"]:
                project = store["projects"].get(project_id, {})
                client_map[client_id]["projects"][project_id] = {
                    "id": project_id,
                    "name": project.get("name", ""),
                    "step_count": 0,
                    "task_count": 0,
                    "tasks": []
                }
            
            client_map[client_id]["projects"][project_id]["tasks"].append({
                "id": task["id"],
                "name": task["name"],
                "status": task["status"],
                "step_name": task.get("step_name", ""),
                "phase_name": task.get("phase_name")
            })
        
        # Convert to list and compute counts
        clients = []
        for client_data in client_map.values():
            projects = list(client_data["projects"].values())
            for project in projects:
                project["task_count"] = len(project["tasks"])
                # Count unique steps
                step_names = set(t.get("step_name") for t in project["tasks"])
                project["step_count"] = len(step_names)
            
            client_data["projects"] = projects
            client_data["project_count"] = len(projects)
            client_data["task_count"] = sum(p["task_count"] for p in projects)
            clients.append(client_data)
        
        # Sort clients
        clients.sort(key=lambda c: c.get("name", ""))
        
        # Paginate clients
        total = len(clients)
        start = (page - 1) * page_size
        paginated = clients[start:start + page_size]
        
        return {
            "items": paginated,
            "flat_items": None,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total,
                "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
            },
            "summary": summary
        }


def _calculate_summary(tasks: list) -> dict:
    client_ids = set(t.get("client_id") for t in tasks)
    tasks_by_status = {}
    for task in tasks:
        status = task.get("status", "Unknown")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    return {
        "total_tasks": len(tasks),
        "total_clients": len(client_ids),
        "tasks_by_status": tasks_by_status
    }


def get_worklist_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    return _calculate_summary(enriched_tasks)


def export_worklist(
    store: dict[str, Any],
    user_id: str,
    format: str = "csv",
    client_id: Optional[str] = None,
    status: Optional[str] = None
) -> Any:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") == client_id]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") == status]
    
    if format == "json":
        return enriched_tasks
    
    # CSV format
    lines = ["client_name,project_name,step_name,task_name,status"]
    for task in enriched_tasks:
        line = f"{task.get('client_name', '')},{task.get('project_name', '')},{task.get('step_name', '')},{task.get('name', '')},{task.get('status', '')}"
        lines.append(line)
    
    return "\n".join(lines)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    total = len(enriched_tasks)
    pending_review = len([t for t in enriched_tasks if t.get("status") == "Review"])
    input_required = len([t for t in enriched_tasks if t.get("status") == "Input Required"])
    awaiting_approval = len([t for t in enriched_tasks if t.get("status") == "Approval"])
    completed = len([t for t in enriched_tasks if t.get("status") == "Completed"])
    
    client_ids = set(t.get("client_id") for t in enriched_tasks)
    project_ids = set(t.get("project_id") for t in enriched_tasks)
    
    # Tasks by client
    tasks_by_client = {}
    for task in enriched_tasks:
        client_id = task.get("client_id")
        client_name = task.get("client_name", "")
        if client_id not in tasks_by_client:
            tasks_by_client[client_id] = {"client_id": client_id, "client_name": client_name, "task_count": 0}
        tasks_by_client[client_id]["task_count"] += 1
    
    return {
        "total_tasks": total,
        "tasks_pending_review": pending_review,
        "tasks_input_required": input_required,
        "tasks_awaiting_approval": awaiting_approval,
        "tasks_completed": completed,
        "active_clients": len(client_ids),
        "active_projects": len(project_ids),
        "tasks_by_client": list(tasks_by_client.values())
    }


def get_recent_tasks(store: dict[str, Any], user_id: str, limit: int = 5) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    # Sort by updated_at descending
    enriched_tasks.sort(key=lambda t: t.get("updated_at", ""), reverse=True)
    
    return {"items": enriched_tasks[:limit]}


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = 12
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Check favorites
    user_favorites = [
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id and f.get("item_type") == "marketplace_item"
    ]
    favorited_ids = set(f.get("item_id") for f in user_favorites)
    
    for item in items:
        item["is_favorited"] = item["id"] in favorited_ids
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str, user_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    # Check if favorited
    user_favorites = [
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id and f.get("item_type") == "marketplace_item"
    ]
    favorited_ids = set(f.get("item_id") for f in user_favorites)
    item["is_favorited"] = item["id"] in favorited_ids
    
    return item


# Favorites functions
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = "all",
    page: int = 1,
    page_size: int = 20
) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if item_type != "all":
        favorites = [f for f in favorites if f.get("item_type") == item_type]
    
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate) -> Any:
    # Check if item exists
    if data.item_type == "project":
        item = store["projects"].get(data.item_id)
    else:
        item = store["marketplace_items"].get(data.item_id)
    
    if not item:
        return None
    
    # Check for duplicate
    existing = [
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id
        and f.get("item_type") == data.item_type
        and f.get("item_id") == data.item_id
    ]
    if existing:
        return "duplicate"
    
    favorite_id = str(uuid.uuid4())
    now = _now()
    
    favorite = {
        "id": favorite_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item.get("name", ""),
        "created_at": now
    }
    store["favorites"][favorite_id] = favorite
    return favorite


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    
    del store["favorites"][favorite_id]
    return True


# Chat functions
def get_chats(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    chats = [
        c for c in store["chats"].values()
        if c.get("user_id") == user_id and not c.get("is_archived", False)
    ]
    chats.sort(key=lambda c: c.get("updated_at", ""), reverse=True)
    return {"items": chats[:limit]}


def get_archived_chats(
    store: dict[str, Any],
    user_id: str,
    page: int = 1,
    page_size: int = 20
) -> dict:
    chats = [
        c for c in store["chats"].values()
        if c.get("user_id") == user_id and c.get("is_archived", False)
    ]
    chats.sort(key=lambda c: c.get("updated_at", ""), reverse=True)
    
    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def create_chat(store: dict[str, Any], user_id: str, title: Optional[str] = None) -> dict:
    chat_id = str(uuid.uuid4())
    now = _now()
    
    chat = {
        "id": chat_id,
        "title": title or "New Chat",
        "user_id": user_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][chat_id] = chat
    return chat


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    return chat


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    del store["chats"][chat_id]
    return True


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    now = _now()
    
    # Create default user
    default_user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][default_user_id] = {
        "id": default_user_id,
        "name": "Alex Johnson",
        "email": "alex.johnson@company.com",
        "title": "Senior Solution Architect",
        "role": "Solution Architect",
        "avatar_url": None,
        "created_at": now
    }
    
    # Create additional users
    user2_id = str(uuid.uuid4())
    store["users"][user2_id] = {
        "id": user2_id,
        "name": "Maria Garcia",
        "email": "maria.garcia@company.com",
        "title": "Project Manager",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "created_at": now,
        "updated_at": now
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Tech Industries",
        "created_at": now,
        "updated_at": now
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Innovate Solutions",
        "created_at": now,
        "updated_at": now
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "ERP Implementation",
        "description": "Enterprise resource planning system implementation",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Cloud Migration",
        "description": "Migrate legacy systems to cloud infrastructure",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Digital Transformation",
        "description": "Company-wide digital transformation initiative",
        "client_id": client2_id,
        "status": "Active",
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Data Analytics Platform",
        "description": "Build a comprehensive data analytics platform",
        "client_id": client3_id,
        "status": "On Hold",
        "created_at": now,
        "updated_at": now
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
        "phase_name": "Discovery",
        "project_id": project1_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "System Design",
        "phase_name": "Design",
        "project_id": project1_id,
        "sort_order": 2,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Infrastructure Assessment",
        "phase_name": "Assessment",
        "project_id": project2_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Migration Planning",
        "phase_name": "Planning",
        "project_id": project2_id,
        "sort_order": 2,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Process Analysis",
        "phase_name": "Analysis",
        "project_id": project3_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step6_id] = {
        "id": step6_id,
        "name": "Data Architecture",
        "phase_name": "Architecture",
        "project_id": project4_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    
    # Create tasks
    tasks_data = [
        {"name": "Stakeholder Interviews", "status": "Review", "step_id": step1_id, "user_id": default_user_id},
        {"name": "Document Business Processes", "status": "Input Required", "step_id": step1_id, "user_id": default_user_id},
        {"name": "Technical Requirements Document", "status": "Approval", "step_id": step1_id, "user_id": default_user_id},
        {"name": "Architecture Diagram", "status": "Review", "step_id": step2_id, "user_id": default_user_id},
        {"name": "Database Schema Design", "status": "Completed", "step_id": step2_id, "user_id": default_user_id},
        {"name": "Server Inventory", "status": "Review", "step_id": step3_id, "user_id": default_user_id},
        {"name": "Network Assessment", "status": "Input Required", "step_id": step3_id, "user_id": default_user_id},
        {"name": "Migration Roadmap", "status": "Approval", "step_id": step4_id, "user_id": default_user_id},
        {"name": "Risk Assessment", "status": "Review", "step_id": step4_id, "user_id": default_user_id},
        {"name": "Current State Analysis", "status": "Completed", "step_id": step5_id, "user_id": default_user_id},
        {"name": "Digital Maturity Assessment", "status": "Review", "step_id": step5_id, "user_id": default_user_id},
        {"name": "Data Model Design", "status": "Input Required", "step_id": step6_id, "user_id": default_user_id},
    ]
    
    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "name": task_data["name"],
            "status": task_data["status"],
            "step_id": task_data["step_id"],
            "assigned_user_id": task_data["user_id"],
            "created_at": now,
            "updated_at": now
        }
    
    # Create marketplace items
    marketplace_items = [
        {
            "name": "Project Planning Template",
            "description": "Comprehensive project planning template with milestones and deliverables",
            "full_description": "A detailed project planning template that includes milestone tracking, deliverable management, resource allocation, and risk assessment sections. Perfect for enterprise implementations.",
            "category": "Template",
            "tags": ["planning", "project management", "enterprise"],
            "version": "2.1.0",
            "author": "PMO Team",
            "usage_count": 156
        },
        {
            "name": "Cloud Migration Accelerator",
            "description": "Pre-built scripts and tools for cloud migration projects",
            "full_description": "A comprehensive toolkit for cloud migration projects including assessment scripts, migration runbooks, and validation tools. Supports AWS, Azure, and GCP.",
            "category": "Accelerator",
            "tags": ["cloud", "migration", "automation"],
            "version": "3.0.0",
            "author": "Cloud Center of Excellence",
            "usage_count": 89
        },
        {
            "name": "Data Quality Assessment Tool",
            "description": "Automated data quality profiling and assessment tool",
            "full_description": "An automated tool for profiling data quality across multiple sources. Provides detailed reports on completeness, accuracy, and consistency.",
            "category": "Tool",
            "tags": ["data", "quality", "assessment"],
            "version": "1.5.2",
            "author": "Data Team",
            "usage_count": 234
        },
        {
            "name": "Agile Delivery Framework",
            "description": "Complete agile delivery framework with ceremonies and artifacts",
            "full_description": "A complete agile delivery framework including sprint planning templates, retrospective formats, and delivery metrics dashboards.",
            "category": "Framework",
            "tags": ["agile", "scrum", "delivery"],
            "version": "4.0.0",
            "author": "Agile CoE",
            "usage_count": 312
        },
        {
            "name": "Security Assessment Checklist",
            "description": "Comprehensive security assessment checklist for enterprise systems",
            "full_description": "A detailed security assessment checklist covering infrastructure, application, and data security. Aligned with industry standards.",
            "category": "Template",
            "tags": ["security", "compliance", "assessment"],
            "version": "2.0.1",
            "author": "Security Team",
            "usage_count": 178
        }
    ]
    
    for item_data in marketplace_items:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **item_data,
            "created_at": now,
            "updated_at": now
        }
    
    # Create sample chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "ERP Requirements Discussion",
        "user_id": default_user_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Cloud Architecture Review",
        "user_id": default_user_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now
    }
    
    # Create sample favorites
    # Get first marketplace item
    first_marketplace_id = list(store["marketplace_items"].keys())[0]
    first_marketplace = store["marketplace_items"][first_marketplace_id]
    
    fav_id = str(uuid.uuid4())
    store["favorites"][fav_id] = {
        "id": fav_id,
        "user_id": default_user_id,
        "item_type": "marketplace_item",
        "item_id": first_marketplace_id,
        "item_name": first_marketplace["name"],
        "created_at": now
    }
    
    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": default_user_id,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "ERP Implementation",
        "created_at": now
    }