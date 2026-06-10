import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List

from src.schemas import (
    TaskStatusUpdate, ClientCreate, ClientUpdate, ProjectCreate, ProjectUpdate,
    FavoriteCreate, ChatCreate, ChatUpdate, ChatMessageCreate,
)
from src.database import get_store

DEMO_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def _compute_project_count(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)


def _compute_task_count(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else ""


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "client_name": _get_client_name(store, task.get("client_id", "")),
        "project_name": _get_project_name(store, task.get("project_id", "")),
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "client_name": _get_client_name(store, project.get("client_id", "")),
        "task_count": _compute_task_count(store, project["id"]),
    }


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    return {
        **client,
        "project_count": _compute_project_count(store, client["id"]),
    }


# Task functions
def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: List[str] = None,
    project_id: List[str] = None,
    task_type: List[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [_enrich_task(store, t) for t in store["tasks"].values()]

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    if sort_by == "popularity":
        sort_by = "popularity_score"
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
        },
    }


def get_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_id: List[str] = None,
    project_id: List[str] = None,
    task_type: List[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [_enrich_task(store, t) for t in store["tasks"].values()]

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    client_map = {}
    for task in items:
        cid = task.get("client_id")
        pid = task.get("project_id")
        if cid not in client_map:
            client_map[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {},
            }
        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "tasks": [],
                "steps": set(),
            }
        client_map[cid]["projects"][pid]["tasks"].append(task)
        client_map[cid]["projects"][pid]["steps"].add(task.get("step_name", ""))

    clients_list = []
    for cid, cdata in client_map.items():
        projects_list = []
        for pid, pdata in cdata["projects"].items():
            projects_list.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        clients_list.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list,
        })

    total_clients = len(clients_list)
    total_tasks = len(items)
    start = (page - 1) * page_size
    paginated_clients = clients_list[start:start + page_size]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        },
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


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
    return _enrich_task(store, task)


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    client_ids = set(t.get("client_id") for t in tasks)
    project_ids = set(t.get("project_id") for t in tasks)
    task_types_set = set(t.get("task_type") for t in tasks)

    clients = [
        {"id": cid, "name": _get_client_name(store, cid)}
        for cid in client_ids if cid
    ]
    projects = [
        {"id": pid, "name": _get_project_name(store, pid), "client_id": store["projects"].get(pid, {}).get("client_id", "")}
        for pid in project_ids if pid
    ]
    task_types = [tt for tt in ["Review", "Approval", "Input Required"] if tt in task_types_set]

    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types,
    }


# Client functions
def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_client(store, c) for c in store["clients"].values()]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    items.sort(key=lambda i: i.get("name", ""))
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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return _enrich_client(store, client)


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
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
    return _enrich_client(store, record)


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    return _enrich_client(store, client)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    project_ids = [pid for pid, p in store["projects"].items() if p.get("client_id") == client_id]
    for pid in project_ids:
        task_ids = [tid for tid, t in store["tasks"].items() if t.get("project_id") == pid]
        for tid in task_ids:
            del store["tasks"][tid]
        del store["projects"][pid]
    del store["clients"][client_id]
    return True


