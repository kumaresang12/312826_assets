import uuid
from datetime import datetime, timedelta, date
from typing import Any, Optional

from src.schemas import (
    TaskStatusUpdate,
    ClientCreate,
    ClientUpdate,
    ProjectCreate,
    ProjectUpdate,
    FavoriteCreate,
    ChatCreate,
)
from src.database import get_store


# Task functions
def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client: Optional[list[str]] = None,
    project: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    if client:
        items = [i for i in items if i.get("client_name") in client]

    if project:
        items = [i for i in items if i.get("project_name") in project]

    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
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
        },
    }


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client: Optional[list[str]] = None,
    project: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    if client:
        items = [i for i in items if i.get("client_name") in client]

    if project:
        items = [i for i in items if i.get("project_name") in project]

    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    client_groups: dict[str, dict] = {}
    for task in items:
        client_id = task["client_id"]
        if client_id not in client_groups:
            client_groups[client_id] = {
                "client_id": client_id,
                "client_name": task["client_name"],
                "projects": {},
            }

        project_id = task["project_id"]
        if project_id not in client_groups[client_id]["projects"]:
            client_groups[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }

        client_groups[client_id]["projects"][project_id]["tasks"].append(task)
        client_groups[client_id]["projects"][project_id]["steps"].add(task["step_id"])

    clients_list = []
    for cg in client_groups.values():
        projects_list = []
        for pg in cg["projects"].values():
            projects_list.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(pg["steps"]),
                "task_count": len(pg["tasks"]),
                "tasks": pg["tasks"],
            })
        clients_list.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list,
        })

    total_clients = len(clients_list)
    total_tasks = len(items)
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
        },
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def update_task_status(
    store: dict[str, Any],
    task_id: str,
    data: TaskStatusUpdate,
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    old_status = task["status"]
    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()

    if data.status == "completed" and old_status != "completed":
        _log_activity(
            store,
            activity_type="task_completed",
            description=f"Completed task: {task['step_name']} for {task['project_name']}",
            entity_type="task",
            entity_id=task_id,
        )

    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())

    clients_seen = {}
    projects_seen = {}
    task_types_seen = set()

    for task in tasks:
        client_id = task["client_id"]
        if client_id not in clients_seen:
            clients_seen[client_id] = {"id": client_id, "name": task["client_name"]}

        project_id = task["project_id"]
        if project_id not in projects_seen:
            projects_seen[project_id] = {
                "id": project_id,
                "name": task["project_name"],
                "client_id": task["client_id"],
            }

        task_types_seen.add(task["task_type"])

    return {
        "clients": list(clients_seen.values()),
        "projects": list(projects_seen.values()),
        "task_types": list(task_types_seen),
    }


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
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    for item in items:
        item["project_count"] = sum(
            1 for p in store["projects"].values() if p.get("client_id") == item["id"]
        )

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
    if client:
        client["project_count"] = sum(
            1 for p in store["projects"].values() if p.get("client_id") == client_id
        )
    return client


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    for c in store["clients"].values():
        if c["name"].lower() == data.name.lower():
            return None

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


