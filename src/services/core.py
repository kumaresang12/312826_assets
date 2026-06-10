import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    TaskStatusUpdate,
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    InstallMarketplaceItem,
    FavoriteCreate,
    ChatCreate, ChatUpdate,
    ChatMessageCreate,
    UserProfileUpdate, UserPreferencesUpdate,
)

# Constants for mocked user
MOCK_USER_ID = "00000000-0000-0000-0000-000000000001"


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]
    
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    
    if status:
        items = [t for t in items if t.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "assigned_at":
        items.sort(key=lambda x: x.get("assigned_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda x: str(x.get(sort_by, "")).lower(), reverse=reverse)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination}


def get_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]
    
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    
    # Group by client
    clients_map: dict[str, dict] = {}
    for task in items:
        cid = task["client_id"]
        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }
        pid = task["project_id"]
        if pid not in clients_map[cid]["projects"]:
            clients_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        clients_map[cid]["projects"][pid]["tasks"].append(task)
        clients_map[cid]["projects"][pid]["steps"].add(task["step_id"])
    
    # Build response
    grouped_clients = []
    for client_data in clients_map.values():
        projects_list = []
        total_tasks = 0
        for proj_data in client_data["projects"].values():
            proj_tasks = proj_data["tasks"]
            projects_list.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_tasks),
                "tasks": proj_tasks,
            })
            total_tasks += len(proj_tasks)
        grouped_clients.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": total_tasks,
            "projects": projects_list,
        })
    
    total_clients = len(grouped_clients)
    total_all_tasks = sum(c["task_count"] for c in grouped_clients)
    
    pagination = _paginate(grouped_clients, page, page_size)
    start = (page - 1) * page_size
    paginated_clients = grouped_clients[start:start + page_size]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_all_tasks,
        "total_clients": total_clients,
        "pagination": pagination,
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()
    if data.status == "completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    clients_seen = {}
    projects_seen = {}
    task_types_seen = set()
    
    for task in tasks:
        cid = task["client_id"]
        if cid not in clients_seen:
            clients_seen[cid] = {"id": cid, "name": task["client_name"]}
        
        pid = task["project_id"]
        if pid not in projects_seen:
            projects_seen[pid] = {"id": pid, "name": task["project_name"], "client_id": cid}
        
        task_types_seen.add(task["task_type"])
    
    return {
        "clients": list(clients_seen.values()),
        "projects": list(projects_seen.values()),
        "task_types": list(task_types_seen),
    }


# Client Functions
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("name", "")).lower()]
    
    items.sort(key=lambda x: x.get("name", "").lower())
    
    # Compute project_count
    for client in items:
        count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
        client["project_count"] = count
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination}


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
        client["project_count"] = count
    return client


def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "project_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    record["project_count"] = count
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    del store["clients"][client_id]
    # Cascade delete projects
    projects_to_delete = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in projects_to_delete:
        del store["projects"][pid]
    return True


# Project Functions
def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    is_favorite: bool = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in str(p.get("name", "")).lower()]
    
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    
    if status:
        items = [p for p in items if p.get("status") == status]
    
    if is_favorite is not None:
        items = [p for p in items if p.get("is_favorite") == is_favorite]
    
    # Add client_name and task_count
    for project in items:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client["name"] if client else "Unknown"
        project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project["id"])
    
    reverse = (order == "desc")
    if sort_by in ["created_at", "updated_at"]:
        items.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda x: str(x.get(sort_by, "")).lower(), reverse=reverse)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client["name"] if client else "Unknown"
        project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_favorite": False,
        "client_name": client["name"] if client else "Unknown",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Add activity
    _create_activity(store, "project_created", f"Project Created: {record['name']}", 
                    f"New project '{record['name']}' was created", record_id, "project")
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client["name"] if client else "Unknown"
    record["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["is_favorite"] = not project.get("is_favorite", False)
    project["updated_at"] = datetime.utcnow()
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else "Unknown"
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    
    total_clients = len(clients)
    
    tasks_by_type = {
        "Review": sum(1 for t in tasks if t.get("task_type") == "Review"),
        "Approval": sum(1 for t in tasks if t.get("task_type") == "Approval"),
        "Input Required": sum(1 for t in tasks if t.get("task_type") == "Input Required"),
    }
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
    }


