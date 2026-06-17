import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import ChatUpdateRequest


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ============ CLIENT OPERATIONS ============
def create_client(store: dict[str, Any], name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_clients(store: dict[str, Any], search: Optional[str] = None) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda x: x.get("name", ""))
    return {"items": items}


# ============ PROJECT OPERATIONS ============
def create_project(
    store: dict[str, Any],
    name: str,
    client_id: str,
    description: Optional[str] = None,
    status: str = "active",
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "client_id": client_id,
        "status": status,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    # Enrich with client_name
    result_items = []
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        enriched = {
            **item,
            "client_name": client.get("name") if client else "Unknown",
        }
        result_items.append(enriched)
    
    result_items.sort(key=lambda x: x.get("name", ""))
    return {"items": result_items}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    
    # Get journeys for this project
    journeys = [j for j in store["journeys"].values() if j.get("project_id") == project_id]
    
    # Enrich journeys with steps
    enriched_journeys = []
    for journey in journeys:
        steps = [s for s in store["steps"].values() if s.get("journey_id") == journey["id"]]
        steps.sort(key=lambda x: x.get("order", 0))
        enriched_journey = {
            **journey,
            "steps": steps,
        }
        enriched_journeys.append(enriched_journey)
    
    enriched_journeys.sort(key=lambda x: x.get("created_at"))
    
    return {
        **project,
        "client_name": client.get("name") if client else "Unknown",
        "journeys": enriched_journeys,
    }


# ============ JOURNEY OPERATIONS ============
def create_journey(store: dict[str, Any], name: str, project_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "created_at": now,
        "updated_at": now,
    }
    store["journeys"][record_id] = record
    return record


# ============ STEP OPERATIONS ============
def create_step(
    store: dict[str, Any],
    name: str,
    journey_id: str,
    order: int = 0,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "journey_id": journey_id,
        "order": order,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


# ============ TASK OPERATIONS ============
def create_task(
    store: dict[str, Any],
    step_id: str,
    user_id: str,
    task_type: str,
    status: str = "pending",
    assigned_at: Optional[datetime] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "step_id": step_id,
        "user_id": user_id,
        "task_type": task_type,
        "status": status,
        "assigned_at": assigned_at or now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return record


def _enrich_task(store: dict[str, Any], task: dict) -> Optional[dict]:
    """Enrich task with related entity names. Returns None if any FK is invalid."""
    step = store["steps"].get(task.get("step_id"))
    if not step:
        return None
    
    journey = store["journeys"].get(step.get("journey_id"))
    if not journey:
        return None
    
    project = store["projects"].get(journey.get("project_id"))
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    return {
        **task,
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_name": step["name"],
        "journey_id": journey["id"],
        "journey_name": journey["name"],
    }


def get_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    # Get all tasks for the user and enrich them
    enriched_tasks = []
    for task in store["tasks"].values():
        if task.get("user_id") != user_id:
            continue
        enriched = _enrich_task(store, task)
        if enriched:
            enriched_tasks.append(enriched)
    
    # Apply search
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if (
                search_lower in t.get("client_name", "").lower()
                or search_lower in t.get("project_name", "").lower()
                or search_lower in t.get("step_name", "").lower()
                or search_lower in t.get("task_type", "").lower()
            )
        ]
    
    # Apply filters
    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") in client_ids]
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") in project_ids]
    if task_types:
        enriched_tasks = [t for t in enriched_tasks if t.get("task_type") in task_types]
    if status:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    enriched_tasks.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(enriched_tasks)
    start = (page - 1) * page_size
    paginated = enriched_tasks[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
    status: Optional[str] = None,
    clients_per_page: int = 10,
    page: int = 1,
) -> dict:
    # Get all enriched tasks
    enriched_tasks = []
    for task in store["tasks"].values():
        if task.get("user_id") != user_id:
            continue
        enriched = _enrich_task(store, task)
        if enriched:
            enriched_tasks.append(enriched)
    
    # Apply search
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if (
                search_lower in t.get("client_name", "").lower()
                or search_lower in t.get("project_name", "").lower()
                or search_lower in t.get("step_name", "").lower()
                or search_lower in t.get("task_type", "").lower()
            )
        ]
    
    # Apply filters
    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") in client_ids]
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") in project_ids]
    if task_types:
        enriched_tasks = [t for t in enriched_tasks if t.get("task_type") in task_types]
    if status:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") == status]
    
    # Group by client -> project
    client_map: dict[str, dict] = {}
    for task in enriched_tasks:
        client_id = task["client_id"]
        project_id = task["project_id"]
        
        if client_id not in client_map:
            client_map[client_id] = {
                "client_id": client_id,
                "client_name": task["client_name"],
                "projects": {},
            }
        
        client_data = client_map[client_id]
        if project_id not in client_data["projects"]:
            client_data["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task["project_name"],
                "steps": set(),
                "tasks": [],
            }
        
        project_data = client_data["projects"][project_id]
        project_data["steps"].add(task["step_id"])
        project_data["tasks"].append({
            "id": task["id"],
            "step_id": task["step_id"],
            "step_name": task["step_name"],
            "task_type": task["task_type"],
            "status": task["status"],
            "assigned_at": task["assigned_at"],
        })
    
    # Build final structure
    clients_list = []
    for client_data in client_map.values():
        projects_list = []
        total_client_tasks = 0
        for project_data in client_data["projects"].values():
            task_count = len(project_data["tasks"])
            total_client_tasks += task_count
            projects_list.append({
                "project_id": project_data["project_id"],
                "project_name": project_data["project_name"],
                "step_count": len(project_data["steps"]),
                "task_count": task_count,
                "tasks": project_data["tasks"],
            })
        
        clients_list.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": total_client_tasks,
            "projects": projects_list,
        })
    
    # Sort clients by name
    clients_list.sort(key=lambda x: x["client_name"])
    
    # Paginate at client level
    total_clients = len(clients_list)
    total_tasks = len(enriched_tasks)
    start = (page - 1) * clients_per_page
    paginated_clients = clients_list[start:start + clients_per_page]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        },
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    if status == "completed":
        task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    
    return _enrich_task(store, task)


