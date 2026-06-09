import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate,
    ClientUpdate,
    ProjectCreate,
    ProjectUpdate,
    ChatCreate,
    ChatUpdate,
)
from src.database import get_store


# ---------- HELPER FUNCTIONS ----------

def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else "Unknown"


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else "Unknown"


def _count_projects_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)


def _count_tasks_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t.get("client_id") == client_id)


def _count_tasks_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "client_name": _get_client_name(store, task["client_id"]),
        "project_name": _get_project_name(store, task["project_id"]),
    }


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    return {
        **client,
        "project_count": _count_projects_for_client(store, client["id"]),
        "task_count": _count_tasks_for_client(store, client["id"]),
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "task_count": _count_tasks_for_project(store, project["id"]),
    }


def _create_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
) -> dict:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    activity = {
        "id": activity_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": now,
    }
    store["activities"][activity_id] = activity
    return activity


# ---------- TASK FUNCTIONS ----------

def get_worklist_tasks(
    store: dict[str, Any],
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
    items = list(store["tasks"].values())

    # Search
    if search:
        search_lower = search.lower()
        filtered = []
        for task in items:
            client_name = _get_client_name(store, task["client_id"]).lower()
            project_name = _get_project_name(store, task["project_id"]).lower()
            step_name = task.get("step_name", "").lower()
            task_type = task.get("task_type", "").lower()
            if (
                search_lower in client_name
                or search_lower in project_name
                or search_lower in step_name
                or search_lower in task_type
            ):
                filtered.append(task)
        items = filtered

    # Filters
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]
    if status:
        items = [i for i in items if i.get("status") == status]

    # Enrich with names for sorting
    enriched = [_enrich_task(store, t) for t in items]

    # Sort
    reverse = order == "desc"
    enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    old_status = task.get("status")
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    # Create activity if status changed to completed
    if status == "completed" and old_status != "completed":
        _create_activity(
            store,
            "task_completed",
            f"Task '{task['step_name']}' was completed",
            "task",
            task_id,
        )
    
    return _enrich_task(store, task)


def get_worklist_grouped(
    store: dict[str, Any],
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    clients_page: int = 1,
    clients_per_page: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    # Search
    if search:
        search_lower = search.lower()
        filtered = []
        for task in items:
            client_name = _get_client_name(store, task["client_id"]).lower()
            project_name = _get_project_name(store, task["project_id"]).lower()
            step_name = task.get("step_name", "").lower()
            task_type = task.get("task_type", "").lower()
            if (
                search_lower in client_name
                or search_lower in project_name
                or search_lower in step_name
                or search_lower in task_type
            ):
                filtered.append(task)
        items = filtered

    # Filters
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]

    # Group by client -> project -> tasks
    client_groups: dict[str, dict] = {}
    for task in items:
        c_id = task["client_id"]
        p_id = task["project_id"]
        if c_id not in client_groups:
            client_groups[c_id] = {
                "client_id": c_id,
                "client_name": _get_client_name(store, c_id),
                "projects": {},
            }
        if p_id not in client_groups[c_id]["projects"]:
            client_groups[c_id]["projects"][p_id] = {
                "project_id": p_id,
                "project_name": _get_project_name(store, p_id),
                "tasks": [],
                "step_names": set(),
            }
        client_groups[c_id]["projects"][p_id]["tasks"].append({
            "task_id": task["id"],
            "step_name": task["step_name"],
            "task_type": task["task_type"],
            "status": task["status"],
        })
        client_groups[c_id]["projects"][p_id]["step_names"].add(task["step_name"])

    # Build response
    clients_list = []
    for c_id, c_data in client_groups.items():
        projects_list = []
        total_tasks_in_client = 0
        for p_id, p_data in c_data["projects"].items():
            projects_list.append({
                "project_id": p_id,
                "project_name": p_data["project_name"],
                "step_count": len(p_data["step_names"]),
                "task_count": len(p_data["tasks"]),
                "tasks": p_data["tasks"],
            })
            total_tasks_in_client += len(p_data["tasks"])
        clients_list.append({
            "client_id": c_id,
            "client_name": c_data["client_name"],
            "project_count": len(projects_list),
            "task_count": total_tasks_in_client,
            "projects": projects_list,
        })

    # Sort clients by name
    clients_list.sort(key=lambda c: c["client_name"])

    # Pagination at client level
    total_clients = len(clients_list)
    total_tasks = len(items)
    start = (clients_page - 1) * clients_per_page
    paginated_clients = clients_list[start : start + clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": clients_page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        },
    }


