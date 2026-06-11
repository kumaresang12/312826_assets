import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    TaskStatusUpdate, ClientCreate, ClientUpdate, ProjectCreate, ProjectUpdate,
    FavoriteCreate, ChatCreate, ChatUpdate, ChatArchiveUpdate
)
from src.database import get_store

DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_name: list[str] = None,
    project_name: list[str] = None,
    task_type: list[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    items = list(store["tasks"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("project_name", "")).lower() or
            search_lower in str(i.get("step_name", "")).lower() or
            search_lower in str(i.get("task_type", "")).lower()
        )]

    if client_name:
        items = [i for i in items if i.get("client_name") in client_name]

    if project_name:
        items = [i for i in items if i.get("project_name") in project_name]

    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    if status:
        items = [i for i in items if i.get("status") == status]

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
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
        create_activity(store, "task_completed", f"Completed task: {task['step_name']}", "task", task_id)
    else:
        task["completed_at"] = None

    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())

    clients_dict = {}
    projects_dict = {}
    task_types_set = set()

    for task in tasks:
        if task.get("client_id") and task.get("client_name"):
            clients_dict[task["client_id"]] = task["client_name"]
        if task.get("project_id") and task.get("project_name"):
            projects_dict[task["project_id"]] = task["project_name"]
        if task.get("task_type"):
            task_types_set.add(task["task_type"])

    return {
        "clients": [{"id": k, "name": v} for k, v in clients_dict.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_dict.items()],
        "task_types": list(task_types_set)
    }


def get_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_name: list[str] = None,
    project_name: list[str] = None,
    task_type: list[str] = None,
    clients_per_page: int = 10,
    page: int = 1
) -> dict:
    items = list(store["tasks"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("project_name", "")).lower() or
            search_lower in str(i.get("step_name", "")).lower() or
            search_lower in str(i.get("task_type", "")).lower()
        )]

    if client_name:
        items = [i for i in items if i.get("client_name") in client_name]

    if project_name:
        items = [i for i in items if i.get("project_name") in project_name]

    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    clients_map = {}
    for task in items:
        cid = task.get("client_id", "unknown")
        cname = task.get("client_name", "Unknown")
        pid = task.get("project_id", "unknown")
        pname = task.get("project_name", "Unknown")

        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": cname,
                "projects": {}
            }

        if pid not in clients_map[cid]["projects"]:
            clients_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": pname,
                "tasks": [],
                "steps": set()
            }

        clients_map[cid]["projects"][pid]["tasks"].append(task)
        if task.get("step_id"):
            clients_map[cid]["projects"][pid]["steps"].add(task["step_id"])

    client_groups = []
    for cid, cdata in clients_map.items():
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"]
            })
        client_groups.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects
        })

    total_clients = len(client_groups)
    total_tasks = len(items)

    start = (page - 1) * clients_per_page
    paginated_clients = client_groups[start:start + clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0
        }
    }


# Client Functions
def get_clients(
    store: dict[str, Any],
    search: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    for item in items:
        item["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == item["id"])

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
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
    record["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False

    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == pid]
        for tid in task_ids:
            del store["tasks"][tid]
        del store["projects"][pid]

    del store["clients"][client_id]
    return True


# Project Functions
def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else "Unknown"
        item["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == item["id"])

    reverse = (order == "desc")
    if sort_by == "client_name":
        items.sort(key=lambda i: i.get("client_name") or "", reverse=reverse)
    else:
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client["name"] if client else "Unknown"
        project["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client["name"] if client else "Unknown",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    create_activity(store, "project_created", f"Created project: {record['name']}", "project", record_id)
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    client = store["clients"].get(record.get("client_id"))
    record["client_name"] = client["name"] if client else "Unknown"
    record["task_count"] = sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]

    del store["projects"][project_id]
    return True


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]

    if category:
        items = [i for i in items if i.get("category") == category]

    reverse = (order == "desc")
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
    else:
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Favorite Functions
def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == DEFAULT_USER_ID]

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    for item in items:
        item["item_name"] = resolve_item_name(store, item["item_type"], item["item_id"])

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def resolve_item_name(store: dict[str, Any], item_type: str, item_id: str) -> str:
    if item_type == "project":
        item = store["projects"].get(item_id)
        return item["name"] if item else "Unknown"
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item["name"] if item else "Unknown"
    elif item_type == "chat":
        item = store["chats"].get(item_id)
        return item["title"] if item else "Unknown"
    return "Unknown"


def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    if data.item_type == "project" and data.item_id not in store["projects"]:
        return None
    if data.item_type == "marketplace_item" and data.item_id not in store["marketplace_items"]:
        return None
    if data.item_type == "chat" and data.item_id not in store["chats"]:
        return None

    for fav in store["favorites"].values():
        if (fav.get("user_id") == DEFAULT_USER_ID and
            fav.get("item_type") == data.item_type and
            fav.get("item_id") == data.item_id):
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        **data.model_dump(),
        "item_name": resolve_item_name(store, data.item_type, data.item_id),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != DEFAULT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")

    today = date.today()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "completed" and t.get("completed_at") and
        t["completed_at"].date() == today
    )

    active_projects = sum(1 for p in projects if p.get("status") == "active")
    total_clients = len(clients)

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


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = [a for a in store["activities"].values() if a.get("user_id") == DEFAULT_USER_ID]
    activities.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def create_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: str,
    entity_id: str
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
        "timestamp": now,
    }
    store["activities"][record_id] = record
    return record


