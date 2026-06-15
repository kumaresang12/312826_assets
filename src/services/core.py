import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ClientCreate,
    ClientUpdate,
    ProjectCreate,
    ProjectUpdate,
    ChatCreate,
    ChatUpdate,
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ========== CLIENTS ==========
def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "industry": data.industry,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return _enrich_client(store, record)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    return _enrich_client(store, record)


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

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": [_enrich_client(store, i) for i in paginated],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    has_projects = any(p.get("client_id") == client_id for p in store["projects"].values())
    if has_projects:
        return "has_projects"
    del store["clients"][client_id]
    return "deleted"


def _enrich_client(store: dict[str, Any], record: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == record["id"])
    return {**record, "project_count": project_count}


# ========== PROJECTS ==========
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "status": data.status,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record

    _create_activity_log(
        store,
        user_id="00000000-0000-0000-0000-000000000001",
        activity_type="project_created",
        description=f"Project '{data.name}' was created",
        entity_id=record_id,
        entity_type="project",
    )

    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": [_enrich_project(store, i) for i in paginated],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()

    _create_activity_log(
        store,
        user_id="00000000-0000-0000-0000-000000000001",
        activity_type="project_updated",
        description=f"Project '{record.get('name')}' was updated",
        entity_id=project_id,
        entity_type="project",
    )

    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete journeys
    journey_ids = [j["id"] for j in store["journeys"].values() if j.get("project_id") == project_id]
    for jid in journey_ids:
        del store["journeys"][jid]

    # Cascade delete steps
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in step_ids:
        del store["steps"][sid]

    # Cascade delete tasks
    task_ids = [t["id"] for t in store["worklist_tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["worklist_tasks"][tid]

    del store["projects"][project_id]
    return True


def _enrich_project(store: dict[str, Any], record: dict) -> dict:
    client = store["clients"].get(record.get("client_id"))
    client_name = client.get("name") if client else ""
    task_count = sum(1 for t in store["worklist_tasks"].values() if t.get("project_id") == record["id"])
    return {**record, "client_name": client_name, "task_count": task_count}


# ========== WORKLIST TASKS ==========
def get_worklist_tasks(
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
    items = _get_valid_tasks(store, user_id)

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


def get_worklist_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    task_types: List[str] = None,
    clients_per_page: int = 10,
) -> dict:
    items = _get_valid_tasks(store, user_id)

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

    # Group by client then project
    clients_dict = {}
    for task in items:
        cid = task["client_id"]
        pid = task["project_id"]
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        clients_dict[cid]["projects"][pid]["tasks"].append(task)
        clients_dict[cid]["projects"][pid]["steps"].add(task["step_id"])

    clients_list = []
    for cid, cdata in clients_dict.items():
        projects_list = []
        for pid, pdata in cdata["projects"].items():
            projects_list.append(
                {
                    "project_id": pdata["project_id"],
                    "project_name": pdata["project_name"],
                    "step_count": len(pdata["steps"]),
                    "task_count": len(pdata["tasks"]),
                    "tasks": pdata["tasks"],
                }
            )
        clients_list.append(
            {
                "client_id": cdata["client_id"],
                "client_name": cdata["client_name"],
                "project_count": len(projects_list),
                "task_count": sum(p["task_count"] for p in projects_list),
                "projects": projects_list,
            }
        )

    clients_list.sort(key=lambda c: c["client_name"])
    paginated_clients = clients_list[:clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": len(items),
        "total_clients": len(clients_dict),
    }


def get_worklist_task(store: dict[str, Any], user_id: str, task_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    return _enrich_task(store, task)


def update_worklist_task_status(
    store: dict[str, Any], user_id: str, task_id: str, status: str
) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None

    old_status = task.get("status")
    task["status"] = status
    task["updated_at"] = _now()

    if status == "completed" and old_status != "completed":
        task["completed_at"] = _now()
        _create_activity_log(
            store,
            user_id=user_id,
            activity_type="task_completed",
            description=f"Task '{task.get('step_name', '')}' was completed",
            entity_id=task_id,
            entity_type="task",
        )
    elif status == "pending":
        task["completed_at"] = None

    return _enrich_task(store, task)


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_valid_tasks(store, user_id)

    clients = {}
    projects = {}
    task_types = set()

    for task in tasks:
        clients[task["client_id"]] = {"id": task["client_id"], "name": task["client_name"]}
        projects[task["project_id"]] = {"id": task["project_id"], "name": task["project_name"]}
        task_types.add(task["task_type"])

    return {
        "clients": list(clients.values()),
        "projects": list(projects.values()),
        "task_types": list(task_types),
    }


def _get_valid_tasks(store: dict[str, Any], user_id: str) -> List[dict]:
    """Get tasks for user, excluding invalid ones."""
    tasks = []
    for task in store["worklist_tasks"].values():
        if task.get("user_id") != user_id:
            continue
        project = store["projects"].get(task.get("project_id"))
        if not project:
            continue
        step = store["steps"].get(task.get("step_id"))
        if not step or step.get("is_deleted"):
            continue
        journey = store["journeys"].get(step.get("journey_id")) if step.get("journey_id") else None
        if journey and journey.get("is_deleted"):
            continue
        tasks.append(_enrich_task(store, task))
    return tasks


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    project = store["projects"].get(task.get("project_id"), {})
    client = store["clients"].get(project.get("client_id"), {})
    step = store["steps"].get(task.get("step_id"), {})
    journey = store["journeys"].get(step.get("journey_id")) if step.get("journey_id") else None

    return {
        **task,
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
        "project_name": project.get("name", ""),
        "step_name": step.get("name", ""),
        "journey_id": journey.get("id") if journey else None,
        "journey_name": journey.get("name") if journey else None,
    }


# ========== DASHBOARD ==========
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["worklist_tasks"].values())
    user_tasks = [t for t in tasks if t.get("user_id") == user_id]

    pending_tasks = sum(1 for t in user_tasks if t.get("status") == "pending")

    today = _today()
    completed_tasks_today = sum(
        1
        for t in user_tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and (
            t["completed_at"].date() == today
            if isinstance(t["completed_at"], datetime)
            else False
        )
    )

    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    total_clients = len(store["clients"])

    tasks_by_type = {"review": 0, "approval": 0, "input_required": 0}
    for t in user_tasks:
        if t.get("status") == "pending":
            tt = t.get("task_type")
            if tt in tasks_by_type:
                tasks_by_type[tt] += 1

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [a for a in store["activity_logs"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    return {"items": activities[:limit]}


def _create_activity_log(
    store: dict[str, Any],
    user_id: str,
    activity_type: str,
    description: str,
    entity_id: str = None,
    entity_type: str = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "description": description,
        "entity_id": entity_id,
        "entity_type": entity_type,
        "timestamp": now,
    }
    store["activity_logs"][record_id] = record
    return record


# ========== MARKETPLACE ==========
def get_marketplace_items(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    category: str = None,
    is_favorited: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    # Get user's favorited item IDs
    user_favorites = {
        f["entity_id"]
        for f in store["user_favorites"].values()
        if f.get("user_id") == user_id and f.get("favorite_type") == "marketplace_item"
    }

    enriched_items = []
    for item in items:
        item_favorited = item["id"] in user_favorites
        if is_favorited is not None and item_favorited != is_favorited:
            continue
        enriched_items.append({**item, "is_favorited": item_favorited})

    enriched_items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], user_id: str, item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    user_favorites = {
        f["entity_id"]
        for f in store["user_favorites"].values()
        if f.get("user_id") == user_id and f.get("favorite_type") == "marketplace_item"
    }

    return {**item, "is_favorited": item_id in user_favorites}


def favorite_marketplace_item(store: dict[str, Any], user_id: str, item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    # Check if already favorited
    existing = None
    for fav in store["user_favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("favorite_type") == "marketplace_item"
            and fav.get("entity_id") == item_id
        ):
            existing = fav
            break

    if not existing:
        fav_id = str(uuid.uuid4())
        store["user_favorites"][fav_id] = {
            "id": fav_id,
            "user_id": user_id,
            "favorite_type": "marketplace_item",
            "entity_id": item_id,
            "entity_name": item.get("name", ""),
            "created_at": _now(),
        }

    return {**item, "is_favorited": True}


def unfavorite_marketplace_item(store: dict[str, Any], user_id: str, item_id: str) -> bool:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return False

    to_delete = None
    for fav_id, fav in store["user_favorites"].items():
        if (
            fav.get("user_id") == user_id
            and fav.get("favorite_type") == "marketplace_item"
            and fav.get("entity_id") == item_id
        ):
            to_delete = fav_id
            break

    if to_delete:
        del store["user_favorites"][to_delete]

    return True


# ========== FAVORITES ==========
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    favorite_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["user_favorites"].values() if f.get("user_id") == user_id]

    if favorite_type:
        items = [f for f in items if f.get("favorite_type") == favorite_type]

    items.sort(key=lambda f: f.get("created_at") or "", reverse=True)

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


# ========== CHATS ==========
def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    items = [i for i in items if i.get("is_archived", False) == is_archived]

    # Sort by last_message_at DESC, then created_at DESC
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched = []
    for chat in paginated:
        message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
        enriched.append({**chat, "message_count": message_count})

    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return {**record, "message_count": 0}


def get_chat(store: dict[str, Any], user_id: str, chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")

    return {**chat, "messages": messages}


def update_chat(store: dict[str, Any], user_id: str, chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()

    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    return {**chat, "message_count": message_count}


def delete_chat(store: dict[str, Any], user_id: str, chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    # Delete messages
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], user_id: str, chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    chat["is_archived"] = True
    chat["updated_at"] = _now()

    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    return {**chat, "message_count": message_count}


# ========== USERS ==========
def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if user:
        return user
    # Return mock user for demo
    return {
        "id": user_id,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": _now(),
    }


# ========== SEED DATA ==========
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return  # Already seeded

    now = _now()
    user_id = "00000000-0000-0000-0000-000000000001"

    # Create user
    store["users"][user_id] = {
        "id": user_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "Project Manager",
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
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "is_active": True,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }

    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Ltd",
        "description": "International financial services company",
        "industry": "Finance",
        "is_active": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=3),
    }

    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Healthcare Partners",
        "description": "Regional healthcare network",
        "industry": "Healthcare",
        "is_active": True,
        "created_at": now - timedelta(days=30),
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
        "description": "Enterprise-wide digital modernization program",
        "client_id": client1_id,
        "status": "active",
        "start_date": (_today() - timedelta(days=30)),
        "end_date": (_today() + timedelta(days=180)),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }

    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Cloud Migration Project",
        "description": "Migration of legacy systems to cloud infrastructure",
        "client_id": client1_id,
        "status": "active",
        "start_date": (_today() - timedelta(days=15)),
        "end_date": (_today() + timedelta(days=120)),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }

    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Risk Assessment Platform",
        "description": "Automated risk analysis and reporting system",
        "client_id": client2_id,
        "status": "active",
        "start_date": (_today() - timedelta(days=45)),
        "end_date": (_today() + timedelta(days=90)),
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }

    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Patient Portal Redesign",
        "description": "Modern patient engagement platform",
        "client_id": client3_id,
        "status": "on_hold",
        "start_date": (_today() - timedelta(days=20)),
        "end_date": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=5),
    }

    # Create journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())

    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "name": "Customer Onboarding",
        "project_id": project1_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=2),
    }

    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "name": "Data Migration",
        "project_id": project2_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=1),
    }

    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "journey_id": journey1_id,
        "project_id": project1_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=27),
        "updated_at": now - timedelta(days=3),
    }

    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Architecture Design",
        "journey_id": journey1_id,
        "project_id": project1_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=2),
    }

    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Database Migration",
        "journey_id": journey2_id,
        "project_id": project2_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=13),
        "updated_at": now - timedelta(days=1),
    }

    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Risk Model Configuration",
        "journey_id": None,
        "project_id": project3_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=3),
    }

    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Compliance Review",
        "journey_id": None,
        "project_id": project3_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=38),
        "updated_at": now - timedelta(days=2),
    }

    # Create worklist tasks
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
        "task_type": "review",
        "status": "pending",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }

    store["worklist_tasks"][task2_id] = {
        "id": task2_id,
        "user_id": user_id,
        "project_id": project1_id,
        "step_id": step2_id,
        "task_type": "approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=12),
    }

    store["worklist_tasks"][task3_id] = {
        "id": task3_id,
        "user_id": user_id,
        "project_id": project2_id,
        "step_id": step3_id,
        "task_type": "input_required",
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=6),
    }

    store["worklist_tasks"][task4_id] = {
        "id": task4_id,
        "user_id": user_id,
        "project_id": project3_id,
        "step_id": step4_id,
        "task_type": "review",
        "status": "completed",
        "assigned_at": now - timedelta(days=10),
        "completed_at": now - timedelta(days=7),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=7),
    }

    store["worklist_tasks"][task5_id] = {
        "id": task5_id,
        "user_id": user_id,
        "project_id": project3_id,
        "step_id": step5_id,
        "task_type": "approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=2),
    }

    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Document Analyzer AI",
        "description": "Automatically analyze and extract insights from documents using AI",
        "category": "ai_starter",
        "icon_url": "/icons/document-ai.png",
        "details": "Advanced document analysis powered by machine learning",
        "configuration_schema": {"model": "gpt-4", "max_tokens": 4000},
        "usage_count": 1250,
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=10),
    }

    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Pre-built dashboard template for project tracking and reporting",
        "category": "template",
        "icon_url": "/icons/dashboard.png",
        "details": "Complete dashboard with KPIs, charts, and reports",
        "configuration_schema": None,
        "usage_count": 890,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }

    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack for notifications and updates",
        "category": "integration",
        "icon_url": "/icons/slack.png",
        "details": "Real-time notifications and bidirectional sync",
        "configuration_schema": {"webhook_url": "", "channel": ""},
        "usage_count": 2100,
        "created_at": now - timedelta(days=180),
        "updated_at": now - timedelta(days=3),
    }

    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Data Validation Tool",
        "description": "Automated data quality checks and validation rules",
        "category": "tool",
        "icon_url": "/icons/validation.png",
        "details": "Comprehensive data validation with custom rules",
        "configuration_schema": {"rules": [], "strict_mode": False},
        "usage_count": 560,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=1),
    }

    # Create user favorites
    fav1_id = str(uuid.uuid4())
    store["user_favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user_id,
        "favorite_type": "marketplace_item",
        "entity_id": mp1_id,
        "entity_name": "Document Analyzer AI",
        "created_at": now - timedelta(days=30),
    }

    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(hours=2),
    }

    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": user_id,
        "title": "Migration Strategy",
        "project_id": project2_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=12),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=12),
    }

    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())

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
        "content": "The key milestones include: 1) Requirements completion (Week 4), 2) Architecture approval (Week 8), 3) MVP launch (Week 16), 4) Full rollout (Week 24).",
        "created_at": now - timedelta(hours=2),
    }

    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "Can you outline the database migration approach?",
        "created_at": now - timedelta(hours=12),
    }

    # Create activity logs
    _create_activity_log(
        store,
        user_id=user_id,
        activity_type="project_created",
        description="Project 'Digital Transformation Initiative' was created",
        entity_id=project1_id,
        entity_type="project",
    )

    _create_activity_log(
        store,
        user_id=user_id,
        activity_type="task_assigned",
        description="Task 'Requirements Gathering - Review' was assigned",
        entity_id=task1_id,
        entity_type="task",
    )

    _create_activity_log(
        store,
        user_id=user_id,
        activity_type="task_completed",
        description="Task 'Risk Model Configuration - Review' was completed",
        entity_id=task4_id,
        entity_type="task",
    )