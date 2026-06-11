import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional, List
from src.schemas import (
    TaskStatusUpdate, ClientCreate, ClientUpdate, ProjectCreate, ProjectUpdate,
    FavoriteCreate, ChatCreate, ChatUpdate, ChatMessageCreate
)
from src.database import get_store


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_name: Optional[List[str]] = None,
    project_name: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    view: str = "flat"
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

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = (order == "desc")
    if sort_by == "assigned_at":
        items.sort(key=lambda i: i.get("assigned_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    now = datetime.utcnow()
    task["status"] = data.status
    task["updated_at"] = now

    if data.status == "completed":
        task["completed_at"] = now
        create_activity(store, "task_completed", f"Completed task: {task.get('step_name')}", "task", task_id)
    else:
        task["completed_at"] = None

    return task


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_name: Optional[str] = None,
    project_name: Optional[str] = None,
    task_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 10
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
        items = [i for i in items if i.get("client_name") == client_name]

    if project_name:
        items = [i for i in items if i.get("project_name") == project_name]

    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]

    clients_dict: dict[str, dict] = {}
    for task in items:
        cid = task.get("client_id", "")
        cname = task.get("client_name", "")
        pid = task.get("project_id", "")
        pname = task.get("project_name", "")

        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": cname,
                "project_count": 0,
                "task_count": 0,
                "projects": {}
            }

        clients_dict[cid]["task_count"] += 1

        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": pname,
                "step_count": 0,
                "task_count": 0,
                "tasks": [],
                "steps": set()
            }
            clients_dict[cid]["project_count"] += 1

        clients_dict[cid]["projects"][pid]["task_count"] += 1
        clients_dict[cid]["projects"][pid]["tasks"].append(task)
        clients_dict[cid]["projects"][pid]["steps"].add(task.get("step_id", ""))

    for cid in clients_dict:
        for pid in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid]["step_count"] = len(clients_dict[cid]["projects"][pid]["steps"])
            del clients_dict[cid]["projects"][pid]["steps"]

    clients_list = []
    for cid, cdata in clients_dict.items():
        projects_list = list(cdata["projects"].values())
        clients_list.append({
            "client_id": cdata["client_id"],
            "client_name": cdata["client_name"],
            "project_count": cdata["project_count"],
            "task_count": cdata["task_count"],
            "projects": projects_list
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
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
        }
    }


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())

    clients_set: dict[str, str] = {}
    projects_set: dict[str, str] = {}
    task_types_set: set = set()

    for task in tasks:
        cid = task.get("client_id")
        cname = task.get("client_name")
        if cid and cname:
            clients_set[cid] = cname

        pid = task.get("project_id")
        pname = task.get("project_name")
        if pid and pname:
            projects_set[pid] = pname

        tt = task.get("task_type")
        if tt:
            task_types_set.add(tt)

    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_set.items()],
        "task_types": list(task_types_set)
    }


