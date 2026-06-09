import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate, ChatMessageCreate,
    TaskStatusUpdate,
)
from src.database import get_store


# Constants for default user (simulating authenticated user)
DEFAULT_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


# ============ TASK FUNCTIONS ============

def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_name: Optional[list[str]] = None,
    project_name: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    # Search across multiple fields
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    # Multi-value filters
    if client_name:
        items = [i for i in items if i.get("client_name") in client_name]
    if project_name:
        items = [i for i in items if i.get("project_name") in project_name]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    # Paginate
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
        # Create activity record
        create_activity(
            store,
            activity_type="task_completed",
            description=f"Completed task: {task.get('step_name')} for {task.get('project_name')}",
            entity_type="task",
            entity_id=task_id,
        )
    else:
        task["completed_at"] = None

    return task


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_name: Optional[list[str]] = None,
    project_name: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    # Apply filters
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

    # Group by client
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
                "projects": {},
            }

        client = clients_dict[cid]
        client["task_count"] += 1

        if pid not in client["projects"]:
            client["projects"][pid] = {
                "project_id": pid,
                "project_name": pname,
                "step_count": 0,
                "task_count": 0,
                "tasks": [],
                "steps": set(),
            }
            client["project_count"] += 1

        project = client["projects"][pid]
        project["task_count"] += 1
        project["tasks"].append(task)
        project["steps"].add(task.get("step_id", ""))

    # Convert to list format
    clients_list = []
    for client in clients_dict.values():
        projects_list = []
        for proj in client["projects"].values():
            proj["step_count"] = len(proj["steps"])
            del proj["steps"]
            projects_list.append(proj)
        client["projects"] = projects_list
        clients_list.append(client)

    total_clients = len(clients_list)
    total_tasks = len(items)

    # Paginate clients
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
        }
    }


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())

    clients_set: dict[str, str] = {}
    projects_set: dict[str, str] = {}
    task_types_set: set[str] = set()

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
        "task_types": list(task_types_set),
    }


# ============ CLIENT FUNCTIONS ============

def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Add project_count
    for item in items:
        item["project_count"] = sum(
            1 for p in store["projects"].values()
            if p.get("client_id") == item["id"]
        )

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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = sum(
            1 for p in store["projects"].values()
            if p.get("client_id") == client_id
        )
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
    record["project_count"] = sum(
        1 for p in store["projects"].values()
        if p.get("client_id") == client_id
    )
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    del store["clients"][client_id]
    # Cascade delete projects
    projects_to_delete = [
        pid for pid, p in store["projects"].items()
        if p.get("client_id") == client_id
    ]
    for pid in projects_to_delete:
        delete_project(store, pid)
    return True


# ============ PROJECT FUNCTIONS ============

def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]

    # Add client_name and task_count
    for item in items:
        client = store["clients"].get(item.get("client_id", ""))
        item["client_name"] = client.get("name", "") if client else ""
        item["task_count"] = sum(
            1 for t in store["tasks"].values()
            if t.get("project_id") == item["id"]
        )

    # Handle sort_by client_name
    if sort_by == "client_name":
        reverse = (order == "desc")
        items.sort(key=lambda i: i.get("client_name", ""), reverse=reverse)
    else:
        reverse = (order == "desc")
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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
    if project:
        client = store["clients"].get(project.get("client_id", ""))
        project["client_name"] = client.get("name", "") if client else ""
        project["task_count"] = sum(
            1 for t in store["tasks"].values()
            if t.get("project_id") == project_id
        )
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Validate client exists
    if data.client_id not in store["clients"]:
        return None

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

    # Create activity
    create_activity(
        store,
        activity_type="project_created",
        description=f"Created project: {data.name}",
        entity_type="project",
        entity_id=record_id,
    )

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
    record["task_count"] = sum(
        1 for t in store["tasks"].values()
        if t.get("project_id") == project_id
    )
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    # Cascade delete tasks
    tasks_to_delete = [
        tid for tid, t in store["tasks"].items()
        if t.get("project_id") == project_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    return True


# ============ MARKETPLACE FUNCTIONS ============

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

    # Map sort_by popularity to popularity_score
    actual_sort = "popularity_score" if sort_by == "popularity" else sort_by
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(actual_sort) or 0, reverse=reverse)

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

def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    # Add item_name
    for item in items:
        item["item_name"] = _get_item_name(store, item.get("item_type"), item.get("item_id"))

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def _get_item_name(store: dict[str, Any], item_type: Optional[str], item_id: Optional[str]) -> Optional[str]:
    if not item_type or not item_id:
        return None
    if item_type == "project":
        proj = store["projects"].get(item_id)
        return proj.get("name") if proj else None
    elif item_type == "marketplace_item":
        mi = store["marketplace_items"].get(item_id)
        return mi.get("name") if mi else None
    elif item_type == "chat":
        chat = store["chats"].get(item_id)
        return chat.get("title") if chat else None
    return None


