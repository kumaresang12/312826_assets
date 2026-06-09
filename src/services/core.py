import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    ChatCreate, ChatMessageCreate,
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


# ==================== CLIENT FUNCTIONS ====================

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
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

    items.sort(key=lambda i: i.get("created_at") or _now(), reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_client(store, c) for c in paginated]

    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False

    # Cascade delete projects
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        delete_project(store, pid)

    # Delete tasks referencing this client
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("client_id") == client_id]
    for tid in task_ids:
        del store["tasks"][tid]

    del store["clients"][client_id]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ==================== PROJECT FUNCTIONS ====================

def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "status": "active",
        "is_favorite": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record

    _add_activity(store, "project_created", "project", record_id, data.name)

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
    is_favorite: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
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

    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_project(store, p) for p in paginated]

    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "client_id":  # client_id is immutable
            record[field] = value
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete steps
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in step_ids:
        del store["steps"][sid]

    # Delete tasks referencing this project
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]

    # Set chat project_id to None
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["project_id"] = None

    del store["projects"][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["is_favorite"] = not record.get("is_favorite", False)
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["status"] = "archived"
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"), {})
    client_name = client.get("name", "")
    task_count = sum(
        1 for t in store["tasks"].values()
        if t.get("project_id") == project["id"] and t.get("status") == "pending"
    )
    return {**project, "client_name": client_name, "task_count": task_count}


# ==================== STEP FUNCTIONS ====================

def create_step(store: dict[str, Any], project_id: str, name: str, order: int = 0) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "project_id": project_id,
        "name": name,
        "order": order,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


# ==================== TASK FUNCTIONS ====================

def create_task(
    store: dict[str, Any],
    client_id: str,
    project_id: str,
    step_id: str,
    task_type: str,
    assigned_at: datetime = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "client_id": client_id,
        "project_id": project_id,
        "step_id": step_id,
        "task_type": task_type,
        "status": "pending",
        "assigned_at": assigned_at or now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record

    _add_activity(store, "task_assigned", "task", record_id, f"{task_type} task")

    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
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
    items = list(store["tasks"].values())
    enriched_items = [_enrich_task(store, t) for t in items]

    if search:
        search_lower = search.lower()
        enriched_items = [
            i for i in enriched_items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_ids:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_ids]

    if project_ids:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_ids]

    if task_types:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_types]

    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]

    reverse = order == "desc"
    enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        }
    }


def get_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    task_types: List[str] = None,
    status: str = None,
) -> dict:
    items = list(store["tasks"].values())
    enriched_items = [_enrich_task(store, t) for t in items]

    if search:
        search_lower = search.lower()
        enriched_items = [
            i for i in enriched_items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_ids:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_ids]

    if project_ids:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_ids]

    if task_types:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_types]

    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]

    # Group by client, then by project
    clients_map: dict[str, dict] = {}
    for task in enriched_items:
        cid = task["client_id"]
        pid = task["project_id"]

        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects_map": {},
            }

        if pid not in clients_map[cid]["projects_map"]:
            clients_map[cid]["projects_map"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "step_ids": set(),
            }

        clients_map[cid]["projects_map"][pid]["tasks"].append(task)
        clients_map[cid]["projects_map"][pid]["step_ids"].add(task["step_id"])

    clients_result = []
    for cid, cdata in clients_map.items():
        projects_result = []
        for pid, pdata in cdata["projects_map"].items():
            projects_result.append({
                "project_id": pdata["project_id"],
                "project_name": pdata["project_name"],
                "step_count": len(pdata["step_ids"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        clients_result.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects_result),
            "task_count": sum(p["task_count"] for p in projects_result),
            "projects": projects_result,
        })

    return {
        "clients": clients_result,
        "total_tasks": len(enriched_items),
        "total_clients": len(clients_result),
    }


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None

    record["status"] = data.status
    record["updated_at"] = _now()

    if data.status == "completed":
        record["completed_at"] = _now()
        _add_activity(store, "task_completed", "task", task_id, f"{record['task_type']} task")
    else:
        record["completed_at"] = None

    return _enrich_task(store, record)


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())

    client_ids = set()
    project_ids = set()
    task_types_set = set()

    for task in tasks:
        client_ids.add(task["client_id"])
        project_ids.add(task["project_id"])
        task_types_set.add(task["task_type"])

    clients = []
    for cid in client_ids:
        client = store["clients"].get(cid)
        if client:
            clients.append({"id": cid, "name": client["name"]})

    projects = []
    for pid in project_ids:
        project = store["projects"].get(pid)
        if project:
            projects.append({
                "id": pid,
                "name": project["name"],
                "client_id": project["client_id"],
            })

    return {
        "clients": clients,
        "projects": projects,
        "task_types": list(task_types_set),
    }


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    client = store["clients"].get(task.get("client_id"), {})
    project = store["projects"].get(task.get("project_id"), {})
    step = store["steps"].get(task.get("step_id"), {})
    return {
        **task,
        "client_name": client.get("name", ""),
        "project_name": project.get("name", ""),
        "step_name": step.get("name", ""),
    }


