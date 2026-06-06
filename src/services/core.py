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

# Mock current user ID
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _compute_project_count(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)


def _compute_task_count(store: dict[str, Any], project_id: str) -> int:
    step_ids = {s["id"] for s in store["steps"].values() if s.get("project_id") == project_id}
    return sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id", ""))
    project = store["projects"].get(step.get("project_id", "")) if step else None
    client = store["clients"].get(project.get("client_id", "")) if project else None
    return {
        **task,
        "step_name": step.get("name", "") if step else "",
        "project_id": project.get("id", "") if project else "",
        "project_name": project.get("name", "") if project else "",
        "client_id": client.get("id", "") if client else "",
        "client_name": client.get("name", "") if client else "",
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client_name = _get_client_name(store, project.get("client_id", ""))
    task_count = _compute_task_count(store, project["id"])
    return {**project, "client_name": client_name, "task_count": task_count}


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = _compute_project_count(store, client["id"])
    return {**client, "project_count": project_count}


# Task Functions
def get_tasks(store: dict[str, Any], search: Optional[str], client_id: Optional[str],
              project_id: Optional[str], task_type: Optional[str], sort_by: str,
              order: str, page: int, page_size: int) -> dict:
    tasks = [_enrich_task(store, t) for t in store["tasks"].values()
             if t.get("assigned_user_id") == CURRENT_USER_ID]

    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_id:
        tasks = [t for t in tasks if t.get("client_id") == client_id]
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    if task_type:
        tasks = [t for t in tasks if t.get("task_type") == task_type]

    reverse = (order == "desc")
    tasks.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)

    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]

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
    tasks = [_enrich_task(store, t) for t in store["tasks"].values()
             if t.get("assigned_user_id") == CURRENT_USER_ID]

    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_id:
        tasks = [t for t in tasks if t.get("client_id") == client_id]
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    if task_type:
        tasks = [t for t in tasks if t.get("task_type") == task_type]

    client_groups = {}
    for task in tasks:
        cid = task.get("client_id", "")
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {}
            }
        pid = task.get("project_id", "")
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "tasks": [],
                "step_ids": set()
            }
        client_groups[cid]["projects"][pid]["tasks"].append(task)
        client_groups[cid]["projects"][pid]["step_ids"].add(task.get("step_id", ""))

    clients_list = []
    for cid, cdata in client_groups.items():
        projects_list = []
        for pid, pdata in cdata["projects"].items():
            projects_list.append({
                "project_id": pdata["project_id"],
                "project_name": pdata["project_name"],
                "step_count": len(pdata["step_ids"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"]
            })
        clients_list.append({
            "client_id": cdata["client_id"],
            "client_name": cdata["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list
        })

    total_clients = len(clients_list)
    total_tasks = len(tasks)
    start = (page - 1) * page_size
    paginated_clients = clients_list[start:start + page_size]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "page": page,
        "page_size": page_size,
        "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != CURRENT_USER_ID:
        return None
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != CURRENT_USER_ID:
        return None

    now = datetime.utcnow()
    task["status"] = data.status
    task["updated_at"] = now

    if data.status == "Completed":
        task["completed_at"] = now
        _create_activity(store, "task_completed", f"Completed task", "task", task_id)
    else:
        task["completed_at"] = None

    return _enrich_task(store, task)


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = [_enrich_task(store, t) for t in store["tasks"].values()
             if t.get("assigned_user_id") == CURRENT_USER_ID]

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
    clients = [_enrich_client(store, c) for c in store["clients"].values()]

    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]

    clients.sort(key=lambda c: c.get("name", "").lower())

    total = len(clients)
    start = (page - 1) * page_size
    paginated = clients[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return _enrich_client(store, client)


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
    has_projects = any(p.get("client_id") == client_id for p in store["projects"].values())
    if has_projects:
        return False
    del store["clients"][client_id]
    return True


# Project Functions
def get_projects(store: dict[str, Any], search: Optional[str], client_id: Optional[str],
                 status: Optional[str], sort_by: str, order: str, page: int, page_size: int) -> dict:
    projects = [_enrich_project(store, p) for p in store["projects"].values()]

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]

    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]
    if status:
        projects = [p for p in projects if p.get("status") == status]

    reverse = (order == "desc")
    if sort_by == "client_name":
        projects.sort(key=lambda p: p.get("client_name", "").lower(), reverse=reverse)
    elif sort_by == "name":
        projects.sort(key=lambda p: p.get("name", "").lower(), reverse=reverse)
    else:
        projects.sort(key=lambda p: p.get(sort_by) or datetime.min, reverse=reverse)

    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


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
    _create_activity(store, "project_created", f"Created project {data.name}", "project", record_id)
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
    today = date.today()

    pending_tasks = sum(1 for t in tasks if t.get("status") == "Pending")
    completed_today = sum(1 for t in tasks if (
        t.get("status") == "Completed" and
        t.get("completed_at") and
        t["completed_at"].date() == today
    ))
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "Active")
    total_clients = len(store["clients"])

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type
    }


