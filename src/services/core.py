import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ProjectCreate,
    ProjectUpdate,
    FavoriteCreate,
    ChatCreate,
    ChatMessageCreate,
)

SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000001"


def _enrich_task(store: dict[str, Any], task: dict) -> Optional[dict]:
    """Enrich task with client_name, project_name, step_name."""
    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id"))
    if not client or not project or not step:
        return None
    if project.get("is_archived", False):
        return None
    return {
        **task,
        "client_name": client["name"],
        "project_name": project["name"],
        "step_name": step["name"],
    }


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[list[str]] = None,
    project_id: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    is_completed: Optional[bool] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = []
    for task in store["tasks"].values():
        enriched = _enrich_task(store, task)
        if enriched:
            items.append(enriched)

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if is_completed is not None:
        items = [i for i in items if i.get("is_completed") == is_completed]

    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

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


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[list[str]] = None,
    project_id: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    is_completed: Optional[bool] = None,
    clients_per_page: int = 10,
) -> dict:
    items = []
    for task in store["tasks"].values():
        enriched = _enrich_task(store, task)
        if enriched:
            items.append(enriched)

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if is_completed is not None:
        items = [i for i in items if i.get("is_completed") == is_completed]

    clients_map: dict[str, dict] = {}
    for task in items:
        cid = task["client_id"]
        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }
        pid = task["project_id"]
        if pid not in clients_map[cid]["projects"]:
            clients_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        clients_map[cid]["projects"][pid]["tasks"].append(task)
        clients_map[cid]["projects"][pid]["steps"].add(task["step_id"])

    grouped_clients = []
    for client_data in clients_map.values():
        projects_list = []
        total_client_tasks = 0
        for proj_data in client_data["projects"].values():
            proj_entry = {
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"],
            }
            projects_list.append(proj_entry)
            total_client_tasks += len(proj_data["tasks"])
        grouped_clients.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": total_client_tasks,
            "projects": projects_list,
        })

    grouped_clients.sort(key=lambda c: c["client_name"])
    paginated_clients = grouped_clients[:clients_per_page]

    return {
        "items": paginated_clients,
        "total_tasks": len(items),
        "total_clients": len(clients_map),
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def toggle_task_completion(store: dict[str, Any], task_id: str, is_completed: bool) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    now = datetime.utcnow()
    task["is_completed"] = is_completed
    task["completed_at"] = now if is_completed else None
    task["updated_at"] = now
    return _enrich_task(store, task)


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    items.sort(key=lambda i: i.get("name", ""))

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


def _enrich_project(store: dict[str, Any], project: dict) -> Optional[dict]:
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    return {**project, "client_name": client["name"]}


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = []
    for project in store["projects"].values():
        enriched = _enrich_project(store, project)
        if enriched:
            items.append(enriched)

    items = [i for i in items if i.get("is_archived", False) == is_archived]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    items.sort(key=lambda i: i.get("name", ""))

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
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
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
    del store["projects"][project_id]
    tasks_to_delete = [tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    steps_to_delete = [sid for sid, s in store["steps"].items() if s.get("project_id") == project_id]
    for sid in steps_to_delete:
        del store["steps"][sid]
    return True


def archive_project(store: dict[str, Any], project_id: str, is_archived: bool) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["is_archived"] = is_archived
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def _is_item_favorited(store: dict[str, Any], item_type: str, item_id: str) -> bool:
    for fav in store["favorites"].values():
        if fav.get("user_id") == SYSTEM_USER_ID and fav.get("item_type") == item_type and fav.get("item_id") == item_id:
            return True
    return False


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
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "is_favorited": _is_item_favorited(store, "marketplace_item", item["id"]),
        })

    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    return {
        **item,
        "is_favorited": _is_item_favorited(store, "marketplace_item", item_id),
    }


