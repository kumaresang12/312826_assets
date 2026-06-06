import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate, ChatMessageCreate
)

# Mock current user ID for this implementation
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else "Unknown"


def _get_project_count(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)


def _get_task_count_for_project(store: dict[str, Any], project_id: str) -> int:
    step_ids = {s["id"] for s in store["steps"].values() if s.get("project_id") == project_id}
    return sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    return {**client, "project_count": _get_project_count(store, client["id"])}


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "task_count": _get_task_count_for_project(store, project["id"])
    }


def _is_favorited(store: dict[str, Any], entity_type: str, entity_id: str) -> bool:
    for fav in store["favorites"].values():
        if fav.get("user_id") == CURRENT_USER_ID and fav.get("entity_type") == entity_type and fav.get("entity_id") == entity_id:
            return True
    return False


# Task Functions
def get_tasks(store: dict[str, Any], search: Optional[str], client_id: Optional[str],
              project_id: Optional[str], task_type: Optional[str], sort_by: str,
              order: str, page: int, page_size: int) -> dict:
    items = [t for t in store["tasks"].values() if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]
    
    if client_id:
        items = [t for t in items if t.get("client_id") == client_id]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    if task_type:
        items = [t for t in items if t.get("task_type") == task_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_tasks_grouped(store: dict[str, Any], search: Optional[str], client_id: Optional[str],
                      project_id: Optional[str], task_type: Optional[str],
                      page: int, page_size: int) -> dict:
    items = [t for t in store["tasks"].values() if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]
    
    if client_id:
        items = [t for t in items if t.get("client_id") == client_id]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    if task_type:
        items = [t for t in items if t.get("task_type") == task_type]
    
    client_groups: dict[str, dict] = {}
    for task in items:
        cid = task["client_id"]
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {}
            }
        
        pid = task["project_id"]
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "step_ids": set()
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append(task)
        client_groups[cid]["projects"][pid]["step_ids"].add(task["step_id"])
    
    clients_list = []
    for cg in client_groups.values():
        projects_list = []
        for pg in cg["projects"].values():
            projects_list.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(pg["step_ids"]),
                "task_count": len(pg["tasks"]),
                "tasks": pg["tasks"]
            })
        clients_list.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list
        })
    
    total_clients = len(clients_list)
    start = (page - 1) * page_size
    paginated_clients = clients_list[start:start + page_size]
    
    return {
        "clients": paginated_clients,
        "total_tasks": len(items),
        "total_clients": total_clients,
        "page": page,
        "page_size": page_size,
        "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if task and task.get("assigned_user_id") == CURRENT_USER_ID:
        return task
    return None


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != CURRENT_USER_ID:
        return None
    
    now = datetime.utcnow()
    task["status"] = data.status
    task["updated_at"] = now
    
    if data.status == "Completed":
        task["completed_at"] = now
        create_activity(store, "task_completed", f"Completed task: {task['step_name']}", "task", task_id)
    else:
        task["completed_at"] = None
    
    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    clients_seen = {}
    projects_seen = {}
    task_types_seen = set()
    
    for task in tasks:
        cid = task.get("client_id")
        if cid and cid not in clients_seen:
            clients_seen[cid] = {"id": cid, "name": task.get("client_name", "")}
        
        pid = task.get("project_id")
        if pid and pid not in projects_seen:
            projects_seen[pid] = {"id": pid, "name": task.get("project_name", "")}
        
        tt = task.get("task_type")
        if tt:
            task_types_seen.add(tt)
    
    return {
        "clients": list(clients_seen.values()),
        "projects": list(projects_seen.values()),
        "task_types": list(task_types_seen)
    }


# Client Functions
def get_clients(store: dict[str, Any], search: Optional[str], page: int, page_size: int) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("name", "")).lower()]
    
    items.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_client(store, c) for c in items[start:start + page_size]]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        return _enrich_client(store, client)
    return None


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
    if _get_project_count(store, client_id) > 0:
        return False
    del store["clients"][client_id]
    return True


# Project Functions
def get_projects(store: dict[str, Any], search: Optional[str], client_id: Optional[str],
                 status: Optional[str], sort_by: str, order: str, page: int, page_size: int) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in str(p.get("name", "")).lower()]
    
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    if status:
        items = [p for p in items if p.get("status") == status]
    
    enriched = [_enrich_project(store, p) for p in items]
    
    reverse = (order == "desc")
    enriched.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        return _enrich_project(store, project)
    return None


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    create_activity(store, "project_created", f"Created project: {record['name']}", "project", record_id)
    return _enrich_project(store, record)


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
    for step_id in step_ids:
        task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in task_ids:
            del store["tasks"][task_id]
        del store["steps"][step_id]
    
    del store["projects"][project_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    
    pending_tasks = sum(1 for t in tasks if t.get("status") == "Pending")
    
    today = date.today()
    completed_today = sum(
        1 for t in tasks
        if t.get("status") == "Completed" and t.get("completed_at") and t["completed_at"].date() == today
    )
    
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": active_projects,
        "total_clients": len(clients),
        "tasks_by_type": tasks_by_type
    }