# Project functions
def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [_enrich_project(store, p) for p in store["projects"].values()]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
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
        },
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "status": data.status or "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    task_ids = [tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]
    del store["projects"][project_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    today = date.today()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and (t["completed_at"].date() if isinstance(t["completed_at"], datetime) else t["completed_at"]) == today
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
    items = list(store["activities"].values())
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)
    return {"items": items[:limit]}


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    favorites = store["favorites"]
    fav_entity_ids = {f["entity_id"] for f in favorites.values() if f.get("entity_type") == "marketplace_item"}

    enriched = []
    for item in items:
        enriched.append({**item, "is_favorited": item["id"] in fav_entity_ids})

    if search:
        search_lower = search.lower()
        enriched = [
            i for i in enriched
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    if category:
        enriched = [i for i in enriched if i.get("category") == category]

    reverse = order == "desc"
    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
    enriched.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    favorites = store["favorites"]
    is_fav = any(
        f.get("entity_type") == "marketplace_item" and f.get("entity_id") == item_id
        for f in favorites.values()
    )
    return {**item, "is_favorited": is_fav}


# Favorite functions
def _get_entity_name(store: dict[str, Any], entity_type: str, entity_id: str) -> str:
    if entity_type == "project":
        entity = store["projects"].get(entity_id)
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
    elif entity_type == "chat":
        entity = store["chats"].get(entity_id)
    else:
        entity = None
    return entity.get("name") or entity.get("title") or "" if entity else ""


def get_favorites(store: dict[str, Any], entity_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["favorites"].values())

    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    enriched = []
    for item in items:
        enriched.append({
            **item,
            "entity_name": _get_entity_name(store, item.get("entity_type", ""), item.get("entity_id", "")),
        })

    enriched.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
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


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Any:
    entity_type = data.entity_type
    entity_id = data.entity_id

    if entity_type == "project" and entity_id not in store["projects"]:
        return None
    if entity_type == "marketplace_item" and entity_id not in store["marketplace_items"]:
        return None
    if entity_type == "chat" and entity_id not in store["chats"]:
        return None

    for f in store["favorites"].values():
        if f.get("entity_type") == entity_type and f.get("entity_id") == entity_id:
            return "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return {
        **record,
        "entity_name": _get_entity_name(store, entity_type, entity_id),
    }


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def _compute_chat_stats(store: dict[str, Any], chat_id: str) -> tuple:
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    message_count = len(messages)
    last_message_at = None
    if messages:
        last_message_at = max(m.get("created_at") for m in messages)
    return message_count, last_message_at


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count, last_message_at = _compute_chat_stats(store, chat["id"])
    return {
        **chat,
        "message_count": message_count,
        "last_message_at": last_message_at,
    }


