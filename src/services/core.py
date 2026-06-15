import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
    ChatUpdateRequest,
)
from src.database import get_store


# Client functions
def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    items.sort(key=lambda i: i.get("name", ""))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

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
    return store["clients"].get(client_id)


def create_client(store: dict[str, Any], name: str, description: Optional[str] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


# Project functions
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    items.sort(key=lambda i: i.get("name", ""))

    # Add client_name to each project
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else "Unknown"

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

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
    if project:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client["name"] if client else "Unknown"
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client["name"] if client else "Unknown",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdateRequest
) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client["name"] if client else "Unknown"
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete steps
    steps_to_delete = [
        s["id"] for s in store["steps"].values() if s.get("project_id") == project_id
    ]
    for step_id in steps_to_delete:
        # Cascade delete tasks for this step
        tasks_to_delete = [
            t["id"] for t in store["worklist_tasks"].values() if t.get("step_id") == step_id
        ]
        for task_id in tasks_to_delete:
            del store["worklist_tasks"][task_id]
        del store["steps"][step_id]

    # Delete tasks directly referencing this project
    tasks_to_delete = [
        t["id"] for t in store["worklist_tasks"].values() if t.get("project_id") == project_id
    ]
    for task_id in tasks_to_delete:
        del store["worklist_tasks"][task_id]

    del store["projects"][project_id]
    return True


# Step functions
def create_step(
    store: dict[str, Any],
    name: str,
    project_id: str,
    order: int = 0,
    journey_id: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "journey_id": journey_id,
        "order": order,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store["steps"].get(step_id)


# WorklistTask functions
def get_worklist_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]

    # Enrich with names
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        project = store["projects"].get(item.get("project_id"))
        step = store["steps"].get(item.get("step_id"))
        item["client_name"] = client["name"] if client else "Unknown"
        item["project_name"] = project["name"] if project else "Unknown"
        item["step_name"] = step["name"] if step else "Unknown"

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]

    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]

    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_worklist_tasks_tree(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    status: Optional[str] = None,
    clients_per_page: int = 10,
) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]

    # Enrich with names
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        project = store["projects"].get(item.get("project_id"))
        step = store["steps"].get(item.get("step_id"))
        item["client_name"] = client["name"] if client else "Unknown"
        item["project_name"] = project["name"] if project else "Unknown"
        item["step_name"] = step["name"] if step else "Unknown"

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]

    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]

    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]

    if status:
        items = [i for i in items if i.get("status") == status]

    # Group by client > project
    client_map: dict[str, dict] = {}
    for task in items:
        cid = task.get("client_id")
        pid = task.get("project_id")

        if cid not in client_map:
            client_map[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name"),
                "projects": {},
            }

        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name"),
                "tasks": [],
                "step_ids": set(),
            }

        client_map[cid]["projects"][pid]["tasks"].append(
            {
                "id": task["id"],
                "step_name": task.get("step_name"),
                "task_type": task.get("task_type"),
                "status": task.get("status"),
            }
        )
        client_map[cid]["projects"][pid]["step_ids"].add(task.get("step_id"))

    # Build response structure
    clients_list = []
    for cid, cdata in client_map.items():
        projects_list = []
        total_client_tasks = 0
        for pid, pdata in cdata["projects"].items():
            task_count = len(pdata["tasks"])
            step_count = len(pdata["step_ids"])
            total_client_tasks += task_count
            projects_list.append(
                {
                    "project_id": pid,
                    "project_name": pdata["project_name"],
                    "step_count": step_count,
                    "task_count": task_count,
                    "tasks": pdata["tasks"],
                }
            )

        clients_list.append(
            {
                "client_id": cid,
                "client_name": cdata["client_name"],
                "project_count": len(projects_list),
                "task_count": total_client_tasks,
                "projects": projects_list,
            }
        )

    # Sort clients by name and paginate
    clients_list.sort(key=lambda c: c.get("client_name", ""))
    paginated_clients = clients_list[:clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": len(items),
        "total_clients": len(clients_list),
    }


def get_worklist_task(
    store: dict[str, Any], task_id: str, user_id: str
) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None

    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id"))
    task["client_name"] = client["name"] if client else "Unknown"
    task["project_name"] = project["name"] if project else "Unknown"
    task["step_name"] = step["name"] if step else "Unknown"
    return task


def update_worklist_task_status(
    store: dict[str, Any], task_id: str, user_id: str, status: str
) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None

    task["status"] = status
    task["updated_at"] = datetime.utcnow()

    if status == "completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None

    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id"))
    task["client_name"] = client["name"] if client else "Unknown"
    task["project_name"] = project["name"] if project else "Unknown"
    task["step_name"] = step["name"] if step else "Unknown"
    return task


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]

    client_ids = set()
    project_ids = set()
    task_types_set = set()

    for task in tasks:
        client_ids.add(task.get("client_id"))
        project_ids.add(task.get("project_id"))
        task_types_set.add(task.get("task_type"))

    clients = []
    for cid in client_ids:
        client = store["clients"].get(cid)
        if client:
            clients.append({"id": client["id"], "name": client["name"]})

    projects = []
    for pid in project_ids:
        project = store["projects"].get(pid)
        if project:
            projects.append({"id": project["id"], "name": project["name"]})

    return {
        "clients": sorted(clients, key=lambda x: x["name"]),
        "projects": sorted(projects, key=lambda x: x["name"]),
        "task_types": sorted(list(task_types_set)),
    }