def get_recent_activity(store: dict[str, Any], limit: int) -> dict:
    activities = [a for a in store["activities"].values() if a.get("user_id") == CURRENT_USER_ID]
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def create_activity(store: dict[str, Any], activity_type: str, description: str,
                    entity_type: str, entity_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


# Marketplace Functions
def get_marketplace_items(store: dict[str, Any], search: Optional[str], category: Optional[str],
                          sort_by: str, order: str, page: int, page_size: int) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = []
    for item in paginated:
        enriched.append({**item, "is_favorited": _is_favorited(store, "marketplace_item", item["id"])})
    
    return {
        "items": enriched,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if item:
        return {**item, "is_favorited": _is_favorited(store, "marketplace_item", item_id)}
    return None


# Favorite Functions
def get_favorites(store: dict[str, Any], entity_type: Optional[str], page: int, page_size: int) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == CURRENT_USER_ID]
    
    if entity_type:
        items = [f for f in items if f.get("entity_type") == entity_type]
    
    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)
    
    enriched = []
    for fav in items:
        entity_name = ""
        et = fav.get("entity_type")
        eid = fav.get("entity_id")
        if et == "client":
            entity = store["clients"].get(eid)
            entity_name = entity["name"] if entity else "Unknown"
        elif et == "project":
            entity = store["projects"].get(eid)
            entity_name = entity["name"] if entity else "Unknown"
        elif et == "marketplace_item":
            entity = store["marketplace_items"].get(eid)
            entity_name = entity["name"] if entity else "Unknown"
        enriched.append({**fav, "entity_name": entity_name})
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Any:
    et = data.entity_type
    eid = data.entity_id
    
    if et == "client" and eid not in store["clients"]:
        return None
    elif et == "project" and eid not in store["projects"]:
        return None
    elif et == "marketplace_item" and eid not in store["marketplace_items"]:
        return None
    
    for fav in store["favorites"].values():
        if fav.get("user_id") == CURRENT_USER_ID and fav.get("entity_type") == et and fav.get("entity_id") == eid:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    entity_name = ""
    if et == "client":
        entity_name = store["clients"][eid]["name"]
    elif et == "project":
        entity_name = store["projects"][eid]["name"]
    elif et == "marketplace_item":
        entity_name = store["marketplace_items"][eid]["name"]
    
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "entity_type": et,
        "entity_id": eid,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != CURRENT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat Functions
def get_chats(store: dict[str, Any], search: Optional[str], archived: bool, page: int, page_size: int) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == CURRENT_USER_ID]
    
    items = [c for c in items if c.get("is_archived", False) == archived]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("title", "")).lower()]
    
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    return {**chat, "messages": messages}


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    create_activity(store, "chat_started", f"Started chat: {record['title']}", "chat", record_id)
    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return False
    
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in msg_ids:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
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
        "content": f"Thank you for your message. I've received: \"{data.content[:100]}{'...' if len(data.content) > 100 else ''}\". How can I help you further?",
        "created_at": now + timedelta(milliseconds=100),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    chat["last_message_at"] = now
    chat["updated_at"] = now
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg
    }


# Notification Functions
def get_notifications(store: dict[str, Any], unread_only: bool, page: int, page_size: int) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID]
    
    unread_count = sum(1 for n in items if not n.get("is_read", False))
    
    if unread_only:
        items = [n for n in items if not n.get("is_read", False)]
    
    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "unread_count": unread_count,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification or notification.get("user_id") != CURRENT_USER_ID:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == CURRENT_USER_ID and not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# User Functions