def get_chats(store: dict[str, Any], search: str = None, archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_chat(store, c) for c in store["chats"].values()]

    items = [i for i in items if i.get("is_archived") == archived]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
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


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    return {
        **chat,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return _enrich_chat(store, record)


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    message_ids = [mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    del store["chats"][chat_id]
    return True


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
        "content": f"Thank you for your message. I'm an AI assistant here to help with your reinvention journey. How can I assist you further with '{data.content[:50]}...'?" if len(data.content) > 50 else f"Thank you for your message: '{data.content}'. How can I assist you further?",
        "created_at": now + timedelta(milliseconds=100),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg

    chat["updated_at"] = now

    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


# User functions
def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(DEMO_USER_ID)
    if user:
        return user
    return {
        "id": DEMO_USER_ID,
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Consultant",
        "avatar_url": None,
    }


# Notification functions
def get_notifications(store: dict[str, Any], unread_only: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())

    if unread_only:
        items = [i for i in items if not i.get("is_read")]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    unread_count = sum(1 for n in store["notifications"].values() if not n.get("is_read"))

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
        if not n.get("is_read"):
            n["is_read"] = True
            count += 1
    return {"updated_count": count}


# Seed data
def seed_data() -> None:
    store = get_store()

    if store["clients"]:
        return

    now = datetime.utcnow()

    # Users
    store["users"][DEMO_USER_ID] = {
        "id": DEMO_USER_ID,
        "name": "Sarah Chen",
        "email": "sarah.chen@reinvention.ai",
        "role": "Senior Consultant",
        "avatar_url": None,
    }

    # Clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global manufacturing company undergoing digital transformation",
        "industry": "Manufacturing",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Fast-growing SaaS startup scaling operations",
        "industry": "Technology",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Partners",
        "description": "Investment firm modernizing client services",
        "industry": "Financial Services",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }

    # Projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Supply Chain Optimization",
        "description": "End-to-end supply chain digitization initiative",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Customer Experience Platform",
        "description": "Building next-generation customer engagement platform",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=3),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Wealth Management Portal",
        "description": "Client-facing digital wealth management solution",
        "client_id": client3_id,
        "status": "active",
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Legacy System Migration",
        "description": "Migrating legacy ERP to cloud-native solution",
        "client_id": client1_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=10),
    }

    # Tasks
    task_data = [
        (project1_id, client1_id, "Requirements Analysis", "Review", "pending", 5),
        (project1_id, client1_id, "Architecture Design", "Approval", "pending", 3),
        (project1_id, client1_id, "Vendor Selection", "Input Required", "pending", 2),
        (project2_id, client2_id, "User Research Findings", "Review", "pending", 4),
        (project2_id, client2_id, "MVP Feature Set", "Approval", "completed", 6),
        (project2_id, client2_id, "Budget Allocation", "Input Required", "pending", 1),
        (project3_id, client3_id, "Security Assessment", "Review", "pending", 7),
        (project3_id, client3_id, "Compliance Review", "Approval", "pending", 5),
        (project3_id, client3_id, "Integration Specs", "Input Required", "completed", 8),
    ]

    for proj_id, cli_id, step, ttype, status, days_ago in task_data:
        task_id = str(uuid.uuid4())
        task_created = now - timedelta(days=days_ago)
        completed_at = now - timedelta(days=1) if status == "completed" else None
        store["tasks"][task_id] = {
            "id": task_id,
            "client_id": cli_id,
            "project_id": proj_id,
            "step_name": step,
            "task_type": ttype,
            "status": status,
            "assigned_at": task_created,
            "completed_at": completed_at,
            "created_at": task_created,
            "updated_at": now if status == "completed" else task_created,
        }

    # Marketplace Items
    marketplace_data = [
        ("AI Document Analyzer", "AI Tools", "Automatically extract insights from documents using advanced NLP", "Extract insights from documents", 150),
        ("Process Automation Suite", "Accelerators", "Pre-built workflows for common business processes", "Automate business processes", 120),
        ("Executive Dashboard Template", "Templates", "Ready-to-use dashboard for C-suite reporting", "C-suite reporting dashboard", 95),
        ("Salesforce Integration", "Integrations", "Seamless CRM integration with bidirectional sync", "CRM bidirectional sync", 180),
        ("Predictive Analytics Engine", "Analytics", "ML-powered forecasting and trend analysis", "ML forecasting and trends", 110),
    ]

    for name, category, desc, short_desc, score in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "name": name,
            "category": category,
            "description": desc,
            "short_description": short_desc,
            "icon_url": None,
            "popularity_score": score,
            "created_at": now - timedelta(days=60),
        }

    # Activities
    activity_data = [
        ("task_completed", "Completed MVP Feature Set review for TechStart Inc", "task", 1),
        ("task_assigned", "New task assigned: Security Assessment for Global Finance Partners", "task", 2),
        ("project_created", "Created project: Wealth Management Portal", "project", 3),
        ("chat_started", "Started conversation about supply chain optimization", "chat", 4),
        ("task_completed", "Completed Integration Specs for Global Finance Partners", "task", 5),
    ]

    for atype, desc, etype, hours_ago in activity_data:
        activity_id = str(uuid.uuid4())
        store["activities"][activity_id] = {
            "id": activity_id,
            "activity_type": atype,
            "description": desc,
            "entity_type": etype,
            "entity_id": None,
            "timestamp": now - timedelta(hours=hours_ago),
        }

    # Notifications
    notification_data = [
        ("New Task Assigned", "You have been assigned a new Review task for Acme Corporation", "task_assigned", False),
        ("Task Completed", "MVP Feature Set review has been marked as completed", "task_completed", True),
        ("Mention", "Sarah mentioned you in a comment on Security Assessment", "mention", False),
        ("System Update", "New AI Document Analyzer feature is now available", "system", False),
    ]

    for title, message, ntype, is_read in notification_data:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "title": title,
            "message": message,
            "notification_type": ntype,
            "is_read": is_read,
            "entity_type": None,
            "entity_id": None,
            "created_at": now - timedelta(hours=2),
        }

    # Chats
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "title": "Supply Chain Strategy Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=5),
    }

    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "What are the key considerations for optimizing our supply chain?",
        "created_at": now - timedelta(hours=6),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "Key considerations include demand forecasting accuracy, inventory optimization, supplier relationship management, and logistics efficiency. Would you like me to elaborate on any of these areas?",
        "created_at": now - timedelta(hours=5, minutes=59),
    }

    # Favorites
    first_marketplace_id = list(store["marketplace_items"].keys())[0]
    fav_id = str(uuid.uuid4())
    store["favorites"][fav_id] = {
        "id": fav_id,
        "entity_type": "marketplace_item",
        "entity_id": first_marketplace_id,
        "created_at": now - timedelta(days=3),
    }