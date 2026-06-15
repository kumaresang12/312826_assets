"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.database import get_store
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate, ChatCreate
)


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _generate_id() -> str:
    return str(uuid.uuid4())


# Client operations
def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    """Create a new client."""
    # Check for duplicate name
    for client in store["clients"].values():
        if client["name"].lower() == data.name.lower():
            return None
    
    record_id = _generate_id()
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "industry": data.industry,
        "project_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    """Get a single client with computed project_count."""
    client = store["clients"].get(client_id)
    if not client:
        return None
    # Compute project count
    project_count = sum(1 for p in store["projects"].values() if p["client_id"] == client_id)
    return {**client, "project_count": project_count}


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get all clients with search and pagination."""
    items = list(store["clients"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Compute project counts
    for item in items:
        item["project_count"] = sum(1 for p in store["projects"].values() if p["client_id"] == item["id"])
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", "").lower())
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Union[dict, str, None]:
    """Update a client."""
    record = store["clients"].get(client_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if changing
    if "name" in update_data:
        for client in store["clients"].values():
            if client["id"] != client_id and client["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = _now()
    
    # Add project count for response
    record["project_count"] = sum(1 for p in store["projects"].values() if p["client_id"] == client_id)
    return record


def delete_client(store: dict[str, Any], client_id: str) -> str:
    """Delete a client."""
    if client_id not in store["clients"]:
        return "not_found"
    
    # Check for associated projects
    has_projects = any(p["client_id"] == client_id for p in store["projects"].values())
    if has_projects:
        return "has_projects"
    
    del store["clients"][client_id]
    return "success"


# Project operations
def create_project(store: dict[str, Any], data: ProjectCreate, user_id: str) -> Union[dict, str]:
    """Create a new project."""
    # Verify client exists
    if data.client_id not in store["clients"]:
        return "client_not_found"
    
    # Validate dates
    if data.start_date and data.end_date and data.end_date < data.start_date:
        return "invalid_dates"
    
    record_id = _generate_id()
    now = _now()
    client = store["clients"][data.client_id]
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client["name"],
        "status": data.status or "active",
        "start_date": data.start_date,
        "end_date": data.end_date,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Create activity log
    _create_activity(store, user_id, "project_created", f"Created project: {data.name}", "project", record_id)
    
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    """Get a single project."""
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    # Get client name
    client = store["clients"].get(project["client_id"])
    project["client_name"] = client["name"] if client else None
    return project


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get all projects with filters and pagination."""
    items = list(store["projects"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by client
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add client names
    for item in items:
        client = store["clients"].get(item["client_id"])
        item["client_name"] = client["name"] if client else None
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", "").lower())
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Union[dict, str, None]:
    """Update a project."""
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Get effective dates for validation
    start = update_data.get("start_date", record.get("start_date"))
    end = update_data.get("end_date", record.get("end_date"))
    if start and end and end < start:
        return "invalid_dates"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = _now()
    
    # Add client name for response
    client = store["clients"].get(record["client_id"])
    record["client_name"] = client["name"] if client else None
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    """Delete a project and cascade to steps and tasks."""
    if project_id not in store["projects"]:
        return False
    
    # Delete associated steps
    step_ids = [s["id"] for s in store["steps"].values() if s["project_id"] == project_id]
    for step_id in step_ids:
        # Delete tasks for this step
        task_ids = [t["id"] for t in store["worklist_tasks"].values() if t["step_id"] == step_id]
        for task_id in task_ids:
            del store["worklist_tasks"][task_id]
        del store["steps"][step_id]
    
    del store["projects"][project_id]
    return True


# Worklist Task operations
def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: list[str] = None, project_ids: list[str] = None,
                       task_types: list[str] = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    """Get worklist tasks for a user."""
    items = []
    
    for task in store["worklist_tasks"].values():
        if task["assigned_to_user_id"] != user_id:
            continue
        
        # Get related entities
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        
        project = store["projects"].get(step["project_id"])
        if not project:
            continue
        
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        
        enriched_task = {
            **task,
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_name": step["name"],
        }
        items.append(enriched_task)
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    # Filter by client IDs
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    # Filter by project IDs
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    # Filter by task types
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]
    
    # Filter by status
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
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                                client_ids: list[str] = None, project_ids: list[str] = None,
                                task_types: list[str] = None, clients_per_page: int = 10) -> dict:
    """Get worklist tasks grouped by client and project."""
    # Get all tasks for user
    all_tasks = get_worklist_tasks(
        store, user_id, search=search, client_ids=client_ids,
        project_ids=project_ids, task_types=task_types,
        page=1, page_size=10000
    )["items"]
    
    # Group by client
    clients_map = {}
    for task in all_tasks:
        client_id = task["client_id"]
        if client_id not in clients_map:
            clients_map[client_id] = {
                "client_id": client_id,
                "client_name": task["client_name"],
                "projects": {}
            }
        
        project_id = task["project_id"]
        if project_id not in clients_map[client_id]["projects"]:
            clients_map[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task["project_name"],
                "tasks": [],
                "step_ids": set()
            }
        
        clients_map[client_id]["projects"][project_id]["tasks"].append(task)
        clients_map[client_id]["projects"][project_id]["step_ids"].add(task["step_id"])
    
    # Build response
    clients_list = []
    for client_data in clients_map.values():
        projects_list = []
        for project_data in client_data["projects"].values():
            projects_list.append({
                "project_id": project_data["project_id"],
                "project_name": project_data["project_name"],
                "step_count": len(project_data["step_ids"]),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"]
            })
        
        clients_list.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list
        })
    
    # Sort and limit clients
    clients_list.sort(key=lambda c: c["client_name"].lower())
    clients_list = clients_list[:clients_per_page]
    
    return {
        "clients": clients_list,
        "total_tasks": len(all_tasks),
        "total_clients": len(clients_map)
    }


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single worklist task."""
    task = store["worklist_tasks"].get(task_id)
    if not task:
        return None
    
    # Get related entities
    step = store["steps"].get(task["step_id"])
    if not step:
        return None
    
    project = store["projects"].get(step["project_id"])
    if not project:
        return None
    
    client = store["clients"].get(project["client_id"])
    if not client:
        return None
    
    return {
        **task,
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_name": step["name"],
    }


def update_task_status(store: dict[str, Any], task_id: str, status: str, user_id: str) -> Optional[dict]:
    """Update task status."""
    task = store["worklist_tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    if status == "completed":
        task["completed_at"] = _now()
        _create_activity(store, user_id, "task_completed", f"Completed task", "task", task_id)
    else:
        task["completed_at"] = None
    
    return get_worklist_task(store, task_id)


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    """Get available filter options based on user's tasks."""
    clients = set()
    projects = {}
    task_types = set()
    
    for task in store["worklist_tasks"].values():
        if task["assigned_to_user_id"] != user_id:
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
        
        clients.add((client["id"], client["name"]))
        projects[project["id"]] = {"id": project["id"], "name": project["name"], "client_id": client["id"]}
        task_types.add(task["task_type"])
    
    return {
        "clients": [{"id": c[0], "name": c[1]} for c in sorted(clients, key=lambda x: x[1].lower())],
        "projects": sorted(projects.values(), key=lambda x: x["name"].lower()),
        "task_types": sorted(list(task_types))
    }


# Dashboard operations
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    """Get dashboard statistics."""
    tasks = list(store["worklist_tasks"].values())
    user_tasks = [t for t in tasks if t["assigned_to_user_id"] == user_id]
    
    pending_tasks = sum(1 for t in user_tasks if t["status"] == "pending")
    
    today = date.today()
    completed_today = sum(
        1 for t in user_tasks
        if t["status"] == "completed" and t.get("completed_at") and
        t["completed_at"].date() == today
    )
    
    active_projects = sum(1 for p in store["projects"].values() if p["status"] == "active")
    total_clients = len(store["clients"])
    
    tasks_by_type = {"review": 0, "approval": 0, "input_required": 0}
    for t in user_tasks:
        if t["status"] == "pending":
            task_type = t.get("task_type")
            if task_type in tasks_by_type:
                tasks_by_type[task_type] += 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    """Get recent activity for user."""
    activities = [a for a in store["activity_logs"].values() if a["user_id"] == user_id]
    activities.sort(key=lambda a: a["created_at"], reverse=True)
    return {"items": activities[:limit]}


def _create_activity(store: dict[str, Any], user_id: str, activity_type: str,
                     description: str, entity_type: str = None, entity_id: str = None) -> dict:
    """Create an activity log entry."""
    record_id = _generate_id()
    record = {
        "id": record_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": _now()
    }
    store["activity_logs"][record_id] = record
    return record


# Marketplace operations
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          page: int = 1, page_size: int = 12) -> dict:
    """Get marketplace items."""
    items = list(store["marketplace_items"].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort by downloads
    items.sort(key=lambda i: i.get("downloads", 0), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get a single marketplace item."""
    return store["marketplace_items"].get(item_id)


# Favorite operations
def get_favorites(store: dict[str, Any], user_id: str, entity_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    """Get user favorites."""
    items = [f for f in store["favorites"].values() if f["user_id"] == user_id]
    
    # Filter by entity type
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    # Add entity names
    for item in items:
        item["entity_name"] = _get_entity_name(store, item["entity_type"], item["entity_id"])
    
    # Sort by created_at
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate) -> Union[dict, str]:
    """Add a favorite."""
    # Validate entity exists
    entity = _get_entity(store, data.entity_type, data.entity_id)
    if not entity:
        return "entity_not_found"
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav["user_id"] == user_id and
            fav["entity_type"] == data.entity_type and
            fav["entity_id"] == data.entity_id):
            return "duplicate"
    
    record_id = _generate_id()
    record = {
        "id": record_id,
        "user_id": user_id,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "entity_name": _get_entity_name(store, data.entity_type, data.entity_id),
        "created_at": _now()
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    """Remove a favorite."""
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def _get_entity(store: dict[str, Any], entity_type: str, entity_id: str) -> Optional[dict]:
    """Get an entity by type and ID."""
    collection_map = {
        "project": "projects",
        "marketplace_item": "marketplace_items",
        "client": "clients"
    }
    collection = collection_map.get(entity_type)
    if not collection:
        return None
    return store[collection].get(entity_id)


def _get_entity_name(store: dict[str, Any], entity_type: str, entity_id: str) -> Optional[str]:
    """Get an entity name by type and ID."""
    entity = _get_entity(store, entity_type, entity_id)
    return entity.get("name") if entity else None


# Chat operations
def get_chats(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    """Get non-archived chats for user."""
    items = [c for c in store["chats"].values() if c["user_id"] == user_id and not c.get("is_archived", False)]
    
    # Add computed fields
    for item in items:
        messages = [m for m in store["chat_messages"].values() if m["chat_id"] == item["id"]]
        item["message_count"] = len(messages)
        item["last_message_at"] = max((m["created_at"] for m in messages), default=None) if messages else None
    
    # Sort by updated_at
    items.sort(key=lambda i: i.get("updated_at"), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_archived_chats(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    """Get archived chats for user."""
    items = [c for c in store["chats"].values() if c["user_id"] == user_id and c.get("is_archived", False)]
    
    # Add computed fields
    for item in items:
        messages = [m for m in store["chat_messages"].values() if m["chat_id"] == item["id"]]
        item["message_count"] = len(messages)
        item["last_message_at"] = max((m["created_at"] for m in messages), default=None) if messages else None
    
    # Sort by updated_at
    items.sort(key=lambda i: i.get("updated_at"), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Get a chat with its messages."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m["created_at"])
    
    return {
        **chat,
        "messages": messages
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> Union[dict, str]:
    """Create a new chat."""
    # Validate project if provided
    if data.project_id and data.project_id not in store["projects"]:
        return "project_not_found"
    
    record_id = _generate_id()
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][record_id] = record
    
    _create_activity(store, user_id, "chat_started", f"Started chat: {record['title']}", "chat", record_id)
    
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    """Delete a chat and its messages."""
    if chat_id not in store["chats"]:
        return False
    
    # Delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    for msg_id in message_ids:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    """Archive a chat."""
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    
    # Add computed fields
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    chat["message_count"] = len(messages)
    chat["last_message_at"] = max((m["created_at"] for m in messages), default=None) if messages else None
    
    return chat


# User operations
def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get the current user."""
    return store["users"].get(user_id)


# Notification operations
def get_notifications(store: dict[str, Any], user_id: str, unread_only: bool = False,
                      page: int = 1, page_size: int = 20) -> dict:
    """Get notifications for user."""
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    
    # Filter by read status
    if unread_only:
        items = [i for i in items if not i.get("is_read", False)]
    
    # Calculate unread count
    unread_count = sum(1 for n in store["notifications"].values()
                       if n["user_id"] == user_id and not n.get("is_read", False))
    
    # Sort by created_at
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "unread_count": unread_count,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Mark a notification as read."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    """Mark all notifications as read for a user."""
    count = 0
    for notification in store["notifications"].values():
        if notification["user_id"] == user_id and not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return count


# Seed data
def seed_data() -> None:
    """Populate the store with sample data."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    default_user_id = "00000000-0000-0000-0000-000000000001"
    
    # Create default user
    store["users"][default_user_id] = {
        "id": default_user_id,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now
    }
    
    # Create clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation", "description": "Global manufacturing company", "industry": "Manufacturing"},
        {"name": "TechStart Inc", "description": "Innovative tech startup", "industry": "Technology"},
        {"name": "Global Finance Ltd", "description": "International banking services", "industry": "Finance"},
        {"name": "HealthCare Plus", "description": "Healthcare provider network", "industry": "Healthcare"},
    ]
    
    for data in clients_data:
        client_id = _generate_id()
        client_ids.append(client_id)
        store["clients"][client_id] = {
            "id": client_id,
            **data,
            "project_count": 0,
            "created_at": now,
            "updated_at": now
        }
    
    # Create projects
    project_ids = []
    projects_data = [
        {"name": "Digital Transformation Initiative", "client_idx": 0, "status": "active"},
        {"name": "ERP Implementation", "client_idx": 0, "status": "active"},
        {"name": "Cloud Migration Project", "client_idx": 1, "status": "active"},
        {"name": "Mobile App Development", "client_idx": 1, "status": "on_hold"},
        {"name": "Risk Assessment Framework", "client_idx": 2, "status": "active"},
        {"name": "Patient Portal Upgrade", "client_idx": 3, "status": "completed"},
    ]
    
    for data in projects_data:
        project_id = _generate_id()
        project_ids.append(project_id)
        client_id = client_ids[data["client_idx"]]
        client = store["clients"][client_id]
        store["projects"][project_id] = {
            "id": project_id,
            "name": data["name"],
            "description": f"Project description for {data['name']}",
            "client_id": client_id,
            "client_name": client["name"],
            "status": data["status"],
            "start_date": date.today() - timedelta(days=30),
            "end_date": date.today() + timedelta(days=90),
            "created_at": now,
            "updated_at": now
        }
    
    # Create steps
    step_ids = []
    steps_data = [
        {"name": "Requirements Gathering", "project_idx": 0},
        {"name": "Solution Design", "project_idx": 0},
        {"name": "Implementation Phase 1", "project_idx": 0},
        {"name": "System Analysis", "project_idx": 1},
        {"name": "Data Migration Planning", "project_idx": 1},
        {"name": "Infrastructure Setup", "project_idx": 2},
        {"name": "Application Migration", "project_idx": 2},
        {"name": "UI/UX Design", "project_idx": 3},
        {"name": "Risk Identification", "project_idx": 4},
        {"name": "Portal Testing", "project_idx": 5},
    ]
    
    for idx, data in enumerate(steps_data):
        step_id = _generate_id()
        step_ids.append(step_id)
        store["steps"][step_id] = {
            "id": step_id,
            "name": data["name"],
            "project_id": project_ids[data["project_idx"]],
            "order_index": idx,
            "created_at": now,
            "updated_at": now
        }
    
    # Create worklist tasks
    tasks_data = [
        {"step_idx": 0, "task_type": "review", "status": "pending"},
        {"step_idx": 1, "task_type": "approval", "status": "pending"},
        {"step_idx": 2, "task_type": "input_required", "status": "pending"},
        {"step_idx": 3, "task_type": "review", "status": "completed"},
        {"step_idx": 4, "task_type": "approval", "status": "pending"},
        {"step_idx": 5, "task_type": "review", "status": "pending"},
        {"step_idx": 6, "task_type": "input_required", "status": "pending"},
        {"step_idx": 7, "task_type": "approval", "status": "pending"},
        {"step_idx": 8, "task_type": "review", "status": "pending"},
    ]
    
    for data in tasks_data:
        task_id = _generate_id()
        store["worklist_tasks"][task_id] = {
            "id": task_id,
            "step_id": step_ids[data["step_idx"]],
            "task_type": data["task_type"],
            "status": data["status"],
            "assigned_to_user_id": default_user_id,
            "assigned_at": now - timedelta(days=data["step_idx"]),
            "completed_at": now if data["status"] == "completed" else None,
            "created_at": now,
            "updated_at": now
        }
    
    # Create marketplace items
    marketplace_data = [
        {"name": "Agile Transformation Template", "category": "template", "tags": ["agile", "transformation"]},
        {"name": "Data Analytics Accelerator", "category": "accelerator", "tags": ["analytics", "data"]},
        {"name": "Project Assessment Tool", "category": "tool", "tags": ["assessment", "project"]},
        {"name": "Cloud Architecture Framework", "category": "framework", "tags": ["cloud", "architecture"]},
        {"name": "Risk Management Template", "category": "template", "tags": ["risk", "management"]},
    ]
    
    for data in marketplace_data:
        item_id = _generate_id()
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "name": data["name"],
            "description": f"A comprehensive {data['category']} for enterprise use",
            "category": data["category"],
            "icon_url": None,
            "tags": data["tags"],
            "author": "Consulting Team",
            "downloads": 100 + len(data["tags"]) * 50,
            "rating": 4.5,
            "created_at": now,
            "updated_at": now
        }
    
    # Create notifications
    notifications_data = [
        {"title": "New Task Assigned", "message": "You have been assigned to review Requirements Gathering", "type": "task_assigned"},
        {"title": "Project Update", "message": "Digital Transformation Initiative status changed to active", "type": "project_update"},
        {"title": "Task Completed", "message": "System Analysis review has been completed", "type": "task_completed"},
        {"title": "System Notice", "message": "Scheduled maintenance this weekend", "type": "system"},
    ]
    
    for data in notifications_data:
        notif_id = _generate_id()
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": default_user_id,
            "title": data["title"],
            "message": data["message"],
            "notification_type": data["type"],
            "is_read": False,
            "entity_type": None,
            "entity_id": None,
            "created_at": now
        }
    
    # Create sample chat
    chat_id = _generate_id()
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": default_user_id,
        "title": "Project Planning Discussion",
        "project_id": project_ids[0],
        "is_archived": False,
        "message_count": 2,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now
    }
    
    # Create chat messages
    msg1_id = _generate_id()
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "What are the key milestones for this project?",
        "created_at": now - timedelta(minutes=5)
    }
    
    msg2_id = _generate_id()
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "The key milestones include: 1) Requirements completion, 2) Design sign-off, 3) Phase 1 go-live, and 4) Final deployment.",
        "created_at": now - timedelta(minutes=4)
    }
    
    # Create activity logs
    _create_activity(store, default_user_id, "project_created", "Created project: Digital Transformation Initiative", "project", project_ids[0])
    _create_activity(store, default_user_id, "task_assigned", "Assigned to review Requirements Gathering", "task", list(store["worklist_tasks"].keys())[0])