def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    # Validate item exists
    item_exists = False
    if data.item_type == "project":
        item_exists = data.item_id in store["projects"]
    elif data.item_type == "marketplace_item":
        item_exists = data.item_id in store["marketplace_items"]
    elif data.item_type == "chat":
        item_exists = data.item_id in store["chats"]

    if not item_exists:
        return None

    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav.get("item_type") == data.item_type and
            fav.get("item_id") == data.item_id and
            fav.get("user_id") == DEFAULT_USER_ID):
            return fav  # Return existing favorite

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        **data.model_dump(),
        "item_name": _get_item_name(store, data.item_type, data.item_id),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")

    today = date.today()
    completed_today = sum(
        1 for t in tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )

    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_clients = len(clients)

    tasks_by_type = {
        "Review": 0,
        "Approval": 0,
        "Input Required": 0,
    }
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


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activities"].values())
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return {"items": items[:limit]}


def create_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


# ============ CHAT FUNCTIONS ============

def get_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
    is_archived: bool = False,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["chats"].values())

    items = [i for i in items if i.get("is_archived") == is_archived]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Add project_name and message_count
    for item in items:
        pid = item.get("project_id")
        if pid:
            proj = store["projects"].get(pid)
            item["project_name"] = proj.get("name") if proj else None
        else:
            item["project_name"] = None
        item["message_count"] = sum(
            1 for m in store["chat_messages"].values()
            if m.get("chat_id") == item["id"]
        )

    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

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


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)

    pid = chat.get("project_id")
    project_name = None
    if pid:
        proj = store["projects"].get(pid)
        project_name = proj.get("name") if proj else None

    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    # Validate project if provided
    if data.project_id and data.project_id not in store["projects"]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    project_name = None
    if data.project_id:
        proj = store["projects"].get(data.project_id)
        project_name = proj.get("name") if proj else None

    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "title": data.title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record

    # Create activity
    create_activity(
        store,
        activity_type="chat_started",
        description=f"Started chat: {data.title}",
        entity_type="chat",
        entity_id=record_id,
    )

    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    # Update computed fields
    pid = record.get("project_id")
    if pid:
        proj = store["projects"].get(pid)
        record["project_name"] = proj.get("name") if proj else None
    record["message_count"] = sum(
        1 for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    )
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    # Cascade delete messages
    messages_to_delete = [
        mid for mid, m in store["chat_messages"].items()
        if m.get("chat_id") == chat_id
    ]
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
        proj = store["projects"].get(pid)
        record["project_name"] = proj.get("name") if proj else None
    record["message_count"] = sum(
        1 for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    )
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

    # Update chat updated_at
    chat["updated_at"] = now

    # Create AI response
    ai_record_id = str(uuid.uuid4())
    ai_record = {
        "id": ai_record_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{data.content[:50]}...' and I'm here to help!",
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][ai_record_id] = ai_record

    return record


# ============ NOTIFICATION FUNCTIONS ============

