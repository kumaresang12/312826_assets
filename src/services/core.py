import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate,
    ClientUpdate,
    ProjectCreate,
    ProjectUpdate,
)
from src.database import get_store


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    is_completed: Optional[bool] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    group_by: Optional[str] = None,
) -> dict:
    items = list(store["tasks"].values())
    
    # Filter out tasks where project no longer exists
    existing_project_ids = set(store["projects"].keys())
    items = [t for t in items if t.get("project_id") in existing_project_ids]
    
    # Search across client_name, project_name, step_name, task_type
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]
    
    # Filters
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    if is_completed is not None:
        items = [i for i in items if i.get("is_completed") == is_completed]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def toggle_task_completion(store: dict[str, Any], task_id: str, is_completed: bool) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["is_completed"] = is_completed
    task["updated_at"] = datetime.utcnow()
    
    if is_completed:
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    
    return task


def get_task_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    
    # Get distinct clients from tasks
    client_ids = set()
    clients = []
    for task in tasks:
        cid = task.get("client_id")
        if cid and cid not in client_ids:
            client_ids.add(cid)
            clients.append({"id": cid, "name": task.get("client_name", "")})
    
    # Get distinct projects from tasks
    project_ids = set()
    projects = []
    for task in tasks:
        pid = task.get("project_id")
        if pid and pid not in project_ids:
            project_ids.add(pid)
            projects.append({
                "id": pid,
                "name": task.get("project_name", ""),
                "client_id": task.get("client_id", ""),
            })
    
    task_types = ["Review", "Approval", "Input Required"]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types,
    }


# Client Functions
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
    
    # Add computed counts
    for client in items:
        client["project_count"] = sum(
            1 for p in store["projects"].values() if p.get("client_id") == client["id"]
        )
        client["task_count"] = sum(
            1 for t in store["tasks"].values() if t.get("client_id") == client["id"]
        )
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", "").lower())
    
    # Paginate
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
    if not client:
        return None
    
    # Add computed counts
    client["project_count"] = sum(
        1 for p in store["projects"].values() if p.get("client_id") == client_id
    )
    client["task_count"] = sum(
        1 for t in store["tasks"].values() if t.get("client_id") == client_id
    )
    
    return client


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    # Check unique name
    for c in store["clients"].values():
        if c.get("name", "").lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "project_count": 0,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[Any]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name if being changed
    if "name" in update_data:
        for c in store["clients"].values():
            if c["id"] != client_id and c.get("name", "").lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    
    # Add computed counts
    client["project_count"] = sum(
        1 for p in store["projects"].values() if p.get("client_id") == client_id
    )
    client["task_count"] = sum(
        1 for t in store["tasks"].values() if t.get("client_id") == client_id
    )
    
    return client


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    # Cascade delete projects and tasks
    projects_to_delete = [
        pid for pid, p in store["projects"].items() if p.get("client_id") == client_id
    ]
    for pid in projects_to_delete:
        delete_project(store, pid)
    
    # Delete remaining tasks for this client
    tasks_to_delete = [
        tid for tid, t in store["tasks"].items() if t.get("client_id") == client_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    
    del store["clients"][client_id]
    return True


# Project Functions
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
    
    # Add client_name and task_count
    for project in items:
        client = store["clients"].get(project.get("client_id"))
        project["client_name"] = client.get("name", "") if client else ""
        project["task_count"] = sum(
            1 for t in store["tasks"].values() if t.get("project_id") == project["id"]
        )
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("client_name", "")).lower()
        ]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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
    
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name", "") if client else ""
    project["task_count"] = sum(
        1 for t in store["tasks"].values() if t.get("project_id") == project_id
    )
    
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Any:
    # Check client exists
    if data.client_id not in store["clients"]:
        return "client_not_found"
    
    # Check unique name within client
    for p in store["projects"].values():
        if p.get("client_id") == data.client_id and p.get("name", "").lower() == data.name.lower():
            return "duplicate"
    
    client = store["clients"].get(data.client_id)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_favorite": False,
        "client_name": client.get("name", "") if client else "",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[Any]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name within client if being changed
    if "name" in update_data:
        for p in store["projects"].values():
            if (
                p["id"] != project_id
                and p.get("client_id") == project.get("client_id")
                and p.get("name", "").lower() == update_data["name"].lower()
            ):
                return "duplicate"
    
    for field, value in update_data.items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    # Update denormalized fields
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name", "") if client else ""
    project["task_count"] = sum(
        1 for t in store["tasks"].values() if t.get("project_id") == project_id
    )
    
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete tasks
    tasks_to_delete = [
        tid for tid, t in store["tasks"].items() if t.get("project_id") == project_id
    ]
    for tid in tasks_to_delete:
        del store["tasks"][tid]
    
    # Remove from favorites
    favs_to_delete = [
        fid for fid, f in store["favorites"].items()
        if f.get("item_type") == "project" and f.get("item_id") == project_id
    ]
    for fid in favs_to_delete:
        del store["favorites"][fid]
    
    del store["projects"][project_id]
    return True


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    is_favorite: Optional[bool] = None,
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
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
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
    return store["marketplace_items"].get(item_id)


