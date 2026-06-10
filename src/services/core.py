import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate, ChatMessageCreate,
    TaskStatusUpdate,
)
from src.database import get_store

MOCK_USER_ID = "00000000-0000-0000-0000-000000000001"


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_name: Optional[list[str]] = None,
    project_name: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    view: str = "flat",
) -> dict:
    items = list(store["tasks"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    if client_name:
        items = [i for i in items if i.get("client_name") in client_name]

    if project_name:
        items = [i for i in items if i.get("project_name") in project_name]

    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    reverse = (order == "desc")
    if sort_by == "popularity":
        sort_by = "popularity_score"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    task["status"] = data.status
    now = datetime.utcnow()
    if data.status == "Completed":
        task["completed_at"] = now
    else:
        task["completed_at"] = None
    task["updated_at"] = now
    _create_activity(store, "task_completed" if data.status == "Completed" else "task_assigned",
                     f"Task status changed to {data.status}", "task", task_id, task.get("step_name", "Task"))
    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    clients_map = {}
    projects_map = {}
    task_types_set = set()

    for task in tasks:
        client_id = task.get("client_id")
        client_name = task.get("client_name")
        if client_id and client_name:
            clients_map[client_id] = {"id": client_id, "name": client_name}

        project_id = task.get("project_id")
        project_name = task.get("project_name")
        if project_id and project_name:
            projects_map[project_id] = {"id": project_id, "name": project_name}

        tt = task.get("task_type")
        if tt:
            task_types_set.add(tt)

    return {
        "clients": list(clients_map.values()),
        "projects": list(projects_map.values()),
        "task_types": list(task_types_set),
    }


# Client Functions
def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    for item in items:
        item["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == item["id"])
        item["task_count"] = sum(1 for t in store["tasks"].values() if t.get("client_id") == item["id"])

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    client["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    client["task_count"] = sum(1 for t in store["tasks"].values() if t.get("client_id") == client_id)
    return client


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    for c in store["clients"].values():
        if c.get("name", "").lower() == data.name.lower():
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "project_count": 0,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[Any]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        for c in store["clients"].values():
            if c["id"] != client_id and c.get("name", "").lower() == update_data["name"].lower():
                return "duplicate"
    for field, value in update_data.items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    client["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    client["task_count"] = sum(1 for t in store["tasks"].values() if t.get("client_id") == client_id)
    return client


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    del store["clients"][client_id]
    projects_to_delete = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in projects_to_delete:
        delete_project(store, pid)
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("client_id") == client_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    return True


# Project Functions
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("name") if client else "Unknown"
        item["step_count"] = sum(1 for s in store["steps"].values() if s.get("project_id") == item["id"])
        item["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == item["id"])

    reverse = (order == "desc")
    if sort_by == "client_name":
        items.sort(key=lambda i: i.get("client_name", "") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else "Unknown"
    project["step_count"] = sum(1 for s in store["steps"].values() if s.get("project_id") == project_id)
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client.get("name"),
        "step_count": 0,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    _create_activity(store, "project_created", f"Project '{data.name}' created", "project", record_id, data.name)
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else "Unknown"
    project["step_count"] = sum(1 for s in store["steps"].values() if s.get("project_id") == project_id)
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    _create_activity(store, "project_updated", f"Project '{project.get('name')}' updated", "project", project_id, project.get("name", ""))
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in steps_to_delete:
        del store["steps"][sid]
    tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["project_id"] = None
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["status"] = "Archived"
    project["updated_at"] = datetime.utcnow()
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else "Unknown"
    project["step_count"] = sum(1 for s in store["steps"].values() if s.get("project_id") == project_id)
    project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = (order == "desc")
    sort_field = "popularity_score" if sort_by == "popularity" else sort_by
    items.sort(key=lambda i: i.get(sort_field) or 0 if sort_field == "popularity_score" else i.get(sort_field) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Favorite Functions
def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == MOCK_USER_ID]

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    for item in items:
        item["item_name"] = _resolve_item_name(store, item.get("item_type"), item.get("item_id"))

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def _resolve_item_name(store: dict[str, Any], item_type: Optional[str], item_id: Optional[str]) -> str:
    if not item_type or not item_id:
        return "Unknown"
    if item_type == "project":
        item = store["projects"].get(item_id)
        return item.get("name", "Unknown") if item else "Unknown"
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item.get("name", "Unknown") if item else "Unknown"
    elif item_type == "chat":
        item = store["chats"].get(item_id)
        return item.get("title", "Unknown") if item else "Unknown"
    return "Unknown"


def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    collection_map = {
        "project": "projects",
        "marketplace_item": "marketplace_items",
        "chat": "chats",
    }
    collection = collection_map.get(data.item_type)
    if not collection or data.item_id not in store[collection]:
        return None
    for f in store["favorites"].values():
        if f.get("user_id") == MOCK_USER_ID and f.get("item_type") == data.item_type and f.get("item_id") == data.item_id:
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        **data.model_dump(),
        "item_name": _resolve_item_name(store, data.item_type, data.item_id),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat Functions
def get_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_archived: bool = False,
    project_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == MOCK_USER_ID]

    items = [i for i in items if i.get("is_archived") == is_archived]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    for item in items:
        project = store["projects"].get(item.get("project_id")) if item.get("project_id") else None
        item["project_name"] = project.get("name") if project else None
        messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == item["id"]]
        item["message_count"] = len(messages)
        if messages:
            messages.sort(key=lambda m: m.get("created_at") or "")
            item["last_message_at"] = messages[-1].get("created_at")
        else:
            item["last_message_at"] = None

    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    project = store["projects"].get(chat.get("project_id")) if chat.get("project_id") else None
    chat["project_name"] = project.get("name") if project else None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    chat["messages"] = messages
    return chat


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
    project = store["projects"].get(data.project_id) if data.project_id else None
    record["project_name"] = project.get("name") if project else None
    record["message_count"] = 0
    if data.initial_message:
        _create_message(store, record_id, "user", data.initial_message)
        _create_message(store, record_id, "assistant", f"Thank you for your message. I'm here to help with your query about: {data.initial_message[:50]}...")
        record["message_count"] = 2
        record["last_message_at"] = datetime.utcnow()
    _create_activity(store, "chat_started", f"Chat '{title}' started", "chat", record_id, title)
    return record


def _create_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = now
        chat["updated_at"] = now
    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    project = store["projects"].get(chat.get("project_id")) if chat.get("project_id") else None
    chat["project_name"] = project.get("name") if project else None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    chat["message_count"] = len(messages)
    if messages:
        messages.sort(key=lambda m: m.get("created_at") or "")
        chat["last_message_at"] = messages[-1].get("created_at")
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    project = store["projects"].get(chat.get("project_id")) if chat.get("project_id") else None
    chat["project_name"] = project.get("name") if project else None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    chat["message_count"] = len(messages)
    if messages:
        messages.sort(key=lambda m: m.get("created_at") or "")
        chat["last_message_at"] = messages[-1].get("created_at")
    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    user_message = _create_message(store, chat_id, "user", data.content)
    assistant_content = f"I've received your message: '{data.content[:100]}...'. How can I assist you further?"
    assistant_message = _create_message(store, chat_id, "assistant", assistant_content)
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    chats = [c for c in store["chats"].values() if c.get("user_id") == MOCK_USER_ID]

    pending_tasks = sum(1 for t in tasks if t.get("status") == "Pending")
    today = datetime.utcnow().date()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "Completed" and t.get("completed_at") and t["completed_at"].date() == today
    )
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    total_clients = len(clients)
    recent_chats = sum(
        1 for c in chats
        if c.get("created_at") and (datetime.utcnow() - c["created_at"]).days <= 7
    )

    tasks_by_type: dict[str, int] = {}
    for t in tasks:
        tt = t.get("task_type")
        if tt:
            tasks_by_type[tt] = tasks_by_type.get(tt, 0) + 1

    tasks_by_client_map: dict[str, int] = {}
    for t in tasks:
        cn = t.get("client_name")
        if cn:
            tasks_by_client_map[cn] = tasks_by_client_map.get(cn, 0) + 1
    tasks_by_client = [{"client_name": k, "count": v} for k, v in tasks_by_client_map.items()]

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "recent_chats": recent_chats,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
    }


def _create_activity(store: dict[str, Any], activity_type: str, description: str, entity_type: str, entity_id: str, entity_name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activities"].values())
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return {"items": items[:limit]}


# Notification Functions
def get_notifications(
    store: dict[str, Any],
    is_read: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == MOCK_USER_ID]

    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    unread_count = sum(1 for n in store["notifications"].values() if n.get("user_id") == MOCK_USER_ID and not n.get("is_read"))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "unread_count": unread_count,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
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
        if n.get("user_id") == MOCK_USER_ID and not n.get("is_read"):
            n["is_read"] = True
            count += 1
    return {"updated_count": count}


# User Functions
def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(MOCK_USER_ID)
    if user:
        return user
    now = datetime.utcnow()
    user = {
        "id": MOCK_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Product Manager",
        "avatar_url": None,
        "created_at": now,
    }
    store["users"][MOCK_USER_ID] = user
    return user


# Seed Data
def seed_data() -> None:
    store = get_store()
    if store["clients"]:
        return

    now = datetime.utcnow()

    # Create mock user
    store["users"][MOCK_USER_ID] = {
        "id": MOCK_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Product Manager",
        "avatar_url": None,
        "created_at": now,
    }

    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Leading technology solutions provider",
        "industry": "Technology",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "description": "International financial services company",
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

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "AI Customer Service Bot",
        "description": "Implementing AI-powered customer service automation",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=5),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Data Analytics Platform",
        "description": "Building comprehensive data analytics solution",
        "client_id": client1_id,
        "status": "Active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Fraud Detection System",
        "description": "ML-based fraud detection implementation",
        "client_id": client2_id,
        "status": "On Hold",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Patient Portal Upgrade",
        "description": "Modernizing patient portal with AI features",
        "client_id": client3_id,
        "status": "Active",
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=1),
    }

    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "project_id": project1_id,
        "order_index": 0,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=14),
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Review",
        "project_id": project1_id,
        "order_index": 1,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=12),
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Data Integration",
        "project_id": project2_id,
        "order_index": 0,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=18),
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Model Training",
        "project_id": project3_id,
        "order_index": 0,
        "created_at": now - timedelta(days=8),
        "updated_at": now - timedelta(days=8),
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
        "project_name": "AI Customer Service Bot",
        "step_id": step1_id,
        "step_name": "Requirements Gathering",
        "task_type": "Review",
        "status": "Pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "AI Customer Service Bot",
        "step_id": step2_id,
        "step_name": "Design Review",
        "task_type": "Approval",
        "status": "Pending",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project2_id,
        "project_name": "Data Analytics Platform",
        "step_id": step3_id,
        "step_name": "Data Integration",
        "task_type": "Input Required",
        "status": "Completed",
        "assigned_at": now - timedelta(days=5),
        "completed_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "client_id": client2_id,
        "client_name": "Global Finance Inc",
        "project_id": project3_id,
        "project_name": "Fraud Detection System",
        "step_id": step4_id,
        "step_name": "Model Training",
        "task_type": "Review",
        "status": "Pending",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "client_id": client3_id,
        "client_name": "HealthCare Plus",
        "project_id": project4_id,
        "project_name": "Patient Portal Upgrade",
        "step_id": step1_id,
        "step_name": "Requirements Gathering",
        "task_type": "Approval",
        "status": "Pending",
        "assigned_at": now - timedelta(hours=12),
        "completed_at": None,
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=12),
    }

    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Customer Service AI Starter",
        "description": "Pre-built AI model for customer service automation with natural language processing capabilities",
        "category": "AI Starter",
        "icon_url": "/icons/ai-starter.png",
        "popularity_score": 150,
        "is_featured": True,
        "tags": ["AI", "NLP", "Customer Service"],
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Financial Dashboard Template",
        "description": "Comprehensive financial analytics dashboard with real-time data visualization",
        "category": "Template",
        "icon_url": "/icons/template.png",
        "popularity_score": 120,
        "is_featured": True,
        "tags": ["Finance", "Dashboard", "Analytics"],
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Data Pipeline Tool",
        "description": "Automated data pipeline creation and management tool for ETL processes",
        "category": "Tool",
        "icon_url": "/icons/tool.png",
        "popularity_score": 95,
        "is_featured": False,
        "tags": ["Data", "ETL", "Automation"],
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=15),
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Salesforce Integration",
        "description": "Seamless integration with Salesforce CRM for data synchronization",
        "category": "Integration",
        "icon_url": "/icons/integration.png",
        "popularity_score": 80,
        "is_featured": False,
        "tags": ["CRM", "Salesforce", "Integration"],
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=8),
    }

    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": MOCK_USER_ID,
        "title": "AI Implementation Questions",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=2),
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": MOCK_USER_ID,
        "title": "Data Integration Help",
        "project_id": project2_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=5),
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
        "content": "What are the best practices for implementing AI customer service?",
        "created_at": now - timedelta(hours=3),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Great question! Here are key best practices: 1) Start with clear use cases, 2) Ensure quality training data, 3) Implement human escalation paths, 4) Monitor and iterate continuously.",
        "created_at": now - timedelta(hours=2),
    }
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How do I connect multiple data sources?",
        "created_at": now - timedelta(hours=6),
    }
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "You can use our Data Pipeline Tool from the marketplace. It supports multiple connectors and handles data transformation automatically.",
        "created_at": now - timedelta(hours=5),
    }

    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())

    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": MOCK_USER_ID,
        "title": "New Task Assigned",
        "message": "You have been assigned a new review task for AI Customer Service Bot",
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
        "message": "Fraud Detection System project has been put on hold",
        "notification_type": "project_update",
        "is_read": False,
        "entity_type": "project",
        "entity_id": project3_id,
        "created_at": now - timedelta(hours=4),
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": MOCK_USER_ID,
        "title": "Task Due Soon",
        "message": "Design Review approval is due tomorrow",
        "notification_type": "task_due",
        "is_read": True,
        "entity_type": "task",
        "entity_id": task2_id,
        "created_at": now - timedelta(days=1),
    }

    # Create activities
    _create_activity(store, "project_created", "Project 'AI Customer Service Bot' created", "project", project1_id, "AI Customer Service Bot")
    _create_activity(store, "task_assigned", "Task assigned: Requirements Gathering Review", "task", task1_id, "Requirements Gathering")
    _create_activity(store, "chat_started", "Chat 'AI Implementation Questions' started", "chat", chat1_id, "AI Implementation Questions")

    # Create favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": MOCK_USER_ID,
        "item_type": "project",
        "item_id": project1_id,
        "created_at": now - timedelta(days=5),
    }