def create_worklist_task(
    store: dict[str, Any],
    user_id: str,
    client_id: str,
    project_id: str,
    step_id: str,
    task_type: str,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "client_id": client_id,
        "project_id": project_id,
        "step_id": step_id,
        "task_type": task_type,
        "status": "pending",
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_tasks"][record_id] = record
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]

    pending_count = sum(1 for t in tasks if t.get("status") == "pending")
    completed_count = sum(1 for t in tasks if t.get("status") == "completed")

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    # Enrich recent tasks with names
    sorted_tasks = sorted(tasks, key=lambda t: t.get("assigned_at") or datetime.min, reverse=True)
    recent = sorted_tasks[:5]
    for task in recent:
        client = store["clients"].get(task.get("client_id"))
        project = store["projects"].get(task.get("project_id"))
        step = store["steps"].get(task.get("step_id"))
        task["client_name"] = client["name"] if client else "Unknown"
        task["project_name"] = project["name"] if project else "Unknown"
        task["step_name"] = step["name"] if step else "Unknown"

    return {
        "total_pending_tasks": pending_count,
        "total_completed_tasks": completed_count,
        "total_projects": len(store["projects"]),
        "total_clients": len(store["clients"]),
        "tasks_by_type": tasks_by_type,
        "recent_activity": recent,
    }


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    items.sort(key=lambda i: (not i.get("is_featured", False), i.get("name", "")))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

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


