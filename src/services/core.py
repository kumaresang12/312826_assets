import uuid
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
    ChatUpdateRequest,
)


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ============== TASK SERVICES ==============


def _get_enriched_tasks(store: dict[str, Any], user_id: str) -> List[dict]:
    """Get all tasks for user with enriched data from related entities."""
    tasks = []
    for task in store["tasks"].values():
        if task.get("assigned_user_id") != user_id:
            continue

        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue

        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue

        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue

        journey = store["journeys"].get(step.get("journey_id"))

        enriched = {
            **task,
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_name": step["name"],
            "journey_id": journey["id"] if journey else None,
            "journey_name": journey["name"] if journey else None,
        }
        tasks.append(enriched)

    return tasks


def _filter_tasks(
    tasks: List[dict],
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
) -> List[dict]:
    """Apply filters to task list."""
    if search:
        search_lower = search.lower()
        tasks = [
            t
            for t in tasks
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

    return tasks


def get_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = _get_enriched_tasks(store, user_id)
    tasks = _filter_tasks(tasks, search, client_id, project_id, task_type, status)

    reverse = order == "desc"
    tasks.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)

    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start : start + page_size]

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
    user_id: str,
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = _get_enriched_tasks(store, user_id)
    tasks = _filter_tasks(tasks, search, client_id, project_id, task_type)

    # Group by client, then project
    client_map: dict[str, dict] = {}
    for task in tasks:
        cid = task["client_id"]
        pid = task["project_id"]

        if cid not in client_map:
            client_map[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }

        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
            }

        client_map[cid]["projects"][pid]["tasks"].append(
            {
                "id": task["id"],
                "step_name": task["step_name"],
                "task_type": task["task_type"],
                "status": task["status"],
                "assigned_at": task["assigned_at"],
            }
        )

    # Build client groups
    clients = []
    total_tasks = 0
    for cid, cdata in client_map.items():
        projects = []
        client_task_count = 0
        for pid, pdata in cdata["projects"].items():
            step_ids = set(
                store["tasks"][t["id"]].get("step_id") for t in pdata["tasks"]
            )
            projects.append(
                {
                    "project_id": pdata["project_id"],
                    "project_name": pdata["project_name"],
                    "step_count": len(step_ids),
                    "task_count": len(pdata["tasks"]),
                    "tasks": pdata["tasks"],
                }
            )
            client_task_count += len(pdata["tasks"])

        clients.append(
            {
                "client_id": cdata["client_id"],
                "client_name": cdata["client_name"],
                "project_count": len(projects),
                "task_count": client_task_count,
                "projects": projects,
            }
        )
        total_tasks += client_task_count

    clients.sort(key=lambda c: c["client_name"])
    total_clients = len(clients)
    start = (page - 1) * page_size
    paginated_clients = clients[start : start + page_size]

    return {
        "clients": paginated_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size
            if total_clients > 0
            else 0,
        },
        "total_tasks": total_tasks,
    }


def get_task(store: dict[str, Any], user_id: str, task_id: str) -> Optional[dict]:
    tasks = _get_enriched_tasks(store, user_id)
    for task in tasks:
        if task["id"] == task_id:
            return task
    return None


def update_task_status(
    store: dict[str, Any], user_id: str, task_id: str, status: str
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    now = _now()
    task["status"] = status
    task["updated_at"] = now

    if status == "completed":
        task["completed_at"] = now
        _log_activity(
            store, user_id, "task_completed", f"Completed task", task_id, "task"
        )
    else:
        task["completed_at"] = None

    return get_task(store, user_id, task_id)


def export_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_id: Optional[List[str]] = None,
    project_id: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    export_format: str = "csv",
) -> tuple:
    tasks = _get_enriched_tasks(store, user_id)
    tasks = _filter_tasks(tasks, search, client_id, project_id, task_type)

    output = io.StringIO()
    headers = [
        "Client",
        "Project",
        "Step",
        "Task Type",
        "Status",
        "Assigned At",
        "Completed At",
    ]
    output.write(",".join(headers) + "\n")

    for t in tasks:
        row = [
            t.get("client_name", ""),
            t.get("project_name", ""),
            t.get("step_name", ""),
            t.get("task_type", ""),
            t.get("status", ""),
            str(t.get("assigned_at", "")),
            str(t.get("completed_at", "") or ""),
        ]
        output.write(",".join(f'"{v}"' for v in row) + "\n")

    output.seek(0)
    return iter([output.getvalue()]), "text/csv", "tasks_export.csv"