def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == SYSTEM_USER_ID]

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    enriched_items = []
    for fav in items:
        item_name = ""
        item_description = None
        if fav["item_type"] == "marketplace_item":
            mi = store["marketplace_items"].get(fav["item_id"])
            if mi:
                item_name = mi.get("name", "")
                item_description = mi.get("description")
        elif fav["item_type"] == "project":
            proj = store["projects"].get(fav["item_id"])
            if proj:
                item_name = proj.get("name", "")
                item_description = proj.get("description")
        enriched_items.append({
            **fav,
            "item_name": item_name,
            "item_description": item_description,
        })

    enriched_items.sort(key=lambda i: i.get("created_at", ""), reverse=True)

    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Any:
    if data.item_type == "marketplace_item":
        if data.item_id not in store["marketplace_items"]:
            return None
    elif data.item_type == "project":
        if data.item_id not in store["projects"]:
            return None

    for fav in store["favorites"].values():
        if (fav.get("user_id") == SYSTEM_USER_ID and
            fav.get("item_type") == data.item_type and
            fav.get("item_id") == data.item_id):
            return "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    item_name = ""
    item_description = None
    if data.item_type == "marketplace_item":
        mi = store["marketplace_items"].get(data.item_id)
        if mi:
            item_name = mi.get("name", "")
            item_description = mi.get("description")
    elif data.item_type == "project":
        proj = store["projects"].get(data.item_id)
        if proj:
            item_name = proj.get("name", "")
            item_description = proj.get("description")

    record = {
        "id": record_id,
        "user_id": SYSTEM_USER_ID,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record

    return {
        **record,
        "item_name": item_name,
        "item_description": item_description,
    }


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project["name"]
    return {**chat, "project_name": project_name}


def get_chats(
    store: dict[str, Any],
    is_archived: bool = False,
    project_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == SYSTEM_USER_ID]

    items = [i for i in items if i.get("is_archived", False) == is_archived]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_chat(store, c) for c in paginated]

    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": SYSTEM_USER_ID,
        "title": data.title,
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return _enrich_chat(store, record)


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at", ""))

    enriched = _enrich_chat(store, chat)
    enriched["messages"] = messages
    return enriched


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    messages_to_delete = [mid for mid, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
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
    ai_response = f"I received your message about: '{data.content[:50]}...'. How can I help you further?"
    if len(data.content) <= 50:
        ai_response = f"I received your message: '{data.content}'. How can I help you further?"

    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response,
        "created_at": now + timedelta(milliseconds=100),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    chat["last_message_at"] = now
    chat["updated_at"] = now

    if chat["title"] == "New Chat":
        chat["title"] = data.content[:50] + ("..." if len(data.content) > 50 else "")

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())

    pending_tasks = [t for t in tasks if not t.get("is_completed", False)]
    pending_tasks_count = len(pending_tasks)

    today = datetime.utcnow().date()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("is_completed") and t.get("completed_at") and t["completed_at"].date() == today
    )

    active_projects_count = sum(1 for p in projects if not p.get("is_archived", False))

    tasks_by_type = {"review": 0, "approval": 0, "input_required": 0}
    for t in pending_tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    recent_activity = []

    completed_tasks = [t for t in tasks if t.get("is_completed") and t.get("completed_at")]
    completed_tasks.sort(key=lambda t: t.get("completed_at"), reverse=True)
    for t in completed_tasks[:3]:
        enriched = _enrich_task(store, t)
        if enriched:
            recent_activity.append({
                "type": "task_completed",
                "description": f"Completed {enriched['task_type']} task for {enriched['project_name']}",
                "timestamp": t["completed_at"],
            })

    assigned_tasks = sorted(tasks, key=lambda t: t.get("assigned_at"), reverse=True)
    for t in assigned_tasks[:2]:
        enriched = _enrich_task(store, t)
        if enriched:
            recent_activity.append({
                "type": "task_assigned",
                "description": f"New {enriched['task_type']} task assigned for {enriched['project_name']}",
                "timestamp": t["assigned_at"],
            })

    recent_projects = sorted(projects, key=lambda p: p.get("created_at"), reverse=True)
    for p in recent_projects[:2]:
        recent_activity.append({
            "type": "project_created",
            "description": f"Project '{p['name']}' was created",
            "timestamp": p["created_at"],
        })

    recent_activity.sort(key=lambda a: a["timestamp"], reverse=True)
    recent_activity = recent_activity[:5]

    return {
        "pending_tasks_count": pending_tasks_count,
        "completed_tasks_today": completed_tasks_today,
        "active_projects_count": active_projects_count,
        "tasks_by_type": tasks_by_type,
        "recent_activity": recent_activity,
    }