def get_recent_activity(store: dict[str, Any], limit: int) -> dict:
    activities = [a for a in store["activities"].values() if a.get("user_id") == CURRENT_USER_ID]
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def _create_activity(store: dict[str, Any], activity_type: str, description: str,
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

    user_favorites = {f["entity_id"] for f in store["favorites"].values()
                      if f.get("user_id") == CURRENT_USER_ID and f.get("entity_type") == "marketplace_item"}

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [{**i, "is_favorited": i["id"] in user_favorites} for i in paginated]

    return {
        "items": enriched,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    user_favorites = {f["entity_id"] for f in store["favorites"].values()
                      if f.get("user_id") == CURRENT_USER_ID and f.get("entity_type") == "marketplace_item"}
    return {**item, "is_favorited": item["id"] in user_favorites}


# Favorite Functions
def get_favorites(store: dict[str, Any], entity_type: Optional[str], page: int, page_size: int) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == CURRENT_USER_ID]

    if entity_type:
        favorites = [f for f in favorites if f.get("entity_type") == entity_type]

    enriched = []
    for f in favorites:
        entity_name = ""
        et = f.get("entity_type")
        eid = f.get("entity_id")
        if et == "client":
            entity = store["clients"].get(eid)
            entity_name = entity.get("name", "") if entity else ""
        elif et == "project":
            entity = store["projects"].get(eid)
            entity_name = entity.get("name", "") if entity else ""
        elif et == "marketplace_item":
            entity = store["marketplace_items"].get(eid)
            entity_name = entity.get("name", "") if entity else ""
        enriched.append({**f, "entity_name": entity_name})

    favorites = enriched
    favorites.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)

    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    entity_type = data.entity_type
    entity_id = data.entity_id

    if entity_type == "client" and entity_id not in store["clients"]:
        return None
    if entity_type == "project" and entity_id not in store["projects"]:
        return None
    if entity_type == "marketplace_item" and entity_id not in store["marketplace_items"]:
        return None

    existing = [f for f in store["favorites"].values()
                if f.get("user_id") == CURRENT_USER_ID and
                f.get("entity_type") == entity_type and
                f.get("entity_id") == entity_id]
    if existing:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record

    entity_name = ""
    if entity_type == "client":
        entity = store["clients"].get(entity_id)
        entity_name = entity.get("name", "") if entity else ""
    elif entity_type == "project":
        entity = store["projects"].get(entity_id)
        entity_name = entity.get("name", "") if entity else ""
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
        entity_name = entity.get("name", "") if entity else ""

    return {**record, "entity_name": entity_name}


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != CURRENT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat Functions
def get_chats(store: dict[str, Any], search: Optional[str], archived: bool, page: int, page_size: int) -> dict:
    chats = [c for c in store["chats"].values() if c.get("user_id") == CURRENT_USER_ID]

    chats = [c for c in chats if c.get("is_archived", False) == archived]

    if search:
        search_lower = search.lower()
        chats = [c for c in chats if search_lower in c.get("title", "").lower()]

    chats.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or datetime.min, reverse=True)

    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]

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
    _create_activity(store, "chat_started", f"Started chat: {record['title']}", "chat", record_id)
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
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != CURRENT_USER_ID:
        return None

    now = datetime.utcnow()

    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message

    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{data.content[:50]}...' and I'm here to help with your worklist tasks.",
        "created_at": now + timedelta(milliseconds=100),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    chat["last_message_at"] = now
    chat["updated_at"] = now

    return {
        "user_message": user_message,
        "assistant_message": assistant_message
    }


# Notification Functions
def get_notifications(store: dict[str, Any], unread_only: bool, page: int, page_size: int) -> dict:
    notifications = [n for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID]

    unread_count = sum(1 for n in notifications if not n.get("is_read", False))

    if unread_only:
        notifications = [n for n in notifications if not n.get("is_read", False)]

    notifications.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)

    total = len(notifications)
    start = (page - 1) * page_size
    paginated = notifications[start:start + page_size]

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
    for n in store["notifications"].values():
        if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read", False):
            n["is_read"] = True
            count += 1
    return {"updated_count": count}


