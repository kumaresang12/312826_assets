import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    FavoriteCreate,
    ChatCreate, ChatMessageCreate,
)
from src.database import get_store

MOCK_USER_ID = "00000000-0000-0000-0000-000000000001"


# ============ CLIENT FUNCTIONS ============

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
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
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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
    record["updated_at"] = datetime.utcnow()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        delete_project(store, pid)
    
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("client_id") == client_id]
    for tid in task_ids:
        del store["tasks"][tid]
    
    del store["clients"][client_id]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    client_id = client["id"]
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    task_count = sum(1 for t in store["tasks"].values() if t.get("client_id") == client_id)
    return {**client, "project_count": project_count, "task_count": task_count}


# ============ PROJECT FUNCTIONS ============

def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    _add_activity(store, "project_created", "project", record_id, record["name"], f"Project '{record['name']}' was created")
    
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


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
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in step_ids:
        del store["steps"][sid]
    
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]
    
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["status"] = "archived"
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    project_id = project["id"]
    client_id = project.get("client_id")
    client = store["clients"].get(client_id, {})
    client_name = client.get("name", "")
    step_count = sum(1 for s in store["steps"].values() if s.get("project_id") == project_id)
    task_count = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return {**project, "client_name": client_name, "step_count": step_count, "task_count": task_count}


# ============ TASK FUNCTIONS ============

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def get_tasks(store: dict[str, Any], search: str = None, client_id: List[str] = None,
              project_id: List[str] = None, task_type: List[str] = None, status: str = None,
              sort_by: str = "assigned_at", order: str = "desc", page: int = 1,
              page_size: int = 10, group_by: str = None) -> dict:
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    record["status"] = data.status
    now = datetime.utcnow()
    record["updated_at"] = now
    
    if data.status == "completed":
        record["completed_at"] = now
        _add_activity(store, "task_completed", "task", task_id, record.get("step_name", "Task"), f"Task '{record.get('step_name', '')}' was completed")
    else:
        record["completed_at"] = None
    
    return record


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    client_ids = set()
    project_data = {}
    task_types_set = set()
    
    for task in tasks:
        client_ids.add(task.get("client_id"))
        pid = task.get("project_id")
        if pid:
            project_data[pid] = {
                "id": pid,
                "name": task.get("project_name", ""),
                "client_id": task.get("client_id", ""),
            }
        task_types_set.add(task.get("task_type"))
    
    clients = []
    for cid in client_ids:
        if cid and cid in store["clients"]:
            clients.append({"id": cid, "name": store["clients"][cid].get("name", "")})
    
    projects = list(project_data.values())
    task_types = [t for t in task_types_set if t]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types,
    }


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
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
    else:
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ FAVORITE FUNCTIONS ============

def get_favorites(store: dict[str, Any], item_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == MOCK_USER_ID]
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Any:
    item_type = data.item_type
    item_id = data.item_id
    
    if item_type == "project":
        if item_id not in store["projects"]:
            return None
    elif item_type == "marketplace_item":
        if item_id not in store["marketplace_items"]:
            return None
    elif item_type == "chat":
        if item_id not in store["chats"]:
            return None
    
    for fav in store["favorites"].values():
        if (fav.get("user_id") == MOCK_USER_ID and
            fav.get("item_type") == item_type and
            fav.get("item_id") == item_id):
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        **data.model_dump(),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return _enrich_favorite(store, record)


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def _enrich_favorite(store: dict[str, Any], favorite: dict) -> dict:
    item_type = favorite.get("item_type")
    item_id = favorite.get("item_id")
    item_name = ""
    
    if item_type == "project":
        project = store["projects"].get(item_id, {})
        item_name = project.get("name", "")
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id, {})
        item_name = item.get("name", "")
    elif item_type == "chat":
        chat = store["chats"].get(item_id, {})
        item_name = chat.get("title", "")
    
    return {**favorite, "item_name": item_name}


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
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("occurred_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def _add_activity(store: dict[str, Any], activity_type: str, entity_type: str,
                  entity_id: str, entity_name: str, description: str) -> None:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "description": description,
        "occurred_at": now,
    }
    store["activities"][record_id] = record


# ============ CHAT FUNCTIONS ============