# ============ DASHBOARD OPERATIONS ============
def create_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_id: Optional[str] = None,
    entity_type: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "type": activity_type,
        "description": description,
        "entity_id": entity_id,
        "entity_type": entity_type,
        "timestamp": now,
    }
    store["activities"][record_id] = record
    return record


def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("user_id") == user_id]
    
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    
    today = _today()
    completed_today = sum(
        1 for t in tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    
    # Active projects = distinct projects with pending tasks
    active_project_ids = set()
    for task in tasks:
        if task.get("status") == "pending":
            enriched = _enrich_task(store, task)
            if enriched:
                active_project_ids.add(enriched["project_id"])
    
    # Recent activity
    activities = list(store["activities"].values())
    activities.sort(key=lambda x: x.get("timestamp", _now()), reverse=True)
    recent = activities[:10]
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": len(active_project_ids),
        "recent_activity": recent,
    }


# ============ FAVORITE OPERATIONS ============
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Enrich with item_name
    enriched = []
    for fav in items:
        item_name = "Unknown"
        fav_type = fav.get("item_type")
        item_id = fav.get("item_id")
        
        if fav_type == "project":
            project = store["projects"].get(item_id)
            if project:
                item_name = project.get("name", "Unknown")
        elif fav_type == "journey":
            journey = store["journeys"].get(item_id)
            if journey:
                item_name = journey.get("name", "Unknown")
        elif fav_type == "chat":
            chat = store["chats"].get(item_id)
            if chat:
                item_name = chat.get("title", "Unknown")
        
        enriched.append({
            **fav,
            "item_name": item_name,
        })
    
    enriched.sort(key=lambda x: x.get("created_at", _now()), reverse=True)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(
    store: dict[str, Any],
    user_id: str,
    item_type: str,
    item_id: str,
) -> Any:
    # Verify item exists
    if item_type == "project":
        if item_id not in store["projects"]:
            return None
    elif item_type == "journey":
        if item_id not in store["journeys"]:
            return None
    elif item_type == "chat":
        if item_id not in store["chats"]:
            return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("item_type") == item_type
            and fav.get("item_id") == item_id
        ):
            return "duplicate"
    
    # Get item name
    item_name = "Unknown"
    if item_type == "project":
        item_name = store["projects"][item_id].get("name", "Unknown")
    elif item_type == "journey":
        item_name = store["journeys"][item_id].get("name", "Unknown")
    elif item_type == "chat":
        item_name = store["chats"][item_id].get("title", "Unknown")
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": item_type,
        "item_id": item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ MARKETPLACE OPERATIONS ============
