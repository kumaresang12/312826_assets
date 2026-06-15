import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate,
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _uuid() -> str:
    return str(uuid.uuid4())


# =============== TASK FUNCTIONS ===============

def get_tasks(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    task_types: List[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]

    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_ids:
        tasks = [t for t in tasks if t.get("client_id") in client_ids]
    if project_ids:
        tasks = [t for t in tasks if t.get("project_id") in project_ids]
    if task_types:
        tasks = [t for t in tasks if t.get("task_type") in task_types]
    if status:
        tasks = [t for t in tasks if t.get("status") == status]

    reverse = (order == "desc")
    tasks.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)

    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]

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
    if task and task.get("assigned_user_id") == user_id:
        return task
    return None


def update_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    task["status"] = status
    task["updated_at"] = _now()
    if status == "completed":
        task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    return task


def get_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    task_types: List[str] = None,
    clients_per_page: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]

    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_ids:
        tasks = [t for t in tasks if t.get("client_id") in client_ids]
    if project_ids:
        tasks = [t for t in tasks if t.get("project_id") in project_ids]
    if task_types:
        tasks = [t for t in tasks if t.get("task_type") in task_types]

    client_map = {}
    for task in tasks:
        cid = task["client_id"]
        if cid not in client_map:
            client_map[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {}
            }

        pid = task["project_id"]
        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set()
            }

        client_map[cid]["projects"][pid]["tasks"].append(task)
        client_map[cid]["projects"][pid]["steps"].add(task["step_id"])

    clients = []
    for cid, cdata in list(client_map.items())[:clients_per_page]:
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        clients.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })

    return {
        "clients": clients,
        "total_tasks": len(tasks),
        "total_clients": len(client_map),
    }


def get_task_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]

    clients_map = {}
    projects_map = {}
    task_types_set = set()

    for task in tasks:
        cid = task["client_id"]
        if cid not in clients_map:
            clients_map[cid] = {"id": cid, "name": task["client_name"]}

        pid = task["project_id"]
        if pid not in projects_map:
            projects_map[pid] = {"id": pid, "name": task["project_name"], "client_id": cid}

        task_types_set.add(task["task_type"])

    return {
        "clients": list(clients_map.values()),
        "projects": list(projects_map.values()),
        "task_types": list(task_types_set),
    }


# =============== CLIENT FUNCTIONS ===============

def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]

    items.sort(key=lambda c: c.get("name", "").lower())

    for client in items:
        client["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])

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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return client


def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    now = _now()
    record = {
        "id": _uuid(),
        **data.model_dump(),
        "project_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record["id"]] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = _now()
    client["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return client


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"

    has_projects = any(p.get("client_id") == client_id for p in store["projects"].values())
    if has_projects:
        return "has_projects"

    del store["clients"][client_id]
    return "deleted"


# =============== PROJECT FUNCTIONS ===============

def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    if status:
        items = [p for p in items if p.get("status") == status]

    for project in items:
        client = store["clients"].get(project["client_id"])
        project["client_name"] = client["name"] if client else "Unknown"
        steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
        step_ids = [s["id"] for s in steps]
        project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)

    reverse = (order == "desc")
    items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)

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


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project["client_id"])
    project["client_name"] = client["name"] if client else "Unknown"
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    step_ids = [s["id"] for s in steps]
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None

    now = _now()
    record = {
        "id": _uuid(),
        **data.model_dump(),
        "client_name": client["name"],
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record["id"]] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()

    client = store["clients"].get(project["client_id"])
    project["client_name"] = client["name"] if client else "Unknown"
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    step_ids = [s["id"] for s in steps]
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in steps_to_delete:
        tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in tasks_to_delete:
            del store["tasks"][task_id]
        del store["steps"][step_id]

    del store["projects"][project_id]
    return True


# =============== DASHBOARD FUNCTIONS ===============