# ============== CLIENT SERVICES ==============


def get_clients(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_enriched_tasks(store, user_id)
    client_counts: dict[str, int] = {}
    client_names: dict[str, str] = {}

    for task in tasks:
        cid = task["client_id"]
        client_counts[cid] = client_counts.get(cid, 0) + 1
        client_names[cid] = task["client_name"]

    items = [
        {"id": cid, "name": client_names[cid], "task_count": count}
        for cid, count in client_counts.items()
    ]
    items.sort(key=lambda c: c["name"])

    return {"items": items}


# ============== PROJECT SERVICES ==============


def get_projects(
    store: dict[str, Any], user_id: str, client_id: Optional[str] = None
) -> dict:
    tasks = _get_enriched_tasks(store, user_id)
    if client_id:
        tasks = [t for t in tasks if t["client_id"] == client_id]

    project_counts: dict[str, int] = {}
    project_info: dict[str, dict] = {}

    for task in tasks:
        pid = task["project_id"]
        project_counts[pid] = project_counts.get(pid, 0) + 1
        if pid not in project_info:
            project_info[pid] = {
                "id": pid,
                "name": task["project_name"],
                "client_id": task["client_id"],
                "client_name": task["client_name"],
            }

    items = [
        {**project_info[pid], "task_count": count}
        for pid, count in project_counts.items()
    ]
    items.sort(key=lambda p: p["name"])

    return {"items": items}


# ============== DASHBOARD SERVICES ==============


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_enriched_tasks(store, user_id)
    today = _today()

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_today = sum(
        1
        for t in tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and (
            t["completed_at"].date() == today
            if isinstance(t["completed_at"], datetime)
            else False
        )
    )

    active_project_ids = set(
        t["project_id"] for t in tasks if t.get("status") == "pending"
    )
    client_ids = set(t["client_id"] for t in tasks)

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": len(active_project_ids),
        "total_clients": len(client_ids),
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(
    store: dict[str, Any], user_id: str, limit: int = 10
) -> dict:
    activities = [
        a for a in store["activity_logs"].values() if a.get("user_id") == user_id
    ]
    activities.sort(key=lambda a: a.get("timestamp", ""), reverse=True)
    return {"items": activities[:limit]}


# ============== MARKETPLACE SERVICES ==============


def get_marketplace_items(
    store: dict[str, Any],
    user_id: str,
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
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    user_favorites = _get_user_favorite_ids(store, user_id, "marketplace_item")
    for item in items:
        item["is_favorited"] = item["id"] in user_favorites

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)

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


def get_marketplace_item(
    store: dict[str, Any], user_id: str, item_id: str
) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    user_favorites = _get_user_favorite_ids(store, user_id, "marketplace_item")
    item["is_favorited"] = item["id"] in user_favorites
    return item


# ============== USER PROJECT SERVICES ==============


def get_user_projects(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = []
    user_favorites = _get_user_favorite_ids(store, user_id, "project")

    for project in store["projects"].values():
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue

        task_count = sum(
            1
            for t in store["tasks"].values()
            if _task_belongs_to_project(store, t, project["id"])
        )
        pending_task_count = sum(
            1
            for t in store["tasks"].values()
            if _task_belongs_to_project(store, t, project["id"])
            and t.get("status") == "pending"
        )

        items.append(
            {
                **project,
                "client_name": client["name"],
                "task_count": task_count,
                "pending_task_count": pending_task_count,
                "is_favorited": project["id"] in user_favorites,
            }
        )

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


def _task_belongs_to_project(
    store: dict[str, Any], task: dict, project_id: str
) -> bool:
    step = store["steps"].get(task.get("step_id"))
    return step is not None and step.get("project_id") == project_id


def get_user_project(
    store: dict[str, Any], user_id: str, project_id: str
) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None

    user_favorites = _get_user_favorite_ids(store, user_id, "project")

    task_count = sum(
        1
        for t in store["tasks"].values()
        if _task_belongs_to_project(store, t, project_id)
    )
    pending_task_count = sum(
        1
        for t in store["tasks"].values()
        if _task_belongs_to_project(store, t, project_id)
        and t.get("status") == "pending"
    )

    return {
        **project,
        "client_name": client["name"],
        "task_count": task_count,
        "pending_task_count": pending_task_count,
        "is_favorited": project_id in user_favorites,
    }


def create_project(
    store: dict[str, Any], user_id: str, data: ProjectCreateRequest
) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None

    now = _now()
    project_id = str(uuid.uuid4())
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project

    _log_activity(
        store, user_id, "project_created", f"Created project: {data.name}", project_id, "project"
    )

    return get_user_project(store, user_id, project_id)


def update_user_project(
    store: dict[str, Any], user_id: str, project_id: str, data: ProjectUpdateRequest
) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()

    return get_user_project(store, user_id, project_id)


def delete_user_project(
    store: dict[str, Any], user_id: str, project_id: str
) -> bool:
    project = store["projects"].get(project_id)
    if not project:
        return False

    project["status"] = "archived"
    project["updated_at"] = _now()
    return True


# ============== FAVORITE SERVICES ==============


def _get_user_favorite_ids(
    store: dict[str, Any], user_id: str, item_type: str
) -> set:
    return {
        f["item_id"]
        for f in store["favorites"].values()
        if f.get("user_id") == user_id and f.get("item_type") == item_type
    }


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]

    # Enrich with item names
    for fav in items:
        fav["item_name"] = _get_favorite_item_name(store, fav)

    items.sort(key=lambda f: f.get("created_at", ""), reverse=True)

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


def _get_favorite_item_name(store: dict[str, Any], fav: dict) -> str:
    item_type = fav.get("item_type")
    item_id = fav.get("item_id")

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


def add_favorite(
    store: dict[str, Any], user_id: str, data: FavoriteCreateRequest
) -> Optional[dict]:
    # Check if already favorited
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("item_type") == data.item_type
            and fav.get("item_id") == data.item_id
        ):
            return None

    # Validate item exists
    if data.item_type == "project" and data.item_id not in store["projects"]:
        return None
    if data.item_type == "marketplace_item" and data.item_id not in store["marketplace_items"]:
        return None
    if data.item_type == "chat" and data.item_id not in store["chats"]:
        return None

    now = _now()
    fav_id = str(uuid.uuid4())
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite

    favorite["item_name"] = _get_favorite_item_name(store, favorite)
    return favorite


