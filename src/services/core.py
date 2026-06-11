import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    FavoriteCreate,
    ChatCreate, ChatMessageCreate
)
from src.database import get_store

# Default user ID for demo purposes
DEFAULT_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


# ============ CLIENT FUNCTIONS ============

def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Add project_count
    for item in items:
        item["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == item["id"])
    
    items.sort(key=lambda i: i.get("name", "").lower())
    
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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return client


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    # Check unique name
    for c in store["clients"].values():
        if c.get("name", "").lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    record["project_count"] = 0
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[Any]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name if name is being changed
    if "name" in update_data and update_data["name"]:
        for c in store["clients"].values():
            if c["id"] != client_id and c.get("name", "").lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        delete_project(store, pid)
    
    # Delete tasks with this client
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("client_id") == client_id]
    for tid in task_ids:
        del store["tasks"][tid]
    
    del store["clients"][client_id]
    return True


# ============ PROJECT FUNCTIONS ============

def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Add client_name and task_count
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("name", "") if client else ""
        item["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == item["id"])
    
    # Sort
    if sort_by == "popularity":
        sort_by = "popularity_score"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("name", "") if client else ""
        project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Verify client exists
    if data.client_id not in store["clients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    # Add activity
    _add_activity(store, "project_created", f"Project '{data.name}' was created", "project", record_id)
    
    client = store["clients"].get(data.client_id)
    record["client_name"] = client.get("name", "") if client else ""
    record["task_count"] = 0
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client.get("name", "") if client else ""
    record["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete steps
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in step_ids:
        del store["steps"][sid]
    
    # Delete tasks with this project
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]
    
    # Update chats to remove project reference
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["project_id"] = None
    
    del store["projects"][project_id]
    return True


# ============ TASK FUNCTIONS ============

def _filter_tasks(store: dict[str, Any], search: str = None, client_id: list = None,
                  project_id: list = None, task_type: list = None, status: str = None) -> list:
    items = list(store["tasks"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    return items


def get_tasks(store: dict[str, Any], search: str = None, client_id: list = None,
              project_id: list = None, task_type: list = None, status: str = None,
              sort_by: str = "assigned_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = _filter_tasks(store, search, client_id, project_id, task_type, status)
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_id: list = None,
                      project_id: list = None, task_type: list = None,
                      page: int = 1, page_size: int = 10) -> dict:
    items = _filter_tasks(store, search, client_id, project_id, task_type, None)
    
    # Group by client
    clients_dict = {}
    for task in items:
        cid = task.get("client_id")
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {}
            }
        
        pid = task.get("project_id")
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "tasks": [],
                "steps": set()
            }
        
        clients_dict[cid]["projects"][pid]["tasks"].append(task)
        clients_dict[cid]["projects"][pid]["steps"].add(task.get("step_id"))
    
    # Build response
    grouped_clients = []
    for cid, client_data in clients_dict.items():
        projects = []
        for pid, proj_data in client_data["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"]
            })
        
        grouped_clients.append({
            "client_id": cid,
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects
        })
    
    total_tasks = len(items)
    total_clients = len(grouped_clients)
    
    # Paginate at client level
    start = (page - 1) * page_size
    paginated = grouped_clients[start:start + page_size]
    
    return {
        "items": paginated,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()
    
    if data.status == "completed":
        record["completed_at"] = datetime.utcnow()
        if old_status != "completed":
            _add_activity(store, "task_completed", f"Task '{record.get('step_name')}' was completed", "task", task_id)
    else:
        record["completed_at"] = None
    
    return record


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    clients_set = {}
    projects_set = {}
    task_types_set = set()
    
    for task in tasks:
        cid = task.get("client_id")
        if cid and cid not in clients_set:
            clients_set[cid] = task.get("client_name", "")
        
        pid = task.get("project_id")
        if pid and pid not in projects_set:
            projects_set[pid] = task.get("project_name", "")
        
        tt = task.get("task_type")
        if tt:
            task_types_set.add(tt)
    
    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_set.items()],
        "task_types": list(task_types_set)
    }


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    
    today = date.today()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "completed" and t.get("completed_at") and t["completed_at"].date() == today
    )
    
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_clients = len(clients)
    
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp", ""), reverse=True)
    return {"items": activities[:limit]}


def _add_activity(store: dict[str, Any], activity_type: str, description: str,
                  entity_type: str, entity_id: str) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": datetime.utcnow()
    }
    store["activities"][record_id] = record
    return record


# ============ MARKETPLACE FUNCTIONS ============

def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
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
        items = [i for i in items if i.get("category") == category]
    
    # Sort
    sort_field = "popularity_score" if sort_by == "popularity" else sort_by
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)
    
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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ FAVORITE FUNCTIONS ============

