import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    TaskStatusUpdate, ProjectCreate, ProjectUpdate, ChatCreate
)

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _get_task_with_details(store: dict[str, Any], task: dict) -> Optional[dict]:
    step = store["steps"].get(task.get("step_id"))
    if not step:
        return None
    project = store["projects"].get(step.get("project_id"))
    if not project or project.get("status") == "archived":
        return None
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    return {
        **task,
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_name": step["name"],
    }


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    tasks = []
    for task in store["tasks"].values():
        enriched = _get_task_with_details(store, task)
        if enriched:
            tasks.append(enriched)

    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_id:
        tasks = [t for t in tasks if t.get("client_id") == client_id]
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    if task_type:
        tasks = [t for t in tasks if t.get("task_type") == task_type]
    if status:
        tasks = [t for t in tasks if t.get("status") == status]

    reverse = (order == "desc")
    if sort_by == "assigned_at":
        tasks.sort(key=lambda t: t.get("assigned_at") or datetime.min, reverse=reverse)
    else:
        tasks.sort(key=lambda t: str(t.get(sort_by, "")).lower(), reverse=reverse)

    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    clients_page: int = 1,
    clients_per_page: int = 10
) -> dict:
    tasks = []
    for task in store["tasks"].values():
        enriched = _get_task_with_details(store, task)
        if enriched:
            tasks.append(enriched)

    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_id:
        tasks = [t for t in tasks if t.get("client_id") == client_id]
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    if task_type:
        tasks = [t for t in tasks if t.get("task_type") == task_type]

    client_groups: dict[str, dict] = {}
    for task in tasks:
        cid = task["client_id"]
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {}
            }
        pid = task["project_id"]
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set()
            }
        client_groups[cid]["projects"][pid]["tasks"].append(task)
        client_groups[cid]["projects"][pid]["steps"].add(task["step_id"])

    clients_list = []
    for cg in client_groups.values():
        projects_list = []
        for pg in cg["projects"].values():
            projects_list.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(pg["steps"]),
                "task_count": len(pg["tasks"]),
                "tasks": pg["tasks"]
            })
        clients_list.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list
        })

    total_clients = len(clients_list)
    total_tasks = len(tasks)
    start = (clients_page - 1) * clients_per_page
    paginated_clients = clients_list[start:start + clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": clients_page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _get_task_with_details(store, task)


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    now = datetime.utcnow()
    task["status"] = data.status
    task["updated_at"] = now
    if data.status == "completed":
        task["completed_at"] = now
        create_activity(store, {
            "activity_type": "task_completed",
            "description": f"Task completed",
            "entity_type": "task",
            "entity_id": task_id
        })
    else:
        task["completed_at"] = None
    return _get_task_with_details(store, task)


def get_task_filter_options(store: dict[str, Any]) -> dict:
    clients_set = {}
    projects_set = {}
    task_types_set = set()

    for task in store["tasks"].values():
        enriched = _get_task_with_details(store, task)
        if enriched:
            clients_set[enriched["client_id"]] = enriched["client_name"]
            projects_set[enriched["project_id"]] = enriched["project_name"]
            task_types_set.add(enriched["task_type"])

    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_set.items()],
        "task_types": list(task_types_set) if task_types_set else ["Review", "Approval", "Input Required"]
    }


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    clients = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]

    for client in clients:
        client["project_count"] = sum(
            1 for p in store["projects"].values()
            if p.get("client_id") == client["id"] and p.get("status") != "archived"
        )

    clients.sort(key=lambda c: c.get("name", "").lower())

    total = len(clients)
    start = (page - 1) * page_size
    paginated = clients[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    client["project_count"] = sum(
        1 for p in store["projects"].values()
        if p.get("client_id") == client_id and p.get("status") != "archived"
    )
    return client


def _get_project_with_details(store: dict[str, Any], project: dict, user_id: str = DEFAULT_USER_ID) -> dict:
    client = store["clients"].get(project.get("client_id"), {})
    is_favorite = any(
        f.get("item_type") == "project" and f.get("item_id") == project["id"] and f.get("user_id") == user_id
        for f in store["favorites"].values()
    )
    task_count = 0
    for step in store["steps"].values():
        if step.get("project_id") == project["id"]:
            task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return {
        **project,
        "client_name": client.get("name", ""),
        "is_favorite": is_favorite,
        "task_count": task_count
    }


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    is_favorite: Optional[bool] = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    projects = [_get_project_with_details(store, p) for p in store["projects"].values() if p.get("status") != "archived"]

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]

    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]

    if is_favorite is not None:
        projects = [p for p in projects if p.get("is_favorite") == is_favorite]

    reverse = (order == "desc")
    if sort_by in ["created_at", "updated_at"]:
        projects.sort(key=lambda p: p.get(sort_by) or datetime.min, reverse=reverse)
    else:
        projects.sort(key=lambda p: str(p.get(sort_by, "")).lower(), reverse=reverse)

    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project_id] = project
    create_activity(store, {
        "activity_type": "project_created",
        "description": f"Project '{data.name}' created",
        "entity_type": "project",
        "entity_id": project_id
    })
    return _get_project_with_details(store, project)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _get_project_with_details(store, project)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    return _get_project_with_details(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in steps_to_delete:
        tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in tasks_to_delete:
            del store["tasks"][task_id]
        del store["steps"][step_id]
    favorites_to_delete = [f["id"] for f in store["favorites"].values() if f.get("item_type") == "project" and f.get("item_id") == project_id]
    for fav_id in favorites_to_delete:
        del store["favorites"][fav_id]
    return True


def add_project_to_favorites(store: dict[str, Any], project_id: str, user_id: str = DEFAULT_USER_ID) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    existing = next((f for f in store["favorites"].values() if f.get("item_type") == "project" and f.get("item_id") == project_id and f.get("user_id") == user_id), None)
    if not existing:
        fav_id = str(uuid.uuid4())
        store["favorites"][fav_id] = {
            "id": fav_id,
            "user_id": user_id,
            "item_type": "project",
            "item_id": project_id,
            "created_at": datetime.utcnow()
        }
    return _get_project_with_details(store, project, user_id)


def remove_project_from_favorites(store: dict[str, Any], project_id: str, user_id: str = DEFAULT_USER_ID) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    to_delete = [f["id"] for f in store["favorites"].values() if f.get("item_type") == "project" and f.get("item_id") == project_id and f.get("user_id") == user_id]
    for fav_id in to_delete:
        del store["favorites"][fav_id]
    return _get_project_with_details(store, project, user_id)


def get_dashboard_summary(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    today = date.today()

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "completed" and t.get("completed_at") and t["completed_at"].date() == today
    )
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    total_clients = len(store["clients"])

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type
    }