def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Product Manager",
        "avatar_url": None
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    
    # Create user
    store["users"][CURRENT_USER_ID] = {
        "id": CURRENT_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Product Manager",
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
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "description": "Leading financial services company",
        "industry": "Finance",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=3),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthCare Plus",
        "description": "Healthcare technology innovator",
        "industry": "Healthcare",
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
        "description": "Complete digital overhaul of customer-facing systems",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile Banking App Redesign",
        "description": "Modernizing the mobile banking experience",
        "client_id": client2_id,
        "status": "Active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Patient Portal Enhancement",
        "description": "Improving patient engagement through digital tools",
        "client_id": client3_id,
        "status": "Active",
        "created_at": now - timedelta(days=15),
        "updated_at": now,
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Legacy System Migration",
        "description": "Migrating legacy systems to cloud infrastructure",
        "client_id": client1_id,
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
        "journey_id": None,
        "created_at": now - timedelta(days=27),
        "updated_at": now - timedelta(days=5),
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "UI/UX Design Review",
        "project_id": project1_id,
        "journey_id": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Security Assessment",
        "project_id": project2_id,
        "journey_id": None,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=2),
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Integration Testing",
        "project_id": project3_id,
        "journey_id": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Compliance Review",
        "project_id": project2_id,
        "journey_id": None,
        "created_at": now - timedelta(days=15),
        "updated_at": now,
    }
    
    # Create tasks
    task_data = [
        (step1_id, project1_id, client1_id, "Acme Corporation", "Digital Transformation Initiative", "Requirements Analysis", "Review", "Pending"),
        (step2_id, project1_id, client1_id, "Acme Corporation", "Digital Transformation Initiative", "UI/UX Design Review", "Approval", "Pending"),
        (step3_id, project2_id, client2_id, "Global Finance Inc", "Mobile Banking App Redesign", "Security Assessment", "Review", "Pending"),
        (step4_id, project3_id, client3_id, "HealthCare Plus", "Patient Portal Enhancement", "Integration Testing", "Input Required", "Pending"),
        (step5_id, project2_id, client2_id, "Global Finance Inc", "Mobile Banking App Redesign", "Compliance Review", "Approval", "Completed"),
    ]
    
    for i, (step_id, proj_id, cli_id, cli_name, proj_name, step_name, task_type, status) in enumerate(task_data):
        task_id = str(uuid.uuid4())
        completed_at = now - timedelta(hours=2) if status == "Completed" else None
        store["tasks"][task_id] = {
            "id": task_id,
            "step_id": step_id,
            "project_id": proj_id,
            "client_id": cli_id,
            "client_name": cli_name,
            "project_name": proj_name,
            "step_name": step_name,
            "task_type": task_type,
            "status": status,
            "assigned_user_id": CURRENT_USER_ID,
            "assigned_at": now - timedelta(days=5-i),
            "completed_at": completed_at,
            "created_at": now - timedelta(days=5-i),
            "updated_at": now - timedelta(hours=i),
        }
    
    # Create marketplace items
    marketplace_data = [
        ("AI Document Analyzer", "Automatically analyze and extract insights from documents using advanced AI", "AI Agents", 4.8, 15420, "Reinvention Labs"),
        ("Project Dashboard Template", "Pre-built dashboard template for project management", "Templates", 4.5, 8930, "Template Studio"),
        ("Slack Integration", "Connect your workspace with Slack for real-time notifications", "Integrations", 4.7, 22150, "Integration Hub"),
        ("Analytics Pro", "Advanced analytics and reporting capabilities", "Analytics", 4.6, 12340, "Data Insights Co"),
        ("Workflow Automator", "Automate repetitive tasks and workflows", "Automation", 4.9, 18760, "AutoFlow Inc"),
    ]
    
    for name, desc, category, rating, downloads, author in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "name": name,
            "description": desc,
            "category": category,
            "rating": rating,
            "downloads": downloads,
            "author": author,
            "icon_url": None,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=5),
        }
    
    # Create notifications
    notification_data = [
        ("New Task Assigned", "You have been assigned to review Requirements Analysis", "task_assigned", False, "task"),
        ("Task Completed", "Compliance Review has been marked as complete", "task_completed", True, "task"),
        ("Project Update", "Digital Transformation Initiative has new updates", "system", False, "project"),
        ("Team Mention", "You were mentioned in a discussion about Mobile Banking App", "mention", False, "project"),
    ]
    
    for title, message, ntype, is_read, entity_type in notification_data:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": CURRENT_USER_ID,
            "title": title,
            "message": message,
            "notification_type": ntype,
            "is_read": is_read,
            "entity_type": entity_type,
            "entity_id": str(uuid.uuid4()),
            "created_at": now - timedelta(hours=len(notification_data)),
        }
    
    # Create activities
    activity_data = [
        ("task_completed", "Completed task: Compliance Review", "task"),
        ("project_created", "Created project: Patient Portal Enhancement", "project"),
        ("task_assigned", "Assigned to: Requirements Analysis", "task"),
    ]
    
    for atype, desc, etype in activity_data:
        activity_id = str(uuid.uuid4())
        store["activities"][activity_id] = {
            "id": activity_id,
            "user_id": CURRENT_USER_ID,
            "activity_type": atype,
            "description": desc,
            "entity_type": etype,
            "entity_id": str(uuid.uuid4()),
            "created_at": now - timedelta(hours=len(activity_data)),
        }
    
    # Create a sample chat
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": CURRENT_USER_ID,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=1),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=1),
    }
    
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "Can you help me understand the project timeline?",
        "created_at": now - timedelta(hours=2),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "Of course! The Digital Transformation Initiative is planned for 6 months. We're currently in the requirements analysis phase, which should complete in 2 weeks.",
        "created_at": now - timedelta(hours=1, minutes=59),
    }