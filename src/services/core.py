import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskStatusUpdate,
    MarketplaceItemCreate, MarketplaceItemUpdate,
    FavoriteCreate,
)
from src.database import get_store


# ==================== CLIENT FUNCTIONS ====================

def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]

    items.sort(key=lambda c: c.get("name", "").lower())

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


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    for existing in store["clients"].values():
        if existing["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[Any]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    
    if data.name:
        for existing in store["clients"].values():
            if existing["id"] != client_id and existing["name"].lower() == data.name.lower():
                return "duplicate"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for project_id in project_ids:
        delete_project(store, project_id)
    
    del store["clients"][client_id]
    
    fav_to_delete = [f["id"] for f in store["favorites"].values() 
                    if f.get("item_type") == "client" and f.get("item_id") == client_id]
    for fav_id in fav_to_delete:
        del store["favorites"][fav_id]
    
    return True


# ==================== PROJECT FUNCTIONS ====================

def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else "Unknown"
    return project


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
    items = [_enrich_project(store, p.copy()) for p in items]

    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]

    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]

    if status:
        items = [p for p in items if p.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)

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
    if not project:
        return None
    return _enrich_project(store, project.copy())


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record.copy())


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record.copy())


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for task_id in task_ids:
        del store["tasks"][task_id]
        fav_to_delete = [f["id"] for f in store["favorites"].values() 
                        if f.get("item_type") == "task" and f.get("item_id") == task_id]
        for fav_id in fav_to_delete:
            del store["favorites"][fav_id]
    
    del store["projects"][project_id]
    
    fav_to_delete = [f["id"] for f in store["favorites"].values() 
                    if f.get("item_type") == "project" and f.get("item_id") == project_id]
    for fav_id in fav_to_delete:
        del store["favorites"][fav_id]
    
    return True


# ==================== TASK FUNCTIONS ====================

def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    task["client_name"] = client["name"] if client else "Unknown"
    task["project_name"] = project["name"] if project else "Unknown"
    return task


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[list[str]] = None,
    project_id: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    items = [_enrich_task(store, t.copy()) for t in items]

    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_id:
        items = [t for t in items if t.get("client_id") in client_id]

    if project_id:
        items = [t for t in items if t.get("project_id") in project_id]

    if task_type:
        items = [t for t in items if t.get("task_type") in task_type]

    if status:
        items = [t for t in items if t.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)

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


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task.copy())


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    record["status"] = data.status
    if data.status == "completed":
        record["completed_at"] = datetime.utcnow()
    else:
        record["completed_at"] = None
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record.copy())


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[list[str]] = None,
    project_id: Optional[list[str]] = None,
    task_type: Optional[list[str]] = None,
    status: Optional[str] = None,
    clients_per_page: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    items = [_enrich_task(store, t.copy()) for t in items]

    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]

    if client_id:
        items = [t for t in items if t.get("client_id") in client_id]

    if project_id:
        items = [t for t in items if t.get("project_id") in project_id]

    if task_type:
        items = [t for t in items if t.get("task_type") in task_type]

    if status:
        items = [t for t in items if t.get("status") == status]

    client_groups = {}
    for task in items:
        cid = task["client_id"]
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }
        
        pid = task["project_id"]
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append(task)
        client_groups[cid]["projects"][pid]["steps"].add(task.get("step_name", ""))

    result_clients = []
    for cid, cdata in list(client_groups.items())[:clients_per_page]:
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        
        result_clients.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })

    return {
        "total_tasks": len(items),
        "total_clients": len(client_groups),
        "clients": result_clients,
    }


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    client_ids = set()
    project_data = {}
    for task in tasks:
        client_ids.add(task.get("client_id"))
        pid = task.get("project_id")
        if pid not in project_data:
            project_data[pid] = task.get("client_id")

    clients = []
    for cid in client_ids:
        client = store["clients"].get(cid)
        if client:
            clients.append({"id": cid, "name": client["name"]})

    projects = []
    for pid, cid in project_data.items():
        project = store["projects"].get(pid)
        if project:
            projects.append({
                "id": pid,
                "name": project["name"],
                "client_id": cid,
            })

    return {
        "clients": clients,
        "projects": projects,
        "task_types": ["Review", "Approval", "Input_Required"],
    }