def create_activity(store: dict[str, Any], data: dict, user_id: str = DEFAULT_USER_ID) -> dict:
    activity_id = str(uuid.uuid4())
    activity = {
        "id": activity_id,
        "user_id": user_id,
        "activity_type": data.get("activity_type"),
        "description": data.get("description"),
        "entity_type": data.get("entity_type"),
        "entity_id": data.get("entity_id"),
        "timestamp": datetime.utcnow()
    }
    store["activities"][activity_id] = activity
    return activity


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
    user_id: str = DEFAULT_USER_ID
) -> dict:
    items = list(store["marketplace_items"].values())

    for item in items:
        item["is_favorite"] = any(
            f.get("item_type") == "marketplace_item" and f.get("item_id") == item["id"] and f.get("user_id") == user_id
            for f in store["favorites"].values()
        )

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str, user_id: str = DEFAULT_USER_ID) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    item["is_favorite"] = any(
        f.get("item_type") == "marketplace_item" and f.get("item_id") == item_id and f.get("user_id") == user_id
        for f in store["favorites"].values()
    )
    return item


def get_favorites(
    store: dict[str, Any],
    item_type: str = "all",
    page: int = 1,
    page_size: int = 20,
    user_id: str = DEFAULT_USER_ID
) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if item_type != "all":
        favorites = [f for f in favorites if f.get("item_type") == item_type]

    for fav in favorites:
        if fav.get("item_type") == "project":
            project = store["projects"].get(fav.get("item_id"))
            fav["item_name"] = project.get("name", "") if project else ""
        elif fav.get("item_type") == "marketplace_item":
            item = store["marketplace_items"].get(fav.get("item_id"))
            fav["item_name"] = item.get("name", "") if item else ""

    favorites.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)

    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chats(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
    user_id: str = DEFAULT_USER_ID
) -> dict:
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id and c.get("is_archived") == is_archived]

    if project_id:
        chats = [c for c in chats if c.get("project_id") == project_id]

    for chat in chats:
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            chat["project_name"] = project.get("name") if project else None
        else:
            chat["project_name"] = None
        chat["message_count"] = 0

    chats.sort(key=lambda c: c.get("updated_at") or datetime.min, reverse=True)

    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def create_chat(store: dict[str, Any], data: ChatCreate, user_id: str = DEFAULT_USER_ID) -> dict:
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project.get("name") if project else None
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": data.title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][chat_id] = chat
    create_activity(store, {
        "activity_type": "chat_started",
        "description": f"Chat '{data.title}' started",
        "entity_type": "chat",
        "entity_id": chat_id
    })
    return chat


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project.get("name") if project else None
    else:
        chat["project_name"] = None
    chat["message_count"] = 0
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    return get_chat(store, chat_id)