def toggle_marketplace_favorite(store: dict[str, Any], item_id: str, is_favorite: bool) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    item["is_favorite"] = is_favorite
    item["updated_at"] = datetime.utcnow()
    
    # Sync with favorites table
    if is_favorite:
        # Check if already exists
        existing = next(
            (f for f in store["favorites"].values()
             if f.get("item_id") == item_id and f.get("item_type") == "marketplace"),
            None
        )
        if not existing:
            fav_id = str(uuid.uuid4())
            store["favorites"][fav_id] = {
                "id": fav_id,
                "item_id": item_id,
                "item_type": "marketplace",
                "item_name": item.get("name", ""),
                "item_description": (item.get("description") or "")[:500] if item.get("description") else None,
                "created_at": datetime.utcnow(),
            }
    else:
        # Remove from favorites
        to_delete = [
            fid for fid, f in store["favorites"].items()
            if f.get("item_id") == item_id and f.get("item_type") == "marketplace"
        ]
        for fid in to_delete:
            del store["favorites"][fid]
    
    return item


# Favorite Functions
def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["favorites"].values())
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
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


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite:
        return False
    
    # Update source item's is_favorite
    item_id = favorite.get("item_id")
    item_type = favorite.get("item_type")
    
    if item_type == "marketplace":
        item = store["marketplace_items"].get(item_id)
        if item:
            item["is_favorite"] = False
            item["updated_at"] = datetime.utcnow()
    elif item_type == "project":
        item = store["projects"].get(item_id)
        if item:
            item["is_favorite"] = False
            item["updated_at"] = datetime.utcnow()
    
    del store["favorites"][favorite_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("is_completed"))
    pending_tasks = total_tasks - completed_tasks
    
    # Tasks by type
    type_counts = {}
    for task in tasks:
        tt = task.get("task_type")
        type_counts[tt] = type_counts.get(tt, 0) + 1
    
    tasks_by_type = [
        {"task_type": tt, "count": type_counts.get(tt, 0)}
        for tt in ["Review", "Approval", "Input Required"]
    ]
    
    # Tasks by client
    client_counts = {}
    client_names = {}
    for task in tasks:
        cid = task.get("client_id")
        client_counts[cid] = client_counts.get(cid, 0) + 1
        if cid not in client_names:
            client_names[cid] = task.get("client_name", "")
    
    tasks_by_client = [
        {"client_id": cid, "client_name": client_names.get(cid, ""), "count": cnt}
        for cid, cnt in client_counts.items()
    ]
    
    # Recent completions (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_completions = sum(
        1 for t in tasks
        if t.get("is_completed") and t.get("completed_at") and t["completed_at"] >= seven_days_ago
    )
    
    # Active projects
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
        "recent_completions": recent_completions,
        "active_projects": active_projects,
    }


# Notification Functions
def get_notifications(
    store: dict[str, Any],
    is_read: Optional[bool] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["notifications"].values())
    
    # Get unread count before filtering
    unread_count = sum(1 for n in items if not n.get("is_read"))
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    # Paginate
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
        "unread_count": unread_count,
    }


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
    
    return {"updated_count": count}


