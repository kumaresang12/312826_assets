import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate, ChatMessageCreate,
)

# Hardcoded current user ID for demo purposes
CURRENT_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def _now() -> datetime:
    return datetime.utcnow()


# ========== CLIENT FUNCTIONS ==========

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "industry": data.industry,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return _enrich_client(store, record)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or _now(), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_client(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    projects_to_delete = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for project_id in projects_to_delete:
        delete_project(store, project_id)
    
    # Delete tasks associated with this client
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("client_id") == client_id]
    for task_id in tasks_to_delete:
        del store["tasks"][task_id]
    
    del store["clients"][client_id]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ========== PROJECT FUNCTIONS ==========

def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    client = store["clients"].get(data.client_id, {})
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client.get("name", ""),
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Create activity
    _create_activity(store, "project_created", f"Project '{data.name}' was created", "project", record_id, data.name)
    
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: list[str] = None, sort_by: str = "updated_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") in status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in steps_to_delete:
        del store["steps"][step_id]
    
    # Delete tasks associated with this project
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for task_id in tasks_to_delete:
        del store["tasks"][task_id]
    
    # Update chats that reference this project
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["project_id"] = None
    
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["status"] = "Archived"
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    task_count = sum(1 for t in store["tasks"].values() if t.get("project_id") == project["id"])
    client = store["clients"].get(project.get("client_id"), {})
    return {
        **project,
        "client_name": client.get("name", ""),
        "task_count": task_count,
    }


# ========== TASK FUNCTIONS ==========

def get_tasks(store: dict[str, Any], search: str = None, client_name: list[str] = None,
              project_name: list[str] = None, task_type: list[str] = None,
              sort_by: str = "assigned_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by assigned user (hardcoded)
    items = [t for t in items if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    # Exclude tasks where project is archived
    archived_project_ids = {p["id"] for p in store["projects"].values() if p.get("status") == "Archived"}
    items = [t for t in items if t.get("project_id") not in archived_project_ids]
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    if client_name:
        items = [t for t in items if t.get("client_name") in client_name]
    
    if project_name:
        items = [t for t in items if t.get("project_name") in project_name]
    
    if task_type:
        items = [t for t in items if t.get("task_type") in task_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or _now(), reverse=reverse)
    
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


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_name: list[str] = None,
                      project_name: list[str] = None, task_type: list[str] = None,
                      page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    
    # Filter by assigned user
    items = [t for t in items if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    # Exclude tasks where project is archived
    archived_project_ids = {p["id"] for p in store["projects"].values() if p.get("status") == "Archived"}
    items = [t for t in items if t.get("project_id") not in archived_project_ids]
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    if client_name:
        items = [t for t in items if t.get("client_name") in client_name]
    
    if project_name:
        items = [t for t in items if t.get("project_name") in project_name]
    
    if task_type:
        items = [t for t in items if t.get("task_type") in task_type]
    
    # Group by client
    clients_map: dict[str, dict] = {}
    for task in items:
        cid = task.get("client_id")
        cname = task.get("client_name")
        pid = task.get("project_id")
        pname = task.get("project_name")
        
        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": cname,
                "project_count": 0,
                "task_count": 0,
                "projects_map": {},
            }
        
        clients_map[cid]["task_count"] += 1
        
        if pid not in clients_map[cid]["projects_map"]:
            clients_map[cid]["projects_map"][pid] = {
                "project_id": pid,
                "project_name": pname,
                "step_count": 0,
                "task_count": 0,
                "tasks": [],
                "steps_seen": set(),
            }
            clients_map[cid]["project_count"] += 1
        
        proj = clients_map[cid]["projects_map"][pid]
        proj["task_count"] += 1
        proj["tasks"].append(task)
        
        step_id = task.get("step_id")
        if step_id and step_id not in proj["steps_seen"]:
            proj["steps_seen"].add(step_id)
            proj["step_count"] += 1
    
    # Build final structure
    all_clients = []
    for cid, cdata in clients_map.items():
        projects = []
        for pid, pdata in cdata["projects_map"].items():
            projects.append({
                "project_id": pdata["project_id"],
                "project_name": pdata["project_name"],
                "step_count": pdata["step_count"],
                "task_count": pdata["task_count"],
                "tasks": pdata["tasks"],
            })
        all_clients.append({
            "client_id": cdata["client_id"],
            "client_name": cdata["client_name"],
            "project_count": cdata["project_count"],
            "task_count": cdata["task_count"],
            "projects": projects,
        })
    
    total_clients = len(all_clients)
    total_tasks = len(items)
    
    # Paginate by client
    start = (page - 1) * page_size
    paginated_clients = all_clients[start:start + page_size]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = data.status
    task["updated_at"] = _now()
    
    if data.status == "Completed":
        task["completed_at"] = _now()
        _create_activity(store, "task_completed", f"Task in '{task.get('project_name')}' was completed", 
                        "task", task_id, task.get("step_name", "Task"))
    else:
        task["completed_at"] = None
    
    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    items = list(store["tasks"].values())
    items = [t for t in items if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    clients = list(set(t.get("client_name") for t in items if t.get("client_name")))
    projects = list(set(t.get("project_name") for t in items if t.get("project_name")))
    task_types = ["Review", "Approval", "Input Required"]
    
    return {
        "clients": sorted(clients),
        "projects": sorted(projects),
        "task_types": task_types,
    }


# ========== DASHBOARD FUNCTIONS ==========

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "Completed")
    pending_tasks = total_tasks - completed_tasks
    
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "Active")
    total_clients = len(store["clients"])
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_type": tasks_by_type,
        "active_projects": active_projects,
        "total_clients": total_clients,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = [a for a in store["recent_activities"].values() if a.get("user_id") == CURRENT_USER_ID]
    activities.sort(key=lambda a: a.get("created_at") or _now(), reverse=True)
    return {"items": activities[:limit]}


def _create_activity(store: dict[str, Any], activity_type: str, description: str,
                     entity_type: str, entity_id: str, entity_name: str) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": _now(),
    }
    store["recent_activities"][record_id] = record
    return record