def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")

    today = date.today()
    completed_today = sum(
        1 for t in tasks
        if t.get("status") == "completed" and t.get("completed_at") and t["completed_at"].date() == today
    )

    active_project_ids = set(t["project_id"] for t in tasks)
    active_projects = sum(
        1 for pid in active_project_ids
        if store["projects"].get(pid, {}).get("status") == "active"
    )

    client_ids = set(t["client_id"] for t in tasks)
    total_clients = len(client_ids)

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
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [a for a in store["activities"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    return {"items": activities[:limit]}


# =============== MARKETPLACE FUNCTIONS ===============

def get_marketplace_items(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    category: str = None,
    tag: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    if category:
        items = [i for i in items if i.get("category") == category]
    if tag:
        items = [i for i in items if tag in i.get("tags", [])]

    user_favorites = [f["item_id"] for f in store["favorites"].values()
                      if f.get("user_id") == user_id and f.get("item_type") == "marketplace_item"]

    for item in items:
        item["is_favorited"] = item["id"] in user_favorites

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)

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


def get_marketplace_item(store: dict[str, Any], item_id: str, user_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    user_favorites = [f["item_id"] for f in store["favorites"].values()
                      if f.get("user_id") == user_id and f.get("item_type") == "marketplace_item"]
    item["is_favorited"] = item["id"] in user_favorites
    return item


# =============== FAVORITE FUNCTIONS ===============

def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]

    for fav in items:
        fav["item_name"] = ""
        fav["item_description"] = None
        if fav["item_type"] == "project":
            proj = store["projects"].get(fav["item_id"])
            if proj:
                fav["item_name"] = proj.get("name", "")
                fav["item_description"] = proj.get("description")
        elif fav["item_type"] == "marketplace_item":
            mi = store["marketplace_items"].get(fav["item_id"])
            if mi:
                fav["item_name"] = mi.get("name", "")
                fav["item_description"] = mi.get("description")
        elif fav["item_type"] == "chat":
            chat = store["chats"].get(fav["item_id"])
            if chat:
                fav["item_name"] = chat.get("title", "")

    items.sort(key=lambda f: f.get("created_at") or "", reverse=True)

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


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate):
    existing = any(
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id and f.get("item_type") == data.item_type and f.get("item_id") == data.item_id
    )
    if existing:
        return "already_exists"

    item_name = ""
    item_description = None
    if data.item_type == "project":
        proj = store["projects"].get(data.item_id)
        if not proj:
            return "item_not_found"
        item_name = proj.get("name", "")
        item_description = proj.get("description")
    elif data.item_type == "marketplace_item":
        mi = store["marketplace_items"].get(data.item_id)
        if not mi:
            return "item_not_found"
        item_name = mi.get("name", "")
        item_description = mi.get("description")
    elif data.item_type == "chat":
        chat = store["chats"].get(data.item_id)
        if not chat:
            return "item_not_found"
        item_name = chat.get("title", "")

    record = {
        "id": _uuid(),
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "item_description": item_description,
        "created_at": _now(),
    }
    store["favorites"][record["id"]] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# =============== CHAT FUNCTIONS ===============

def get_chats(
    store: dict[str, Any],
    user_id: str,
    project_id: str = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]

    if not archived:
        items = [c for c in items if not c.get("is_archived")]
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]

    for chat in items:
        messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]]
        chat["message_count"] = len(messages)
        chat["last_message_at"] = max((m["created_at"] for m in messages), default=None) if messages else None

        if chat.get("project_id"):
            proj = store["projects"].get(chat["project_id"])
            chat["project_name"] = proj["name"] if proj else None
        else:
            chat["project_name"] = None

    items.sort(key=lambda c: c.get("updated_at") or "", reverse=True)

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


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")

    if chat.get("project_id"):
        proj = store["projects"].get(chat["project_id"])
        chat["project_name"] = proj["name"] if proj else None
    else:
        chat["project_name"] = None

    chat["messages"] = messages
    return chat


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate):
    if data.project_id:
        if data.project_id not in store["projects"]:
            return "project_not_found"

    now = _now()
    project_name = None
    if data.project_id:
        proj = store["projects"].get(data.project_id)
        project_name = proj["name"] if proj else None

    record = {
        "id": _uuid(),
        "user_id": user_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record["id"]] = record

    store["activities"][_uuid()] = {
        "id": _uuid(),
        "user_id": user_id,
        "activity_type": "chat_started",
        "description": f"Started chat: {record['title']}",
        "entity_type": "chat",
        "entity_id": record["id"],
        "timestamp": now,
    }

    return record


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    chat["message_count"] = len(messages)
    chat["last_message_at"] = max((m["created_at"] for m in messages), default=None) if messages else None

    if chat.get("project_id"):
        proj = store["projects"].get(chat["project_id"])
        chat["project_name"] = proj["name"] if proj else None
    else:
        chat["project_name"] = None

    return chat


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, content: str, agent_type: str = "auto"):
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return "chat_not_found"

    now = _now()

    user_msg = {
        "id": _uuid(),
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg["id"]] = user_msg

    assistant_content = f"Thank you for your message. I've processed your request using the {agent_type} agent. How can I help you further?"
    assistant_msg = {
        "id": _uuid(),
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_content,
        "created_at": now,
    }
    store["chat_messages"][assistant_msg["id"]] = assistant_msg

    chat["updated_at"] = now

    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