def update_client(
    store: dict[str, Any],
    client_id: str,
    data: ClientUpdate,
) -> Optional[Any]:
    record = store["clients"].get(client_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        for c in store["clients"].values():
            if c["id"] != client_id and c["name"].lower() == update_data["name"].lower():
                return "duplicate"

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["project_count"] = sum(
        1 for p in store["projects"].values() if p.get("client_id") == client_id
    )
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


# Project functions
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

    for item in items:
        client = store["clients"].get(item["client_id"])
        item["client_name"] = client["name"] if client else ""
        item["task_count"] = sum(
            1 for t in store["tasks"].values() if t.get("project_id") == item["id"]
        )

    reverse = order == "desc"
    if sort_by == "client_name":
        items.sort(key=lambda i: i.get("client_name", "") or "", reverse=reverse)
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if project:
        client = store["clients"].get(project["client_id"])
        project["client_name"] = client["name"] if client else ""
        project["task_count"] = sum(
            1 for t in store["tasks"].values() if t.get("project_id") == project_id
        )
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None

    client = store["clients"][data.client_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client["name"],
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record

    _log_activity(
        store,
        activity_type="project_created",
        description=f"Created project: {data.name}",
        entity_type="project",
        entity_id=record_id,
    )

    return record


def update_project(
    store: dict[str, Any],
    project_id: str,
    data: ProjectUpdate,
) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    client = store["clients"].get(record["client_id"])
    record["client_name"] = client["name"] if client else ""
    record["task_count"] = sum(
        1 for t in store["tasks"].values() if t.get("project_id") == project_id
    )
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["tasks"][tid]

    del store["projects"][project_id]
    return True


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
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
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    favorited_ids = {
        f["item_id"] for f in store["favorites"].values()
        if f["item_type"] == "marketplace_item"
    }
    for item in items:
        item["is_favorited"] = item["id"] in favorited_ids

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
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if item:
        item["is_favorited"] = any(
            f["item_id"] == item_id and f["item_type"] == "marketplace_item"
            for f in store["favorites"].values()
        )
    return item


# Favorite functions
def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    for item in items:
        if item["item_type"] == "project":
            ref = store["projects"].get(item["item_id"])
            item["item_name"] = ref["name"] if ref else ""
            item["item_description"] = ref.get("description") if ref else None
        else:
            ref = store["marketplace_items"].get(item["item_id"])
            item["item_name"] = ref["name"] if ref else ""
            item["item_description"] = ref.get("description") if ref else None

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
        },
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[Any]:
    if data.item_type == "project":
        if data.item_id not in store["projects"]:
            return None
        ref = store["projects"][data.item_id]
    else:
        if data.item_id not in store["marketplace_items"]:
            return None
        ref = store["marketplace_items"][data.item_id]

    for f in store["favorites"].values():
        if f["item_type"] == data.item_type and f["item_id"] == data.item_id:
            return "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": ref["name"],
        "item_description": ref.get("description"),
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    today = date.today()
    completed_today = sum(
        1 for t in tasks
        if t.get("status") == "completed"
        and t.get("updated_at")
        and t["updated_at"].date() == today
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
        "completed_tasks_today": completed_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    items = list(store["activity_logs"].values())
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return {"items": items[:limit]}


# Chat functions
def get_chats(
    store: dict[str, Any],
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["chats"].values())
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)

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

    messages = [
        m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)

    return {
        "id": chat["id"],
        "title": chat["title"],
        "project_id": chat.get("project_id"),
        "messages": messages,
        "created_at": chat["created_at"],
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None

    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()

    chat = {
        "id": chat_id,
        "title": data.title,
        "project_id": data.project_id,
        "last_message_at": None,
        "created_at": now,
    }

    if data.initial_message:
        msg_id = str(uuid.uuid4())
        message = {
            "id": msg_id,
            "chat_id": chat_id,
            "role": "user",
            "content": data.initial_message,
            "created_at": now,
        }
        store["chat_messages"][msg_id] = message
        chat["last_message_at"] = now

    store["chats"][chat_id] = chat

    _log_activity(
        store,
        activity_type="chat_started",
        description=f"Started new chat: {data.title}",
        entity_type="chat",
        entity_id=chat_id,
    )

    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False

    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


# Activity logging helper
def _log_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: str,
    entity_id: str,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["activity_logs"][record_id] = record
    return record


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return

    now = datetime.utcnow()

    # Create clients
    client1_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "project_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }

    client2_id = str(uuid.uuid4())
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "GlobalTech Industries",
        "description": "Manufacturing and industrial automation",
        "industry": "Manufacturing",
        "project_count": 0,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }

    client3_id = str(uuid.uuid4())
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "FinanceFirst Bank",
        "description": "Regional banking and financial services",
        "industry": "Financial Services",
        "project_count": 0,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }

    # Create projects
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Modernizing legacy systems with cloud-native solutions",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5),
    }

    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Supply Chain Optimization",
        "description": "AI-powered supply chain analytics platform",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }

    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Mobile Banking Upgrade",
        "description": "Next-generation mobile banking experience",
        "client_id": client3_id,
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1),
    }

    project4_id = str(uuid.uuid4())
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Data Analytics Platform",
        "description": "Enterprise analytics and reporting solution",
        "client_id": client1_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }

    # Create tasks
    step1_id = str(uuid.uuid4())
    task1_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "step_id": step1_id,
        "step_name": "Requirements Analysis",
        "task_type": "Review",
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }

    step2_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    store["tasks"][task2_id] = {
        "id": task2_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "step_id": step2_id,
        "step_name": "Architecture Design",
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }

    step3_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    store["tasks"][task3_id] = {
        "id": task3_id,
        "client_id": client2_id,
        "client_name": "GlobalTech Industries",
        "project_id": project2_id,
        "project_name": "Supply Chain Optimization",
        "step_id": step3_id,
        "step_name": "Vendor Selection",
        "task_type": "Input Required",
        "status": "pending",
        "assigned_at": now - timedelta(hours=12),
        "created_at": now - timedelta(hours=12),
        "updated_at": now - timedelta(hours=12),
    }

    step4_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    store["tasks"][task4_id] = {
        "id": task4_id,
        "client_id": client3_id,
        "client_name": "FinanceFirst Bank",
        "project_id": project3_id,
        "project_name": "Mobile Banking Upgrade",
        "step_id": step4_id,
        "step_name": "Security Audit",
        "task_type": "Review",
        "status": "completed",
        "assigned_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=6),
    }

    step5_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    store["tasks"][task5_id] = {
        "id": task5_id,
        "client_id": client3_id,
        "client_name": "FinanceFirst Bank",
        "project_id": project3_id,
        "project_name": "Mobile Banking Upgrade",
        "step_id": step5_id,
        "step_name": "UI/UX Review",
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(hours=4),
        "created_at": now - timedelta(hours=4),
        "updated_at": now - timedelta(hours=4),
    }

    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Document Analysis Agent",
        "description": "AI agent that analyzes and extracts insights from documents",
        "category": "ai_agent",
        "icon_url": "/icons/document-agent.svg",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }

    mp2_id = str(uuid.uuid4())
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Code Review Assistant",
        "description": "Automated code review tool with best practice suggestions",
        "category": "tool",
        "icon_url": "/icons/code-review.svg",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }

    mp3_id = str(uuid.uuid4())
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Project Kickoff Template",
        "description": "Comprehensive template for starting new projects",
        "category": "template",
        "icon_url": "/icons/template.svg",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=15),
    }

    mp4_id = str(uuid.uuid4())
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack for seamless notifications",
        "category": "integration",
        "icon_url": "/icons/slack.svg",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=20),
    }

    mp5_id = str(uuid.uuid4())
    store["marketplace_items"][mp5_id] = {
        "id": mp5_id,
        "name": "Research Assistant Agent",
        "description": "AI agent for conducting market research and competitive analysis",
        "category": "ai_agent",
        "icon_url": "/icons/research-agent.svg",
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=8),
    }

    # Create favorites
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "Digital Transformation Initiative",
        "item_description": "Modernizing legacy systems with cloud-native solutions",
        "created_at": now - timedelta(days=5),
    }

    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "item_type": "marketplace_item",
        "item_id": mp1_id,
        "item_name": "Document Analysis Agent",
        "item_description": "AI agent that analyzes and extracts insights from documents",
        "created_at": now - timedelta(days=3),
    }

    # Create activity logs
    _log_activity(
        store,
        activity_type="project_created",
        description="Created project: Digital Transformation Initiative",
        entity_type="project",
        entity_id=project1_id,
    )

    _log_activity(
        store,
        activity_type="task_assigned",
        description="New task assigned: Requirements Analysis for Digital Transformation Initiative",
        entity_type="task",
        entity_id=task1_id,
    )

    _log_activity(
        store,
        activity_type="task_completed",
        description="Completed task: Security Audit for Mobile Banking Upgrade",
        entity_type="task",
        entity_id=task4_id,
    )

    # Create chats
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=1),
    }

    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key milestones for the digital transformation project?",
        "created_at": now - timedelta(days=1),
    }

    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Based on the project scope, here are the key milestones:\n1. Requirements gathering (2 weeks)\n2. Architecture design (3 weeks)\n3. MVP development (6 weeks)\n4. Testing and QA (2 weeks)\n5. Production deployment (1 week)",
        "created_at": now - timedelta(hours=23),
    }

    msg3_id = str(uuid.uuid4())
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Can we accelerate the MVP development phase?",
        "created_at": now - timedelta(hours=2),
    }

    chat2_id = str(uuid.uuid4())
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "General Assistance",
        "project_id": None,
        "last_message_at": now - timedelta(hours=6),
        "created_at": now - timedelta(days=2),
    }

    msg4_id = str(uuid.uuid4())
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How do I create a new client in the system?",
        "created_at": now - timedelta(days=2),
    }

    msg5_id = str(uuid.uuid4())
    store["chat_messages"][msg5_id] = {
        "id": msg5_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "To create a new client, navigate to the Clients section and click the 'Add Client' button. Fill in the client name (required), description, and industry fields, then click Save.",
        "created_at": now - timedelta(hours=6),
    }