def get_worklist_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    # Get unique client IDs from tasks
    client_ids = set(t["client_id"] for t in tasks)
    clients = [
        {"id": cid, "name": _get_client_name(store, cid)}
        for cid in client_ids
        if store["clients"].get(cid)
    ]
    clients.sort(key=lambda c: c["name"])

    # Get unique project IDs from tasks
    project_ids = set(t["project_id"] for t in tasks)
    projects = [
        {"id": pid, "name": _get_project_name(store, pid)}
        for pid in project_ids
        if store["projects"].get(pid)
    ]
    projects.sort(key=lambda p: p["name"])

    return {
        "clients": clients,
        "projects": projects,
        "task_types": ["Review", "Approval", "Input Required"],
    }


# ---------- CLIENT FUNCTIONS ----------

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

    # Enrich
    enriched = [_enrich_client(store, c) for c in items]

    # Sort by name
    enriched.sort(key=lambda i: i.get("name", ""))

    # Paginate
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start : start + page_size]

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
    client_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = {
        "id": client_id,
        "name": data.name,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client_id] = client
    return _enrich_client(store, client)


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            client[field] = value
    client["updated_at"] = datetime.utcnow()
    return _enrich_client(store, client)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects
    project_ids_to_delete = [
        p["id"] for p in store["projects"].values() if p.get("client_id") == client_id
    ]
    for pid in project_ids_to_delete:
        # Cascade delete tasks for project
        task_ids_to_delete = [
            t["id"] for t in store["tasks"].values() if t.get("project_id") == pid
        ]
        for tid in task_ids_to_delete:
            del store["tasks"][tid]
        del store["projects"][pid]
    
    # Also delete tasks directly associated with client
    task_ids_to_delete = [
        t["id"] for t in store["tasks"].values() if t.get("client_id") == client_id
    ]
    for tid in task_ids_to_delete:
        if tid in store["tasks"]:
            del store["tasks"][tid]
    
    del store["clients"][client_id]
    return True


# ---------- PROJECT FUNCTIONS ----------