# ==================== MARKETPLACE FUNCTIONS ====================

def create_marketplace_item(
    store: dict[str, Any],
    name: str,
    category: str,
    description: str = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "is_favorite": False,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    is_favorite: bool = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]

    reverse = order == "desc"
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


def toggle_marketplace_favorite(store: dict[str, Any], item_id: str) -> Optional[dict]:
    record = store["marketplace_items"].get(item_id)
    if not record:
        return None
    record["is_favorite"] = not record.get("is_favorite", False)
    record["updated_at"] = _now()
    return record


# ==================== FAVORITES FUNCTIONS ====================

def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = []

    if item_type is None or item_type == "project":
        for project in store["projects"].values():
            if project.get("is_favorite"):
                favorites.append({
                    "id": str(uuid.uuid4()),
                    "item_type": "project",
                    "item_id": project["id"],
                    "name": project["name"],
                    "description": project.get("description"),
                    "created_at": project["created_at"],
                })

    if item_type is None or item_type == "marketplace_item":
        for item in store["marketplace_items"].values():
            if item.get("is_favorite"):
                favorites.append({
                    "id": str(uuid.uuid4()),
                    "item_type": "marketplace_item",
                    "item_id": item["id"],
                    "name": item["name"],
                    "description": item.get("description"),
                    "created_at": item["created_at"],
                })

    favorites.sort(key=lambda f: f["created_at"], reverse=True)

    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


# ==================== DASHBOARD FUNCTIONS ====================

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")

    today = _today()
    completed_tasks_today = sum(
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
    for task in tasks:
        if task.get("status") == "pending":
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


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("created_at") or _now(), reverse=True)
    return {"items": activities[:limit]}


def _add_activity(
    store: dict[str, Any],
    activity_type: str,
    entity_type: str,
    entity_id: str,
    entity_name: str,
) -> None:
    activity_id = str(uuid.uuid4())
    descriptions = {
        "task_completed": f"Completed {entity_name}",
        "task_assigned": f"New {entity_name} assigned",
        "project_created": f"Project '{entity_name}' created",
        "chat_started": f"Chat session '{entity_name}' started",
    }
    record = {
        "id": activity_id,
        "activity_type": activity_type,
        "description": descriptions.get(activity_type, entity_name),
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": _now(),
    }
    store["activities"][activity_id] = record


# ==================== CHAT FUNCTIONS ====================

def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    title = data.title or "New Chat"
    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record

    _add_activity(store, "chat_started", "chat", record_id, title)

    return _enrich_chat(store, record)


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None

    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or _now())

    enriched = _enrich_chat(store, record)
    enriched["messages"] = messages
    return enriched


