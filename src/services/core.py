import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    CreateProjectRequest, UpdateProjectRequest,
    AddFavoriteRequest, CreateChatRequest, UpdateChatRequest
)
from src.database import get_store


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Enrich a task with denormalized client, project, step, journey names."""
    step = store["steps"].get(task.get("step_id"))
    if not step:
        return None
    
    project = store["projects"].get(step.get("project_id"))
    if not project or project.get("status") == "archived":
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    journey = None
    if step.get("journey_id"):
        journey = store["journeys"].get(step.get("journey_id"))
    
    return {
        **task,
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_name": step["name"],
        "journey_id": journey["id"] if journey else None,
        "journey_name": journey["name"] if journey else None,
    }


def get_tasks(
    store: dict[str, Any],
    user_id: str,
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
    tasks = list(store["tasks"].values())
    
    # Filter by assigned user
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    
    # Enrich tasks with denormalized data
    enriched_tasks = []
    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched:
            enriched_tasks.append(enriched)
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_type", "").lower()
        ]
    
    # Apply filters
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") == client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") == project_id]
    
    if task_type:
        enriched_tasks = [t for t in enriched_tasks if t.get("task_type") == task_type]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    enriched_tasks.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)
    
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
        }
    }


def get_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    return _enrich_task(store, task)


def update_task_status(
    store: dict[str, Any],
    task_id: str,
    user_id: str,
    status: str
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    
    now = datetime.utcnow()
    task["status"] = status
    task["updated_at"] = now
    
    if status == "completed":
        task["completed_at"] = now
        # Create activity record
        create_activity(store, user_id, "task_completed", f"Completed task", "task", task_id)
    else:
        task["completed_at"] = None
    
    return _enrich_task(store, task)


def get_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: str = None,
    clients_page: int = 1,
    clients_per_page: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    
    # Enrich tasks
    enriched_tasks = []
    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched:
            enriched_tasks.append(enriched)
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_type", "").lower()
        ]
    
    # Apply filters
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") == client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") == project_id]
    
    if task_type:
        enriched_tasks = [t for t in enriched_tasks if t.get("task_type") == task_type]
    
    # Group by client then project
    client_groups = {}
    for task in enriched_tasks:
        c_id = task["client_id"]
        p_id = task["project_id"]
        
        if c_id not in client_groups:
            client_groups[c_id] = {
                "client_id": c_id,
                "client_name": task["client_name"],
                "projects": {},
            }
        
        if p_id not in client_groups[c_id]["projects"]:
            client_groups[c_id]["projects"][p_id] = {
                "project_id": p_id,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        
        client_groups[c_id]["projects"][p_id]["tasks"].append(task)
        client_groups[c_id]["projects"][p_id]["steps"].add(task["step_id"])
    
    # Build response structure
    clients = []
    for c_id, client_data in client_groups.items():
        projects = []
        for p_id, project_data in client_data["projects"].items():
            projects.append({
                "project_id": p_id,
                "project_name": project_data["project_name"],
                "step_count": len(project_data["steps"]),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"],
            })
        
        clients.append({
            "client_id": c_id,
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })
    
    # Paginate clients
    total_clients = len(clients)
    start = (clients_page - 1) * clients_per_page
    paginated_clients = clients[start:start + clients_per_page]
    
    return {
        "clients": paginated_clients,
        "summary": {
            "total_tasks": len(enriched_tasks),
            "total_clients": total_clients,
        },
        "pagination": {
            "page": clients_page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        }
    }


def get_clients(store: dict[str, Any], user_id: str, search: str = None) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    
    client_task_counts = {}
    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched:
            c_id = enriched["client_id"]
            if c_id not in client_task_counts:
                client_task_counts[c_id] = {
                    "id": c_id,
                    "name": enriched["client_name"],
                    "task_count": 0,
                }
            client_task_counts[c_id]["task_count"] += 1
    
    clients = list(client_task_counts.values())
    
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c["name"].lower()]
    
    return {"items": clients}


def get_projects(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: str = None
) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    
    project_task_counts = {}
    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched:
            p_id = enriched["project_id"]
            if p_id not in project_task_counts:
                project_task_counts[p_id] = {
                    "id": p_id,
                    "name": enriched["project_name"],
                    "client_id": enriched["client_id"],
                    "client_name": enriched["client_name"],
                    "task_count": 0,
                }
            project_task_counts[p_id]["task_count"] += 1
    
    projects = list(project_task_counts.values())
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]
    
    if client_id:
        projects = [p for p in projects if p["client_id"] == client_id]
    
    return {"items": projects}


def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]
    
    # Enrich to filter out invalid tasks
    valid_tasks = []
    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched:
            valid_tasks.append(enriched)
    
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = today_start - timedelta(days=7)
    
    pending_tasks = sum(1 for t in valid_tasks if t.get("status") == "pending")
    completed_today = sum(
        1 for t in valid_tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"] >= today_start
    )
    completed_week = sum(
        1 for t in valid_tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"] >= week_start
    )
    
    # Count unique projects
    project_ids = set(t["project_id"] for t in valid_tasks)
    total_projects = len(project_ids)
    
    # Tasks by type
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in valid_tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "completed_tasks_week": completed_week,
        "total_projects": total_projects,
        "upcoming_deadlines": 0,
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities = [a for a in activities if a.get("user_id") == user_id]
    
    # Sort by timestamp desc
    activities.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    
    return {"items": activities[:limit]}


def create_activity(
    store: dict[str, Any],
    user_id: str,
    activity_type: str,
    description: str,
    entity_type: str = None,
    entity_id: str = None
) -> dict:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    activity = {
        "id": activity_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": now,
    }
    store["activities"][activity_id] = activity
    return activity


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
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort by featured first, then by usage_count
    items.sort(key=lambda i: (-int(i.get("is_featured", False)), -i.get("usage_count", 0)))
    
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
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_user_projects(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    projects = list(store["projects"].values())
    
    # Enrich with client name and task counts
    enriched = []
    for project in projects:
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        # Count tasks for this project
        tasks = [
            t for t in store["tasks"].values()
            if store["steps"].get(t.get("step_id"), {}).get("project_id") == project["id"]
        ]
        task_count = len(tasks)
        pending_count = sum(1 for t in tasks if t.get("status") == "pending")
        
        enriched.append({
            **project,
            "client_name": client["name"],
            "task_count": task_count,
            "pending_task_count": pending_count,
        })
    
    # Apply filters
    if search:
        search_lower = search.lower()
        enriched = [p for p in enriched if search_lower in p.get("name", "").lower()]
    
    if client_id:
        enriched = [p for p in enriched if p.get("client_id") == client_id]
    
    if status:
        enriched = [p for p in enriched if p.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    enriched.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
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
        }
    }


def get_user_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    tasks = [
        t for t in store["tasks"].values()
        if store["steps"].get(t.get("step_id"), {}).get("project_id") == project["id"]
    ]
    task_count = len(tasks)
    pending_count = sum(1 for t in tasks if t.get("status") == "pending")
    
    return {
        **project,
        "client_name": client["name"],
        "task_count": task_count,
        "pending_task_count": pending_count,
    }


def create_user_project(
    store: dict[str, Any],
    user_id: str,
    data: CreateProjectRequest
) -> Optional[dict]:
    # Validate client exists
    client = store["clients"].get(data.client_id)
    if not client:
        return None
    
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    
    # Create activity
    create_activity(store, user_id, "project_created", f"Created project: {data.name}", "project", project_id)
    
    return {
        **project,
        "client_name": client["name"],
        "task_count": 0,
        "pending_task_count": 0,
    }


def update_user_project(
    store: dict[str, Any],
    project_id: str,
    user_id: str,
    data: UpdateProjectRequest
) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    return get_user_project(store, project_id, user_id)


def delete_user_project(store: dict[str, Any], project_id: str, user_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project:
        return False
    
    project["status"] = "archived"
    project["updated_at"] = datetime.utcnow()
    return True


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = list(store["favorites"].values())
    favorites = [f for f in favorites if f.get("user_id") == user_id]
    
    if item_type:
        favorites = [f for f in favorites if f.get("item_type") == item_type]
    
    # Enrich with item details
    enriched = []
    for fav in favorites:
        item_name = ""
        item_description = None
        
        if fav["item_type"] == "project":
            project = store["projects"].get(fav["item_id"])
            if project:
                item_name = project["name"]
                item_description = project.get("description")
        elif fav["item_type"] == "marketplace_item":
            item = store["marketplace_items"].get(fav["item_id"])
            if item:
                item_name = item["name"]
                item_description = item.get("short_description")
        elif fav["item_type"] == "chat":
            chat = store["chats"].get(fav["item_id"])
            if chat:
                item_name = chat["title"]
        
        enriched.append({
            **fav,
            "item_name": item_name,
            "item_description": item_description,
        })
    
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
        }
    }


def add_favorite(
    store: dict[str, Any],
    user_id: str,
    data: AddFavoriteRequest
) -> Optional[str | dict]:
    # Check for duplicates
    for fav in store["favorites"].values():
        if (fav.get("user_id") == user_id and
            fav.get("item_type") == data.item_type and
            fav.get("item_id") == data.item_id):
            return "duplicate"
    
    # Validate item exists
    item_name = ""
    item_description = None
    
    if data.item_type == "project":
        project = store["projects"].get(data.item_id)
        if not project:
            return None
        item_name = project["name"]
        item_description = project.get("description")
    elif data.item_type == "marketplace_item":
        item = store["marketplace_items"].get(data.item_id)
        if not item:
            return None
        item_name = item["name"]
        item_description = item.get("short_description")
    elif data.item_type == "chat":
        chat = store["chats"].get(data.item_id)
        if not chat:
            return None
        item_name = chat["title"]
    
    favorite_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    favorite = {
        "id": favorite_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][favorite_id] = favorite
    
    return {
        **favorite,
        "item_name": item_name,
        "item_description": item_description,
    }


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    
    del store["favorites"][favorite_id]
    return True


def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    chats = list(store["chats"].values())
    chats = [c for c in chats if c.get("user_id") == user_id]
    chats = [c for c in chats if c.get("is_archived") == archived]
    
    if search:
        search_lower = search.lower()
        chats = [c for c in chats if search_lower in c.get("title", "").lower()]
    
    # Enrich with message count
    for chat in chats:
        messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]]
        chat["message_count"] = len(messages)
    
    # Sort by last_message_at or created_at
    chats.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or "", reverse=True)
    
    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("timestamp") or "")
    
    return {
        **chat,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], user_id: str, data: CreateChatRequest) -> dict:
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    title = data.title or "New Chat"
    
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": title,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat
    
    # Add initial message if provided
    if data.initial_message:
        message_id = str(uuid.uuid4())
        message = {
            "id": message_id,
            "chat_id": chat_id,
            "role": "user",
            "content": data.initial_message,
            "timestamp": now,
        }
        store["chat_messages"][message_id] = message
        chat["last_message_at"] = now
    
    # Create activity
    create_activity(store, user_id, "chat_started", f"Started chat: {title}", "chat", chat_id)
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    chat["message_count"] = len(messages)
    
    return chat


def update_chat(
    store: dict[str, Any],
    chat_id: str,
    user_id: str,
    data: UpdateChatRequest
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    chat["message_count"] = len(messages)
    
    return chat


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    # Delete associated messages
    messages_to_delete = [m_id for m_id, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for m_id in messages_to_delete:
        del store["chat_messages"][m_id]
    
    del store["chats"][chat_id]
    return True


def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create users
    user1 = {
        "id": "user-001",
        "name": "John Smith",
        "email": "john.smith@acmecorp.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now - timedelta(days=90),
    }
    store["users"]["user-001"] = user1
    
    # Create clients
    client1 = {
        "id": str(uuid.uuid4()),
        "name": "Acme Corporation",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=60),
    }
    client2 = {
        "id": str(uuid.uuid4()),
        "name": "TechVentures Inc",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=45),
    }
    client3 = {
        "id": str(uuid.uuid4()),
        "name": "Global Finance Ltd",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store["clients"][client1["id"]] = client1
    store["clients"][client2["id"]] = client2
    store["clients"][client3["id"]] = client3
    
    # Create projects
    project1 = {
        "id": str(uuid.uuid4()),
        "name": "Website Redesign",
        "description": "Complete redesign of the corporate website with modern UI/UX",
        "client_id": client1["id"],
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    project2 = {
        "id": str(uuid.uuid4()),
        "name": "Mobile App Development",
        "description": "Native mobile application for iOS and Android",
        "client_id": client1["id"],
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    project3 = {
        "id": str(uuid.uuid4()),
        "name": "Data Analytics Platform",
        "description": "Custom analytics dashboard for business intelligence",
        "client_id": client2["id"],
        "status": "active",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=3),
    }
    project4 = {
        "id": str(uuid.uuid4()),
        "name": "Security Audit",
        "description": "Comprehensive security assessment and remediation",
        "client_id": client3["id"],
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project1["id"]] = project1
    store["projects"][project2["id"]] = project2
    store["projects"][project3["id"]] = project3
    store["projects"][project4["id"]] = project4
    
    # Create journeys
    journey1 = {
        "id": str(uuid.uuid4()),
        "name": "Design Phase",
        "project_id": project1["id"],
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=28),
    }
    journey2 = {
        "id": str(uuid.uuid4()),
        "name": "Development Sprint 1",
        "project_id": project2["id"],
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=18),
    }
    store["journeys"][journey1["id"]] = journey1
    store["journeys"][journey2["id"]] = journey2
    
    # Create steps
    step1 = {
        "id": str(uuid.uuid4()),
        "name": "Wireframe Review",
        "project_id": project1["id"],
        "journey_id": journey1["id"],
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    step2 = {
        "id": str(uuid.uuid4()),
        "name": "Brand Guidelines Approval",
        "project_id": project1["id"],
        "journey_id": journey1["id"],
        "created_at": now - timedelta(days=24),
        "updated_at": now - timedelta(days=24),
    }
    step3 = {
        "id": str(uuid.uuid4()),
        "name": "API Specification",
        "project_id": project2["id"],
        "journey_id": journey2["id"],
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    step4 = {
        "id": str(uuid.uuid4()),
        "name": "Dashboard Mockups",
        "project_id": project3["id"],
        "journey_id": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    step5 = {
        "id": str(uuid.uuid4()),
        "name": "Vulnerability Assessment",
        "project_id": project4["id"],
        "journey_id": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    store["steps"][step1["id"]] = step1
    store["steps"][step2["id"]] = step2
    store["steps"][step3["id"]] = step3
    store["steps"][step4["id"]] = step4
    store["steps"][step5["id"]] = step5
    
    # Create tasks
    task1 = {
        "id": str(uuid.uuid4()),
        "step_id": step1["id"],
        "task_type": "Review",
        "status": "pending",
        "assigned_user_id": "user-001",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    task2 = {
        "id": str(uuid.uuid4()),
        "step_id": step2["id"],
        "task_type": "Approval",
        "status": "pending",
        "assigned_user_id": "user-001",
        "assigned_at": now - timedelta(days=4),
        "completed_at": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4),
    }
    task3 = {
        "id": str(uuid.uuid4()),
        "step_id": step3["id"],
        "task_type": "Input Required",
        "status": "pending",
        "assigned_user_id": "user-001",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    task4 = {
        "id": str(uuid.uuid4()),
        "step_id": step4["id"],
        "task_type": "Review",
        "status": "completed",
        "assigned_user_id": "user-001",
        "assigned_at": now - timedelta(days=7),
        "completed_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(hours=5),
    }
    task5 = {
        "id": str(uuid.uuid4()),
        "step_id": step5["id"],
        "task_type": "Approval",
        "status": "pending",
        "assigned_user_id": "user-001",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store["tasks"][task1["id"]] = task1
    store["tasks"][task2["id"]] = task2
    store["tasks"][task3["id"]] = task3
    store["tasks"][task4["id"]] = task4
    store["tasks"][task5["id"]] = task5
    
    # Create marketplace items
    mp1 = {
        "id": str(uuid.uuid4()),
        "name": "AI Document Analyzer",
        "category": "AI Starters",
        "description": "Automatically extract insights and key information from documents using advanced AI models. Supports PDF, Word, and text files.",
        "short_description": "Extract insights from documents with AI",
        "icon_url": None,
        "is_featured": True,
        "usage_count": 1234,
        "created_at": now - timedelta(days=60),
    }
    mp2 = {
        "id": str(uuid.uuid4()),
        "name": "Project Kickoff Template",
        "category": "Templates",
        "description": "A comprehensive project kickoff template including stakeholder mapping, timeline creation, and risk assessment frameworks.",
        "short_description": "Complete project kickoff framework",
        "icon_url": None,
        "is_featured": True,
        "usage_count": 892,
        "created_at": now - timedelta(days=45),
    }
    mp3 = {
        "id": str(uuid.uuid4()),
        "name": "Time Tracking Widget",
        "category": "Tools",
        "description": "Track time spent on tasks and projects with detailed reporting and analytics. Integrates with popular project management tools.",
        "short_description": "Track time with detailed analytics",
        "icon_url": None,
        "is_featured": False,
        "usage_count": 567,
        "created_at": now - timedelta(days=30),
    }
    mp4 = {
        "id": str(uuid.uuid4()),
        "name": "Slack Integration",
        "category": "Integrations",
        "description": "Connect your workspace to Slack for real-time notifications, task updates, and team collaboration features.",
        "short_description": "Real-time Slack notifications",
        "icon_url": None,
        "is_featured": False,
        "usage_count": 2103,
        "created_at": now - timedelta(days=90),
    }
    store["marketplace_items"][mp1["id"]] = mp1
    store["marketplace_items"][mp2["id"]] = mp2
    store["marketplace_items"][mp3["id"]] = mp3
    store["marketplace_items"][mp4["id"]] = mp4
    
    # Create chats
    chat1 = {
        "id": str(uuid.uuid4()),
        "user_id": "user-001",
        "title": "Help with project timeline",
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=2),
    }
    chat2 = {
        "id": str(uuid.uuid4()),
        "user_id": "user-001",
        "title": "Budget estimation questions",
        "is_archived": False,
        "last_message_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    store["chats"][chat1["id"]] = chat1
    store["chats"][chat2["id"]] = chat2
    
    # Create chat messages
    msg1 = {
        "id": str(uuid.uuid4()),
        "chat_id": chat1["id"],
        "role": "user",
        "content": "Can you help me create a timeline for the website redesign project?",
        "timestamp": now - timedelta(days=3),
    }
    msg2 = {
        "id": str(uuid.uuid4()),
        "chat_id": chat1["id"],
        "role": "assistant",
        "content": "Of course! Let me help you break down the website redesign project into manageable phases...",
        "timestamp": now - timedelta(days=3) + timedelta(minutes=1),
    }
    msg3 = {
        "id": str(uuid.uuid4()),
        "chat_id": chat2["id"],
        "role": "user",
        "content": "What factors should I consider when estimating the budget for mobile app development?",
        "timestamp": now - timedelta(days=5),
    }
    store["chat_messages"][msg1["id"]] = msg1
    store["chat_messages"][msg2["id"]] = msg2
    store["chat_messages"][msg3["id"]] = msg3
    
    # Create favorites
    fav1 = {
        "id": str(uuid.uuid4()),
        "user_id": "user-001",
        "item_type": "project",
        "item_id": project1["id"],
        "created_at": now - timedelta(days=10),
    }
    fav2 = {
        "id": str(uuid.uuid4()),
        "user_id": "user-001",
        "item_type": "marketplace_item",
        "item_id": mp1["id"],
        "created_at": now - timedelta(days=8),
    }
    store["favorites"][fav1["id"]] = fav1
    store["favorites"][fav2["id"]] = fav2
    
    # Create activities
    act1 = {
        "id": str(uuid.uuid4()),
        "user_id": "user-001",
        "activity_type": "task_completed",
        "description": "Completed task: Dashboard Mockups Review",
        "entity_type": "task",
        "entity_id": task4["id"],
        "timestamp": now - timedelta(hours=5),
    }
    act2 = {
        "id": str(uuid.uuid4()),
        "user_id": "user-001",
        "activity_type": "task_assigned",
        "description": "New task assigned: Vulnerability Assessment Approval",
        "entity_type": "task",
        "entity_id": task5["id"],
        "timestamp": now - timedelta(days=2),
    }
    act3 = {
        "id": str(uuid.uuid4()),
        "user_id": "user-001",
        "activity_type": "chat_started",
        "description": "Started chat: Help with project timeline",
        "entity_type": "chat",
        "entity_id": chat1["id"],
        "timestamp": now - timedelta(days=3),
    }
    store["activities"][act1["id"]] = act1
    store["activities"][act2["id"]] = act2
    store["activities"][act3["id"]] = act3