def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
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
    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]

    # Enrich
    enriched = [_enrich_project(store, p) for p in items]

    # Sort
    reverse = order == "desc"
    enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start : start + page_size]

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


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project = {
        "id": project_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "is_favorite": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    
    # Create activity
    _create_activity(
        store,
        "project_created",
        f"Project '{data.name}' was created",
        "project",
        project_id,
    )
    
    return _enrich_project(store, project)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            project[field] = value
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete tasks
    task_ids_to_delete = [
        t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id
    ]
    for tid in task_ids_to_delete:
        del store["tasks"][tid]
    
    del store["projects"][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str, is_favorite: bool) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    project["is_favorite"] = is_favorite
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


# ---------- DASHBOARD FUNCTIONS ----------

def get_dashboard_summary(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    total = len(tasks)
    pending = sum(1 for t in tasks if t.get("status") == "pending")
    completed = sum(1 for t in tasks if t.get("status") == "completed")

    # Tasks by type
    by_type: dict[str, int] = {}
    for task in tasks:
        tt = task.get("task_type")
        by_type[tt] = by_type.get(tt, 0) + 1
    tasks_by_type = [{"task_type": k, "count": v} for k, v in by_type.items()]

    # Tasks by client
    by_client: dict[str, int] = {}
    for task in tasks:
        client_name = _get_client_name(store, task["client_id"])
        by_client[client_name] = by_client.get(client_name, 0) + 1
    tasks_by_client = [{"client_name": k, "count": v} for k, v in by_client.items()]

    return {
        "total_tasks": total,
        "pending_tasks": pending,
        "completed_tasks": completed,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


# ---------- MARKETPLACE FUNCTIONS ----------

def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    is_favorite: bool = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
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


def toggle_marketplace_item_favorite(store: dict[str, Any], item_id: str, is_favorite: bool) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    item["is_favorite"] = is_favorite
    item["updated_at"] = datetime.utcnow()
    return item


# ---------- FAVORITES FUNCTIONS ----------

def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = []
    
    # Collect favorite projects
    if item_type is None or item_type == "project":
        for project in store["projects"].values():
            if project.get("is_favorite"):
                favorites.append({
                    "id": str(uuid.uuid4()),
                    "item_type": "project",
                    "item_id": project["id"],
                    "item_name": project["name"],
                    "created_at": project.get("updated_at") or project.get("created_at"),
                })

    # Collect favorite marketplace items
    if item_type is None or item_type == "marketplace_item":
        for item in store["marketplace_items"].values():
            if item.get("is_favorite"):
                favorites.append({
                    "id": str(uuid.uuid4()),
                    "item_type": "marketplace_item",
                    "item_id": item["id"],
                    "item_name": item["name"],
                    "created_at": item.get("updated_at") or item.get("created_at"),
                })

    # Sort by created_at desc
    favorites.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


# ---------- CHAT FUNCTIONS ----------

def get_chats(
    store: dict[str, Any],
    search: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["chats"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    items = [i for i in items if i.get("is_archived") == is_archived]

    # Sort by updated_at desc
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)

    # Paginate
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


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    return store["chats"].get(chat_id)


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    chat = {
        "id": chat_id,
        "title": data.title if data.title else "New Chat",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat
    
    # Create activity
    _create_activity(
        store,
        "chat_created",
        f"Chat '{chat['title']}' was created",
        "chat",
        chat_id,
    )
    
    return chat


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    return True


def toggle_chat_archive(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()
    return chat


# ---------- NOTIFICATION FUNCTIONS ----------

def get_notifications(
    store: dict[str, Any],
    is_read: bool = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["notifications"].values())

    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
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


def get_unread_notification_count(store: dict[str, Any]) -> dict:
    count = sum(1 for n in store["notifications"].values() if not n.get("is_read"))
    return {"count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"marked_count": count}


# ---------- SEED DATA ----------

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store.get("clients"):
        return

    now = datetime.utcnow()

    # Create clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation"},
        {"name": "Global Tech Solutions"},
        {"name": "Sunrise Healthcare"},
        {"name": "Metro Financial Services"},
    ]
    for cd in clients_data:
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            "name": cd["name"],
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
        }

    # Create projects
    project_ids = []
    projects_data = [
        {"name": "Website Redesign", "client_idx": 0, "description": "Complete overhaul of corporate website", "is_favorite": True},
        {"name": "Mobile App Development", "client_idx": 0, "description": "iOS and Android app for customer portal", "is_favorite": False},
        {"name": "Data Migration", "client_idx": 1, "description": "Legacy system to cloud migration", "is_favorite": True},
        {"name": "Security Audit", "client_idx": 1, "description": "Annual security compliance review", "is_favorite": False},
        {"name": "Patient Portal", "client_idx": 2, "description": "Online patient management system", "is_favorite": False},
        {"name": "Financial Dashboard", "client_idx": 3, "description": "Real-time financial analytics platform", "is_favorite": True},
    ]
    for pd in projects_data:
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            "name": pd["name"],
            "client_id": client_ids[pd["client_idx"]],
            "description": pd["description"],
            "is_favorite": pd["is_favorite"],
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=2),
        }

    # Create tasks
    tasks_data = [
        {"step_name": "Design Review", "task_type": "Review", "status": "pending", "project_idx": 0, "days_ago": 1},
        {"step_name": "Content Approval", "task_type": "Approval", "status": "pending", "project_idx": 0, "days_ago": 2},
        {"step_name": "API Specification", "task_type": "Input Required", "status": "pending", "project_idx": 1, "days_ago": 1},
        {"step_name": "UI Mockup Review", "task_type": "Review", "status": "completed", "project_idx": 1, "days_ago": 5},
        {"step_name": "Data Schema Approval", "task_type": "Approval", "status": "pending", "project_idx": 2, "days_ago": 3},
        {"step_name": "Migration Plan Review", "task_type": "Review", "status": "pending", "project_idx": 2, "days_ago": 2},
        {"step_name": "Security Checklist", "task_type": "Input Required", "status": "pending", "project_idx": 3, "days_ago": 1},
        {"step_name": "Vulnerability Report", "task_type": "Review", "status": "completed", "project_idx": 3, "days_ago": 7},
        {"step_name": "HIPAA Compliance", "task_type": "Approval", "status": "pending", "project_idx": 4, "days_ago": 2},
        {"step_name": "Dashboard Metrics", "task_type": "Input Required", "status": "pending", "project_idx": 5, "days_ago": 1},
    ]
    for td in tasks_data:
        tid = str(uuid.uuid4())
        project = store["projects"][project_ids[td["project_idx"]]]
        store["tasks"][tid] = {
            "id": tid,
            "client_id": project["client_id"],
            "project_id": project_ids[td["project_idx"]],
            "step_name": td["step_name"],
            "task_type": td["task_type"],
            "status": td["status"],
            "assigned_at": now - timedelta(days=td["days_ago"]),
            "created_at": now - timedelta(days=td["days_ago"]),
            "updated_at": now - timedelta(hours=td["days_ago"] * 2),
        }

    # Create marketplace items
    marketplace_data = [
        {"name": "Document Analysis Agent", "category": "AI Agent", "description": "AI-powered document analysis and extraction", "is_favorite": True},
        {"name": "Project Onboarding Template", "category": "Template", "description": "Comprehensive project kickoff template", "is_favorite": False},
        {"name": "Compliance Checker", "category": "Solution", "description": "Automated compliance verification system", "is_favorite": True},
        {"name": "Time Tracking Tool", "category": "Tool", "description": "Integrated time tracking and reporting", "is_favorite": False},
        {"name": "Risk Assessment Agent", "category": "AI Agent", "description": "AI-based project risk analysis", "is_favorite": False},
    ]
    for md in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            "name": md["name"],
            "description": md["description"],
            "category": md["category"],
            "is_favorite": md["is_favorite"],
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=10),
        }

    # Create chats
    chats_data = [
        {"title": "Project Discussion - Website Redesign", "is_archived": False},
        {"title": "Security Audit Questions", "is_archived": False},
        {"title": "Old Migration Planning", "is_archived": True},
        {"title": "General Questions", "is_archived": False},
    ]
    for chd in chats_data:
        chid = str(uuid.uuid4())
        store["chats"][chid] = {
            "id": chid,
            "title": chd["title"],
            "is_archived": chd["is_archived"],
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=1),
        }

    # Create notifications
    notifications_data = [
        {"title": "New task assigned", "message": "You have been assigned to review Design Mockups", "is_read": False},
        {"title": "Task completed", "message": "UI Mockup Review has been completed", "is_read": True},
        {"title": "Project update", "message": "Website Redesign project has been updated", "is_read": False},
        {"title": "Approval required", "message": "Content Approval is waiting for your review", "is_read": False},
        {"title": "Chat mention", "message": "You were mentioned in Project Discussion", "is_read": True},
    ]
    for nd in notifications_data:
        nid = str(uuid.uuid4())
        store["notifications"][nid] = {
            "id": nid,
            "title": nd["title"],
            "message": nd["message"],
            "is_read": nd["is_read"],
            "created_at": now - timedelta(hours=len(notifications_data)),
        }

    # Create activities
    activities_data = [
        {"activity_type": "task_completed", "description": "Task 'UI Mockup Review' was completed", "entity_type": "task"},
        {"activity_type": "project_created", "description": "Project 'Financial Dashboard' was created", "entity_type": "project"},
        {"activity_type": "task_assigned", "description": "Task 'Design Review' was assigned to you", "entity_type": "task"},
        {"activity_type": "chat_created", "description": "Chat 'Security Audit Questions' was created", "entity_type": "chat"},
    ]
    for i, ad in enumerate(activities_data):
        aid = str(uuid.uuid4())
        store["activities"][aid] = {
            "id": aid,
            "activity_type": ad["activity_type"],
            "description": ad["description"],
            "entity_type": ad["entity_type"],
            "entity_id": None,
            "timestamp": now - timedelta(hours=i * 3),
        }