def create_marketplace_item(
    store: dict[str, Any],
    name: str,
    category: str,
    description: str,
    details: str,
    icon_url: Optional[str] = None,
    documentation_url: Optional[str] = None,
    popularity_score: int = 0,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "category": category,
        "description": description,
        "details": details,
        "icon_url": icon_url,
        "documentation_url": documentation_url,
        "popularity_score": popularity_score,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if (
                search_lower in i.get("name", "").lower()
                or search_lower in i.get("description", "").lower()
            )
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Map sort_by to actual field
    sort_field = sort_by
    if sort_by == "popularity":
        sort_field = "popularity_score"
    
    reverse = order == "desc"
    items.sort(key=lambda x: x.get(sort_field) or "", reverse=reverse)
    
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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ CHAT OPERATIONS ============
def create_chat(
    store: dict[str, Any],
    user_id: str,
    title: str,
    project_id: Optional[str] = None,
) -> Any:
    # Verify project exists if provided
    if project_id and project_id not in store["projects"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": title,
        "project_id": project_id,
        "archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    # Filter by archived
    items = [c for c in items if c.get("archived", False) == archived]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("title", "").lower()]
    
    # Sort by last_message_at desc, falling back to created_at
    items.sort(
        key=lambda x: x.get("last_message_at") or x.get("created_at") or _now(),
        reverse=True,
    )
    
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


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    # Get messages for this chat
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda x: x.get("timestamp", _now()))
    
    return {
        **chat,
        "messages": messages,
    }


