import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    MarketplaceItemCreate, MarketplaceItemUpdate,
)
from src.database import get_store


# Collection names
TASKS = "tasks"
CLIENTS = "clients"
PROJECTS = "projects"
MARKETPLACE_ITEMS = "marketplace_items"
ACTIVITY_LOGS = "activity_logs"


# ============== Activity Logging ==============
def _log_activity(
    store: dict[str, Any],
    activity_type: str,
    description: str,
    entity_type: str,
    entity_id: str,
    entity_name: str,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "timestamp": now,
    }
    store[ACTIVITY_LOGS][record_id] = record
    return record


# ============== Task Functions ==============
def _filter_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
) -> list[dict]:
    items = list(store[TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in str(t.get("client_name", "")).lower()
            or search_lower in str(t.get("project_name", "")).lower()
            or search_lower in str(t.get("step_name", "")).lower()
            or search_lower in str(t.get("task_type", "")).lower()
        ]
    
    if client_id:
        items = [t for t in items if t.get("client_id") == client_id]
    
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    
    if task_type:
        items = [t for t in items if t.get("task_type") == task_type]
    
    if status:
        items = [t for t in items if t.get("status") == status]
    
    return items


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
    page_size: int = 10,
) -> dict:
    items = _filter_tasks(store, search, client_id, project_id, task_type, status)
    
    reverse = order == "desc"
    items.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_tasks_grouped(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = _filter_tasks(store, search, client_id, project_id, task_type, status)
    
    # Group by client
    clients_map: dict[str, dict] = {}
    for task in items:
        cid = task["client_id"]
        if cid not in clients_map:
            clients_map[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
                "task_count": 0,
            }
        clients_map[cid]["task_count"] += 1
        
        pid = task["project_id"]
        if pid not in clients_map[cid]["projects"]:
            clients_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "tasks": [],
                "steps": set(),
            }
        clients_map[cid]["projects"][pid]["tasks"].append(task)
        clients_map[cid]["projects"][pid]["steps"].add(task["step_name"])
    
    # Build response structure
    client_groups = []
    for cid, client_data in clients_map.items():
        projects = []
        for pid, proj_data in client_data["projects"].items():
            projects.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"],
            })
        client_groups.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": client_data["task_count"],
            "projects": projects,
        })
    
    total_clients = len(client_groups)
    start = (page - 1) * page_size
    paginated_clients = client_groups[start:start + page_size]
    
    return {
        "clients": paginated_clients,
        "total_tasks": len(items),
        "total_clients": total_clients,
        "page": page,
        "page_size": page_size,
        "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store[TASKS].get(task_id)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store[TASKS].get(task_id)
    if not task:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    if status == "completed":
        task["completed_at"] = datetime.utcnow()
        _log_activity(
            store,
            activity_type="task_completed",
            description=f"Task '{task['step_name']}' completed",
            entity_type="task",
            entity_id=task_id,
            entity_name=task["step_name"],
        )
    else:
        task["completed_at"] = None
    
    return task


def export_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
) -> list[dict]:
    return _filter_tasks(store, search, client_id, project_id, task_type, status)