def get_notifications(
    store: dict[str, Any],
    is_read: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
        "unread_count": unread_count,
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


# ============ USER FUNCTIONS ============

def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(DEFAULT_USER_ID)
    if user:
        return user
    # Return default user if not found
    return {
        "id": DEFAULT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
        "role": "Product Manager",
        "avatar_url": None,
    }


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    # Check if already seeded
    if store["clients"]:
        return

    now = datetime.utcnow()

    # Create default user
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@reinvention.ai",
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
        "description": "International financial services company",
        "industry": "Finance",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=3),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthCare Plus",
        "description": "Healthcare technology and services",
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
        "description": "Complete digital overhaul of legacy systems",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=2),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "AI Customer Service Bot",
        "description": "Implementing AI-powered customer support",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Risk Assessment Platform",
        "description": "Automated risk analysis and reporting system",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Patient Portal Redesign",
        "description": "Modern patient engagement platform",
        "client_id": client3_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=5),
    }

    # Create tasks
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())

    tasks_data = [
        {
            "client_id": client1_id,
            "client_name": "Acme Corporation",
            "project_id": project1_id,
            "project_name": "Digital Transformation Initiative",
            "step_id": step1_id,
            "step_name": "Requirements Analysis",
            "task_type": "Review",
            "status": "pending",
            "assigned_at": now - timedelta(days=5),
        },
        {
            "client_id": client1_id,
            "client_name": "Acme Corporation",
            "project_id": project1_id,
            "project_name": "Digital Transformation Initiative",
            "step_id": step2_id,
            "step_name": "Architecture Design",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(days=3),
        },
        {
            "client_id": client1_id,
            "client_name": "Acme Corporation",
            "project_id": project2_id,
            "project_name": "AI Customer Service Bot",
            "step_id": step3_id,
            "step_name": "Training Data Collection",
            "task_type": "Input Required",
            "status": "pending",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "client_id": client2_id,
            "client_name": "Global Finance Inc",
            "project_id": project3_id,
            "project_name": "Risk Assessment Platform",
            "step_id": str(uuid.uuid4()),
            "step_name": "Compliance Review",
            "task_type": "Review",
            "status": "completed",
            "assigned_at": now - timedelta(days=7),
            "completed_at": now - timedelta(days=1),
        },
        {
            "client_id": client3_id,
            "client_name": "HealthCare Plus",
            "project_id": project4_id,
            "project_name": "Patient Portal Redesign",
            "step_id": str(uuid.uuid4()),
            "step_name": "HIPAA Compliance Check",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(days=1),
        },
    ]

    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "user_id": DEFAULT_USER_ID,
            **task_data,
            "completed_at": task_data.get("completed_at"),
            "created_at": task_data["assigned_at"],
            "updated_at": now,
        }

    # Create marketplace items
    marketplace_data = [
        {
            "name": "Customer Insights AI",
            "description": "AI-powered customer behavior analysis and prediction tool",
            "category": "ai_starter",
            "icon_url": "/icons/ai-insights.png",
            "popularity_score": 95,
            "is_featured": True,
        },
        {
            "name": "Project Dashboard Template",
            "description": "Comprehensive project management dashboard template",
            "category": "template",
            "icon_url": "/icons/dashboard.png",
            "popularity_score": 87,
            "is_featured": True,
        },
        {
            "name": "Data Pipeline Builder",
            "description": "Visual tool for building ETL data pipelines",
            "category": "tool",
            "icon_url": "/icons/pipeline.png",
            "popularity_score": 78,
            "is_featured": False,
        },
        {
            "name": "Salesforce Connector",
            "description": "Seamless integration with Salesforce CRM",
            "category": "integration",
            "icon_url": "/icons/salesforce.png",
            "popularity_score": 82,
            "is_featured": False,
        },
        {
            "name": "Document Analyzer",
            "description": "AI-powered document parsing and analysis",
            "category": "ai_starter",
            "icon_url": "/icons/document.png",
            "popularity_score": 71,
            "is_featured": False,
        },
    ]

    for item_data in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **item_data,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=10),
        }

    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": DEFAULT_USER_ID,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": DEFAULT_USER_ID,
        "title": "AI Implementation Questions",
        "project_id": project2_id,
        "is_archived": False,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=5),
    }

    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())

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
        "content": "The key milestones include: 1) Requirements gathering (Week 1-2), 2) Architecture design (Week 3-4), 3) Development phase (Week 5-12), 4) Testing (Week 13-14), 5) Deployment (Week 15).",
        "created_at": now - timedelta(hours=2),
    }

    # Create notifications
    notifications_data = [
        {
            "title": "New Task Assigned",
            "message": "You have been assigned to review the Requirements Analysis for Digital Transformation Initiative",
            "notification_type": "task_assigned",
            "is_read": False,
            "entity_type": "task",
        },
        {
            "title": "Task Completed",
            "message": "Compliance Review task has been marked as completed",
            "notification_type": "task_completed",
            "is_read": True,
            "entity_type": "task",
        },
        {
            "title": "System Update",
            "message": "New features have been added to the platform. Check out the marketplace for new AI starters!",
            "notification_type": "system",
            "is_read": False,
            "entity_type": None,
        },
    ]

    for notif_data in notifications_data:
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": DEFAULT_USER_ID,
            **notif_data,
            "entity_id": None,
            "created_at": now - timedelta(hours=notif_data.get("hours_ago", 1)),
        }

    # Create activities
    activities_data = [
        {
            "activity_type": "task_assigned",
            "description": "Assigned to Requirements Analysis task",
            "entity_type": "task",
        },
        {
            "activity_type": "project_created",
            "description": "Created project: AI Customer Service Bot",
            "entity_type": "project",
        },
        {
            "activity_type": "task_completed",
            "description": "Completed Compliance Review task",
            "entity_type": "task",
        },
        {
            "activity_type": "chat_started",
            "description": "Started chat: Project Planning Discussion",
            "entity_type": "chat",
        },
    ]

    for i, activity_data in enumerate(activities_data):
        activity_id = str(uuid.uuid4())
        store["activities"][activity_id] = {
            "id": activity_id,
            "user_id": DEFAULT_USER_ID,
            **activity_data,
            "entity_id": None,
            "created_at": now - timedelta(hours=i * 2),
        }

    # Create a favorite
    fav_id = str(uuid.uuid4())
    store["favorites"][fav_id] = {
        "id": fav_id,
        "user_id": DEFAULT_USER_ID,
        "item_type": "project",
        "item_id": project1_id,
        "created_at": now - timedelta(days=2),
    }