def get_chats(store: dict[str, Any], project_id: str = None, archived: bool = False,
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == MOCK_USER_ID]
    
    items = [c for c in items if c.get("is_archived", False) == archived]
    
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or datetime.min, reverse=True)
    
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


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"], {})
        project_name = project.get("name")
    
    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    title = data.title if data.title else "New Chat"
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "title": title,
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    _add_activity(store, "chat_started", "chat", record_id, title, f"Chat '{title}' was started")
    
    return _enrich_chat(store, record)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    now = datetime.utcnow()
    
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{data.content[:50]}...' and I'm here to help with your Reinvention.AI platform needs.",
        "created_at": now + timedelta(seconds=1),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    chat["last_message_at"] = now + timedelta(seconds=1)
    chat["updated_at"] = now + timedelta(seconds=1)
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    chat_id = chat["id"]
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"], {})
        project_name = project.get("name")
    
    return {**chat, "message_count": message_count, "project_name": project_name}


# ============ NOTIFICATION FUNCTIONS ============

def get_notifications(store: dict[str, Any], unread_only: bool = False,
                      page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == MOCK_USER_ID]
    
    if unread_only:
        items = [n for n in items if not n.get("is_read", False)]
    
    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values()
                       if n.get("user_id") == MOCK_USER_ID and not n.get("is_read", False))
    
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
        "unread_count": unread_count,
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for n in store["notifications"].values():
        if n.get("user_id") == MOCK_USER_ID and not n.get("is_read", False):
            n["is_read"] = True
            count += 1
    return {"updated_count": count}


# ============ USER FUNCTIONS ============

def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(MOCK_USER_ID)
    if user:
        return user
    return {
        "id": MOCK_USER_ID,
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Platform User",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
    }


# ============ SEED DATA ============