def update_chat(
    store: dict[str, Any],
    chat_id: str,
    data: ChatUpdateRequest,
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    if data.title is not None:
        chat["title"] = data.title
    if data.archived is not None:
        chat["archived"] = data.archived
    
    chat["updated_at"] = _now()
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete associated messages
    message_ids_to_delete = [
        m["id"] for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    for mid in message_ids_to_delete:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def create_chat_message(
    store: dict[str, Any],
    chat_id: str,
    role: str,
    content: str,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "timestamp": now,
    }
    store["chat_messages"][record_id] = record
    
    # Update chat's last_message_at
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = now
        chat["updated_at"] = now
    
    return record


# ============ SEED DATA ============
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    # Default user ID
    user_id = "00000000-0000-0000-0000-000000000001"
    
    # Create clients
    client1 = create_client(store, "Acme Corporation")
    client2 = create_client(store, "Global Industries")
    client3 = create_client(store, "Tech Solutions Inc")
    
    # Create projects
    project1 = create_project(
        store,
        name="Website Redesign",
        client_id=client1["id"],
        description="Complete redesign of corporate website",
        status="active",
    )
    project2 = create_project(
        store,
        name="Mobile App Development",
        client_id=client1["id"],
        description="Native mobile application for iOS and Android",
        status="active",
    )
    project3 = create_project(
        store,
        name="Data Migration",
        client_id=client2["id"],
        description="Migrate legacy data to new cloud platform",
        status="active",
    )
    project4 = create_project(
        store,
        name="Security Audit",
        client_id=client3["id"],
        description="Comprehensive security assessment",
        status="completed",
    )
    
    # Create journeys
    journey1 = create_journey(store, "Design Phase", project1["id"])
    journey2 = create_journey(store, "Development Phase", project1["id"])
    journey3 = create_journey(store, "Discovery", project2["id"])
    journey4 = create_journey(store, "Implementation", project3["id"])
    
    # Create steps
    step1 = create_step(store, "Initial Mockups", journey1["id"], order=1)
    step2 = create_step(store, "Client Review", journey1["id"], order=2)
    step3 = create_step(store, "Final Approval", journey1["id"], order=3)
    step4 = create_step(store, "Frontend Development", journey2["id"], order=1)
    step5 = create_step(store, "Backend Integration", journey2["id"], order=2)
    step6 = create_step(store, "Requirements Gathering", journey3["id"], order=1)
    step7 = create_step(store, "Data Mapping", journey4["id"], order=1)
    step8 = create_step(store, "Migration Execution", journey4["id"], order=2)
    
    # Create tasks
    now = _now()
    create_task(store, step1["id"], user_id, "Review", "pending", now - timedelta(days=5))
    create_task(store, step2["id"], user_id, "Approval", "pending", now - timedelta(days=3))
    create_task(store, step3["id"], user_id, "Approval", "pending", now - timedelta(days=1))
    create_task(store, step4["id"], user_id, "Input Required", "pending", now - timedelta(days=2))
    create_task(store, step5["id"], user_id, "Review", "completed", now - timedelta(days=7))
    create_task(store, step6["id"], user_id, "Input Required", "pending", now - timedelta(hours=12))
    create_task(store, step7["id"], user_id, "Review", "completed", now - timedelta(days=10))
    create_task(store, step8["id"], user_id, "Approval", "pending", now - timedelta(days=4))
    
    # Update completed tasks
    for task in store["tasks"].values():
        if task["status"] == "completed":
            task["completed_at"] = task["assigned_at"] + timedelta(days=1)
    
    # Create marketplace items
    create_marketplace_item(
        store,
        name="Customer Service Bot",
        category="AI Starters",
        description="AI-powered customer service chatbot template",
        details="A comprehensive AI chatbot solution that includes natural language processing, sentiment analysis, and integration with popular CRM systems. Perfect for businesses looking to automate customer support.",
        icon_url="https://example.com/icons/bot.png",
        documentation_url="https://docs.example.com/customer-service-bot",
        popularity_score=95,
    )
    create_marketplace_item(
        store,
        name="Project Dashboard Template",
        category="Templates",
        description="Ready-to-use project management dashboard",
        details="A fully customizable dashboard template for tracking project progress, team assignments, and milestones. Includes charts, filters, and export functionality.",
        icon_url="https://example.com/icons/dashboard.png",
        documentation_url="https://docs.example.com/dashboard-template",
        popularity_score=87,
    )
    create_marketplace_item(
        store,
        name="Salesforce Connector",
        category="Integrations",
        description="Seamless Salesforce CRM integration",
        details="Connect your workflows directly to Salesforce. Sync contacts, opportunities, and custom objects bidirectionally. Includes OAuth2 authentication and real-time webhooks.",
        icon_url="https://example.com/icons/salesforce.png",
        documentation_url="https://docs.example.com/salesforce-connector",
        popularity_score=92,
    )
    create_marketplace_item(
        store,
        name="Document Analyzer",
        category="Tools",
        description="AI-powered document analysis and extraction",
        details="Extract structured data from documents using advanced OCR and machine learning. Supports PDF, images, and scanned documents. Includes table extraction and entity recognition.",
        icon_url="https://example.com/icons/analyzer.png",
        documentation_url="https://docs.example.com/document-analyzer",
        popularity_score=78,
    )
    
    # Create chats
    chat1 = create_chat(store, user_id, "Project Discussion - Website Redesign", project1["id"])
    chat2 = create_chat(store, user_id, "General Questions", None)
    chat3 = create_chat(store, user_id, "Archived Conversation", None)
    store["chats"][chat3["id"]]["archived"] = True
    
    # Create chat messages
    create_chat_message(store, chat1["id"], "user", "Can you help me understand the timeline for the website redesign?")
    create_chat_message(store, chat1["id"], "assistant", "Of course! Based on the current project plan, the design phase is expected to take 2 weeks, followed by a 4-week development phase.")
    create_chat_message(store, chat2["id"], "user", "What features are available in the marketplace?")
    create_chat_message(store, chat2["id"], "assistant", "The marketplace offers AI Starters, Templates, Integrations, and Tools. You can browse and filter by category to find what you need.")
    
    # Create activities
    create_activity(store, "task_assigned", "New task assigned: Initial Mockups Review", list(store["tasks"].values())[0]["id"], "task")
    create_activity(store, "project_created", "Project created: Website Redesign", project1["id"], "project")
    create_activity(store, "task_completed", "Task completed: Backend Integration Review", list(store["tasks"].values())[4]["id"], "task")
    create_activity(store, "chat_started", "New chat started: Project Discussion", chat1["id"], "chat")
    
    # Add some favorites
    add_favorite(store, user_id, "project", project1["id"])
    add_favorite(store, user_id, "journey", journey1["id"])
    add_favorite(store, user_id, "chat", chat1["id"])