# ========== MARKETPLACE FUNCTIONS ==========

def get_marketplace_items(store: dict[str, Any], search: str = None, category: list[str] = None,
                          sort_by: str = "popularity", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") in category]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_marketplace_item(store, m) for m in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    record = store["marketplace_items"].get(item_id)
    if not record:
        return None
    return _enrich_marketplace_item(store, record)


def _enrich_marketplace_item(store: dict[str, Any], item: dict) -> dict:
    is_favorited = any(
        f.get("item_type") == "marketplace_item" and 
        f.get("item_id") == item["id"] and 
        f.get("user_id") == CURRENT_USER_ID
        for f in store["favorites"].values()
    )
    return {**item, "is_favorited": is_favorited}


# ========== FAVORITE FUNCTIONS ==========

def get_favorites(store: dict[str, Any], item_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == CURRENT_USER_ID]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    items.sort(key=lambda i: i.get("created_at") or _now(), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_favorite(store, f) for f in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Check if item exists
    item_name = ""
    if data.item_type == "project":
        item = store["projects"].get(data.item_id)
        if not item:
            return None
        item_name = item.get("name", "")
    elif data.item_type == "marketplace_item":
        item = store["marketplace_items"].get(data.item_id)
        if not item:
            return None
        item_name = item.get("name", "")
    elif data.item_type == "chat":
        item = store["chats"].get(data.item_id)
        if not item:
            return None
        item_name = item.get("title", "")
    
    # Check for duplicate
    for f in store["favorites"].values():
        if (f.get("user_id") == CURRENT_USER_ID and 
            f.get("item_type") == data.item_type and 
            f.get("item_id") == data.item_id):
            return None
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": _now(),
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != CURRENT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


def _enrich_favorite(store: dict[str, Any], fav: dict) -> dict:
    item_name = fav.get("item_name", "")
    item_type = fav.get("item_type")
    item_id = fav.get("item_id")
    
    if item_type == "project":
        item = store["projects"].get(item_id)
        if item:
            item_name = item.get("name", "")
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        if item:
            item_name = item.get("name", "")
    elif item_type == "chat":
        item = store["chats"].get(item_id)
        if item:
            item_name = item.get("title", "")
    
    return {**fav, "item_name": item_name}


# ========== CHAT FUNCTIONS ==========

def get_chats(store: dict[str, Any], search: str = None, archived: bool = False,
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == CURRENT_USER_ID]
    
    items = [c for c in items if c.get("is_archived", False) == archived]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("title", "").lower()]
    
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or _now(), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_chat(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        if project:
            project_name = project.get("name")
    
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    _create_activity(store, "chat_started", f"Started new chat '{record['title']}'", "chat", record_id, record["title"])
    
    return _enrich_chat(store, record)


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or _now())
    
    return {
        "chat": _enrich_chat(store, chat),
        "messages": messages,
    }


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    if data.title is not None:
        chat["title"] = data.title
    chat["updated_at"] = _now()
    
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    # Delete associated messages
    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in messages_to_delete:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    
    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = _now()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    # Create mock AI response
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I received your message: '{data.content[:50]}...'. This is a mock AI response.",
        "created_at": now + timedelta(milliseconds=100),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
    
    project_name = chat.get("project_name")
    if chat.get("project_id") and not project_name:
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project.get("name")
    
    return {
        **chat,
        "message_count": message_count,
        "project_name": project_name,
    }


# ========== USER FUNCTIONS ==========

def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    
    # Return default profile
    return {
        "id": CURRENT_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Senior Consultant",
        "avatar_url": None,
    }


# ========== NOTIFICATION FUNCTIONS ==========

def get_notifications(store: dict[str, Any], unread_only: bool = False,
                      page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID]
    
    if unread_only:
        items = [n for n in items if not n.get("is_read", False)]
    
    items.sort(key=lambda n: n.get("created_at") or _now(), reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() 
                      if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read", False))
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification or notification.get("user_id") != CURRENT_USER_ID:
        return None
    
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for n in store["notifications"].values():
        if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read", False):
            n["is_read"] = True
            count += 1
    
    return {"marked_count": count}


# ========== SEED DATA ==========

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = _now()
    
    # Create user
    store["users"][CURRENT_USER_ID] = {
        "id": CURRENT_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Senior Consultant",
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
        "description": "Global manufacturing and distribution company",
        "industry": "Manufacturing",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechFlow Systems",
        "description": "Enterprise software solutions provider",
        "industry": "Technology",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=2),
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Green Energy Partners",
        "description": "Renewable energy consulting firm",
        "industry": "Energy",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation program for operations",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "Active",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=1),
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Cloud Migration Project",
        "description": "Migration of on-premise systems to cloud infrastructure",
        "client_id": client2_id,
        "client_name": "TechFlow Systems",
        "status": "Active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(hours=12),
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Sustainability Roadmap",
        "description": "Development of comprehensive sustainability strategy",
        "client_id": client3_id,
        "client_name": "Green Energy Partners",
        "status": "Active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(hours=6),
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Supply Chain Optimization",
        "description": "Optimization of global supply chain processes",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "On Hold",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Analysis",
        "project_id": project1_id,
        "order_index": 0,
        "created_at": now - timedelta(days=27),
        "updated_at": now - timedelta(days=20),
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Solution Design",
        "project_id": project1_id,
        "order_index": 1,
        "created_at": now - timedelta(days=27),
        "updated_at": now - timedelta(days=15),
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Infrastructure Assessment",
        "project_id": project2_id,
        "order_index": 0,
        "created_at": now - timedelta(days=19),
        "updated_at": now - timedelta(days=10),
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Carbon Footprint Analysis",
        "project_id": project3_id,
        "order_index": 0,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=7),
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Strategy Development",
        "project_id": project3_id,
        "order_index": 1,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=3),
    }
    
    # Create tasks
    task_data = [
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project1_id, "project_name": "Digital Transformation Initiative",
            "step_id": step1_id, "step_name": "Requirements Analysis",
            "task_type": "Review", "status": "Mark as Completed",
            "assigned_at": now - timedelta(days=5),
        },
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project1_id, "project_name": "Digital Transformation Initiative",
            "step_id": step2_id, "step_name": "Solution Design",
            "task_type": "Approval", "status": "Mark as Completed",
            "assigned_at": now - timedelta(days=3),
        },
        {
            "client_id": client2_id, "client_name": "TechFlow Systems",
            "project_id": project2_id, "project_name": "Cloud Migration Project",
            "step_id": step3_id, "step_name": "Infrastructure Assessment",
            "task_type": "Input Required", "status": "Mark as Completed",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "client_id": client3_id, "client_name": "Green Energy Partners",
            "project_id": project3_id, "project_name": "Sustainability Roadmap",
            "step_id": step4_id, "step_name": "Carbon Footprint Analysis",
            "task_type": "Review", "status": "Completed",
            "assigned_at": now - timedelta(days=7),
            "completed_at": now - timedelta(days=2),
        },
        {
            "client_id": client3_id, "client_name": "Green Energy Partners",
            "project_id": project3_id, "project_name": "Sustainability Roadmap",
            "step_id": step5_id, "step_name": "Strategy Development",
            "task_type": "Approval", "status": "Mark as Completed",
            "assigned_at": now - timedelta(hours=12),
        },
    ]
    
    for td in task_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "assigned_user_id": CURRENT_USER_ID,
            "created_at": td["assigned_at"],
            "updated_at": now,
            **td,
        }
    
    # Create marketplace items
    marketplace_data = [
        {
            "name": "AI Document Analyzer",
            "description": "Automatically analyze and extract insights from documents using advanced AI",
            "category": "AI Starter",
            "icon_url": None,
            "tags": ["AI", "Documents", "Analysis"],
            "popularity": 150,
        },
        {
            "name": "Project Dashboard Template",
            "description": "Pre-built dashboard template for project tracking and reporting",
            "category": "Template",
            "icon_url": None,
            "tags": ["Dashboard", "Reporting", "Projects"],
            "popularity": 120,
        },
        {
            "name": "Workflow Automation Tool",
            "description": "Automate repetitive workflows with drag-and-drop simplicity",
            "category": "Tool",
            "icon_url": None,
            "tags": ["Automation", "Workflow", "Productivity"],
            "popularity": 200,
        },
        {
            "name": "Salesforce Integration",
            "description": "Seamlessly connect your platform with Salesforce CRM",
            "category": "Integration",
            "icon_url": None,
            "tags": ["CRM", "Salesforce", "Integration"],
            "popularity": 180,
        },
        {
            "name": "Sentiment Analysis Engine",
            "description": "Analyze customer feedback and social media sentiment in real-time",
            "category": "AI Starter",
            "icon_url": None,
            "tags": ["AI", "Sentiment", "Analytics"],
            "popularity": 95,
        },
    ]
    
    for md in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=5),
            **md,
        }
    
    # Create notifications
    notification_data = [
        {
            "title": "New Task Assigned",
            "message": "You have been assigned a new review task for Digital Transformation Initiative",
            "notification_type": "task_assigned",
            "is_read": False,
            "entity_type": "task",
            "entity_id": list(store["tasks"].keys())[0],
        },
        {
            "title": "Project Update",
            "message": "Cloud Migration Project has been updated with new milestones",
            "notification_type": "project_update",
            "is_read": False,
            "entity_type": "project",
            "entity_id": project2_id,
        },
        {
            "title": "Task Completed",
            "message": "Carbon Footprint Analysis task has been marked as completed",
            "notification_type": "task_completed",
            "is_read": True,
            "entity_type": "task",
            "entity_id": list(store["tasks"].keys())[3],
        },
        {
            "title": "System Maintenance",
            "message": "Scheduled maintenance will occur this weekend",
            "notification_type": "system",
            "is_read": True,
            "entity_type": None,
            "entity_id": None,
        },
    ]
    
    for i, nd in enumerate(notification_data):
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": CURRENT_USER_ID,
            "created_at": now - timedelta(hours=i * 6),
            **nd,
        }
    
    # Create recent activities
    activity_data = [
        {
            "activity_type": "task_assigned",
            "description": "New review task assigned for Digital Transformation Initiative",
            "entity_type": "task",
            "entity_id": list(store["tasks"].keys())[0],
            "entity_name": "Requirements Analysis",
        },
        {
            "activity_type": "project_created",
            "description": "Project 'Sustainability Roadmap' was created",
            "entity_type": "project",
            "entity_id": project3_id,
            "entity_name": "Sustainability Roadmap",
        },
        {
            "activity_type": "task_completed",
            "description": "Carbon Footprint Analysis task was completed",
            "entity_type": "task",
            "entity_id": list(store["tasks"].keys())[3],
            "entity_name": "Carbon Footprint Analysis",
        },
    ]
    
    for i, ad in enumerate(activity_data):
        activity_id = str(uuid.uuid4())
        store["recent_activities"][activity_id] = {
            "id": activity_id,
            "user_id": CURRENT_USER_ID,
            "created_at": now - timedelta(hours=i * 8),
            **ad,
        }
    
    # Create a sample chat
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": CURRENT_USER_ID,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=2),
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "Can you help me outline the key milestones for the digital transformation project?",
        "created_at": now - timedelta(hours=3),
    }
    
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "I'd be happy to help outline the key milestones. Based on typical digital transformation initiatives, here are the recommended phases:\n\n1. **Discovery & Assessment** (Weeks 1-4)\n2. **Strategy & Planning** (Weeks 5-8)\n3. **Implementation Phase 1** (Weeks 9-16)\n4. **Testing & Validation** (Weeks 17-20)\n5. **Go-Live & Optimization** (Weeks 21-24)\n\nWould you like me to elaborate on any of these phases?",
        "created_at": now - timedelta(hours=2, minutes=55),
    }