# Client Functions
def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    for item in items:
        item["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == item["id"])

    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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
    record["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    del store["clients"][client_id]
    projects_to_delete = [pid for pid, p in store["projects"].items() if p.get("client_id") == client_id]
    for pid in projects_to_delete:
        del store["projects"][pid]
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
    page_size: int = 20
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
        client = store["clients"].get(item.get("client_id", ""))
        item["client_name"] = client.get("name", "") if client else ""
        item["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == item["id"])

    reverse = (order == "desc")
    if sort_by in ["created_at", "updated_at"]:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    elif sort_by == "client_name":
        items.sort(key=lambda i: str(i.get("client_name", "")).lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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
        client = store["clients"].get(project.get("client_id", ""))
        project["client_name"] = client.get("name", "") if client else ""
        project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client.get("name", "") if client else "",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    create_activity(store, "project_created", f"Created project: {data.name}", "project", record_id)
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    client = store["clients"].get(record.get("client_id", ""))
    record["client_name"] = client.get("name", "") if client else ""
    record["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    tasks_to_delete = [tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    return True


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12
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
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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


# Favorite Functions
def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["favorites"].values())

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    for item in items:
        item_name = None
        it = item.get("item_type")
        iid = item.get("item_id")
        if it == "project":
            ref = store["projects"].get(iid)
            item_name = ref.get("name") if ref else None
        elif it == "marketplace_item":
            ref = store["marketplace_items"].get(iid)
            item_name = ref.get("name") if ref else None
        elif it == "chat":
            ref = store["chats"].get(iid)
            item_name = ref.get("title") if ref else None
        item["item_name"] = item_name

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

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


def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    it = data.item_type
    iid = data.item_id

    if it == "project" and iid not in store["projects"]:
        return None
    elif it == "marketplace_item" and iid not in store["marketplace_items"]:
        return None
    elif it == "chat" and iid not in store["chats"]:
        return None

    for fav in store["favorites"].values():
        if fav.get("item_type") == it and fav.get("item_id") == iid:
            return fav

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    item_name = None
    if it == "project":
        ref = store["projects"].get(iid)
        item_name = ref.get("name") if ref else None
    elif it == "marketplace_item":
        ref = store["marketplace_items"].get(iid)
        item_name = ref.get("name") if ref else None
    elif it == "chat":
        ref = store["chats"].get(iid)
        item_name = ref.get("title") if ref else None

    record = {
        "id": record_id,
        "item_type": it,
        "item_id": iid,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Dashboard Functions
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
        "tasks_by_type": tasks_by_type
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activities"].values())
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return {"items": items[:limit]}


def create_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


# Chat Functions
def get_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
    is_archived: bool = False,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["chats"].values())

    items = [i for i in items if i.get("is_archived") == is_archived]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    for item in items:
        pid = item.get("project_id")
        if pid:
            project = store["projects"].get(pid)
            item["project_name"] = project.get("name") if project else None
        else:
            item["project_name"] = None
        item["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == item["id"])

    reverse = (order == "desc")
    if sort_by in ["created_at", "updated_at"]:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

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


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    pid = chat.get("project_id")
    if pid:
        project = store["projects"].get(pid)
        chat["project_name"] = project.get("name") if project else None
    else:
        chat["project_name"] = None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)

    return {
        "id": chat["id"],
        "title": chat["title"],
        "project_id": chat.get("project_id"),
        "project_name": chat.get("project_name"),
        "is_archived": chat.get("is_archived", False),
        "messages": messages,
        "created_at": chat["created_at"],
        "updated_at": chat["updated_at"],
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project.get("name") if project else None

    record = {
        "id": record_id,
        "title": data.title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    create_activity(store, "chat_started", f"Started chat: {data.title}", "chat", record_id)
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
        record["project_name"] = project.get("name") if project else None
    else:
        record["project_name"] = None

    record["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    messages_to_delete = [mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    record["is_archived"] = is_archived
    record["updated_at"] = datetime.utcnow()

    pid = record.get("project_id")
    if pid:
        project = store["projects"].get(pid)
        record["project_name"] = project.get("name") if project else None
    else:
        record["project_name"] = None

    record["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    return record


def create_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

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
    chat["updated_at"] = now

    assistant_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{data.content[:50]}...' and I'm here to help!",
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][assistant_id] = assistant_msg

    return record


# Notification Functions
def get_notifications(
    store: dict[str, Any],
    is_read: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["notifications"].values())

    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        },
        "unread_count": unread_count
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> int:
    count = 0
    for notification in store["notifications"].values():
        if not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return count


# User Profile Functions
def get_user_profile(store: dict[str, Any]) -> dict:
    users = list(store["users"].values())
    if users:
        return users[0]
    return {
        "id": str(uuid.uuid4()),
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Platform User",
        "avatar_url": None
    }


# Seed Data Function
def seed_data() -> None:
    store = get_store()

    if store.get("users"):
        return

    now = datetime.utcnow()

    user_id = str(uuid.uuid4())
    store["users"][user_id] = {
        "id": user_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@reinvention.ai",
        "role": "Senior Consultant",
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
        "description": "Global manufacturing and technology company",
        "industry": "Manufacturing",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Innovative startup in the fintech space",
        "industry": "Financial Services",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Retail Partners",
        "description": "International retail chain with digital transformation initiatives",
        "industry": "Retail",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }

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
        "created_at": now - timedelta(days=85),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "AI-Powered Customer Service",
        "description": "Implementation of AI chatbot and customer service automation",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Payment Platform Modernization",
        "description": "Modernizing legacy payment systems with cloud-native architecture",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Omnichannel Experience",
        "description": "Creating seamless customer experience across all retail channels",
        "client_id": client3_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=5),
    }

    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())

    tasks_data = [
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project1_id, "project_name": "Digital Transformation Initiative",
            "step_id": step1_id, "step_name": "Requirements Analysis",
            "task_type": "Review", "status": "pending",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project1_id, "project_name": "Digital Transformation Initiative",
            "step_id": step2_id, "step_name": "Architecture Design",
            "task_type": "Approval", "status": "pending",
            "assigned_at": now - timedelta(days=1),
        },
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project2_id, "project_name": "AI-Powered Customer Service",
            "step_id": step3_id, "step_name": "Model Training Data",
            "task_type": "Input Required", "status": "pending",
            "assigned_at": now - timedelta(hours=12),
        },
        {
            "client_id": client2_id, "client_name": "TechStart Inc",
            "project_id": project3_id, "project_name": "Payment Platform Modernization",
            "step_id": step4_id, "step_name": "Security Assessment",
            "task_type": "Review", "status": "completed",
            "assigned_at": now - timedelta(days=5),
            "completed_at": now - timedelta(days=3),
        },
        {
            "client_id": client2_id, "client_name": "TechStart Inc",
            "project_id": project3_id, "project_name": "Payment Platform Modernization",
            "step_id": step5_id, "step_name": "API Integration",
            "task_type": "Approval", "status": "pending",
            "assigned_at": now - timedelta(hours=6),
        },
    ]

    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            **task_data,
            "user_id": user_id,
            "created_at": task_data["assigned_at"],
            "updated_at": now,
        }

    marketplace_items = [
        {
            "name": "Customer Sentiment Analyzer",
            "description": "AI-powered tool for analyzing customer feedback and sentiment across multiple channels",
            "category": "ai_starter",
            "icon_url": None,
            "popularity_score": 156,
            "is_featured": True,
        },
        {
            "name": "Process Automation Template",
            "description": "Pre-built workflow templates for common business process automation scenarios",
            "category": "template",
            "icon_url": None,
            "popularity_score": 89,
            "is_featured": False,
        },
        {
            "name": "Data Quality Dashboard",
            "description": "Comprehensive dashboard for monitoring and improving data quality metrics",
            "category": "tool",
            "icon_url": None,
            "popularity_score": 124,
            "is_featured": True,
        },
        {
            "name": "Salesforce Connector",
            "description": "Seamless integration with Salesforce CRM for data synchronization",
            "category": "integration",
            "icon_url": None,
            "popularity_score": 201,
            "is_featured": True,
        },
    ]

    for item_data in marketplace_items:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **item_data,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
        }

    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Digital Transformation Strategy Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=2),
    }

    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key considerations for the digital transformation roadmap?",
        "created_at": now - timedelta(days=3),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "For a successful digital transformation roadmap, consider these key factors: 1) Current state assessment, 2) Clear business objectives, 3) Technology stack evaluation, 4) Change management strategy, and 5) Measurable KPIs.",
        "created_at": now - timedelta(days=3) + timedelta(minutes=1),
    }

    notifications_data = [
        {
            "title": "New Task Assigned",
            "message": "You have been assigned a new review task for Digital Transformation Initiative",
            "notification_type": "task_assigned",
            "is_read": False,
            "entity_type": "task",
        },
        {
            "title": "Approval Required",
            "message": "Architecture Design document requires your approval",
            "notification_type": "task_assigned",
            "is_read": False,
            "entity_type": "task",
        },
        {
            "title": "Task Completed",
            "message": "Security Assessment task has been marked as completed",
            "notification_type": "task_completed",
            "is_read": True,
            "entity_type": "task",
        },
    ]

    for notif_data in notifications_data:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": user_id,
            **notif_data,
            "entity_id": None,
            "created_at": now - timedelta(hours=notif_data.get("hours_ago", 1)),
        }

    activities_data = [
        {"activity_type": "task_assigned", "description": "Assigned to review Requirements Analysis", "entity_type": "task"},
        {"activity_type": "project_created", "description": "Created project: AI-Powered Customer Service", "entity_type": "project"},
        {"activity_type": "task_completed", "description": "Completed Security Assessment review", "entity_type": "task"},
        {"activity_type": "chat_started", "description": "Started chat: Digital Transformation Strategy Discussion", "entity_type": "chat"},
    ]

    for i, act_data in enumerate(activities_data):
        act_id = str(uuid.uuid4())
        store["activities"][act_id] = {
            "id": act_id,
            "user_id": user_id,
            **act_data,
            "entity_id": None,
            "created_at": now - timedelta(hours=i * 2),
        }