def get_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())

    client_ids = set()
    project_ids = set()
    task_types = set()

    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched:
            client_ids.add(task["client_id"])
            project_ids.add(task["project_id"])
            task_types.add(task["task_type"])

    clients = []
    for cid in client_ids:
        client = store["clients"].get(cid)
        if client:
            clients.append({"id": client["id"], "name": client["name"]})
    clients.sort(key=lambda c: c["name"])

    projects = []
    for pid in project_ids:
        project = store["projects"].get(pid)
        if project:
            projects.append({
                "id": project["id"],
                "name": project["name"],
                "client_id": project["client_id"],
            })
    projects.sort(key=lambda p: p["name"])

    return {
        "clients": clients,
        "projects": projects,
        "task_types": list(task_types),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return

    now = datetime.utcnow()

    clients_data = [
        {"name": "Acme Corporation"},
        {"name": "TechStart Industries"},
        {"name": "Global Finance Ltd"},
        {"name": "Healthcare Plus"},
    ]
    client_ids = []
    for c in clients_data:
        cid = str(uuid.uuid4())
        store["clients"][cid] = {
            "id": cid,
            "name": c["name"],
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=30),
        }
        client_ids.append(cid)

    projects_data = [
        {"name": "Website Redesign", "description": "Complete overhaul of corporate website", "client_idx": 0},
        {"name": "Mobile App Development", "description": "iOS and Android app for customers", "client_idx": 0},
        {"name": "Data Migration", "description": "Migrate legacy systems to cloud", "client_idx": 1},
        {"name": "Security Audit", "description": "Annual security compliance review", "client_idx": 2},
        {"name": "Patient Portal", "description": "Online portal for patient records", "client_idx": 3},
    ]
    project_ids = []
    for p in projects_data:
        pid = str(uuid.uuid4())
        store["projects"][pid] = {
            "id": pid,
            "name": p["name"],
            "description": p["description"],
            "client_id": client_ids[p["client_idx"]],
            "is_archived": False,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=20),
        }
        project_ids.append(pid)

    steps_data = [
        {"name": "Requirements Gathering", "project_idx": 0},
        {"name": "Design Phase", "project_idx": 0},
        {"name": "Development Sprint 1", "project_idx": 0},
        {"name": "UI/UX Design", "project_idx": 1},
        {"name": "Backend Development", "project_idx": 1},
        {"name": "Data Assessment", "project_idx": 2},
        {"name": "Migration Planning", "project_idx": 2},
        {"name": "Vulnerability Scan", "project_idx": 3},
        {"name": "Portal Design", "project_idx": 4},
        {"name": "Integration Testing", "project_idx": 4},
    ]
    step_ids = []
    for s in steps_data:
        sid = str(uuid.uuid4())
        store["steps"][sid] = {
            "id": sid,
            "name": s["name"],
            "project_id": project_ids[s["project_idx"]],
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=15),
        }
        step_ids.append(sid)

    tasks_data = [
        {"step_idx": 0, "task_type": "review", "is_completed": False, "days_ago": 5},
        {"step_idx": 1, "task_type": "approval", "is_completed": False, "days_ago": 3},
        {"step_idx": 2, "task_type": "input_required", "is_completed": True, "days_ago": 7},
        {"step_idx": 3, "task_type": "review", "is_completed": False, "days_ago": 2},
        {"step_idx": 4, "task_type": "approval", "is_completed": False, "days_ago": 1},
        {"step_idx": 5, "task_type": "review", "is_completed": True, "days_ago": 10},
        {"step_idx": 6, "task_type": "input_required", "is_completed": False, "days_ago": 4},
        {"step_idx": 7, "task_type": "approval", "is_completed": False, "days_ago": 6},
        {"step_idx": 8, "task_type": "review", "is_completed": False, "days_ago": 2},
        {"step_idx": 9, "task_type": "input_required", "is_completed": False, "days_ago": 1},
    ]
    for t in tasks_data:
        tid = str(uuid.uuid4())
        step = store["steps"][step_ids[t["step_idx"]]]
        project = store["projects"][step["project_id"]]
        assigned_at = now - timedelta(days=t["days_ago"])
        completed_at = now - timedelta(days=t["days_ago"] - 1) if t["is_completed"] else None
        store["tasks"][tid] = {
            "id": tid,
            "client_id": project["client_id"],
            "project_id": step["project_id"],
            "step_id": step_ids[t["step_idx"]],
            "task_type": t["task_type"],
            "is_completed": t["is_completed"],
            "assigned_at": assigned_at,
            "completed_at": completed_at,
            "created_at": assigned_at,
            "updated_at": completed_at or assigned_at,
        }

    marketplace_data = [
        {"name": "Document Analyzer", "description": "AI-powered document analysis and extraction", "category": "ai_starter", "popularity_score": 150},
        {"name": "Project Template Pro", "description": "Pre-built project templates for common workflows", "category": "template", "popularity_score": 120},
        {"name": "Time Tracker", "description": "Automated time tracking and reporting tool", "category": "tool", "popularity_score": 95},
        {"name": "Slack Integration", "description": "Connect your workspace with Slack notifications", "category": "integration", "popularity_score": 200},
        {"name": "Email Assistant", "description": "AI-powered email drafting and management", "category": "ai_starter", "popularity_score": 175},
    ]
    for m in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            "name": m["name"],
            "description": m["description"],
            "category": m["category"],
            "icon_url": None,
            "popularity_score": m["popularity_score"],
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=30),
        }

    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": SYSTEM_USER_ID,
        "title": "Project Planning Discussion",
        "project_id": project_ids[0],
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }

    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "Can you help me plan the website redesign project?",
        "created_at": now - timedelta(days=5),
    }

    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "Of course! I'd be happy to help you plan the website redesign. Let's start by identifying the key objectives and timeline.",
        "created_at": now - timedelta(days=5) + timedelta(seconds=30),
    }