def remove_favorite(
    store: dict[str, Any], user_id: str, favorite_id: str
) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False

    del store["favorites"][favorite_id]
    return True


# ============== CHAT SERVICES ==============


def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]

    items = [c for c in items if c.get("is_archived", False) == archived]

    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("title", "").lower()]

    # Enrich with message counts and project names
    for chat in items:
        chat["message_count"] = sum(
            1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]
        )
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            chat["project_name"] = project.get("name") if project else None

    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at", ""), reverse=True)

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


def get_chat(
    store: dict[str, Any], user_id: str, chat_id: str
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    messages = [
        m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("timestamp", ""))

    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project.get("name") if project else None

    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def create_chat(
    store: dict[str, Any], user_id: str, data: ChatCreateRequest
) -> Optional[dict]:
    # Validate project if provided
    if data.project_id and data.project_id not in store["projects"]:
        return None

    now = _now()
    chat_id = str(uuid.uuid4())

    title = data.title
    if not title:
        if data.initial_message:
            title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
        else:
            title = "New Chat"

    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": title,
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat

    if data.initial_message:
        send_chat_message(store, user_id, chat_id, data.initial_message, None)

    _log_activity(
        store, user_id, "chat_started", f"Started chat: {title}", chat_id, "chat"
    )

    chat["message_count"] = sum(
        1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id
    )
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project.get("name") if project else None

    return chat


def update_chat(
    store: dict[str, Any], user_id: str, chat_id: str, data: ChatUpdateRequest
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()

    chat["message_count"] = sum(
        1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id
    )
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project.get("name") if project else None

    return chat


def delete_chat(store: dict[str, Any], user_id: str, chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    # Delete messages
    msg_ids_to_delete = [
        mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id
    ]
    for mid in msg_ids_to_delete:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def send_chat_message(
    store: dict[str, Any],
    user_id: str,
    chat_id: str,
    content: str,
    agent: Optional[str] = None,
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    now = _now()

    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "timestamp": now,
    }
    store["chat_messages"][user_msg_id] = user_message

    # Create AI response
    assistant_msg_id = str(uuid.uuid4())
    ai_response = f"I understand you said: '{content[:100]}'. How can I help you further?"
    if agent:
        ai_response = f"[{agent}] " + ai_response

    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response,
        "timestamp": now,
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# ============== ACTIVITY LOG ==============


def _log_activity(
    store: dict[str, Any],
    user_id: str,
    activity_type: str,
    description: str,
    entity_id: Optional[str] = None,
    entity_type: Optional[str] = None,
) -> None:
    activity_id = str(uuid.uuid4())
    activity = {
        "id": activity_id,
        "user_id": user_id,
        "type": activity_type,
        "description": description,
        "related_entity_id": entity_id,
        "related_entity_type": entity_type,
        "timestamp": _now(),
    }
    store["activity_logs"][activity_id] = activity


# ============== SEED DATA ==============


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return

    now = _now()
    user_id = "user-001"

    # Create user
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@example.com",
        "title": "Project Manager",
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
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Industries",
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Tech Solutions Inc",
        "created_at": now,
        "updated_at": now,
    }

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete redesign of corporate website",
        "client_id": client1_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "iOS and Android mobile application",
        "client_id": client2_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Data Migration",
        "description": "Legacy system data migration project",
        "client_id": client3_id,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }

    # Create journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())

    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "name": "Design Phase",
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "name": "Development Phase",
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now,
    }

    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Wireframe Review",
        "journey_id": journey1_id,
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Approval",
        "journey_id": journey1_id,
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "API Integration Review",
        "journey_id": journey2_id,
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "User Requirements",
        "journey_id": journey2_id,
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Migration Plan Approval",
        "journey_id": None,
        "project_id": project3_id,
        "created_at": now,
        "updated_at": now,
    }

    # Create tasks
    task_data = [
        (step1_id, "Review", "pending", now - timedelta(days=2)),
        (step2_id, "Approval", "pending", now - timedelta(days=1)),
        (step3_id, "Review", "completed", now - timedelta(days=5)),
        (step4_id, "Input Required", "pending", now - timedelta(hours=12)),
        (step5_id, "Approval", "pending", now - timedelta(days=3)),
    ]

    for step_id, task_type, status, assigned_at in task_data:
        task_id = str(uuid.uuid4())
        completed_at = now if status == "completed" else None
        store["tasks"][task_id] = {
            "id": task_id,
            "step_id": step_id,
            "assigned_user_id": user_id,
            "task_type": task_type,
            "status": status,
            "assigned_at": assigned_at,
            "completed_at": completed_at,
            "created_at": assigned_at,
            "updated_at": now,
        }

    # Create marketplace items
    marketplace_data = [
        ("AI Document Analyzer", "Automatically analyze and extract insights from documents", "AI Starter", 150),
        ("Project Dashboard Template", "Ready-to-use project dashboard template", "Template", 89),
        ("Data Visualization Tool", "Create interactive data visualizations", "Tool", 120),
        ("Slack Integration", "Seamless integration with Slack workspace", "Integration", 75),
        ("AI Content Generator", "Generate content using advanced AI models", "AI Starter", 200),
    ]

    for name, desc, category, popularity in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "name": name,
            "description": desc,
            "category": category,
            "icon_url": None,
            "popularity": popularity,
            "created_at": now,
            "updated_at": now,
        }

    # Create sample chat
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": user_id,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now - timedelta(hours=2),
        "updated_at": now,
    }

    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "Can you help me plan the website redesign project timeline?",
        "timestamp": now - timedelta(hours=2),
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "Of course! I'd be happy to help you plan the timeline. Let's start by identifying the key milestones for the website redesign project.",
        "timestamp": now - timedelta(hours=2),
    }

    # Create activity logs
    activities = [
        ("task_assigned", "You were assigned a new review task", now - timedelta(hours=6)),
        ("project_created", "Website Redesign project was created", now - timedelta(days=1)),
        ("chat_started", "Started chat: Project Planning Discussion", now - timedelta(hours=2)),
    ]

    for atype, desc, timestamp in activities:
        aid = str(uuid.uuid4())
        store["activity_logs"][aid] = {
            "id": aid,
            "user_id": user_id,
            "type": atype,
            "description": desc,
            "related_entity_id": None,
            "related_entity_type": None,
            "timestamp": timestamp,
        }