def get_favorites(store: dict[str, Any], item_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == DEFAULT_USER_ID]
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    # Resolve item_name
    for item in items:
        item["item_name"] = _resolve_favorite_name(store, item)
    
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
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


def _resolve_favorite_name(store: dict[str, Any], favorite: dict) -> str:
    item_type = favorite.get("item_type")
    item_id = favorite.get("item_id")
    
    if item_type == "project":
        project = store["projects"].get(item_id)
        return project.get("name", "") if project else ""
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item.get("name", "") if item else ""
    return ""


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Verify item exists
    if data.item_type == "project":
        if data.item_id not in store["projects"]:
            return None
    elif data.item_type == "marketplace_item":
        if data.item_id not in store["marketplace_items"]:
            return None
    
    # Check for duplicate
    for f in store["favorites"].values():
        if (f.get("user_id") == DEFAULT_USER_ID and
            f.get("item_type") == data.item_type and
            f.get("item_id") == data.item_id):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        **data.model_dump(),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    record["item_name"] = _resolve_favorite_name(store, record)
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != DEFAULT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ CHAT FUNCTIONS ============

def get_chats(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values()
             if c.get("user_id") == DEFAULT_USER_ID and not c.get("is_archived")]
    
    # Add message_count
    for item in items:
        item["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == item["id"])
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)
    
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


def get_archived_chats(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values()
             if c.get("user_id") == DEFAULT_USER_ID and c.get("is_archived")]
    
    for item in items:
        item["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == item["id"])
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)
    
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


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != DEFAULT_USER_ID:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at", ""))
    
    return {
        **chat,
        "messages": messages
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    # Verify project exists if provided
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    _add_activity(store, "chat_started", f"Chat '{record['title']}' was started", "chat", record_id)
    
    record["message_count"] = 0
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != DEFAULT_USER_ID:
        return False
    
    # Delete messages
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != DEFAULT_USER_ID:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != DEFAULT_USER_ID:
        return None
    
    now = datetime.utcnow()
    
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
    
    # Generate AI response
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{data.content[:100]}...' How can I help you further?",
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    # Update chat
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    
    # Auto-generate title if it's "New Chat" and this is the first message
    if chat.get("title") == "New Chat":
        chat["title"] = data.content[:50] + ("..." if len(data.content) > 50 else "")
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message
    }


# ============ USER FUNCTIONS ============