# Internal helper for creating tasks
def _create_task(
    store: dict[str, Any],
    client_id: str,
    client_name: str,
    project_id: str,
    project_name: str,
    step_id: str,
    step_name: str,
    task_type: str,
    assigned_at: datetime,
    is_completed: bool = False,
    completed_at: Optional[datetime] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "client_id": client_id,
        "client_name": client_name,
        "project_id": project_id,
        "project_name": project_name,
        "step_id": step_id,
        "step_name": step_name,
        "task_type": task_type,
        "is_completed": is_completed,
        "assigned_at": assigned_at,
        "completed_at": completed_at,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return record


# Internal helper for creating marketplace items
def _create_marketplace_item(
    store: dict[str, Any],
    name: str,
    category: str,
    description: Optional[str] = None,
    icon_url: Optional[str] = None,
    is_favorite: bool = False,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "icon_url": icon_url,
        "is_favorite": is_favorite,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


# Internal helper for creating notifications
def _create_notification(
    store: dict[str, Any],
    title: str,
    message: str,
    notification_type: str,
    related_entity_id: Optional[str] = None,
    related_entity_type: Optional[str] = None,
    is_read: bool = False,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "is_read": is_read,
        "related_entity_id": related_entity_id,
        "related_entity_type": related_entity_type,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store["clients"]:
        return
    
    # Create clients
    from src.schemas import ClientCreate, ProjectCreate
    
    client1 = create_client(store, ClientCreate(name="Acme Corporation", description="Global manufacturing company"))
    client2 = create_client(store, ClientCreate(name="TechStart Inc", description="Technology startup focused on AI solutions"))
    client3 = create_client(store, ClientCreate(name="Global Finance Ltd", description="International financial services"))
    client4 = create_client(store, ClientCreate(name="Healthcare Plus", description="Healthcare management solutions"))
    
    # Create projects
    now = datetime.utcnow()
    
    project1 = create_project(store, ProjectCreate(
        client_id=client1["id"],
        name="ERP Implementation",
        description="Enterprise resource planning system rollout",
        status="Active"
    ))
    project2 = create_project(store, ProjectCreate(
        client_id=client1["id"],
        name="Data Migration",
        description="Legacy data migration to new platform",
        status="Active"
    ))
    project3 = create_project(store, ProjectCreate(
        client_id=client2["id"],
        name="AI Model Development",
        description="Machine learning model for customer insights",
        status="Active"
    ))
    project4 = create_project(store, ProjectCreate(
        client_id=client3["id"],
        name="Compliance Audit",
        description="Annual regulatory compliance assessment",
        status="On Hold"
    ))
    project5 = create_project(store, ProjectCreate(
        client_id=client4["id"],
        name="Patient Portal Launch",
        description="New patient engagement platform",
        status="Active"
    ))
    
    # Create tasks
    _create_task(
        store,
        client_id=client1["id"],
        client_name=client1["name"],
        project_id=project1["id"],
        project_name=project1["name"],
        step_id=str(uuid.uuid4()),
        step_name="Requirements Review",
        task_type="Review",
        assigned_at=now - timedelta(days=2),
    )
    _create_task(
        store,
        client_id=client1["id"],
        client_name=client1["name"],
        project_id=project1["id"],
        project_name=project1["name"],
        step_id=str(uuid.uuid4()),
        step_name="Budget Approval",
        task_type="Approval",
        assigned_at=now - timedelta(days=1),
    )
    _create_task(
        store,
        client_id=client1["id"],
        client_name=client1["name"],
        project_id=project2["id"],
        project_name=project2["name"],
        step_id=str(uuid.uuid4()),
        step_name="Data Mapping",
        task_type="Input Required",
        assigned_at=now - timedelta(hours=12),
    )
    _create_task(
        store,
        client_id=client2["id"],
        client_name=client2["name"],
        project_id=project3["id"],
        project_name=project3["name"],
        step_id=str(uuid.uuid4()),
        step_name="Model Validation",
        task_type="Review",
        assigned_at=now - timedelta(days=3),
        is_completed=True,
        completed_at=now - timedelta(days=1),
    )
    _create_task(
        store,
        client_id=client3["id"],
        client_name=client3["name"],
        project_id=project4["id"],
        project_name=project4["name"],
        step_id=str(uuid.uuid4()),
        step_name="Document Collection",
        task_type="Input Required",
        assigned_at=now - timedelta(days=5),
    )
    _create_task(
        store,
        client_id=client4["id"],
        client_name=client4["name"],
        project_id=project5["id"],
        project_name=project5["name"],
        step_id=str(uuid.uuid4()),
        step_name="UI Review",
        task_type="Approval",
        assigned_at=now - timedelta(hours=6),
    )
    
    # Create marketplace items
    _create_marketplace_item(
        store,
        name="AI Document Analyzer",
        category="AI Tools",
        description="Automatically extract and classify information from documents",
        icon_url="/icons/ai-doc.svg",
    )
    _create_marketplace_item(
        store,
        name="Project Status Template",
        category="Templates",
        description="Standardized project status reporting template",
        icon_url="/icons/template.svg",
    )
    _create_marketplace_item(
        store,
        name="Slack Integration",
        category="Integrations",
        description="Connect your worklist with Slack for real-time notifications",
        icon_url="/icons/slack.svg",
        is_favorite=True,
    )
    _create_marketplace_item(
        store,
        name="Task Analytics Dashboard",
        category="Analytics",
        description="Visualize task completion rates and team performance",
        icon_url="/icons/analytics.svg",
    )
    _create_marketplace_item(
        store,
        name="Auto-Assignment Rules",
        category="Automation",
        description="Automatically assign tasks based on workload and expertise",
        icon_url="/icons/automation.svg",
    )
    
    # Add the favorited item to favorites table
    for item in store["marketplace_items"].values():
        if item.get("is_favorite"):
            fav_id = str(uuid.uuid4())
            store["favorites"][fav_id] = {
                "id": fav_id,
                "item_id": item["id"],
                "item_type": "marketplace",
                "item_name": item["name"],
                "item_description": item.get("description", "")[:500] if item.get("description") else None,
                "created_at": datetime.utcnow(),
            }
    
    # Create notifications
    _create_notification(
        store,
        title="New Task Assigned",
        message="You have been assigned to review Requirements for ERP Implementation",
        notification_type="task_assigned",
        related_entity_type="task",
    )
    _create_notification(
        store,
        title="Task Completed",
        message="Model Validation task has been marked as complete",
        notification_type="task_completed",
        related_entity_type="task",
        is_read=True,
    )
    _create_notification(
        store,
        title="Project Update",
        message="Compliance Audit project status changed to On Hold",
        notification_type="project_update",
        related_entity_type="project",
    )
    _create_notification(
        store,
        title="System Maintenance",
        message="Scheduled maintenance window: Sunday 2:00 AM - 4:00 AM EST",
        notification_type="system",
    )