# =============== NOTIFICATION FUNCTIONS ===============

def get_notifications(
    store: dict[str, Any],
    user_id: str,
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]

    unread_count = sum(1 for n in items if not n.get("is_read"))

    if unread_only:
        items = [n for n in items if not n.get("is_read")]

    items.sort(key=lambda n: n.get("created_at") or "", reverse=True)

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


def mark_notification_read(store: dict[str, Any], notification_id: str, user_id: str) -> Optional[dict]:
    notif = store["notifications"].get(notification_id)
    if not notif or notif.get("user_id") != user_id:
        return None

    notif["is_read"] = True
    return notif


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for notif in store["notifications"].values():
        if notif.get("user_id") == user_id and not notif.get("is_read"):
            notif["is_read"] = True
            count += 1
    return {"updated_count": count}


# =============== USER FUNCTIONS ===============

def get_user_profile(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if user:
        return user
    return {
        "id": user_id,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Project Manager",
        "avatar_url": None,
    }


# =============== SEED DATA ===============

def seed_data() -> None:
    store = get_store()

    if store["users"]:
        return

    now = _now()
    user_id = "user-001"

    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    clients_data = [
        {"name": "Acme Corporation", "description": "Global manufacturing leader", "industry": "Manufacturing"},
        {"name": "TechStart Inc", "description": "Innovative tech startup", "industry": "Technology"},
        {"name": "Global Finance Ltd", "description": "International banking services", "industry": "Finance"},
        {"name": "Healthcare Plus", "description": "Healthcare solutions provider", "industry": "Healthcare"},
    ]

    client_ids = []
    for cdata in clients_data:
        cid = _uuid()
        store["clients"][cid] = {
            "id": cid,
            **cdata,
            "logo_url": None,
            "project_count": 0,
            "created_at": now - timedelta(days=90),
            "updated_at": now,
        }
        client_ids.append(cid)

    projects_data = [
        {"name": "Q4 Financial Audit", "description": "Annual financial review and compliance audit", "client_idx": 0, "status": "active"},
        {"name": "Digital Transformation", "description": "Enterprise-wide digital modernization initiative", "client_idx": 1, "status": "active"},
        {"name": "Risk Assessment 2024", "description": "Comprehensive risk evaluation", "client_idx": 2, "status": "active"},
        {"name": "HIPAA Compliance Review", "description": "Healthcare compliance verification", "client_idx": 3, "status": "on_hold"},
        {"name": "Process Optimization", "description": "Operational efficiency improvement", "client_idx": 0, "status": "completed"},
    ]

    project_ids = []
    for pdata in projects_data:
        pid = _uuid()
        client = store["clients"][client_ids[pdata["client_idx"]]]
        store["projects"][pid] = {
            "id": pid,
            "name": pdata["name"],
            "description": pdata["description"],
            "client_id": client["id"],
            "client_name": client["name"],
            "status": pdata["status"],
            "task_count": 0,
            "created_at": now - timedelta(days=60),
            "updated_at": now,
        }
        project_ids.append(pid)

    steps_data = [
        {"name": "Initial Review", "project_idx": 0, "order": 1},
        {"name": "Data Analysis", "project_idx": 0, "order": 2},
        {"name": "Final Approval", "project_idx": 0, "order": 3},
        {"name": "Requirements Gathering", "project_idx": 1, "order": 1},
        {"name": "Architecture Review", "project_idx": 1, "order": 2},
        {"name": "Risk Identification", "project_idx": 2, "order": 1},
        {"name": "Mitigation Planning", "project_idx": 2, "order": 2},
    ]

    step_ids = []
    for sdata in steps_data:
        sid = _uuid()
        store["steps"][sid] = {
            "id": sid,
            "name": sdata["name"],
            "project_id": project_ids[sdata["project_idx"]],
            "order": sdata["order"],
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
        step_ids.append(sid)

    tasks_data = [
        {"step_idx": 0, "task_type": "Review", "status": "pending"},
        {"step_idx": 0, "task_type": "Approval", "status": "pending"},
        {"step_idx": 1, "task_type": "Input Required", "status": "pending"},
        {"step_idx": 2, "task_type": "Approval", "status": "pending"},
        {"step_idx": 3, "task_type": "Review", "status": "completed"},
        {"step_idx": 4, "task_type": "Approval", "status": "pending"},
        {"step_idx": 5, "task_type": "Review", "status": "pending"},
        {"step_idx": 6, "task_type": "Input Required", "status": "pending"},
    ]

    for tdata in tasks_data:
        tid = _uuid()
        step = store["steps"][step_ids[tdata["step_idx"]]]
        project = store["projects"][step["project_id"]]
        client = store["clients"][project["client_id"]]

        completed_at = now if tdata["status"] == "completed" else None

        store["tasks"][tid] = {
            "id": tid,
            "step_id": step["id"],
            "step_name": step["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "client_id": client["id"],
            "client_name": client["name"],
            "task_type": tdata["task_type"],
            "status": tdata["status"],
            "assigned_user_id": user_id,
            "assigned_at": now - timedelta(days=7),
            "completed_at": completed_at,
            "created_at": now - timedelta(days=14),
            "updated_at": now,
        }

    marketplace_data = [
        {"name": "Audit Checklist Template", "category": "template", "description": "Comprehensive audit checklist for financial reviews", "tags": ["audit", "finance", "compliance"], "popularity": 150},
        {"name": "Risk Matrix Tool", "category": "tool", "description": "Interactive risk assessment and visualization tool", "tags": ["risk", "assessment", "matrix"], "popularity": 120},
        {"name": "Process Automation Framework", "category": "framework", "description": "Framework for automating repetitive business processes", "tags": ["automation", "workflow", "efficiency"], "popularity": 200},
        {"name": "Compliance Accelerator", "category": "accelerator", "description": "Fast-track compliance verification procedures", "tags": ["compliance", "regulatory", "accelerator"], "popularity": 180},
        {"name": "Data Migration Template", "category": "template", "description": "Template for planning and executing data migrations", "tags": ["data", "migration", "planning"], "popularity": 95},
    ]

    for mdata in marketplace_data:
        mid = _uuid()
        store["marketplace_items"][mid] = {
            "id": mid,
            **mdata,
            "long_description": f"Detailed description for {mdata['name']}. This item helps teams with {', '.join(mdata['tags'])} related activities.",
            "icon_url": None,
            "is_favorited": False,
            "created_at": now - timedelta(days=120),
            "updated_at": now,
        }

    chat_data = [
        {"title": "Project Planning Discussion", "project_id": project_ids[0]},
        {"title": "General Questions", "project_id": None},
    ]

    for cdata in chat_data:
        cid = _uuid()
        project_name = None
        if cdata["project_id"]:
            proj = store["projects"].get(cdata["project_id"])
            project_name = proj["name"] if proj else None

        store["chats"][cid] = {
            "id": cid,
            "user_id": user_id,
            "title": cdata["title"],
            "project_id": cdata["project_id"],
            "project_name": project_name,
            "is_archived": False,
            "message_count": 0,
            "last_message_at": None,
            "created_at": now - timedelta(days=5),
            "updated_at": now,
        }

    notifications_data = [
        {"title": "New Task Assigned", "message": "You have been assigned a new review task for Q4 Financial Audit", "notification_type": "task_assigned", "is_read": False},
        {"title": "Task Completed", "message": "Requirements Gathering task has been completed", "notification_type": "task_completed", "is_read": True},
        {"title": "System Update", "message": "The system will undergo maintenance this weekend", "notification_type": "system", "is_read": False},
        {"title": "Mention in Comment", "message": "Sarah mentioned you in a comment on Risk Assessment project", "notification_type": "mention", "is_read": False},
    ]

    for ndata in notifications_data:
        nid = _uuid()
        store["notifications"][nid] = {
            "id": nid,
            "user_id": user_id,
            **ndata,
            "entity_type": None,
            "entity_id": None,
            "created_at": now - timedelta(hours=idx * 6) if (idx := notifications_data.index(ndata)) else now,
        }

    activities_data = [
        {"activity_type": "task_completed", "description": "Completed Requirements Gathering review"},
        {"activity_type": "project_created", "description": "Created new project: Digital Transformation"},
        {"activity_type": "task_assigned", "description": "Assigned to Q4 Financial Audit review"},
        {"activity_type": "chat_started", "description": "Started chat: Project Planning Discussion"},
    ]

    for idx, adata in enumerate(activities_data):
        aid = _uuid()
        store["activities"][aid] = {
            "id": aid,
            "user_id": user_id,
            **adata,
            "entity_type": None,
            "entity_id": None,
            "timestamp": now - timedelta(hours=idx * 12),
        }