def _create_activity(store: dict[str, Any], activity_type: str, title: str, description: str, 
                    reference_id: str = None, reference_type: str = None) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "type": activity_type,
        "title": title,
        "description": description,
        "reference_id": reference_id,
        "reference_type": reference_type,
        "timestamp": datetime.utcnow(),
    }
    store["activities"][record_id] = record
    return record


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activities"].values())
    items.sort(key=lambda x: x.get("timestamp") or datetime.min, reverse=True)
    return {"items": items[:limit]}


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    is_featured: bool = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda x: x.get("popularity_score", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda x: str(x.get(sort_by, "")).lower(), reverse=reverse)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination}


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def install_marketplace_item(store: dict[str, Any], item_id: str, data: InstallMarketplaceItem) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "marketplace_item_id": item_id,
        "project_id": data.project_id,
        "installed_at": now,
    }
    store["installed_items"][record_id] = record
    
    # Increment install_count
    item = store["marketplace_items"].get(item_id)
    if item:
        item["install_count"] = item.get("install_count", 0) + 1
    
    return record


# Favorite Functions
def get_favorites(
    store: dict[str, Any],
    fav_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == MOCK_USER_ID]
    
    if fav_type:
        items = [f for f in items if f.get("type") == fav_type]
    
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination}


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Check for duplicates
    for fav in store["favorites"].values():
        if (fav.get("user_id") == MOCK_USER_ID and 
            fav.get("type") == data.type and 
            fav.get("reference_id") == data.reference_id):
            return fav
    
    # Validate reference exists and get name
    ref_name = "Unknown"
    if data.type == "project":
        ref = store["projects"].get(data.reference_id)
        if not ref:
            return None
        ref_name = ref.get("name", "Unknown")
    elif data.type == "marketplace_item":
        ref = store["marketplace_items"].get(data.reference_id)
        if not ref:
            return None
        ref_name = ref.get("name", "Unknown")
    elif data.type == "chat":
        ref = store["chats"].get(data.reference_id)
        if not ref:
            return None
        ref_name = ref.get("title", "Unknown")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "type": data.type,
        "reference_id": data.reference_id,
        "reference_name": ref_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat Functions
def get_chats(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    is_archived: bool = False,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == MOCK_USER_ID]
    
    items = [c for c in items if c.get("is_archived", False) == is_archived]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("title", "")).lower()]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    # Add project_name
    for chat in items:
        pid = chat.get("project_id")
        if pid:
            project = store["projects"].get(pid)
            chat["project_name"] = project["name"] if project else None
        else:
            chat["project_name"] = None
    
    reverse = (order == "desc")
    if sort_by in ["created_at", "updated_at"]:
        items.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda x: str(x.get(sort_by, "")).lower(), reverse=reverse)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination}


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if chat:
        pid = chat.get("project_id")
        if pid:
            project = store["projects"].get(pid)
            chat["project_name"] = project["name"] if project else None
        else:
            chat["project_name"] = None
    return chat


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None
    
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "title": data.title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    # Add activity
    _create_activity(store, "chat_created", f"Chat Created: {record['title']}", 
                    f"New chat '{record['title']}' was started", record_id, "chat")
    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    pid = record.get("project_id")
    if pid:
        project = store["projects"].get(pid)
        record["project_name"] = project["name"] if project else None
    else:
        record["project_name"] = None
    
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    # Delete associated messages
    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    return True


