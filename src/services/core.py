import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple
from src.schemas import (
    ClientCreateRequest,
    ClientUpdateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
    ChatUpdateRequest,
)
from src.database import get_store


def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return {**record, "project_count": 0}


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    project_count = sum(
        1 for p in store["projects"].values()
        if p.get("client_id") == client_id and not p.get("is_deleted")
    )
    return {**client, "project_count": project_count}


def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    result_items = []
    for client in paginated:
        project_count = sum(
            1 for p in store["projects"].values()
            if p.get("client_id") == client["id"] and not p.get("is_deleted")
        )
        result_items.append({**client, "project_count": project_count})
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        },
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    project_count = sum(
        1 for p in store["projects"].values()
        if p.get("client_id") == client_id and not p.get("is_deleted")
    )
    return {**record, "project_count": project_count}


def delete_client(store: dict[str, Any], client_id: str) -> Tuple[bool, Optional[str]]:
    if client_id not in store["clients"]:
        return False, "not_found"
    has_projects = any(
        p.get("client_id") == client_id and not p.get("is_deleted")
        for p in store["projects"].values()
    )
    if has_projects:
        return False, "has_projects"
    del store["clients"][client_id]
    return True, None


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    client_name = client.get("name", "") if client else ""
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return {**record, "client_name": client_name, "task_count": 0}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("is_deleted"):
        return None
    client = store["clients"].get(project.get("client_id", ""))
    client_name = client.get("name", "") if client else ""
    task_count = sum(
        1 for t in store["worklist_tasks"].values()
        if t.get("project_id") == project_id
    )
    return {**project, "client_name": client_name, "task_count": task_count}


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [p for p in store["projects"].values() if not p.get("is_deleted")]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    result_items = []
    for project in paginated:
        client = store["clients"].get(project.get("client_id", ""))
        client_name = client.get("name", "") if client else ""
        task_count = sum(
            1 for t in store["worklist_tasks"].values()
            if t.get("project_id") == project["id"]
        )
        result_items.append({**project, "client_name": client_name, "task_count": task_count})
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        },
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record or record.get("is_deleted"):
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    client = store["clients"].get(record.get("client_id", ""))
    client_name = client.get("name", "") if client else ""
    task_count = sum(
        1 for t in store["worklist_tasks"].values()
        if t.get("project_id") == project_id
    )
    return {**record, "client_name": client_name, "task_count": task_count}


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    record = store["projects"].get(project_id)
    if not record or record.get("is_deleted"):
        return False
    record["is_deleted"] = True
    record["updated_at"] = datetime.utcnow()
    return True


def _get_task_details(store: dict[str, Any], task: dict) -> dict:
    project = store["projects"].get(task.get("project_id", ""))
    step = store["steps"].get(task.get("step_id", ""))
    client_id = project.get("client_id", "") if project else ""
    client = store["clients"].get(client_id)
    return {
        **task,
        "client_id": client_id,
        "client_name": client.get("name", "") if client else "",
        "project_name": project.get("name", "") if project else "",
        "step_name": step.get("name", "") if step else "",
    }


def get_worklist_tasks(
    store: dict[str, Any],
    user_id: str,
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
    tasks = [
        t for t in store["worklist_tasks"].values()
        if t.get("user_id") == user_id
    ]
    valid_tasks = []
    for task in tasks:
        project = store["projects"].get(task.get("project_id", ""))
        step = store["steps"].get(task.get("step_id", ""))
        if not project or project.get("is_deleted"):
            continue
        if not step or step.get("is_deleted"):
            continue
        valid_tasks.append(task)
    enriched_tasks = [_get_task_details(store, t) for t in valid_tasks]
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if (search_lower in t.get("client_name", "").lower()
                or search_lower in t.get("project_name", "").lower()
                or search_lower in t.get("step_name", "").lower()
                or search_lower in t.get("task_type", "").lower())
        ]
    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") in client_ids]
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") in project_ids]
    if task_types:
        enriched_tasks = [t for t in enriched_tasks if t.get("task_type") in task_types]
    if status:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") == status]
    reverse = order == "desc"
    enriched_tasks.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)
    total = len(enriched_tasks)
    start = (page - 1) * page_size
    paginated = enriched_tasks[start : start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        },
    }