# Chat Functions
def get_chats(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    is_archived: bool = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == DEFAULT_USER_ID]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]

    for item in items:
        if item.get("project_id"):
            project = store["projects"].get(item["project_id"])
            item["project_name"] = project["name"] if project else None
        else:
            item["project_name"] = None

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if chat and chat.get("user_id") == DEFAULT_USER_ID:
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            chat["project_name"] = project["name"] if project else None
        else:
            chat["project_name"] = None
        return chat
    return None


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    title = data.title if data.title else "New Chat"
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None

    record = {
        "id": record_id,
        "user_id": DEFAULT_USER_ID,
        "title": title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    create_activity(store, "chat_started", f"Started chat: {title}", "chat", record_id)
    return record


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record or record.get("user_id") != DEFAULT_USER_ID:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()

    if record.get("project_id"):
        project = store["projects"].get(record["project_id"])
        record["project_name"] = project["name"] if project else None
    else:
        record["project_name"] = None

    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != DEFAULT_USER_ID:
        return False
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, data: ChatArchiveUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record or record.get("user_id") != DEFAULT_USER_ID:
        return None

    record["is_archived"] = data.is_archived
    record["updated_at"] = datetime.utcnow()

    if record.get("project_id"):
        project = store["projects"].get(record["project_id"])
        record["project_name"] = project["name"] if project else None
    else:
        record["project_name"] = None

    return record


# User Functions
def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(DEFAULT_USER_ID)
    if user:
        return user
    return {
        "id": DEFAULT_USER_ID,
        "name": "Demo User",
        "email": "demo@reinvention.ai",
        "role": "Platform User",
        "avatar_url": None
    }


# Seed Data
def seed_data() -> None:
    store = get_store()

    if store["clients"]:
        return

    now = datetime.utcnow()

    # Create User
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "name": "Alex Johnson",
        "email": "alex.johnson@reinvention.ai",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create Clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global manufacturing and technology company",
        "industry": "Manufacturing",
        "contact_email": "contact@acme.com",
        "project_count": 0,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }

    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Innovative startup in the fintech space",
        "industry": "Financial Services",
        "contact_email": "hello@techstart.io",
        "project_count": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }

    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Retail Partners",
        "description": "International retail chain with digital transformation focus",
        "industry": "Retail",
        "contact_email": "digital@grp.com",
        "project_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }

    # Create Projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "AI-Powered Supply Chain Optimization",
        "description": "Implementing machine learning models to optimize inventory and logistics",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "start_date": (now - timedelta(days=45)).date(),
        "end_date": (now + timedelta(days=90)).date(),
        "task_count": 0,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }

    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Customer Service Automation",
        "description": "Building intelligent chatbot for customer support",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "start_date": (now - timedelta(days=30)).date(),
        "end_date": (now + timedelta(days=60)).date(),
        "task_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }

    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Fraud Detection System",
        "description": "Real-time transaction monitoring with ML-based anomaly detection",
        "client_id": client2_id,
        "client_name": "TechStart Inc",
        "status": "active",
        "start_date": (now - timedelta(days=20)).date(),
        "end_date": (now + timedelta(days=100)).date(),
        "task_count": 0,
        "created_at": now - timedelta(days=20),
        "updated_at": now,
    }

    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Personalization Engine",
        "description": "AI-driven product recommendations for e-commerce platform",
        "client_id": client3_id,
        "client_name": "Global Retail Partners",
        "status": "on_hold",
        "start_date": (now - timedelta(days=15)).date(),
        "end_date": (now + timedelta(days=120)).date(),
        "task_count": 0,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=3),
    }

    # Create Tasks
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())

    tasks_data = [
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project1_id, "project_name": "AI-Powered Supply Chain Optimization",
            "step_id": step1_id, "step_name": "Data Integration Review",
            "task_type": "Review", "status": "pending",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project1_id, "project_name": "AI-Powered Supply Chain Optimization",
            "step_id": step1_id, "step_name": "Model Architecture Approval",
            "task_type": "Approval", "status": "pending",
            "assigned_at": now - timedelta(days=1),
        },
        {
            "client_id": client1_id, "client_name": "Acme Corporation",
            "project_id": project2_id, "project_name": "Customer Service Automation",
            "step_id": step2_id, "step_name": "Conversation Flow Design",
            "task_type": "Input Required", "status": "pending",
            "assigned_at": now - timedelta(hours=12),
        },
        {
            "client_id": client2_id, "client_name": "TechStart Inc",
            "project_id": project3_id, "project_name": "Fraud Detection System",
            "step_id": step3_id, "step_name": "Risk Threshold Configuration",
            "task_type": "Input Required", "status": "pending",
            "assigned_at": now - timedelta(hours=6),
        },
        {
            "client_id": client2_id, "client_name": "TechStart Inc",
            "project_id": project3_id, "project_name": "Fraud Detection System",
            "step_id": step4_id, "step_name": "Alert Rules Review",
            "task_type": "Review", "status": "completed",
            "assigned_at": now - timedelta(days=3),
            "completed_at": now - timedelta(days=1),
        },
    ]

    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            **task_data,
            "completed_at": task_data.get("completed_at"),
            "created_at": task_data["assigned_at"],
            "updated_at": task_data.get("completed_at") or task_data["assigned_at"],
        }

    # Create Marketplace Items
    marketplace_data = [
        {
            "name": "Document Intelligence Starter",
            "description": "Pre-built AI models for document classification, extraction, and summarization",
            "category": "ai_starter",
            "icon_url": None,
            "popularity_score": 156,
            "is_featured": True,
            "tags": ["NLP", "Document Processing", "OCR"],
        },
        {
            "name": "Predictive Analytics Template",
            "description": "Ready-to-use templates for time series forecasting and trend analysis",
            "category": "template",
            "icon_url": None,
            "popularity_score": 124,
            "is_featured": True,
            "tags": ["Analytics", "Forecasting", "ML"],
        },
        {
            "name": "Data Quality Analyzer",
            "description": "Automated tool for profiling, validating, and cleaning datasets",
            "category": "tool",
            "icon_url": None,
            "popularity_score": 98,
            "is_featured": False,
            "tags": ["Data Quality", "ETL", "Validation"],
        },
        {
            "name": "Salesforce Connector",
            "description": "Seamless integration with Salesforce CRM for data sync and automation",
            "category": "integration",
            "icon_url": None,
            "popularity_score": 87,
            "is_featured": False,
            "tags": ["CRM", "Integration", "Salesforce"],
        },
    ]

    for mp_data in marketplace_data:
        mp_id = str(uuid.uuid4())
        store["marketplace_items"][mp_id] = {
            "id": mp_id,
            **mp_data,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=5),
        }

    # Create Chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": DEFAULT_USER_ID,
        "title": "Supply Chain Model Discussion",
        "project_id": project1_id,
        "project_name": "AI-Powered Supply Chain Optimization",
        "is_archived": False,
        "message_count": 12,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }

    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": DEFAULT_USER_ID,
        "title": "General AI Assistant",
        "project_id": None,
        "project_name": None,
        "is_archived": False,
        "message_count": 8,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=1),
    }

    # Create Activities
    activities_data = [
        {
            "activity_type": "task_completed",
            "description": "Completed task: Alert Rules Review",
            "entity_type": "task",
            "timestamp": now - timedelta(days=1),
        },
        {
            "activity_type": "project_created",
            "description": "Created project: Fraud Detection System",
            "entity_type": "project",
            "timestamp": now - timedelta(days=20),
        },
        {
            "activity_type": "chat_started",
            "description": "Started chat: Supply Chain Model Discussion",
            "entity_type": "chat",
            "timestamp": now - timedelta(days=5),
        },
        {
            "activity_type": "task_assigned",
            "description": "New task assigned: Risk Threshold Configuration",
            "entity_type": "task",
            "timestamp": now - timedelta(hours=6),
        },
    ]

    for act_data in activities_data:
        act_id = str(uuid.uuid4())
        store["activities"][act_id] = {
            "id": act_id,
            "user_id": DEFAULT_USER_ID,
            **act_data,
            "entity_id": str(uuid.uuid4()),
        }

    # Create Favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": DEFAULT_USER_ID,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "AI-Powered Supply Chain Optimization",
        "created_at": now - timedelta(days=10),
    }