def get_chats(
    store: dict[str, Any],
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("is_archived") == is_archived]
    items.sort(key=lambda c: c.get("updated_at") or _now(), reverse=True)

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
        }
    }


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False

    # Cascade delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    record["is_archived"] = True
    record["updated_at"] = _now()
    return _enrich_chat(store, record)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> dict:
    now = _now()

    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg

    # Generate mock AI response
    ai_responses = [
        "I understand your request. Let me help you with that.",
        "That's a great question! Here's what I think...",
        "I've analyzed your input. Here are my recommendations.",
        "Thanks for sharing. I can assist you with this task.",
        "Let me process that information and get back to you.",
    ]
    import random
    ai_content = random.choice(ai_responses)

    # Create assistant message
    asst_msg_id = str(uuid.uuid4())
    asst_msg = {
        "id": asst_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_content,
        "created_at": _now(),
    }
    store["chat_messages"][asst_msg_id] = asst_msg

    # Update chat timestamp
    chat = store["chats"].get(chat_id)
    if chat:
        chat["updated_at"] = _now()

    return {
        "user_message": user_msg,
        "assistant_message": asst_msg,
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project.get("name")

    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])

    return {
        **chat,
        "project_name": project_name,
        "message_count": message_count,
    }


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return  # Already seeded

    # Create clients
    client1 = create_client(store, ClientCreate(name="Acme Corporation"))
    client2 = create_client(store, ClientCreate(name="TechStart Inc"))
    client3 = create_client(store, ClientCreate(name="Global Enterprises"))

    # Create projects
    project1 = create_project(store, ProjectCreate(
        name="Website Redesign",
        client_id=client1["id"],
        description="Complete overhaul of the corporate website"
    ))
    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        client_id=client1["id"],
        description="iOS and Android app for customer engagement"
    ))
    project3 = create_project(store, ProjectCreate(
        name="Cloud Migration",
        client_id=client2["id"],
        description="Migrate on-premise infrastructure to AWS"
    ))
    project4 = create_project(store, ProjectCreate(
        name="Data Analytics Platform",
        client_id=client3["id"],
        description="Build real-time analytics dashboard"
    ))

    # Toggle some favorites
    toggle_project_favorite(store, project1["id"])
    toggle_project_favorite(store, project3["id"])

    # Create steps for each project
    step1_1 = create_step(store, project1["id"], "Design Review", 1)
    step1_2 = create_step(store, project1["id"], "Development", 2)
    step1_3 = create_step(store, project1["id"], "Testing", 3)

    step2_1 = create_step(store, project2["id"], "Requirements", 1)
    step2_2 = create_step(store, project2["id"], "UI/UX Design", 2)

    step3_1 = create_step(store, project3["id"], "Assessment", 1)
    step3_2 = create_step(store, project3["id"], "Migration Planning", 2)

    step4_1 = create_step(store, project4["id"], "Data Modeling", 1)

    # Create tasks
    now = _now()
    create_task(store, client1["id"], project1["id"], step1_1["id"], "Review",
                assigned_at=now - timedelta(days=2))
    create_task(store, client1["id"], project1["id"], step1_2["id"], "Approval",
                assigned_at=now - timedelta(days=1))
    create_task(store, client1["id"], project1["id"], step1_3["id"], "Input Required",
                assigned_at=now - timedelta(hours=5))

    create_task(store, client1["id"], project2["id"], step2_1["id"], "Review",
                assigned_at=now - timedelta(days=3))
    create_task(store, client1["id"], project2["id"], step2_2["id"], "Approval",
                assigned_at=now - timedelta(hours=12))

    create_task(store, client2["id"], project3["id"], step3_1["id"], "Input Required",
                assigned_at=now - timedelta(days=1))
    create_task(store, client2["id"], project3["id"], step3_2["id"], "Review",
                assigned_at=now - timedelta(hours=3))

    create_task(store, client3["id"], project4["id"], step4_1["id"], "Approval",
                assigned_at=now - timedelta(hours=1))

    # Create marketplace items
    create_marketplace_item(store, "AI Document Processor", "ai_starter",
                           "Automatically extract and process data from documents")
    create_marketplace_item(store, "Customer Support Bot", "ai_starter",
                           "AI-powered chatbot for customer inquiries")
    create_marketplace_item(store, "Project Dashboard Template", "template",
                           "Pre-built dashboard for project management")
    create_marketplace_item(store, "Invoice Generator", "template",
                           "Automated invoice creation and tracking")
    create_marketplace_item(store, "E-commerce Platform", "solution",
                           "Complete online store solution with payments")

    # Toggle some marketplace favorites
    items = list(store["marketplace_items"].values())
    if items:
        toggle_marketplace_favorite(store, items[0]["id"])
        toggle_marketplace_favorite(store, items[2]["id"])

    # Create sample chats
    chat1 = create_chat(store, ChatCreate(
        title="Website Design Discussion",
        project_id=project1["id"]
    ))
    send_chat_message(store, chat1["id"], ChatMessageCreate(
        content="Can we discuss the homepage layout options?"
    ))

    chat2 = create_chat(store, ChatCreate(
        title="General Questions"
    ))
    send_chat_message(store, chat2["id"], ChatMessageCreate(
        content="What are the best practices for API design?"
    ))