def get_user_profile(store: dict[str, Any], user_id: str = DEFAULT_USER_ID) -> dict:
    user = store["users"].get(user_id)
    if user:
        return user
    return {
        "id": user_id,
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Consultant",
        "avatar_url": None
    }


def seed_data() -> None:
    from src.database import get_store
    store = get_store()

    if store["clients"]:
        return

    now = datetime.utcnow()

    # Create Users
    user_id = DEFAULT_USER_ID
    store["users"][user_id] = {
        "id": user_id,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now
    }

    # Create Clients
    client_ids = []
    clients_data = [
        {"name": "Acme Corporation", "description": "Global manufacturing and technology company"},
        {"name": "TechStart Inc", "description": "Innovative startup in the fintech space"},
        {"name": "Global Retail Group", "description": "International retail chain with 500+ stores"},
        {"name": "HealthCare Plus", "description": "Healthcare services provider"}
    ]
    for cd in clients_data:
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            "name": cd["name"],
            "description": cd["description"],
            "created_at": now - timedelta(days=30),
            "updated_at": now
        }

    # Create Projects
    project_ids = []
    projects_data = [
        {"name": "Digital Transformation Initiative", "client_idx": 0, "status": "active"},
        {"name": "Customer Experience Redesign", "client_idx": 0, "status": "active"},
        {"name": "Mobile App Development", "client_idx": 1, "status": "active"},
        {"name": "Supply Chain Optimization", "client_idx": 2, "status": "on_hold"},
        {"name": "Patient Portal Enhancement", "client_idx": 3, "status": "active"}
    ]
    for pd in projects_data:
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            "name": pd["name"],
            "description": f"Project for {clients_data[pd['client_idx']]['name']}",
            "client_id": client_ids[pd["client_idx"]],
            "status": pd["status"],
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=2)
        }

    # Create Steps
    step_ids = []
    steps_data = [
        {"name": "Requirements Gathering", "project_idx": 0, "order": 0},
        {"name": "Design Review", "project_idx": 0, "order": 1},
        {"name": "Implementation Planning", "project_idx": 0, "order": 2},
        {"name": "User Research", "project_idx": 1, "order": 0},
        {"name": "Wireframe Approval", "project_idx": 1, "order": 1},
        {"name": "Technical Specification", "project_idx": 2, "order": 0},
        {"name": "API Design", "project_idx": 2, "order": 1},
        {"name": "Vendor Assessment", "project_idx": 3, "order": 0},
        {"name": "Integration Planning", "project_idx": 4, "order": 0}
    ]
    for sd in steps_data:
        sid = str(uuid.uuid4())
        step_ids.append(sid)
        store["steps"][sid] = {
            "id": sid,
            "name": sd["name"],
            "project_id": project_ids[sd["project_idx"]],
            "journey_id": None,
            "order_index": sd["order"],
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=5)
        }

    # Create Tasks
    tasks_data = [
        {"step_idx": 0, "task_type": "Review", "status": "pending"},
        {"step_idx": 1, "task_type": "Approval", "status": "pending"},
        {"step_idx": 2, "task_type": "Input Required", "status": "pending"},
        {"step_idx": 3, "task_type": "Review", "status": "completed"},
        {"step_idx": 4, "task_type": "Approval", "status": "pending"},
        {"step_idx": 5, "task_type": "Review", "status": "pending"},
        {"step_idx": 6, "task_type": "Input Required", "status": "pending"},
        {"step_idx": 7, "task_type": "Approval", "status": "pending"},
        {"step_idx": 8, "task_type": "Review", "status": "pending"}
    ]
    for i, td in enumerate(tasks_data):
        tid = str(uuid.uuid4())
        completed_at = now if td["status"] == "completed" else None
        store["tasks"][tid] = {
            "id": tid,
            "step_id": step_ids[td["step_idx"]],
            "assigned_user_id": user_id,
            "task_type": td["task_type"],
            "status": td["status"],
            "assigned_at": now - timedelta(days=10 - i),
            "completed_at": completed_at,
            "created_at": now - timedelta(days=10 - i),
            "updated_at": now - timedelta(days=1)
        }

    # Create Marketplace Items
    marketplace_data = [
        {"name": "AI Document Analyzer", "category": "ai_starter", "description": "Automatically analyze and extract insights from documents using AI", "short_description": "AI-powered document analysis", "popularity_score": 95},
        {"name": "Project Dashboard Template", "category": "template", "description": "Pre-built dashboard template for project tracking and reporting", "short_description": "Ready-to-use project dashboard", "popularity_score": 88},
        {"name": "Data Migration Tool", "category": "tool", "description": "Seamlessly migrate data between systems with validation and rollback", "short_description": "Enterprise data migration", "popularity_score": 76},
        {"name": "Process Automation Accelerator", "category": "accelerator", "description": "Accelerate process automation with pre-built workflows and integrations", "short_description": "Speed up automation projects", "popularity_score": 82},
        {"name": "Customer Journey Mapper", "category": "template", "description": "Map and visualize customer journeys with touchpoint analysis", "short_description": "Journey mapping made easy", "popularity_score": 71}
    ]
    for md in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            "name": md["name"],
            "category": md["category"],
            "description": md["description"],
            "short_description": md["short_description"],
            "icon_url": None,
            "popularity_score": md["popularity_score"],
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=10)
        }

    # Create Favorites
    fav_id = str(uuid.uuid4())
    store["favorites"][fav_id] = {
        "id": fav_id,
        "user_id": user_id,
        "item_type": "project",
        "item_id": project_ids[0],
        "created_at": now - timedelta(days=5)
    }

    # Create Chats
    chats_data = [
        {"title": "Project Kickoff Discussion", "project_id": project_ids[0]},
        {"title": "Technical Requirements Chat", "project_id": project_ids[2]},
        {"title": "General Questions", "project_id": None}
    ]
    for cd in chats_data:
        chat_id = str(uuid.uuid4())
        store["chats"][chat_id] = {
            "id": chat_id,
            "user_id": user_id,
            "title": cd["title"],
            "project_id": cd["project_id"],
            "is_archived": False,
            "last_message_at": now - timedelta(hours=2),
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(hours=2)
        }

    # Create Activities
    activities_data = [
        {"activity_type": "project_created", "description": "Project 'Digital Transformation Initiative' created", "entity_type": "project", "entity_id": project_ids[0]},
        {"activity_type": "task_assigned", "description": "New task assigned: Requirements Gathering Review", "entity_type": "task", "entity_id": None},
        {"activity_type": "task_completed", "description": "Task completed: User Research Review", "entity_type": "task", "entity_id": None},
        {"activity_type": "chat_started", "description": "Chat 'Project Kickoff Discussion' started", "entity_type": "chat", "entity_id": None}
    ]
    for i, ad in enumerate(activities_data):
        aid = str(uuid.uuid4())
        store["activities"][aid] = {
            "id": aid,
            "user_id": user_id,
            "activity_type": ad["activity_type"],
            "description": ad["description"],
            "entity_type": ad["entity_type"],
            "entity_id": ad["entity_id"],
            "timestamp": now - timedelta(hours=i * 3)
        }