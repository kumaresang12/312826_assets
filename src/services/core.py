import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate,
    ClientUpdate,
    ProjectCreate,
    ProjectUpdate,
    TaskStatusUpdate,
    FavoriteCreate,
    ChatCreate,
    ChatUpdate,
    ChatMessageCreate,
)
from src.database import get_store


MOCK_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def _get_project_count(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)


def _get_task_count_for_project(store: dict[str, Any], project_id: str) -> int:
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    return sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)


def _get_message_count(store: dict[str, Any], chat_id: str) -> int:
    return sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)


def _get_last_message_at(store: dict[str, Any], chat_id: str) -> Optional[datetime]:
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    if not messages:
        return None
    return max(m["created_at"] for m in messages)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id"), {})
    project = store["projects"].get(step.get("project_id"), {})
    client = store["clients"].get(project.get("client_id"), {})
    return {
        **task,
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("name", ""),
        "step_name": step.get("name", ""),
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"), {})
    return {
        **project,
        "client_name": client.get("name", ""),
        "task_count": _get_task_count_for_project(store, project["id"]),
    }


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    return {
        **client,
        "project_count": _get_project_count(store, client["id"]),
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project = store["projects"].get(chat.get("project_id")) if chat.get("project_id") else None
    return {
        **chat,
        "project_name": project.get("name") if project else None,
        "message_count": _get_message_count(store, chat["id"]),
        "last_message_at": _get_last_message_at(store, chat["id"]),
    }


def _create_activity_log(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    related_entity_type: str,
    related_entity_id: str,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "related_entity_type": related_entity_type,
        "related_entity_id": related_entity_id,
        "created_at": now,
    }
    store["activity_logs"][record_id] = record
    return record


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
    tasks = [_enrich_task(store, t) for t in store["tasks"].values()]

    if search:
        search_lower = search.lower()
        tasks = [
            t for t in tasks
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_type", "").lower()
        ]

    if client_id:
        tasks = [t for t in tasks if t.get("client_id") in client_id]

    if project_id:
        tasks = [t for t in tasks if t.get("project_id") in project_id]

    if task_type:
        tasks = [t for t in tasks if t.get("task_type") in task_type]

    if status:
        tasks = [t for t in tasks if t.get("status") == status]

    reverse = order == "desc"
    if sort_by == "popularity":
        sort_by = "popularity_score"
    tasks.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)

    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start: start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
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

    now = datetime.utcnow()
    task["status"] = data.status
    task["updated_at"] = now

    if data.status == "completed":
        task["completed_at"] = now
        _create_activity_log(
            store,
            "task_completed",
            f"Completed task in {_enrich_task(store, task).get('project_name', 'Unknown')}",
            "task",
            task_id,
        )
    else:
        task["completed_at"] = None

    return _enrich_task(store, task)


def get_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_id: List[str] = None,
    project_id: List[str] = None,
    task_type: List[str] = None,
    clients_per_page: int = 10,
    page: int = 1,
) -> dict:
    tasks = [_enrich_task(store, t) for t in store["tasks"].values()]

    if search:
        search_lower = search.lower()
        tasks = [
            t for t in tasks
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("task_type", "").lower()
        ]

    if client_id:
        tasks = [t for t in tasks if t.get("client_id") in client_id]

    if project_id:
        tasks = [t for t in tasks if t.get("project_id") in project_id]

    if task_type:
        tasks = [t for t in tasks if t.get("task_type") in task_type]

    clients_dict = {}
    for task in tasks:
        cid = task.get("client_id")
        if not cid:
            continue
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {},
            }
        pid = task.get("project_id")
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "tasks": [],
                "step_ids": set(),
            }
        clients_dict[cid]["projects"][pid]["tasks"].append(task)
        clients_dict[cid]["projects"][pid]["step_ids"].add(task.get("step_id"))

    client_groups = []
    for cid, cdata in clients_dict.items():
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["step_ids"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        client_groups.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })

    client_groups.sort(key=lambda c: c["client_name"])
    total_clients = len(client_groups)
    total_tasks = len(tasks)

    start = (page - 1) * clients_per_page
    paginated_clients = client_groups[start: start + clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        },
    }