def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(DEFAULT_USER_ID)
    if user:
        return user
    return {
        "id": DEFAULT_USER_ID,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Project Manager",
        "avatar_url": None
    }


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create default user
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@company.com",
        "role": "Senior Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation", "description": "Global manufacturing company", "industry": "Manufacturing"},
        {"name": "TechStart Inc", "description": "Innovative tech startup", "industry": "Technology"},
        {"name": "Global Finance Ltd", "description": "International financial services", "industry": "Finance"},
        {"name": "HealthCare Plus", "description": "Healthcare solutions provider", "industry": "Healthcare"},
    ]
    
    for cd in clients_data:
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            **cd,
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
    
    # Create projects
    project_ids = []
    projects_data = [
        {"name": "ERP Implementation", "description": "Enterprise resource planning system rollout", "client_id": client_ids[0], "status": "active"},
        {"name": "Mobile App Development", "description": "Customer-facing mobile application", "client_id": client_ids[1], "status": "active"},
        {"name": "Data Migration", "description": "Legacy system data migration project", "client_id": client_ids[0], "status": "on_hold"},
        {"name": "Security Audit", "description": "Comprehensive security assessment", "client_id": client_ids[2], "status": "active"},
        {"name": "Cloud Migration", "description": "Move infrastructure to cloud", "client_id": client_ids[3], "status": "completed"},
    ]
    
    for pd in projects_data:
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            **pd,
            "created_at": now - timedelta(days=20),
            "updated_at": now,
        }
    
    # Create steps
    step_ids = []
    steps_data = [
        {"name": "Requirements Gathering", "project_id": project_ids[0], "order_index": 0},
        {"name": "Design Phase", "project_id": project_ids[0], "order_index": 1},
        {"name": "Development Sprint 1", "project_id": project_ids[1], "order_index": 0},
        {"name": "QA Testing", "project_id": project_ids[1], "order_index": 1},
        {"name": "Data Analysis", "project_id": project_ids[2], "order_index": 0},
        {"name": "Vulnerability Assessment", "project_id": project_ids[3], "order_index": 0},
    ]
    
    for sd in steps_data:
        sid = str(uuid.uuid4())
        step_ids.append(sid)
        store["steps"][sid] = {
            "id": sid,
            **sd,
            "created_at": now - timedelta(days=15),
            "updated_at": now,
        }
    
    # Create tasks
    tasks_data = [
        {"client_id": client_ids[0], "client_name": "Acme Corporation", "project_id": project_ids[0], "project_name": "ERP Implementation", "step_id": step_ids[0], "step_name": "Requirements Gathering", "task_type": "Review", "status": "pending"},
        {"client_id": client_ids[0], "client_name": "Acme Corporation", "project_id": project_ids[0], "project_name": "ERP Implementation", "step_id": step_ids[1], "step_name": "Design Phase", "task_type": "Approval", "status": "pending"},
        {"client_id": client_ids[1], "client_name": "TechStart Inc", "project_id": project_ids[1], "project_name": "Mobile App Development", "step_id": step_ids[2], "step_name": "Development Sprint 1", "task_type": "Input Required", "status": "pending"},
        {"client_id": client_ids[1], "client_name": "TechStart Inc", "project_id": project_ids[1], "project_name": "Mobile App Development", "step_id": step_ids[3], "step_name": "QA Testing", "task_type": "Review", "status": "completed"},
        {"client_id": client_ids[0], "client_name": "Acme Corporation", "project_id": project_ids[2], "project_name": "Data Migration", "step_id": step_ids[4], "step_name": "Data Analysis", "task_type": "Approval", "status": "pending"},
        {"client_id": client_ids[2], "client_name": "Global Finance Ltd", "project_id": project_ids[3], "project_name": "Security Audit", "step_id": step_ids[5], "step_name": "Vulnerability Assessment", "task_type": "Review", "status": "pending"},
    ]
    
    for td in tasks_data:
        tid = str(uuid.uuid4())
        completed_at = now - timedelta(hours=2) if td["status"] == "completed" else None
        store["tasks"][tid] = {
            "id": tid,
            **td,
            "assigned_user_id": DEFAULT_USER_ID,
            "assigned_at": now - timedelta(days=5),
            "completed_at": completed_at,
            "created_at": now - timedelta(days=10),
            "updated_at": now,
        }
    
    # Create marketplace items
    marketplace_data = [
        {"name": "Project Kickoff Template", "description": "Comprehensive template for project kickoff meetings including agenda, stakeholder mapping, and risk assessment", "category": "template", "popularity_score": 150, "is_featured": True},
        {"name": "Agile Sprint Accelerator", "description": "Pre-configured sprint planning and tracking tools with automated burndown charts", "category": "accelerator", "popularity_score": 200, "is_featured": True},
        {"name": "Risk Assessment Tool", "description": "Interactive risk identification and mitigation planning tool", "category": "tool", "popularity_score": 120, "is_featured": False},
        {"name": "Jira Integration", "description": "Seamless two-way sync with Jira for issue tracking", "category": "integration", "popularity_score": 180, "is_featured": True},
        {"name": "Budget Tracker Template", "description": "Financial tracking template with variance analysis", "category": "template", "popularity_score": 90, "is_featured": False},
    ]
    
    for md in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            **md,
            "icon_url": None,
            "created_at": now - timedelta(days=60),
            "updated_at": now,
        }
    
    # Create sample chats
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": DEFAULT_USER_ID,
        "title": "Help with ERP project timeline",
        "project_id": project_ids[0],
        "is_archived": False,
        "last_message_at": now - timedelta(hours=1),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=1),
    }
    
    # Add messages to chat
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "Can you help me understand the timeline for the ERP implementation project?",
        "created_at": now - timedelta(hours=2),
    }
    
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "Of course! The ERP Implementation project is currently in the Requirements Gathering phase. Based on the project plan, here's the timeline overview:\n\n1. Requirements Gathering: 2 weeks\n2. Design Phase: 3 weeks\n3. Development: 8 weeks\n4. Testing: 4 weeks\n5. Deployment: 2 weeks\n\nWould you like more details on any specific phase?",
        "created_at": now - timedelta(hours=1),
    }
    
    # Create sample activities
    activities_data = [
        {"activity_type": "task_assigned", "description": "Task 'Requirements Gathering' was assigned", "entity_type": "task", "entity_id": list(store["tasks"].keys())[0]},
        {"activity_type": "project_created", "description": "Project 'ERP Implementation' was created", "entity_type": "project", "entity_id": project_ids[0]},
        {"activity_type": "task_completed", "description": "Task 'QA Testing' was completed", "entity_type": "task", "entity_id": list(store["tasks"].keys())[3]},
        {"activity_type": "chat_started", "description": "Chat 'Help with ERP project timeline' was started", "entity_type": "chat", "entity_id": chat_id},
    ]
    
    for i, ad in enumerate(activities_data):
        aid = str(uuid.uuid4())
        store["activities"][aid] = {
            "id": aid,
            **ad,
            "timestamp": now - timedelta(hours=i * 3),
        }