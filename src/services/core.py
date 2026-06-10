import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    TaskStatusUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest, ChatUpdateRequest, ChatMessageCreateRequest,
)
from src.database import get_store


# ==================== TASK FUNCTIONS ====================

def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    # Enrich with client/project names
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        project = store["projects"].get(item.get("project_id"))
        item["client_name"] = client["name"] if client else "Unknown"
        item["project_name"] = project["name"] if project else "Unknown"

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    # Filters
    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        },
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    task["client_name"] = client["name"] if client else "Unknown"
    task["project_name"] = project["name"] if project else "Unknown"
    return task


def update_task_status(
    store: dict[str, Any],
    task_id: str,
    data: TaskStatusUpdateRequest,
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    now = datetime.utcnow()
    task["is_completed"] = data.is_completed
    task["completed_at"] = now if data.is_completed else None
    task["updated_at"] = now

    # Create activity record
    if data.is_completed:
        create_activity(
            store,
            activity_type="task_completed",
            description=f"Task '{task.get('step_name')}' was marked as completed",
            entity_type="task",
            entity_id=task_id,
        )

    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    task["client_name"] = client["name"] if client else "Unknown"
    task["project_name"] = project["name"] if project else "Unknown"
    return task


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    clients_per_page: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    # Enrich with client/project names
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        project = store["projects"].get(item.get("project_id"))
        item["client_name"] = client["name"] if client else "Unknown"
        item["project_name"] = project["name"] if project else "Unknown"

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    # Filters
    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    # Group by client then project
    clients_map: dict[str, dict] = {}
    for task in items:
        cid = task.get("client_id")
        pid = task.get("project_id")

        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name"),
                "projects": {},
            }

        if pid not in clients_map[cid]["projects"]:
            clients_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name"),
                "tasks": [],
                "step_names": set(),
            }

        clients_map[cid]["projects"][pid]["tasks"].append({
            "id": task["id"],
            "step_name": task.get("step_name"),
            "task_type": task.get("task_type"),
            "is_completed": task.get("is_completed", False),
        })
        clients_map[cid]["projects"][pid]["step_names"].add(task.get("step_name"))

    # Build response
    grouped_clients = []
    for cid, client_data in list(clients_map.items())[:clients_per_page]:
        projects = []
        total_client_tasks = 0
        for pid, proj_data in client_data["projects"].items():
            task_count = len(proj_data["tasks"])
            total_client_tasks += task_count
            projects.append({
                "project_id": pid,
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["step_names"]),
                "task_count": task_count,
                "tasks": proj_data["tasks"],
            })
        grouped_clients.append({
            "client_id": cid,
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": total_client_tasks,
            "projects": projects,
        })

    return {
        "clients": grouped_clients,
        "total_tasks": len(items),
        "total_clients": len(clients_map),
    }


# ==================== CLIENT FUNCTIONS ====================

def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["clients"].values())

    # Compute project_count for each client
    for client in items:
        client["project_count"] = sum(
            1 for p in store["projects"].values()
            if p.get("client_id") == client["id"]
        )

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Sort by name
    items.sort(key=lambda i: i.get("name", "").lower())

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
        },
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    client["project_count"] = sum(
        1 for p in store["projects"].values()
        if p.get("client_id") == client_id
    )
    return client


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
    record["project_count"] = 0
    return record


def update_client(
    store: dict[str, Any],
    client_id: str,
    data: ClientUpdateRequest,
) -> Optional[dict]:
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

    # Cascade delete projects
    projects_to_delete = [
        pid for pid, p in store["projects"].items()
        if p.get("client_id") == client_id
    ]
    for pid in projects_to_delete:
        delete_project(store, pid)

    # Cascade delete tasks
    tasks_to_delete = [
        tid for tid, t in store["tasks"].items()
        if t.get("client_id") == client_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]

    del store["clients"][client_id]
    return True


# ==================== PROJECT FUNCTIONS ====================

def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    status: Optional[List[str]] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())

    # Enrich with client_name and task_count
    for project in items:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client["name"] if client else "Unknown"
        project["task_count"] = sum(
            1 for t in store["tasks"].values()
            if t.get("project_id") == project["id"]
        )

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filters
    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if status:
        items = [i for i in items if i.get("status") in status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        },
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else "Unknown"
    project["task_count"] = sum(
        1 for t in store["tasks"].values()
        if t.get("project_id") == project_id
    )
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    # Verify client exists
    if data.client_id not in store["clients"]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record

    # Create activity
    create_activity(
        store,
        activity_type="project_created",
        description=f"Project '{data.name}' was created",
        entity_type="project",
        entity_id=record_id,
    )

    client = store["clients"].get(data.client_id)
    record["client_name"] = client["name"] if client else "Unknown"
    record["task_count"] = 0
    return record