# ==================== DASHBOARD FUNCTIONS ====================

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [_enrich_task(store, t.copy()) for t in tasks]
    
    total = len(tasks)
    pending = sum(1 for t in tasks if t.get("status") == "pending")
    completed = sum(1 for t in tasks if t.get("status") == "completed")

    by_client = {}
    for task in tasks:
        cn = task.get("client_name", "Unknown")
        by_client[cn] = by_client.get(cn, 0) + 1

    by_type = {}
    for task in tasks:
        tt = task.get("task_type")
        if tt:
            by_type[tt] = by_type.get(tt, 0) + 1

    return {
        "total_tasks": total,
        "pending_tasks": pending,
        "completed_tasks": completed,
        "tasks_by_client": [{"client_name": k, "count": v} for k, v in by_client.items()],
        "tasks_by_type": [{"task_type": k, "count": v} for k, v in by_type.items()],
    }


def get_recent_tasks(store: dict[str, Any], limit: int = 5) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [_enrich_task(store, t.copy()) for t in tasks]
    tasks.sort(key=lambda t: t.get("assigned_at") or datetime.min, reverse=True)
    return {"items": tasks[:limit]}


# ==================== MARKETPLACE FUNCTIONS ====================

def _is_marketplace_favorited(store: dict[str, Any], item_id: str) -> bool:
    for fav in store["favorites"].values():
        if fav.get("item_type") == "marketplace_item" and fav.get("item_id") == item_id:
            return True
    return False


def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    tags: Optional[list[str]] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())
    items = [i.copy() for i in items]

    for item in items:
        item["is_favorited"] = _is_marketplace_favorited(store, item["id"])

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in (i.get("description") or "").lower()
        )]

    if category:
        items = [i for i in items if i.get("category") == category]

    if tags:
        items = [i for i in items if any(t in i.get("tags", []) for t in tags)]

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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    result = item.copy()
    result["is_favorited"] = _is_marketplace_favorited(store, item_id)
    return result


def create_marketplace_item(store: dict[str, Any], data: MarketplaceItemCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "category": data.category,
        "tags": data.tags or [],
        "popularity": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    result = record.copy()
    result["is_favorited"] = False
    return result


def update_marketplace_item(store: dict[str, Any], item_id: str, data: MarketplaceItemUpdate) -> Optional[dict]:
    record = store["marketplace_items"].get(item_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    result = record.copy()
    result["is_favorited"] = _is_marketplace_favorited(store, item_id)
    return result


def delete_marketplace_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["marketplace_items"]:
        return False
    
    del store["marketplace_items"][item_id]
    
    fav_to_delete = [f["id"] for f in store["favorites"].values() 
                    if f.get("item_type") == "marketplace_item" and f.get("item_id") == item_id]
    for fav_id in fav_to_delete:
        del store["favorites"][fav_id]
    
    return True


# ==================== FAVORITE FUNCTIONS ====================

def _get_item_name(store: dict[str, Any], item_type: str, item_id: str) -> Optional[str]:
    if item_type == "task":
        task = store["tasks"].get(item_id)
        return task.get("step_name") if task else None
    elif item_type == "project":
        project = store["projects"].get(item_id)
        return project.get("name") if project else None
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item.get("name") if item else None
    return None


def _item_exists(store: dict[str, Any], item_type: str, item_id: str) -> bool:
    if item_type == "task":
        return item_id in store["tasks"]
    elif item_type == "project":
        return item_id in store["projects"]
    elif item_type == "marketplace_item":
        return item_id in store["marketplace_items"]
    return False


def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())

    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]

    for fav in items:
        fav["item_name"] = _get_item_name(store, fav["item_type"], fav["item_id"]) or "Unknown"

    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)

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


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Any:
    if not _item_exists(store, data.item_type, data.item_id):
        return "not_found"
    
    for fav in store["favorites"].values():
        if fav.get("item_type") == data.item_type and fav.get("item_id") == data.item_id:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    
    result = record.copy()
    result["item_name"] = _get_item_name(store, data.item_type, data.item_id) or "Unknown"
    return result


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def check_favorite(store: dict[str, Any], item_type: str, item_id: str) -> dict:
    for fav in store["favorites"].values():
        if fav.get("item_type") == item_type and fav.get("item_id") == item_id:
            return {"is_favorited": True, "favorite_id": fav["id"]}
    return {"is_favorited": False, "favorite_id": None}


# ==================== NOTIFICATION FUNCTIONS ====================

def get_notifications(
    store: dict[str, Any],
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["notifications"].values())

    if unread_only:
        items = [n for n in items if not n.get("is_read", False)]

    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)

    unread_count = sum(1 for n in store["notifications"].values() if not n.get("is_read", False))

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
        "unread_count": unread_count,
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