def get_worklist_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
) -> dict:
    tasks = [
        t for t in store["worklist_tasks"].values()
        if t.get("user_id") == user_id
    ]
    valid_tasks = []
    for task in tasks:
        project = store["projects"].get(task.get("project_id", ""))
        step = store["steps"].get(task.get("step_id", ""))
        if not project or project.get("is_deleted"):
            continue
        if not step or step.get("is_deleted"):
            continue
        valid_tasks.append(task)
    enriched_tasks = [_get_task_details(store, t) for t in valid_tasks]
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if (search_lower in t.get("client_name", "").lower()
                or search_lower in t.get("project_name", "").lower()
                or search_lower in t.get("step_name", "").lower()
                or search_lower in t.get("task_type", "").lower())
        ]
    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") in client_ids]
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") in project_ids]
    if task_types:
        enriched_tasks = [t for t in enriched_tasks if t.get("task_type") in task_types]
    clients_dict = {}
    for task in enriched_tasks:
        client_id = task.get("client_id")
        project_id = task.get("project_id")
        if client_id not in clients_dict:
            clients_dict[client_id] = {
                "client_id": client_id,
                "client_name": task.get("client_name", ""),
                "projects": {},
            }
        if project_id not in clients_dict[client_id]["projects"]:
            clients_dict[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task.get("project_name", ""),
                "steps": set(),
                "tasks": [],
            }
        clients_dict[client_id]["projects"][project_id]["steps"].add(task.get("step_id"))
        clients_dict[client_id]["projects"][project_id]["tasks"].append(task)
    clients_list = []
    for client_data in clients_dict.values():
        projects_list = []
        for proj_data in client_data["projects"].values():
            projects_list.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"],
            })
        clients_list.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list,
        })
    return {
        "clients": clients_list,
        "total_tasks": len(enriched_tasks),
        "total_clients": len(clients_list),
    }


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    project = store["projects"].get(task.get("project_id", ""))
    step = store["steps"].get(task.get("step_id", ""))
    if not project or project.get("is_deleted"):
        return None
    if not step or step.get("is_deleted"):
        return None
    return _get_task_details(store, task)