def update_project(
    store: dict[str, Any],
    project_id: str,
    data: ProjectUpdateRequest,
) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client["name"] if client else "Unknown"
    record["task_count"] = sum(
        1 for t in store["tasks"].values()
        if t.get("project_id") == project_id
    )
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete tasks
    tasks_to_delete = [
        tid for tid, t in store["tasks"].items()
        if t.get("project_id") == project_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]

    del store["projects"][project_id]
    return True


# ==================== MARKETPLACE FUNCTIONS ====================

def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[List[str]] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    # Filter
    if category:
        items = [i for i in items if i.get("category") in category]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)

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
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ==================== FAVORITE FUNCTIONS ====================

def get_favorites(
    store: dict[str, Any],
    entity_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())

    # Resolve entity names
    for fav in items:
        fav["entity_name"] = _resolve_entity_name(store, fav["entity_type"], fav["entity_id"])

    # Filter
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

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
        },
    }


def _resolve_entity_name(store: dict[str, Any], entity_type: str, entity_id: str) -> str:
    if entity_type == "project":
        entity = store["projects"].get(entity_id)
        return entity["name"] if entity else "Unknown"
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
        return entity["name"] if entity else "Unknown"
    elif entity_type == "chat":
        entity = store["chats"].get(entity_id)
        return entity["title"] if entity else "Unknown"
    return "Unknown"


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest):
    # Validate entity exists
    entity_type = data.entity_type
    entity_id = data.entity_id

    if entity_type == "project" and entity_id not in store["projects"]:
        return None
    elif entity_type == "marketplace_item" and entity_id not in store["marketplace_items"]:
        return None
    elif entity_type == "chat" and entity_id not in store["chats"]:
        return None

    # Check for duplicates
    for fav in store["favorites"].values():
        if fav["entity_type"] == entity_type and fav["entity_id"] == entity_id:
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
    record["entity_name"] = _resolve_entity_name(store, entity_type, entity_id)
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ==================== DASHBOARD FUNCTIONS ====================

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())

    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())

    pending_tasks = sum(1 for t in tasks if not t.get("is_completed", False))
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("is_completed") and t.get("completed_at") and t["completed_at"] >= today_start
    )
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    total_clients = len(clients)

    # Tasks by type
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    # Recent completions (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_completions = sum(
        1 for t in tasks
        if t.get("is_completed") and t.get("completed_at") and t["completed_at"] >= seven_days_ago
    )

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
        "recent_completions": recent_completions,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    return {"items": activities[:limit]}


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
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": now,
    }
    store["activities"][record_id] = record
    return record


# ==================== CHAT FUNCTIONS ====================

def get_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["chats"].values())

    # Compute message_count and last_message_at
    for chat in items:
        messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]]
        chat["message_count"] = len(messages)
        if messages:
            chat["last_message_at"] = max(m["created_at"] for m in messages)
        else:
            chat["last_message_at"] = None

    # Filter by archived
    items = [i for i in items if i.get("is_archived", False) == is_archived]

    # Search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    # Sort by updated_at desc
    items.sort(key=lambda i: i.get("updated_at") or "", reverse=True)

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
        },
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")

    return {
        **chat,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> Optional[dict]:
    # Validate project if provided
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

    # Create activity
    create_activity(
        store,
        activity_type="chat_started",
        description=f"Chat '{record['title']}' was started",
        entity_type="chat",
        entity_id=record_id,
    )

    # Handle initial message
    if data.initial_message:
        _create_chat_message(store, record_id, "user", data.initial_message)
        ai_response = f"This is a simulated AI response to: {data.initial_message}"
        _create_chat_message(store, record_id, "assistant", ai_response)

    record["message_count"] = len([m for m in store["chat_messages"].values() if m.get("chat_id") == record_id])
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == record_id]
    record["last_message_at"] = max((m["created_at"] for m in messages), default=None)

    return record