def get_unread_notification_count(store: dict[str, Any]) -> dict:
    count = sum(1 for n in store["notifications"].values() if not n.get("is_read", False))
    return {"count": count}


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Industries",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Tech Innovations Inc",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Q4 Financial Audit",
        "client_id": client1_id,
        "description": "Annual financial audit for Q4 2024",
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=15),
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Tax Compliance Review",
        "client_id": client1_id,
        "description": "Federal and state tax compliance review",
        "status": "active",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Internal Controls Assessment",
        "client_id": client2_id,
        "description": "Assessment of internal controls",
        "status": "active",
        "created_at": now - timedelta(days=12),
        "updated_at": now - timedelta(days=12),
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "System Implementation Review",
        "client_id": client3_id,
        "description": "Review of new ERP system implementation",
        "status": "completed",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }
    
    # Create tasks
    task_data = [
        {
            "client_id": client1_id,
            "project_id": project1_id,
            "step_name": "Revenue Recognition Analysis",
            "task_type": "Review",
            "status": "pending",
            "assigned_at": now - timedelta(days=5),
        },
        {
            "client_id": client1_id,
            "project_id": project1_id,
            "step_name": "Balance Sheet Reconciliation",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(days=3),
        },
        {
            "client_id": client1_id,
            "project_id": project2_id,
            "step_name": "Tax Schedule Review",
            "task_type": "Input_Required",
            "status": "pending",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "client_id": client2_id,
            "project_id": project3_id,
            "step_name": "Control Testing Walkthrough",
            "task_type": "Review",
            "status": "completed",
            "assigned_at": now - timedelta(days=7),
            "completed_at": now - timedelta(days=1),
        },
        {
            "client_id": client2_id,
            "project_id": project3_id,
            "step_name": "Documentation Review",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(days=1),
        },
        {
            "client_id": client3_id,
            "project_id": project4_id,
            "step_name": "Final Report Sign-off",
            "task_type": "Approval",
            "status": "completed",
            "assigned_at": now - timedelta(days=10),
            "completed_at": now - timedelta(days=5),
        },
    ]
    
    for task in task_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            **task,
            "created_at": task["assigned_at"],
            "updated_at": task.get("completed_at") or task["assigned_at"],
        }
    
    # Create marketplace items
    mp_data = [
        {
            "name": "Audit Workflow Automation",
            "description": "Automated workflow solution for audit engagements",
            "category": "solution",
            "tags": ["automation", "audit", "workflow"],
            "popularity": 150,
        },
        {
            "name": "Financial Statement Template",
            "description": "Standard financial statement template package",
            "category": "template",
            "tags": ["financial", "template", "reporting"],
            "popularity": 89,
        },
        {
            "name": "Risk Assessment Framework",
            "description": "Comprehensive risk assessment methodology",
            "category": "asset",
            "tags": ["risk", "assessment", "compliance"],
            "popularity": 203,
        },
        {
            "name": "Tax Compliance Checklist",
            "description": "Complete tax compliance verification checklist",
            "category": "template",
            "tags": ["tax", "compliance", "checklist"],
            "popularity": 67,
        },
    ]
    
    for mp in mp_data:
        mp_id = str(uuid.uuid4())
        store["marketplace_items"][mp_id] = {
            "id": mp_id,
            **mp,
            "created_at": now - timedelta(days=60),
            "updated_at": now - timedelta(days=60),
        }
    
    # Create notifications
    notif_data = [
        {
            "title": "New Task Assigned",
            "message": "You have been assigned to Revenue Recognition Analysis",
            "notification_type": "task_assigned",
            "is_read": False,
            "related_item_type": "task",
        },
        {
            "title": "Task Completed",
            "message": "Control Testing Walkthrough has been marked as completed",
            "notification_type": "task_completed",
            "is_read": True,
            "related_item_type": "task",
        },
        {
            "title": "Project Update",
            "message": "System Implementation Review project status changed to completed",
            "notification_type": "project_update",
            "is_read": False,
            "related_item_type": "project",
        },
        {
            "title": "System Maintenance",
            "message": "Scheduled maintenance window this weekend",
            "notification_type": "system",
            "is_read": False,
            "related_item_type": None,
        },
    ]
    
    for i, notif in enumerate(notif_data):
        notif_id = str(uuid.uuid4())
        store["notifications"][notif_id] = {
            "id": notif_id,
            **notif,
            "related_item_id": None,
            "created_at": now - timedelta(hours=i * 6),
        }