# ============== Client Functions ==============
def _is_client_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    for cid, client in store[CLIENTS].items():
        if client["name"].lower() == name.lower() and cid != exclude_id:
            return False
    return True


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store[CLIENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    items.sort(key=lambda c: c.get("name", "").lower())
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store[CLIENTS].get(client_id)


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    if not _is_client_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLIENTS][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    client = store[CLIENTS].get(client_id)
    if not client:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"]:
        if not _is_client_name_unique(store, update_data["name"], exclude_id=client_id):
            return "duplicate"
        
        old_name = client["name"]
        new_name = update_data["name"]
        if old_name != new_name:
            # Cascade to projects
            for proj in store[PROJECTS].values():
                if proj["client_id"] == client_id:
                    proj["client_name"] = new_name
            # Cascade to tasks
            for task in store[TASKS].values():
                if task["client_id"] == client_id:
                    task["client_name"] = new_name
    
    for field, value in update_data.items():
        if value is not None:
            client[field] = value
    client["updated_at"] = datetime.utcnow()
    
    return client


def delete_client(store: dict[str, Any], client_id: str) -> Optional[bool]:
    if client_id not in store[CLIENTS]:
        return None
    
    # Check for dependent projects
    for proj in store[PROJECTS].values():
        if proj["client_id"] == client_id:
            return "has_projects"
    
    del store[CLIENTS][client_id]
    return True


# ============== Project Functions ==============
def _get_task_count(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store[TASKS].values() if t.get("project_id") == project_id)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    is_favorite: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store[PROJECTS].values())
    
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    
    if status:
        items = [p for p in items if p.get("status") == status]
    
    if is_favorite is not None:
        items = [p for p in items if p.get("is_favorite") == is_favorite]
    
    # Add task_count
    for item in items:
        item["task_count"] = _get_task_count(store, item["id"])
    
    reverse = order == "desc"
    items.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store[PROJECTS].get(project_id)
    if project:
        project["task_count"] = _get_task_count(store, project_id)
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    client = store[CLIENTS].get(data.client_id)
    if not client:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "client_name": client["name"],
        "description": data.description,
        "status": "active",
        "is_favorite": False,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS][record_id] = record
    
    _log_activity(
        store,
        activity_type="project_created",
        description=f"Project '{data.name}' created",
        entity_type="project",
        entity_id=record_id,
        entity_name=data.name,
    )
    
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store[PROJECTS].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    old_name = project["name"]
    if "name" in update_data and update_data["name"] and update_data["name"] != old_name:
        # Cascade to tasks
        for task in store[TASKS].values():
            if task["project_id"] == project_id:
                task["project_name"] = update_data["name"]
    
    for field, value in update_data.items():
        if value is not None:
            project[field] = value
    project["updated_at"] = datetime.utcnow()
    project["task_count"] = _get_task_count(store, project_id)
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS]:
        return False
    
    # Delete associated tasks
    tasks_to_delete = [tid for tid, t in store[TASKS].items() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store[TASKS][tid]
    
    del store[PROJECTS][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str, is_favorite: bool) -> Optional[dict]:
    project = store[PROJECTS].get(project_id)
    if not project:
        return None
    
    project["is_favorite"] = is_favorite
    project["updated_at"] = datetime.utcnow()
    project["task_count"] = _get_task_count(store, project_id)
    return project


def toggle_project_archive(store: dict[str, Any], project_id: str, archived: bool) -> Optional[dict]:
    project = store[PROJECTS].get(project_id)
    if not project:
        return None
    
    project["status"] = "archived" if archived else "active"
    project["updated_at"] = datetime.utcnow()
    project["task_count"] = _get_task_count(store, project_id)
    
    if archived:
        _log_activity(
            store,
            activity_type="project_archived",
            description=f"Project '{project['name']}' archived",
            entity_type="project",
            entity_id=project_id,
            entity_name=project["name"],
        )
    
    return project


# ============== Marketplace Functions ==============
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    is_favorite: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store[MARKETPLACE_ITEMS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            m for m in items
            if search_lower in m.get("name", "").lower()
            or search_lower in str(m.get("description", "")).lower()
        ]
    
    if category:
        items = [m for m in items if m.get("category") == category]
    
    if is_favorite is not None:
        items = [m for m in items if m.get("is_favorite") == is_favorite]
    
    reverse = order == "desc"
    items.sort(key=lambda m: m.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_marketplace_categories(store: dict[str, Any]) -> dict:
    categories = set()
    for item in store[MARKETPLACE_ITEMS].values():
        if item.get("category"):
            categories.add(item["category"])
    return {"categories": sorted(list(categories))}


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store[MARKETPLACE_ITEMS].get(item_id)


def create_marketplace_item(store: dict[str, Any], data: MarketplaceItemCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_favorite": False,
        "created_at": now,
        "updated_at": now,
    }
    store[MARKETPLACE_ITEMS][record_id] = record
    return record


def update_marketplace_item(store: dict[str, Any], item_id: str, data: MarketplaceItemUpdate) -> Optional[dict]:
    item = store[MARKETPLACE_ITEMS].get(item_id)
    if not item:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            item[field] = value
    item["updated_at"] = datetime.utcnow()
    
    return item


def delete_marketplace_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store[MARKETPLACE_ITEMS]:
        return False
    del store[MARKETPLACE_ITEMS][item_id]
    return True


def toggle_marketplace_favorite(store: dict[str, Any], item_id: str, is_favorite: bool) -> Optional[dict]:
    item = store[MARKETPLACE_ITEMS].get(item_id)
    if not item:
        return None
    
    item["is_favorite"] = is_favorite
    item["updated_at"] = datetime.utcnow()
    return item


# ============== Favorites Functions ==============
def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = []
    
    # Favorite projects
    if item_type is None or item_type == "project":
        for proj in store[PROJECTS].values():
            if proj.get("is_favorite"):
                favorites.append({
                    "id": str(uuid.uuid4()),
                    "item_type": "project",
                    "item_id": proj["id"],
                    "item_name": proj["name"],
                    "item_description": proj.get("description"),
                    "favorited_at": proj.get("updated_at", proj.get("created_at")),
                })
    
    # Favorite marketplace items
    if item_type is None or item_type == "marketplace_item":
        for item in store[MARKETPLACE_ITEMS].values():
            if item.get("is_favorite"):
                favorites.append({
                    "id": str(uuid.uuid4()),
                    "item_type": "marketplace_item",
                    "item_id": item["id"],
                    "item_name": item["name"],
                    "item_description": item.get("description"),
                    "favorited_at": item.get("updated_at", item.get("created_at")),
                })
    
    # Sort by favorited_at descending
    favorites.sort(key=lambda f: f.get("favorited_at") or datetime.min, reverse=True)
    
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# ============== Dashboard Functions ==============
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[TASKS].values())
    projects = list(store[PROJECTS].values())
    
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    total_tasks = len(tasks)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    
    # Completed today
    today = date.today()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    
    # Tasks by type
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    # Tasks by client (top 5)
    client_counts: dict[str, int] = {}
    for task in tasks:
        cn = task.get("client_name", "Unknown")
        client_counts[cn] = client_counts.get(cn, 0) + 1
    
    tasks_by_client = [
        {"client_name": cn, "task_count": count}
        for cn, count in sorted(client_counts.items(), key=lambda x: x[1], reverse=True)[:5]
    ]
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "total_tasks": total_tasks,
        "active_projects": active_projects,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store[ACTIVITY_LOGS].values())
    activities.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