def update_chat(
    store: dict[str, Any],
    chat_id: str,
    data: ChatUpdateRequest,
) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    record["message_count"] = len(messages)
    record["last_message_at"] = max((m["created_at"] for m in messages), default=None)

    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False

    # Delete messages
    messages_to_delete = [
        mid for mid, m in store["chat_messages"].items()
        if m.get("chat_id") == chat_id
    ]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def send_chat_message(
    store: dict[str, Any],
    chat_id: str,
    data: ChatMessageCreateRequest,
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    # Create user message
    user_message = _create_chat_message(store, chat_id, "user", data.content)

    # Generate AI response
    ai_content = f"This is a simulated AI response to: {data.content}"
    assistant_message = _create_chat_message(store, chat_id, "assistant", ai_content)

    # Update chat timestamp
    chat["updated_at"] = datetime.utcnow()

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


def _create_chat_message(
    store: dict[str, Any],
    chat_id: str,
    role: str,
    content: str,
) -> dict:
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
    return record


# ==================== FILTER OPTIONS ====================

def get_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())

    # Get distinct clients and projects from tasks
    client_ids = set(t.get("client_id") for t in tasks if t.get("client_id"))
    project_ids = set(t.get("project_id") for t in tasks if t.get("project_id"))

    clients = [
        {"id": cid, "name": store["clients"].get(cid, {}).get("name", "Unknown")}
        for cid in client_ids
        if cid in store["clients"]
    ]
    clients.sort(key=lambda c: c["name"].lower())

    projects = [
        {"id": pid, "name": store["projects"].get(pid, {}).get("name", "Unknown")}
        for pid in project_ids
        if pid in store["projects"]
    ]
    projects.sort(key=lambda p: p["name"].lower())

    return {
        "clients": clients,
        "projects": projects,
        "task_types": ["Review", "Approval", "Input Required"],
    }


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create clients
    clients_data = [
        {"name": "Acme Corporation", "description": "Global manufacturing company", "industry": "Manufacturing", "contact_email": "contact@acme.com"},
        {"name": "TechStart Inc", "description": "Innovative technology startup", "industry": "Technology", "contact_email": "hello@techstart.io"},
        {"name": "Global Finance Ltd", "description": "International financial services", "industry": "Finance", "contact_email": "info@globalfinance.com"},
        {"name": "HealthCare Plus", "description": "Healthcare solutions provider", "industry": "Healthcare", "contact_email": "support@healthcareplus.org"},
    ]

    client_ids = []
    for data in clients_data:
        client_id = str(uuid.uuid4())
        store["clients"][client_id] = {
            "id": client_id,
            **data,
            "created_at": now,
            "updated_at": now,
        }
        client_ids.append(client_id)

    # Create projects
    projects_data = [
        {"name": "Digital Transformation Initiative", "description": "Complete digital overhaul of operations", "client_id": client_ids[0], "status": "Active", "start_date": date.today() - timedelta(days=30), "end_date": date.today() + timedelta(days=90)},
        {"name": "Cloud Migration Project", "description": "Migrate infrastructure to cloud", "client_id": client_ids[0], "status": "Active", "start_date": date.today() - timedelta(days=15), "end_date": date.today() + timedelta(days=60)},
        {"name": "AI Integration Platform", "description": "Implement AI-powered solutions", "client_id": client_ids[1], "status": "Active", "start_date": date.today() - timedelta(days=7), "end_date": date.today() + timedelta(days=120)},
        {"name": "Risk Assessment System", "description": "Automated risk evaluation platform", "client_id": client_ids[2], "status": "On Hold", "start_date": date.today() - timedelta(days=60), "end_date": date.today() + timedelta(days=30)},
        {"name": "Patient Portal Redesign", "description": "Modern patient engagement platform", "client_id": client_ids[3], "status": "Active", "start_date": date.today() - timedelta(days=45), "end_date": date.today() + timedelta(days=45)},
    ]

    project_ids = []
    for data in projects_data:
        project_id = str(uuid.uuid4())
        store["projects"][project_id] = {
            "id": project_id,
            **data,
            "created_at": now,
            "updated_at": now,
        }
        project_ids.append(project_id)

    # Create tasks
    tasks_data = [
        {"client_id": client_ids[0], "project_id": project_ids[0], "step_name": "Requirements Analysis", "task_type": "Review", "is_completed": False, "assigned_at": now - timedelta(days=5)},
        {"client_id": client_ids[0], "project_id": project_ids[0], "step_name": "Architecture Design", "task_type": "Approval", "is_completed": False, "assigned_at": now - timedelta(days=3)},
        {"client_id": client_ids[0], "project_id": project_ids[1], "step_name": "Infrastructure Assessment", "task_type": "Input Required", "is_completed": False, "assigned_at": now - timedelta(days=2)},
        {"client_id": client_ids[1], "project_id": project_ids[2], "step_name": "Data Model Review", "task_type": "Review", "is_completed": True, "assigned_at": now - timedelta(days=10), "completed_at": now - timedelta(days=1)},
        {"client_id": client_ids[1], "project_id": project_ids[2], "step_name": "API Design", "task_type": "Approval", "is_completed": False, "assigned_at": now - timedelta(days=1)},
        {"client_id": client_ids[2], "project_id": project_ids[3], "step_name": "Risk Criteria Definition", "task_type": "Input Required", "is_completed": False, "assigned_at": now - timedelta(days=4)},
        {"client_id": client_ids[3], "project_id": project_ids[4], "step_name": "User Research Review", "task_type": "Review", "is_completed": False, "assigned_at": now - timedelta(days=6)},
        {"client_id": client_ids[3], "project_id": project_ids[4], "step_name": "Wireframe Approval", "task_type": "Approval", "is_completed": False, "assigned_at": now - timedelta(days=2)},
    ]

    for data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            **data,
            "completed_at": data.get("completed_at"),
            "created_at": now,
            "updated_at": now,
        }

    # Create marketplace items
    marketplace_data = [
        {"name": "AI Document Analyzer", "category": "AI Tools", "description": "Automatically extract insights from documents using advanced NLP", "long_description": "A comprehensive document analysis tool that uses state-of-the-art natural language processing to extract key information, summarize content, and identify important entities.", "popularity": 156, "is_featured": True, "tags": ["NLP", "Documents", "Automation"]},
        {"name": "Project Dashboard Template", "category": "Templates", "description": "Ready-to-use project management dashboard with KPI tracking", "long_description": "A fully customizable dashboard template that provides real-time visibility into project metrics, team performance, and milestone tracking.", "popularity": 234, "is_featured": True, "tags": ["Dashboard", "KPIs", "Management"]},
        {"name": "Workflow Accelerator", "category": "Accelerators", "description": "Speed up common business processes with pre-built automations", "long_description": "A collection of pre-configured workflow templates that can be easily customized to match your business processes.", "popularity": 189, "is_featured": False, "tags": ["Workflow", "Automation", "Efficiency"]},
        {"name": "Salesforce Connector", "category": "Integrations", "description": "Seamless integration with Salesforce CRM", "long_description": "Bi-directional sync with Salesforce, enabling real-time data exchange between platforms.", "popularity": 312, "is_featured": True, "tags": ["CRM", "Salesforce", "Sync"]},
        {"name": "Advanced Analytics Suite", "category": "Analytics", "description": "Comprehensive analytics and reporting tools", "long_description": "A powerful analytics platform with customizable reports, predictive modeling, and data visualization capabilities.", "popularity": 278, "is_featured": False, "tags": ["Analytics", "Reports", "BI"]},
    ]

    for data in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **data,
            "icon_url": None,
            "created_at": now,
            "updated_at": now,
        }

    # Create sample chat
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "title": "Project Planning Discussion",
        "project_id": project_ids[0],
        "is_archived": False,
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=1),
    }

    # Create chat messages
    messages = [
        {"role": "user", "content": "What are the key milestones for this project?", "created_at": now - timedelta(hours=2)},
        {"role": "assistant", "content": "Based on the project scope, the key milestones include: 1) Requirements completion, 2) Architecture approval, 3) Development phase completion, 4) User acceptance testing, and 5) Go-live.", "created_at": now - timedelta(hours=2) + timedelta(minutes=1)},
    ]

    for msg in messages:
        msg_id = str(uuid.uuid4())
        store["chat_messages"][msg_id] = {
            "id": msg_id,
            "chat_id": chat_id,
            **msg,
        }

    # Create activities
    activities_data = [
        {"activity_type": "project_created", "description": "Project 'Digital Transformation Initiative' was created", "entity_type": "project", "entity_id": project_ids[0], "timestamp": now - timedelta(days=30)},
        {"activity_type": "task_assigned", "description": "Task 'Requirements Analysis' was assigned", "entity_type": "task", "timestamp": now - timedelta(days=5)},
        {"activity_type": "task_completed", "description": "Task 'Data Model Review' was marked as completed", "entity_type": "task", "timestamp": now - timedelta(days=1)},
        {"activity_type": "chat_started", "description": "Chat 'Project Planning Discussion' was started", "entity_type": "chat", "entity_id": chat_id, "timestamp": now - timedelta(hours=2)},
    ]

    for data in activities_data:
        activity_id = str(uuid.uuid4())
        store["activities"][activity_id] = {
            "id": activity_id,
            **data,
        }