def seed_data() -> None:
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    
    # Create mock user
    store["users"][MOCK_USER_ID] = {
        "id": MOCK_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now - timedelta(days=90),
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global manufacturing and technology conglomerate",
        "industry": "Manufacturing",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=30),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Innovations",
        "description": "Fast-growing SaaS startup in the fintech space",
        "industry": "Financial Technology",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=15),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Healthcare Partners",
        "description": "Healthcare consulting and services organization",
        "industry": "Healthcare",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation program for manufacturing operations",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "AI-Powered Customer Service",
        "description": "Implementation of AI chatbots and automated support systems",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Patient Data Analytics Platform",
        "description": "Building a comprehensive analytics platform for patient outcomes",
        "client_id": client3_id,
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now,
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Supply Chain Optimization",
        "description": "Optimizing supply chain processes using ML algorithms",
        "client_id": client1_id,
        "status": "completed",
        "created_at": now - timedelta(days=90),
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
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=35),
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Architecture Design",
        "project_id": project1_id,
        "order_index": 1,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=20),
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Chatbot Training",
        "project_id": project2_id,
        "order_index": 0,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=10),
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Data Integration",
        "project_id": project3_id,
        "order_index": 0,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=5),
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Dashboard Development",
        "project_id": project3_id,
        "order_index": 1,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "step_id": step1_id,
        "step_name": "Requirements Analysis",
        "task_type": "Review",
        "status": "pending",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "step_id": step2_id,
        "step_name": "Architecture Design",
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "client_id": client2_id,
        "client_name": "TechStart Innovations",
        "project_id": project2_id,
        "project_name": "AI-Powered Customer Service",
        "step_id": step3_id,
        "step_name": "Chatbot Training",
        "task_type": "Input Required",
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "client_id": client3_id,
        "client_name": "Global Healthcare Partners",
        "project_id": project3_id,
        "project_name": "Patient Data Analytics Platform",
        "step_id": step4_id,
        "step_name": "Data Integration",
        "task_type": "Review",
        "status": "completed",
        "assigned_at": now - timedelta(days=7),
        "completed_at": now,
        "created_at": now - timedelta(days=7),
        "updated_at": now,
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "client_id": client3_id,
        "client_name": "Global Healthcare Partners",
        "project_id": project3_id,
        "project_name": "Patient Data Analytics Platform",
        "step_id": step5_id,
        "step_name": "Dashboard Development",
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Customer Journey Mapper",
        "description": "AI-powered tool for mapping and optimizing customer journeys across touchpoints",
        "category": "ai_starter",
        "icon_url": None,
        "popularity_score": 156,
        "is_featured": True,
        "tags": ["customer experience", "AI", "analytics"],
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=10),
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Process Automation Template",
        "description": "Ready-to-use templates for automating common business processes",
        "category": "template",
        "icon_url": None,
        "popularity_score": 89,
        "is_featured": False,
        "tags": ["automation", "workflow", "efficiency"],
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Data Quality Analyzer",
        "description": "Comprehensive tool for analyzing and improving data quality across systems",
        "category": "tool",
        "icon_url": None,
        "popularity_score": 234,
        "is_featured": True,
        "tags": ["data quality", "analytics", "governance"],
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Salesforce Connector",
        "description": "Seamless integration with Salesforce CRM for data synchronization",
        "category": "integration",
        "icon_url": None,
        "popularity_score": 178,
        "is_featured": False,
        "tags": ["CRM", "integration", "Salesforce"],
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": MOCK_USER_ID,
        "title": "Digital Transformation Strategy Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": MOCK_USER_ID,
        "title": "AI Implementation Questions",
        "project_id": project2_id,
        "is_archived": False,
        "last_message_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key milestones for the digital transformation project?",
        "created_at": now - timedelta(hours=3),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The key milestones include: 1) Requirements gathering (Week 1-2), 2) Architecture design (Week 3-4), 3) Pilot implementation (Week 5-8), and 4) Full rollout (Week 9-12).",
        "created_at": now - timedelta(hours=2),
    }
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How should we approach training the AI chatbot?",
        "created_at": now - timedelta(days=1, hours=2),
    }
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "I recommend a phased approach: Start with FAQ-based responses, then incorporate customer interaction data, and finally implement continuous learning from live conversations.",
        "created_at": now - timedelta(days=1),
    }
    
    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": MOCK_USER_ID,
        "title": "New Task Assigned",
        "message": "You have been assigned a new review task for the Digital Transformation Initiative",
        "notification_type": "task_assigned",
        "is_read": False,
        "entity_type": "task",
        "entity_id": task1_id,
        "created_at": now - timedelta(hours=1),
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": MOCK_USER_ID,
        "title": "Project Update",
        "message": "Patient Data Analytics Platform has reached a new milestone",
        "notification_type": "project_update",
        "is_read": False,
        "entity_type": "project",
        "entity_id": project3_id,
        "created_at": now - timedelta(hours=5),
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": MOCK_USER_ID,
        "title": "Task Completed",
        "message": "Data Integration task has been marked as completed",
        "notification_type": "task_completed",
        "is_read": True,
        "entity_type": "task",
        "entity_id": task4_id,
        "created_at": now - timedelta(days=1),
    }
    
    # Create favorites
    fav1_id = str(uuid.uuid4())
    fav2_id = str(uuid.uuid4())
    
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": MOCK_USER_ID,
        "item_type": "project",
        "item_id": project1_id,
        "created_at": now - timedelta(days=10),
    }
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": MOCK_USER_ID,
        "item_type": "marketplace_item",
        "item_id": mp3_id,
        "created_at": now - timedelta(days=5),
    }
    
    # Create activities
    act1_id = str(uuid.uuid4())
    act2_id = str(uuid.uuid4())
    act3_id = str(uuid.uuid4())
    
    store["activities"][act1_id] = {
        "id": act1_id,
        "activity_type": "task_completed",
        "entity_type": "task",
        "entity_id": task4_id,
        "entity_name": "Data Integration",
        "description": "Task 'Data Integration' was completed",
        "occurred_at": now,
    }
    store["activities"][act2_id] = {
        "id": act2_id,
        "activity_type": "task_assigned",
        "entity_type": "task",
        "entity_id": task5_id,
        "entity_name": "Dashboard Development",
        "description": "Task 'Dashboard Development' was assigned",
        "occurred_at": now - timedelta(days=1),
    }
    store["activities"][act3_id] = {
        "id": act3_id,
        "activity_type": "project_created",
        "entity_type": "project",
        "entity_id": project3_id,
        "entity_name": "Patient Data Analytics Platform",
        "description": "Project 'Patient Data Analytics Platform' was created",
        "occurred_at": now - timedelta(days=20),
    }