# User Functions
def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Project Manager",
        "avatar_url": None
    }


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()

    if store["clients"]:
        return

    now = datetime.utcnow()

    user_id = CURRENT_USER_ID
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "description": "International financial services firm",
        "industry": "Finance",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthCare Plus",
        "description": "Healthcare technology innovator",
        "industry": "Healthcare",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }

    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Complete digital overhaul of legacy systems",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Customer-facing mobile application",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Risk Assessment Platform",
        "description": "AI-powered risk analysis system",
        "client_id": client2_id,
        "status": "Active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Patient Portal Upgrade",
        "description": "Enhanced patient engagement platform",
        "client_id": client3_id,
        "status": "On Hold",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3),
    }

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
        "updated_at": now - timedelta(days=27),
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Architecture Design",
        "project_id": project1_id,
        "journey_id": None,
        "created_at": now - timedelta(days=26),
        "updated_at": now - timedelta(days=26),
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "UI/UX Design Review",
        "project_id": project2_id,
        "journey_id": None,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=18),
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Model Training",
        "project_id": project3_id,
        "journey_id": None,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=12),
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Security Audit",
        "project_id": project3_id,
        "journey_id": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }

    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())

    store["tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "task_type": "Review",
        "status": "Pending",
        "assigned_user_id": user_id,
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "task_type": "Approval",
        "status": "Pending",
        "assigned_user_id": user_id,
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "task_type": "Input Required",
        "status": "Pending",
        "assigned_user_id": user_id,
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step4_id,
        "task_type": "Review",
        "status": "Completed",
        "assigned_user_id": user_id,
        "assigned_at": now - timedelta(days=4),
        "completed_at": now,
        "created_at": now - timedelta(days=4),
        "updated_at": now,
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step5_id,
        "task_type": "Approval",
        "status": "Pending",
        "assigned_user_id": user_id,
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }

    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Smart Document Analyzer",
        "description": "AI-powered document analysis and extraction tool",
        "category": "AI Agents",
        "rating": 4.8,
        "downloads": 15420,
        "author": "Reinvention Labs",
        "icon_url": None,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Comprehensive project management dashboard",
        "category": "Templates",
        "rating": 4.5,
        "downloads": 8930,
        "author": "Template Masters",
        "icon_url": None,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=10),
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "description": "Seamless Slack notifications and commands",
        "category": "Integrations",
        "rating": 4.7,
        "downloads": 22150,
        "author": "Integration Hub",
        "icon_url": None,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=2),
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Workflow Automator",
        "description": "Automate repetitive tasks with smart triggers",
        "category": "Automation",
        "rating": 4.6,
        "downloads": 12780,
        "author": "AutoFlow Inc",
        "icon_url": None,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }

    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())

    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user_id,
        "title": "New Task Assigned",
        "message": "You have been assigned a new review task for Requirements Analysis",
        "notification_type": "task_assigned",
        "is_read": False,
        "entity_type": "task",
        "entity_id": task1_id,
        "created_at": now - timedelta(hours=2),
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user_id,
        "title": "Task Completed",
        "message": "Model Training review has been completed",
        "notification_type": "task_completed",
        "is_read": True,
        "entity_type": "task",
        "entity_id": task4_id,
        "created_at": now - timedelta(hours=1),
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user_id,
        "title": "System Update",
        "message": "New features have been added to the platform",
        "notification_type": "system",
        "is_read": False,
        "entity_type": None,
        "entity_id": None,
        "created_at": now - timedelta(minutes=30),
    }

    activity1_id = str(uuid.uuid4())
    activity2_id = str(uuid.uuid4())

    store["activities"][activity1_id] = {
        "id": activity1_id,
        "user_id": user_id,
        "activity_type": "task_completed",
        "description": "Completed Model Training review",
        "entity_type": "task",
        "entity_id": task4_id,
        "created_at": now - timedelta(hours=1),
    }
    store["activities"][activity2_id] = {
        "id": activity2_id,
        "user_id": user_id,
        "activity_type": "project_created",
        "description": "Created project Risk Assessment Platform",
        "entity_type": "project",
        "entity_id": project3_id,
        "created_at": now - timedelta(days=15),
    }

    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=3),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(hours=3),
    }

    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())

    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key milestones for the Digital Transformation project?",
        "created_at": now - timedelta(hours=4),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The key milestones include: 1) Requirements gathering (Week 1-2), 2) Architecture design (Week 3-4), 3) Development phase (Week 5-12), 4) Testing (Week 13-14), 5) Deployment (Week 15).",
        "created_at": now - timedelta(hours=3),
    }