def update_worklist_task_status(
    store: dict[str, Any], task_id: str, user_id: str, status: str
) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    project = store["projects"].get(task.get("project_id", ""))
    step = store["steps"].get(task.get("step_id", ""))
    if not project or project.get("is_deleted"):
        return None
    if not step or step.get("is_deleted"):
        return None
    now = datetime.utcnow()
    task["status"] = status
    task["updated_at"] = now
    if status == "completed":
        task["completed_at"] = now
    else:
        task["completed_at"] = None
    return _get_task_details(store, task)


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = [
        t for t in store["worklist_tasks"].values()
        if t.get("user_id") == user_id
    ]
    valid_tasks = []
    for task in tasks:
        project = store["projects"].get(task.get("project_id", ""))
        step = store["steps"].get(task.get("step_id", ""))
        if not project or project.get("is_deleted"):
            continue
        if not step or step.get("is_deleted"):
            continue
        valid_tasks.append(task)
    clients_set = set()
    projects_dict = {}
    task_types_set = set()
    for task in valid_tasks:
        project = store["projects"].get(task.get("project_id", ""))
        if project:
            client_id = project.get("client_id")
            client = store["clients"].get(client_id)
            if client:
                clients_set.add((client_id, client.get("name", "")))
            projects_dict[project["id"]] = {
                "id": project["id"],
                "name": project.get("name", ""),
                "client_id": client_id,
            }
        task_types_set.add(task.get("task_type"))
    return {
        "clients": [{"id": c[0], "name": c[1]} for c in sorted(clients_set, key=lambda x: x[1])],
        "projects": list(projects_dict.values()),
        "task_types": list(task_types_set),
    }


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [
        t for t in store["worklist_tasks"].values()
        if t.get("user_id") == user_id
    ]
    valid_tasks = []
    for task in tasks:
        project = store["projects"].get(task.get("project_id", ""))
        step = store["steps"].get(task.get("step_id", ""))
        if not project or project.get("is_deleted"):
            continue
        if not step or step.get("is_deleted"):
            continue
        valid_tasks.append(task)
    pending_tasks = sum(1 for t in valid_tasks if t.get("status") == "pending")
    today = date.today()
    completed_today = sum(
        1 for t in valid_tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    active_projects = sum(
        1 for p in store["projects"].values()
        if not p.get("is_deleted") and p.get("status") == "active"
    )
    total_clients = len(store["clients"])
    by_type = {"review": 0, "approval": 0, "input_required": 0}
    for task in valid_tasks:
        task_type = task.get("task_type", "")
        if task_type == "Review":
            by_type["review"] += 1
        elif task_type == "Approval":
            by_type["approval"] += 1
        elif task_type == "Input Required":
            by_type["input_required"] += 1
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": by_type,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [
        a for a in store["activities"].values()
        if a.get("user_id") == user_id
    ]
    activities.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    if category:
        items = [i for i in items if i.get("category") == category]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id
    ]
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    result_items = []
    for fav in items:
        item_name = ""
        fav_type = fav.get("item_type")
        fav_item_id = fav.get("item_id")
        if fav_type == "project":
            proj = store["projects"].get(fav_item_id)
            item_name = proj.get("name", "") if proj else ""
        elif fav_type == "marketplace_item":
            mi = store["marketplace_items"].get(fav_item_id)
            item_name = mi.get("name", "") if mi else ""
        elif fav_type == "chat":
            chat = store["chats"].get(fav_item_id)
            item_name = chat.get("title", "") if chat else ""
        result_items.append({**fav, "item_name": item_name})
    result_items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(result_items)
    start = (page - 1) * page_size
    paginated = result_items[start : start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        },
    }


def add_favorite(
    store: dict[str, Any], user_id: str, data: FavoriteCreateRequest
) -> Tuple[Optional[dict], Optional[str]]:
    fav_type = data.item_type
    fav_item_id = data.item_id
    item_name = ""
    if fav_type == "project":
        proj = store["projects"].get(fav_item_id)
        if not proj or proj.get("is_deleted"):
            return None, "item_not_found"
        item_name = proj.get("name", "")
    elif fav_type == "marketplace_item":
        mi = store["marketplace_items"].get(fav_item_id)
        if not mi:
            return None, "item_not_found"
        item_name = mi.get("name", "")
    elif fav_type == "chat":
        chat = store["chats"].get(fav_item_id)
        if not chat or chat.get("user_id") != user_id:
            return None, "item_not_found"
        item_name = chat.get("title", "")
    existing = [
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id
        and f.get("item_type") == fav_type
        and f.get("item_id") == fav_item_id
    ]
    if existing:
        return None, "duplicate"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": fav_type,
        "item_id": fav_item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return {**record, "item_name": item_name}, None


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        c for c in store["chats"].values()
        if c.get("user_id") == user_id and c.get("archived") == archived
    ]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    result_items = []
    for chat in items:
        messages = [
            m for m in store["chat_messages"].values()
            if m.get("chat_id") == chat["id"]
        ]
        message_count = len(messages)
        last_message_at = None
        if messages:
            messages_sorted = sorted(messages, key=lambda m: m.get("created_at") or datetime.min, reverse=True)
            last_message_at = messages_sorted[0].get("created_at")
        result_items.append({
            **chat,
            "message_count": message_count,
            "last_message_at": last_message_at,
        })
    result_items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    total = len(result_items)
    start = (page - 1) * page_size
    paginated = result_items[start : start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        },
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    title = data.title if data.title else "New Chat"
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": title,
        "project_id": data.project_id,
        "archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return {**record, "message_count": 0, "last_message_at": None}


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    return {**chat, "messages": messages}