def toggle_chat_archive(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = not chat.get("is_archived", False)
    chat["updated_at"] = datetime.utcnow()
    
    pid = chat.get("project_id")
    if pid:
        project = store["projects"].get(pid)
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None
    
    return chat


def get_chat_messages(
    store: dict[str, Any],
    chat_id: str,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    items.sort(key=lambda x: x.get("created_at") or datetime.min)
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination}


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    
    # Update chat
    chat = store["chats"].get(chat_id)
    if chat:
        chat["message_count"] = chat.get("message_count", 0) + 1
        chat["last_message_at"] = now
        chat["updated_at"] = now
    
    return record


# Notification Functions
def get_notifications(
    store: dict[str, Any],
    is_read: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == MOCK_USER_ID]
    
    if is_read is not None:
        items = [n for n in items if n.get("is_read") == is_read]
    
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() 
                       if n.get("user_id") == MOCK_USER_ID and not n.get("is_read", False))
    
    pagination = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {"items": paginated, "pagination": pagination, "unread_count": unread_count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> int:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == MOCK_USER_ID and not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return count


# User Functions
def get_user_profile(store: dict[str, Any]) -> dict:
    profile = store["user_profiles"].get(MOCK_USER_ID)
    if not profile:
        profile = {
            "id": MOCK_USER_ID,
            "name": "John Doe",
            "email": "john.doe@reinvention.ai",
            "role": "Project Manager",
            "avatar_url": None,
        }
        store["user_profiles"][MOCK_USER_ID] = profile
    return profile


def update_user_profile(store: dict[str, Any], data: UserProfileUpdate) -> dict:
    profile = get_user_profile(store)
    for field, value in data.model_dump(exclude_unset=True).items():
        profile[field] = value
    return profile


def get_user_preferences(store: dict[str, Any]) -> dict:
    prefs = store["user_preferences"].get(MOCK_USER_ID)
    if not prefs:
        prefs = {
            "id": MOCK_USER_ID,
            "theme": "system",
            "notifications_enabled": True,
            "default_view": "flat",
        }
        store["user_preferences"][MOCK_USER_ID] = prefs
    return prefs


def update_user_preferences(store: dict[str, Any], data: UserPreferencesUpdate) -> dict:
    prefs = get_user_preferences(store)
    for field, value in data.model_dump(exclude_unset=True).items():
        prefs[field] = value
    return prefs


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create Clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "logo_url": None,
        "project_count": 0,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Industries",
        "description": "Innovative startup accelerator",
        "industry": "Venture Capital",
        "logo_url": None,
        "project_count": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Partners",
        "description": "International financial services firm",
        "industry": "Finance",
        "logo_url": None,
        "project_count": 0,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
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
        "status": "active",
        "is_favorite": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=2),
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "AI Automation Platform",
        "description": "Building intelligent automation workflows",
        "client_id": client1_id,
        "status": "active",
        "is_favorite": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(hours=5),
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Market Expansion Strategy",
        "description": "Strategic planning for new market entry",
        "client_id": client2_id,
        "status": "active",
        "is_favorite": False,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(hours=12),
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Risk Assessment Framework",
        "description": "Comprehensive risk management system",
        "client_id": client3_id,
        "status": "on_hold",
        "is_favorite": True,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create Tasks
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    
    task_data = [
        {"client_id": client1_id, "client_name": "Acme Corporation", "project_id": project1_id, 
         "project_name": "Digital Transformation Initiative", "step_id": step1_id, 
         "step_name": "Requirements Analysis", "task_type": "Review", "status": "pending",
         "assigned_at": now - timedelta(days=2)},
        {"client_id": client1_id, "client_name": "Acme Corporation", "project_id": project1_id,
         "project_name": "Digital Transformation Initiative", "step_id": step1_id,
         "step_name": "Requirements Analysis", "task_type": "Approval", "status": "pending",
         "assigned_at": now - timedelta(days=1)},
        {"client_id": client1_id, "client_name": "Acme Corporation", "project_id": project2_id,
         "project_name": "AI Automation Platform", "step_id": step2_id,
         "step_name": "Data Integration", "task_type": "Input Required", "status": "pending",
         "assigned_at": now - timedelta(hours=12)},
        {"client_id": client2_id, "client_name": "TechStart Industries", "project_id": project3_id,
         "project_name": "Market Expansion Strategy", "step_id": step2_id,
         "step_name": "Market Research", "task_type": "Review", "status": "completed",
         "assigned_at": now - timedelta(days=3), "completed_at": now - timedelta(hours=6)},
        {"client_id": client3_id, "client_name": "Global Finance Partners", "project_id": project4_id,
         "project_name": "Risk Assessment Framework", "step_id": step3_id,
         "step_name": "Risk Modeling", "task_type": "Approval", "status": "pending",
         "assigned_at": now - timedelta(hours=6)},
    ]
    
    for td in task_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            **td,
            "completed_at": td.get("completed_at"),
            "created_at": td["assigned_at"],
            "updated_at": now,
        }
    
    # Create Marketplace Items
    mp_items = [
        {"name": "Document Analyzer AI", "category": "ai_starter", 
         "description": "Automatically analyze and extract insights from documents using advanced AI",
         "short_description": "AI-powered document analysis",
         "is_featured": True, "popularity_score": 95, "install_count": 1250, "tags": ["AI", "Documents", "Analysis"]},
        {"name": "Workflow Automator", "category": "tool",
         "description": "Create automated workflows with drag-and-drop simplicity",
         "short_description": "No-code workflow automation",
         "is_featured": True, "popularity_score": 88, "install_count": 980, "tags": ["Automation", "Workflow", "No-Code"]},
        {"name": "Project Dashboard Template", "category": "template",
         "description": "Pre-built project management dashboard with customizable widgets",
         "short_description": "Ready-to-use project dashboard",
         "is_featured": False, "popularity_score": 72, "install_count": 560, "tags": ["Dashboard", "Template", "Projects"]},
        {"name": "Salesforce Integration", "category": "integration",
         "description": "Seamlessly connect with Salesforce CRM for bidirectional data sync",
         "short_description": "Salesforce CRM connector",
         "is_featured": False, "popularity_score": 65, "install_count": 430, "tags": ["CRM", "Integration", "Salesforce"]},
    ]
    
    for mp in mp_items:
        mp_id = str(uuid.uuid4())
        store["marketplace_items"][mp_id] = {
            "id": mp_id,
            **mp,
            "icon_url": None,
            "created_at": now - timedelta(days=60),
        }
    
    # Create Chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": MOCK_USER_ID,
        "title": "Digital Transformation Planning",
        "project_id": project1_id,
        "is_archived": False,
        "message_count": 3,
        "last_message_at": now - timedelta(hours=1),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=1),
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": MOCK_USER_ID,
        "title": "General Questions",
        "project_id": None,
        "is_archived": False,
        "message_count": 2,
        "last_message_at": now - timedelta(hours=3),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=3),
    }
    
    # Create Chat Messages
    messages = [
        {"chat_id": chat1_id, "role": "user", "content": "What are the key milestones for the digital transformation project?"},
        {"chat_id": chat1_id, "role": "assistant", "content": "Based on the project scope, the key milestones are: 1) Requirements gathering (Week 1-2), 2) System design (Week 3-4), 3) Development phase (Week 5-10), 4) Testing (Week 11-12), 5) Deployment (Week 13)."},
        {"chat_id": chat1_id, "role": "user", "content": "Can you elaborate on the testing phase?"},
        {"chat_id": chat2_id, "role": "user", "content": "How do I create a new project?"},
        {"chat_id": chat2_id, "role": "assistant", "content": "To create a new project, navigate to the Projects section and click the 'New Project' button. Fill in the project details including name, description, and assign it to a client."},
    ]
    
    for idx, msg in enumerate(messages):
        msg_id = str(uuid.uuid4())
        store["chat_messages"][msg_id] = {
            "id": msg_id,
            **msg,
            "created_at": now - timedelta(hours=10-idx),
        }
    
    # Create Notifications
    notifications = [
        {"type": "task_assigned", "title": "New Task Assigned", 
         "message": "You have been assigned a Review task for Digital Transformation Initiative",
         "is_read": False, "reference_type": "task"},
        {"type": "task_completed", "title": "Task Completed",
         "message": "Market Research review has been completed",
         "is_read": True, "reference_type": "task"},
        {"type": "system", "title": "System Maintenance",
         "message": "Scheduled maintenance will occur this weekend",
         "is_read": False, "reference_type": None},
    ]
    
    for idx, notif in enumerate(notifications):
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": MOCK_USER_ID,
            **notif,
            "reference_id": None,
            "created_at": now - timedelta(hours=idx*2),
        }
    
    # Create Activities
    activities = [
        {"type": "project_created", "title": "Project Created: Risk Assessment Framework",
         "description": "New project 'Risk Assessment Framework' was created", "reference_type": "project"},
        {"type": "task_completed", "title": "Task Completed: Market Research Review",
         "description": "Review task for Market Expansion Strategy was completed", "reference_type": "task"},
        {"type": "chat_created", "title": "Chat Created: Digital Transformation Planning",
         "description": "New chat 'Digital Transformation Planning' was started", "reference_type": "chat"},
    ]
    
    for idx, act in enumerate(activities):
        act_id = str(uuid.uuid4())
        store["activities"][act_id] = {
            "id": act_id,
            **act,
            "reference_id": None,
            "timestamp": now - timedelta(hours=idx*3),
        }
    
    # Initialize user profile and preferences
    store["user_profiles"][MOCK_USER_ID] = {
        "id": MOCK_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Project Manager",
        "avatar_url": None,
    }
    
    store["user_preferences"][MOCK_USER_ID] = {
        "id": MOCK_USER_ID,
        "theme": "system",
        "notifications_enabled": True,
        "default_view": "flat",
    }