# ============== Archives Functions ==============
def get_archives(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    archived_items = []
    
    # Archived projects
    if item_type is None or item_type == "project":
        for proj in store[PROJECTS].values():
            if proj.get("status") == "archived":
                if search and search.lower() not in proj.get("name", "").lower():
                    continue
                archived_items.append({
                    "id": proj["id"],
                    "item_type": "project",
                    "name": proj["name"],
                    "description": proj.get("description"),
                    "client_name": proj.get("client_name"),
                    "archived_at": proj.get("updated_at", proj.get("created_at")),
                })
    
    # Completed tasks
    if item_type is None or item_type == "task":
        for task in store[TASKS].values():
            if task.get("status") == "completed":
                if search and search.lower() not in task.get("step_name", "").lower():
                    continue
                archived_items.append({
                    "id": task["id"],
                    "item_type": "task",
                    "name": task["step_name"],
                    "description": f"{task['task_type']} - {task['project_name']}",
                    "client_name": task.get("client_name"),
                    "archived_at": task.get("completed_at", task.get("updated_at")),
                })
    
    archived_items.sort(key=lambda a: a.get("archived_at") or datetime.min, reverse=True)
    
    total = len(archived_items)
    start = (page - 1) * page_size
    paginated = archived_items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# ============== Seed Data ==============
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CLIENTS]:
        return
    
    now = datetime.utcnow()
    
    # Create Clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store[CLIENTS][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    store[CLIENTS][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Innovative startup accelerator",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    store[CLIENTS][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Ltd",
        "description": "International financial services firm",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    
    # Create Projects
    proj1_id = str(uuid.uuid4())
    proj2_id = str(uuid.uuid4())
    proj3_id = str(uuid.uuid4())
    proj4_id = str(uuid.uuid4())
    
    store[PROJECTS][proj1_id] = {
        "id": proj1_id,
        "name": "Digital Transformation Initiative",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "description": "End-to-end digital transformation program",
        "status": "active",
        "is_favorite": True,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=5),
    }
    store[PROJECTS][proj2_id] = {
        "id": proj2_id,
        "name": "Mobile App Development",
        "client_id": client2_id,
        "client_name": "TechStart Inc",
        "description": "Native iOS and Android app development",
        "status": "active",
        "is_favorite": False,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=3),
    }
    store[PROJECTS][proj3_id] = {
        "id": proj3_id,
        "name": "Risk Assessment Platform",
        "client_id": client3_id,
        "client_name": "Global Finance Ltd",
        "description": "Comprehensive risk analysis and reporting system",
        "status": "active",
        "is_favorite": True,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=2),
    }
    store[PROJECTS][proj4_id] = {
        "id": proj4_id,
        "name": "Legacy System Migration",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "description": "Migration from legacy systems to cloud infrastructure",
        "status": "archived",
        "is_favorite": False,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create Tasks
    task_data = [
        {
            "client_id": client1_id,
            "client_name": "Acme Corporation",
            "project_id": proj1_id,
            "project_name": "Digital Transformation Initiative",
            "step_name": "Requirements Review",
            "task_type": "Review",
            "status": "pending",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "client_id": client1_id,
            "client_name": "Acme Corporation",
            "project_id": proj1_id,
            "project_name": "Digital Transformation Initiative",
            "step_name": "Budget Approval",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(days=1),
        },
        {
            "client_id": client2_id,
            "client_name": "TechStart Inc",
            "project_id": proj2_id,
            "project_name": "Mobile App Development",
            "step_name": "Technical Specifications",
            "task_type": "Input Required",
            "status": "pending",
            "assigned_at": now - timedelta(hours=12),
        },
        {
            "client_id": client2_id,
            "client_name": "TechStart Inc",
            "project_id": proj2_id,
            "project_name": "Mobile App Development",
            "step_name": "Design Review",
            "task_type": "Review",
            "status": "completed",
            "assigned_at": now - timedelta(days=5),
            "completed_at": now - timedelta(days=3),
        },
        {
            "client_id": client3_id,
            "client_name": "Global Finance Ltd",
            "project_id": proj3_id,
            "project_name": "Risk Assessment Platform",
            "step_name": "Compliance Approval",
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(hours=6),
        },
    ]
    
    for td in task_data:
        task_id = str(uuid.uuid4())
        store[TASKS][task_id] = {
            "id": task_id,
            **td,
            "completed_at": td.get("completed_at"),
            "created_at": td["assigned_at"],
            "updated_at": td.get("completed_at") or td["assigned_at"],
        }
    
    # Create Marketplace Items
    mp_items = [
        {
            "name": "Cloud Migration Toolkit",
            "description": "Comprehensive tools for seamless cloud migration",
            "category": "Infrastructure",
            "tags": ["cloud", "migration", "aws", "azure"],
            "icon_url": None,
            "is_favorite": True,
        },
        {
            "name": "Data Analytics Suite",
            "description": "Advanced analytics and visualization platform",
            "category": "Analytics",
            "tags": ["data", "analytics", "visualization", "bi"],
            "icon_url": None,
            "is_favorite": False,
        },
        {
            "name": "Security Compliance Scanner",
            "description": "Automated security vulnerability assessment",
            "category": "Security",
            "tags": ["security", "compliance", "scanning"],
            "icon_url": None,
            "is_favorite": True,
        },
        {
            "name": "API Integration Framework",
            "description": "Unified API management and integration solution",
            "category": "Integration",
            "tags": ["api", "integration", "middleware"],
            "icon_url": None,
            "is_favorite": False,
        },
    ]
    
    for mp in mp_items:
        mp_id = str(uuid.uuid4())
        store[MARKETPLACE_ITEMS][mp_id] = {
            "id": mp_id,
            **mp,
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=5),
        }
    
    # Create Activity Logs
    _log_activity(
        store,
        activity_type="project_created",
        description="Project 'Digital Transformation Initiative' created",
        entity_type="project",
        entity_id=proj1_id,
        entity_name="Digital Transformation Initiative",
    )
    _log_activity(
        store,
        activity_type="project_created",
        description="Project 'Mobile App Development' created",
        entity_type="project",
        entity_id=proj2_id,
        entity_name="Mobile App Development",
    )
    _log_activity(
        store,
        activity_type="task_completed",
        description="Task 'Design Review' completed",
        entity_type="task",
        entity_id=list(store[TASKS].keys())[3],
        entity_name="Design Review",
    )