def update_chat(
    store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdateRequest
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    message_count = len(messages)
    last_message_at = None
    if messages:
        messages_sorted = sorted(messages, key=lambda m: m.get("created_at") or datetime.min, reverse=True)
        last_message_at = messages_sorted[0].get("created_at")
    return {**chat, "message_count": message_count, "last_message_at": last_message_at}


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    message_ids = [
        m["id"] for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    for mid in message_ids:
        del store["chat_messages"][mid]
    del store["chats"][chat_id]
    return True


def send_chat_message(
    store: dict[str, Any], chat_id: str, user_id: str, content: str
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    chat["updated_at"] = now
    return record


def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if user:
        return user
    return {
        "id": user_id,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "user",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
    }


def get_notifications(
    store: dict[str, Any],
    user_id: str,
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        n for n in store["notifications"].values()
        if n.get("user_id") == user_id
    ]
    if unread_only:
        items = [i for i in items if not i.get("read")]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    unread_count = sum(1 for n in store["notifications"].values() if n.get("user_id") == user_id and not n.get("read"))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        },
        "unread_count": unread_count,
    }


def mark_notification_read(store: dict[str, Any], notification_id: str, user_id: str) -> Optional[dict]:
    notif = store["notifications"].get(notification_id)
    if not notif or notif.get("user_id") != user_id:
        return None
    notif["read"] = True
    return notif


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for notif in store["notifications"].values():
        if notif.get("user_id") == user_id and not notif.get("read"):
            notif["read"] = True
            count += 1
    return count


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store.get("users"):
        return
    now = datetime.utcnow()
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@example.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
    }
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Leading provider of innovative solutions",
        "industry": "Technology",
        "status": "active",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "description": "International financial services company",
        "industry": "Finance",
        "status": "active",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthCare Plus",
        "description": "Healthcare technology solutions",
        "industry": "Healthcare",
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation for Acme Corp",
        "client_id": client1_id,
        "status": "active",
        "start_date": (now - timedelta(days=30)).date(),
        "end_date": (now + timedelta(days=60)).date(),
        "is_deleted": False,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile Banking App",
        "description": "New mobile banking application development",
        "client_id": client2_id,
        "status": "active",
        "start_date": (now - timedelta(days=45)).date(),
        "end_date": (now + timedelta(days=90)).date(),
        "is_deleted": False,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Cloud Migration",
        "description": "Cloud infrastructure migration project",
        "client_id": client1_id,
        "status": "on_hold",
        "start_date": (now - timedelta(days=60)).date(),
        "end_date": (now + timedelta(days=30)).date(),
        "is_deleted": False,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Patient Portal Upgrade",
        "description": "Upgrading the patient portal with new features",
        "client_id": client3_id,
        "status": "active",
        "start_date": (now - timedelta(days=20)).date(),
        "end_date": (now + timedelta(days=45)).date(),
        "is_deleted": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now,
    }
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "project_id": project1_id,
        "journey_id": None,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=28),
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Review",
        "project_id": project1_id,
        "journey_id": None,
        "sequence_order": 2,
        "is_deleted": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "API Integration",
        "project_id": project2_id,
        "journey_id": None,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=40),
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Security Audit",
        "project_id": project2_id,
        "journey_id": None,
        "sequence_order": 2,
        "is_deleted": False,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=35),
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "User Testing",
        "project_id": project4_id,
        "journey_id": None,
        "sequence_order": 1,
        "is_deleted": False,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    store["worklist_tasks"][task1_id] = {
        "id": task1_id,
        "user_id": user_id,
        "project_id": project1_id,
        "step_id": step1_id,
        "task_type": "Review",
        "status": "pending",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store["worklist_tasks"][task2_id] = {
        "id": task2_id,
        "user_id": user_id,
        "project_id": project1_id,
        "step_id": step2_id,
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    store["worklist_tasks"][task3_id] = {
        "id": task3_id,
        "user_id": user_id,
        "project_id": project2_id,
        "step_id": step3_id,
        "task_type": "Input Required",
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    store["worklist_tasks"][task4_id] = {
        "id": task4_id,
        "user_id": user_id,
        "project_id": project2_id,
        "step_id": step4_id,
        "task_type": "Review",
        "status": "completed",
        "assigned_at": now - timedelta(days=7),
        "completed_at": now,
        "created_at": now - timedelta(days=7),
        "updated_at": now,
    }
    store["worklist_tasks"][task5_id] = {
        "id": task5_id,
        "user_id": user_id,
        "project_id": project4_id,
        "step_id": step5_id,
        "task_type": "Approval",
        "status": "pending",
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
        "name": "AI Document Analyzer",
        "description": "Automatically analyze and extract data from documents using AI",
        "category": "ai_starter",
        "icon_url": None,
        "rating": 4.5,
        "usage_count": 1250,
        "tags": ["AI", "Documents", "Automation"],
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=30),
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Pre-built dashboard template for project tracking",
        "category": "template",
        "icon_url": None,
        "rating": 4.2,
        "usage_count": 890,
        "tags": ["Dashboard", "Projects", "Reporting"],
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=15),
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Salesforce Integration",
        "description": "Connect your projects with Salesforce CRM",
        "category": "integration",
        "icon_url": None,
        "rating": 4.8,
        "usage_count": 2100,
        "tags": ["CRM", "Salesforce", "Integration"],
        "created_at": now - timedelta(days=180),
        "updated_at": now - timedelta(days=7),
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Agile Sprint Accelerator",
        "description": "Accelerate your agile sprints with pre-configured workflows",
        "category": "accelerator",
        "icon_url": None,
        "rating": 4.0,
        "usage_count": 650,
        "tags": ["Agile", "Sprint", "Workflows"],
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=20),
    }
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Project Requirements Discussion",
        "project_id": project1_id,
        "archived": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": user_id,
        "title": "API Integration Help",
        "project_id": project2_id,
        "archived": False,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the main requirements for this project?",
        "created_at": now - timedelta(days=10),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The main requirements include digital transformation of core business processes, improved customer experience, and data analytics capabilities.",
        "created_at": now - timedelta(days=10) + timedelta(minutes=1),
    }
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How do I integrate the banking API?",
        "created_at": now - timedelta(days=5),
    }
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user_id,
        "type": "task_assigned",
        "title": "New Task Assigned",
        "message": "You have been assigned a new review task for Digital Transformation Initiative",
        "read": False,
        "related_id": task1_id,
        "related_type": "task",
        "created_at": now - timedelta(days=5),
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user_id,
        "type": "task_completed",
        "title": "Task Completed",
        "message": "Security Audit review task has been marked as completed",
        "read": True,
        "related_id": task4_id,
        "related_type": "task",
        "created_at": now,
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user_id,
        "type": "system",
        "title": "Welcome to Worklist",
        "message": "Welcome! Your account has been set up successfully.",
        "read": True,
        "related_id": None,
        "related_type": None,
        "created_at": now - timedelta(days=30),
    }
    act1_id = str(uuid.uuid4())
    act2_id = str(uuid.uuid4())
    act3_id = str(uuid.uuid4())
    store["activities"][act1_id] = {
        "id": act1_id,
        "user_id": user_id,
        "type": "task_completed",
        "title": "Task Completed",
        "description": "Completed Security Audit review task",
        "timestamp": now,
        "related_id": task4_id,
        "related_type": "task",
    }
    store["activities"][act2_id] = {
        "id": act2_id,
        "user_id": user_id,
        "type": "task_assigned",
        "title": "Task Assigned",
        "description": "Assigned to User Testing approval task",
        "timestamp": now - timedelta(days=1),
        "related_id": task5_id,
        "related_type": "task",
    }
    store["activities"][act3_id] = {
        "id": act3_id,
        "user_id": user_id,
        "type": "project_created",
        "title": "Project Created",
        "description": "Created Patient Portal Upgrade project",
        "timestamp": now - timedelta(days=20),
        "related_id": project4_id,
        "related_type": "project",
    }