def create_marketplace_item(
    store: dict[str, Any],
    name: str,
    description: str,
    category: str,
    icon_url: Optional[str] = None,
    is_featured: bool = False,
    tags: Optional[list[str]] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "icon_url": icon_url,
        "is_featured": is_featured,
        "tags": tags or [],
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


# Favorite functions
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    # Add item_name
    for item in items:
        it = item.get("item_type")
        iid = item.get("item_id")
        name = "Unknown"
        if it == "project":
            obj = store["projects"].get(iid)
            if obj:
                name = obj.get("name", "Unknown")
        elif it == "marketplace_item":
            obj = store["marketplace_items"].get(iid)
            if obj:
                name = obj.get("name", "Unknown")
        elif it == "chat":
            obj = store["chats"].get(iid)
            if obj:
                name = obj.get("title", "Unknown")
        item["item_name"] = name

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(
    store: dict[str, Any], user_id: str, data: FavoriteCreateRequest
) -> Optional[dict | str]:
    # Verify item exists
    item_exists = False
    item_name = "Unknown"
    if data.item_type == "project":
        obj = store["projects"].get(data.item_id)
        if obj:
            item_exists = True
            item_name = obj.get("name", "Unknown")
    elif data.item_type == "marketplace_item":
        obj = store["marketplace_items"].get(data.item_id)
        if obj:
            item_exists = True
            item_name = obj.get("name", "Unknown")
    elif data.item_type == "chat":
        obj = store["chats"].get(data.item_id)
        if obj:
            item_exists = True
            item_name = obj.get("title", "Unknown")

    if not item_exists:
        return None

    # Check for duplicate
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("item_type") == data.item_type
            and fav.get("item_id") == data.item_id
        ):
            return "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    is_archived: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]

    # Sort by last_message_at DESC (nulls last), then created_at DESC
    def sort_key(c):
        lm = c.get("last_message_at")
        ca = c.get("created_at") or datetime.min
        if lm:
            return (0, lm)
        return (1, ca)

    items.sort(key=sort_key, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    # Get messages
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)

    return {
        "id": chat["id"],
        "title": chat.get("title"),
        "is_archived": chat.get("is_archived"),
        "project_id": chat.get("project_id"),
        "messages": messages,
        "created_at": chat.get("created_at"),
        "updated_at": chat.get("updated_at"),
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": data.title or "New Chat",
        "is_archived": False,
        "project_id": data.project_id,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def update_chat(
    store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdateRequest
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    return chat


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    # Delete messages
    msgs_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msgs_to_delete:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def send_chat_message(
    store: dict[str, Any], chat_id: str, user_id: str, content: str
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    now = datetime.utcnow()

    # User message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg

    # Assistant response (placeholder)
    asst_msg_id = str(uuid.uuid4())
    asst_msg = {
        "id": asst_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{content[:50]}...' and will help you with that.",
        "created_at": now,
    }
    store["chat_messages"][asst_msg_id] = asst_msg

    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now

    return {"user_message": user_msg, "assistant_message": asst_msg}


# User functions
def get_user_profile(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if not user:
        # Create default user
        now = datetime.utcnow()
        user = {
            "id": user_id,
            "name": "Demo User",
            "email": "demo@example.com",
            "role": "Platform User",
            "avatar_url": None,
            "created_at": now,
            "updated_at": now,
        }
        store["users"][user_id] = user
    return user


def create_user(
    store: dict[str, Any],
    user_id: str,
    name: str,
    email: str,
    role: Optional[str] = None,
    avatar_url: Optional[str] = None,
) -> dict:
    now = datetime.utcnow()
    record = {
        "id": user_id,
        "name": name,
        "email": email,
        "role": role,
        "avatar_url": avatar_url,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = record
    return record


# Notification functions
def get_notifications(
    store: dict[str, Any],
    user_id: str,
    is_read: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]

    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]

    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)

    unread_count = sum(1 for n in store["notifications"].values() if n.get("user_id") == user_id and not n.get("is_read"))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "unread_count": unread_count,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def mark_notification_read(
    store: dict[str, Any], notification_id: str, user_id: str
) -> Optional[dict]:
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


def create_notification(
    store: dict[str, Any],
    user_id: str,
    title: str,
    message: str,
    notif_type: str,
    related_entity_type: Optional[str] = None,
    related_entity_id: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": title,
        "message": message,
        "type": notif_type,
        "is_read": False,
        "related_entity_type": related_entity_type,
        "related_entity_id": related_entity_id,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store.get("clients"):
        return

    DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"

    # Create default user
    create_user(
        store,
        DEFAULT_USER_ID,
        "John Smith",
        "john.smith@example.com",
        "Senior Consultant",
        None,
    )

    # Create clients
    client1 = create_client(store, "Acme Corporation", "Global manufacturing leader")
    client2 = create_client(store, "TechStart Inc", "Innovative tech startup")
    client3 = create_client(store, "GlobalBank Ltd", "International banking services")

    # Create projects
    proj1 = create_project(
        store,
        ProjectCreateRequest(
            name="Digital Transformation",
            description="Complete digital overhaul of operations",
            client_id=client1["id"],
        ),
    )
    proj2 = create_project(
        store,
        ProjectCreateRequest(
            name="Mobile App Launch",
            description="New customer-facing mobile application",
            client_id=client2["id"],
        ),
    )
    proj3 = create_project(
        store,
        ProjectCreateRequest(
            name="Risk Assessment Framework",
            description="Comprehensive risk management system",
            client_id=client3["id"],
        ),
    )

    # Create steps
    step1 = create_step(store, "Requirements Gathering", proj1["id"], 1)
    step2 = create_step(store, "Technical Design", proj1["id"], 2)
    step3 = create_step(store, "UI/UX Design", proj2["id"], 1)
    step4 = create_step(store, "Development Phase", proj2["id"], 2)
    step5 = create_step(store, "Risk Identification", proj3["id"], 1)
    step6 = create_step(store, "Mitigation Planning", proj3["id"], 2)

    # Create worklist tasks
    create_worklist_task(
        store, DEFAULT_USER_ID, client1["id"], proj1["id"], step1["id"], "Review"
    )
    create_worklist_task(
        store, DEFAULT_USER_ID, client1["id"], proj1["id"], step2["id"], "Approval"
    )
    create_worklist_task(
        store, DEFAULT_USER_ID, client2["id"], proj2["id"], step3["id"], "Input Required"
    )
    create_worklist_task(
        store, DEFAULT_USER_ID, client2["id"], proj2["id"], step4["id"], "Review"
    )
    create_worklist_task(
        store, DEFAULT_USER_ID, client3["id"], proj3["id"], step5["id"], "Approval"
    )

    # Create marketplace items
    create_marketplace_item(
        store,
        "AI Document Analyzer",
        "Automatically analyze and extract insights from documents using advanced AI",
        "ai_starter",
        None,
        True,
        ["AI", "Documents", "Analysis"],
    )
    create_marketplace_item(
        store,
        "Project Dashboard Template",
        "Ready-to-use project management dashboard with analytics",
        "template",
        None,
        False,
        ["Dashboard", "Projects", "Analytics"],
    )
    create_marketplace_item(
        store,
        "Workflow Automation Tool",
        "Automate repetitive tasks and streamline your workflows",
        "tool",
        None,
        True,
        ["Automation", "Productivity"],
    )
    create_marketplace_item(
        store,
        "Slack Integration",
        "Connect your workspace with Slack for real-time notifications",
        "integration",
        None,
        False,
        ["Slack", "Notifications", "Communication"],
    )

    # Create notifications
    create_notification(
        store,
        DEFAULT_USER_ID,
        "New Task Assigned",
        "You have been assigned a new review task for Digital Transformation project",
        "task_assigned",
        "task",
        None,
    )
    create_notification(
        store,
        DEFAULT_USER_ID,
        "Project Update",
        "Mobile App Launch project has been updated with new requirements",
        "project_update",
        "project",
        proj2["id"],
    )
    create_notification(
        store,
        DEFAULT_USER_ID,
        "System Maintenance",
        "Scheduled maintenance will occur this weekend",
        "system",
        None,
        None,
    )