def get_task_filters(store: dict[str, Any]) -> dict:
    tasks = [_enrich_task(store, t) for t in store["tasks"].values()]

    clients_set = {}
    projects_set = {}
    task_types_set = set()

    for task in tasks:
        cid = task.get("client_id")
        if cid and cid not in clients_set:
            clients_set[cid] = {"id": cid, "name": task.get("client_name", "")}

        pid = task.get("project_id")
        if pid and pid not in projects_set:
            projects_set[pid] = {
                "id": pid,
                "name": task.get("project_name", ""),
                "client_id": cid,
            }

        tt = task.get("task_type")
        if tt:
            task_types_set.add(tt)

    return {
        "clients": list(clients_set.values()),
        "projects": list(projects_set.values()),
        "task_types": list(task_types_set),
    }


# Client functions
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    clients = [_enrich_client(store, c) for c in store["clients"].values()]

    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]

    clients.sort(key=lambda c: c.get("name", ""))

    total = len(clients)
    start = (page - 1) * page_size
    paginated = clients[start: start + page_size]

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


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    project_count = _get_project_count(store, client_id)
    if project_count > 0:
        return "has_projects"
    del store["clients"][client_id]
    return "deleted"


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
    projects = [_enrich_project(store, p) for p in store["projects"].values()]

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]

    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]

    if status:
        projects = [p for p in projects if p.get("status") == status]

    reverse = order == "desc"
    projects.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)

    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start: start + page_size]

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

    _create_activity_log(
        store,
        "project_created",
        f"Created project '{data.name}'",
        "project",
        record_id,
    )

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
        and t["completed_at"].date() == today
    )

    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_clients = len(clients)

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 5) -> dict:
    activities = list(store["activity_logs"].values())
    activities.sort(key=lambda a: a.get("created_at", datetime.min), reverse=True)
    return {"items": activities[:limit]}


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

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = order == "desc"
    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
    items.sort(key=lambda i: i.get(sort_key) or 0, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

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
    return store["marketplace_items"].get(item_id)


# Favorite functions
def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == MOCK_USER_ID]

    if item_type:
        favorites = [f for f in favorites if f.get("item_type") == item_type]

    favorites.sort(key=lambda f: f.get("created_at", datetime.min), reverse=True)

    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start: start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def _get_item_name(store: dict[str, Any], item_type: str, item_id: str) -> Optional[str]:
    if item_type == "project":
        item = store["projects"].get(item_id)
        return item.get("name") if item else None
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item.get("name") if item else None
    elif item_type == "chat":
        item = store["chats"].get(item_id)
        return item.get("title") if item else None
    return None


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    item_name = _get_item_name(store, data.item_type, data.item_id)
    if item_name is None:
        return None

    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == MOCK_USER_ID
            and fav.get("item_type") == data.item_type
            and fav.get("item_id") == data.item_id
        ):
            return fav

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != MOCK_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def get_chats(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    chats = [
        _enrich_chat(store, c) for c in store["chats"].values()
        if c.get("user_id") == MOCK_USER_ID
    ]

    chats = [c for c in chats if c.get("is_archived") == is_archived]

    if search:
        search_lower = search.lower()
        chats = [c for c in chats if search_lower in c.get("title", "").lower()]

    if project_id:
        chats = [c for c in chats if c.get("project_id") == project_id]

    chats.sort(key=lambda c: c.get("updated_at", datetime.min), reverse=True)

    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start: start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return None

    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at", datetime.min))

    enriched = _enrich_chat(store, chat)
    enriched["messages"] = messages
    return enriched


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record

    _create_activity_log(
        store,
        "chat_started",
        f"Started chat '{record['title']}'",
        "chat",
        record_id,
    )

    return _enrich_chat(store, record)


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return False

    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return None
    chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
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
    assistant_response = f"Thank you for your message. I've received: '{data.content[:50]}{'...' if len(data.content) > 50 else ''}'. How can I assist you further?"
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_response,
        "created_at": now + timedelta(milliseconds=100),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    chat["last_message_at"] = assistant_message["created_at"]
    chat["updated_at"] = now

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# User functions
def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(MOCK_USER_ID)
    if user:
        return user
    return {
        "id": MOCK_USER_ID,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Project Manager",
        "avatar_url": None,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return

    now = datetime.utcnow()

    user_record = {
        "id": MOCK_USER_ID,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Project Manager",
        "avatar_url": None,
    }
    store["users"][MOCK_USER_ID] = user_record

    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology leader specializing in enterprise solutions",
        "industry": "Technology",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "description": "Leading financial services provider",
        "industry": "Finance",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthFirst Medical",
        "description": "Healthcare technology innovator",
        "industry": "Healthcare",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }

    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of corporate website with modern design",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Native mobile application for iOS and Android",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Financial Dashboard",
        "description": "Real-time analytics dashboard for financial metrics",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Patient Portal",
        "description": "Secure patient access portal for medical records",
        "client_id": client3_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=7),
    }

    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Design Review",
        "project_id": project1_id,
        "order_index": 0,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=10),
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Development Phase",
        "project_id": project1_id,
        "order_index": 1,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=5),
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "UI/UX Design",
        "project_id": project2_id,
        "order_index": 0,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=15),
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Data Integration",
        "project_id": project3_id,
        "order_index": 0,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=8),
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Security Audit",
        "project_id": project4_id,
        "order_index": 0,
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=9),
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
        "status": "pending",
        "assigned_user_id": MOCK_USER_ID,
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "task_type": "Approval",
        "status": "pending",
        "assigned_user_id": MOCK_USER_ID,
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "task_type": "Input Required",
        "status": "completed",
        "assigned_user_id": MOCK_USER_ID,
        "assigned_at": now - timedelta(days=10),
        "completed_at": now,
        "created_at": now - timedelta(days=10),
        "updated_at": now,
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step4_id,
        "task_type": "Review",
        "status": "pending",
        "assigned_user_id": MOCK_USER_ID,
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=12),
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step5_id,
        "task_type": "Approval",
        "status": "pending",
        "assigned_user_id": MOCK_USER_ID,
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=6),
    }

    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "AI Document Analyzer",
        "description": "Automatically analyze and extract insights from documents using advanced AI",
        "category": "ai_starter",
        "icon_url": None,
        "popularity_score": 95,
        "is_featured": True,
        "tags": ["AI", "Document Processing", "Automation"],
        "created_at": now - timedelta(days=60),
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Pre-built dashboard template for project management and tracking",
        "category": "template",
        "icon_url": None,
        "popularity_score": 78,
        "is_featured": False,
        "tags": ["Dashboard", "Project Management", "Analytics"],
        "created_at": now - timedelta(days=45),
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack for real-time notifications",
        "category": "integration",
        "icon_url": None,
        "popularity_score": 88,
        "is_featured": True,
        "tags": ["Slack", "Notifications", "Communication"],
        "created_at": now - timedelta(days=30),
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Time Tracker Tool",
        "description": "Track time spent on tasks and projects with detailed reporting",
        "category": "tool",
        "icon_url": None,
        "popularity_score": 72,
        "is_featured": False,
        "tags": ["Time Tracking", "Productivity", "Reports"],
        "created_at": now - timedelta(days=20),
    }

    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": MOCK_USER_ID,
        "title": "Website Design Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": MOCK_USER_ID,
        "title": "General Questions",
        "project_id": None,
        "is_archived": False,
        "last_message_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }

    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())

    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the best practices for responsive web design?",
        "created_at": now - timedelta(hours=3),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Great question! Here are some key best practices for responsive web design: 1) Use a mobile-first approach, 2) Implement fluid grids and flexible images, 3) Use CSS media queries effectively, 4) Test across multiple devices and screen sizes.",
        "created_at": now - timedelta(hours=2),
    }
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How can I improve project efficiency?",
        "created_at": now - timedelta(days=1, hours=2),
    }
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "To improve project efficiency, consider: 1) Breaking down tasks into smaller, manageable pieces, 2) Setting clear deadlines and milestones, 3) Using automation tools where possible, 4) Regular team check-ins and communication.",
        "created_at": now - timedelta(days=1),
    }

    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": MOCK_USER_ID,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "Website Redesign",
        "created_at": now - timedelta(days=10),
    }

    _create_activity_log(
        store,
        "project_created",
        "Created project 'Website Redesign'",
        "project",
        project1_id,
    )
    _create_activity_log(
        store,
        "task_assigned",
        "Assigned Design Review task",
        "task",
        task1_id,
    )
    _create_activity_log(
        store,
        "task_completed",
        "Completed UI/UX Design review",
        "task",
        task3_id,
    )
    _create_activity_log(
        store,
        "chat_started",
        "Started chat 'Website Design Discussion'",
        "chat",
        chat1_id,
    )