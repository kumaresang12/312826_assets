import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List

from src.schemas import (
    TaskStatusUpdate,
    ProjectCreate,
    ProjectUpdate,
    FavoriteCreate,
)
from src.database import get_store


# Collection names
TASKS = "tasks"
CLIENTS = "clients"
PROJECTS = "projects"
MARKETPLACE_ITEMS = "marketplace_items"
FAVORITES = "favorites"


# Task Functions
def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_name: Optional[List[str]] = None,
    project_name: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store[TASKS].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("client_name", "")).lower()
            or search_lower in str(i.get("project_name", "")).lower()
            or search_lower in str(i.get("step_name", "")).lower()
            or search_lower in str(i.get("task_type", "")).lower()
        ]

    # Multi-value filters
    if client_name:
        items = [i for i in items if i.get("client_name") in client_name]
    if project_name:
        items = [i for i in items if i.get("project_name") in project_name]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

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
    client_name: Optional[List[str]] = None,
    task_type: Optional[List[str]] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store[TASKS].values())

    # Search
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
    if client_name:
        items = [i for i in items if i.get("client_name") in client_name]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if status:
        items = [i for i in items if i.get("status") == status]

    # Group by client -> project
    client_groups: dict[str, dict] = {}
    for task in items:
        c_name = task.get("client_name", "Unknown")
        p_name = task.get("project_name", "Unknown")

        if c_name not in client_groups:
            client_groups[c_name] = {"projects": {}, "task_count": 0}

        client_groups[c_name]["task_count"] += 1

        if p_name not in client_groups[c_name]["projects"]:
            client_groups[c_name]["projects"][p_name] = {"tasks": [], "steps": set()}

        client_groups[c_name]["projects"][p_name]["tasks"].append(task)
        client_groups[c_name]["projects"][p_name]["steps"].add(task.get("step_name"))

    # Build response structure
    all_clients = []
    for c_name, c_data in client_groups.items():
        projects = []
        for p_name, p_data in c_data["projects"].items():
            projects.append({
                "project_name": p_name,
                "step_count": len(p_data["steps"]),
                "task_count": len(p_data["tasks"]),
                "tasks": p_data["tasks"],
            })
        all_clients.append({
            "client_name": c_name,
            "project_count": len(c_data["projects"]),
            "task_count": c_data["task_count"],
            "projects": projects,
        })

    # Sort clients by name
    all_clients.sort(key=lambda c: c["client_name"])

    # Paginate by client
    total_clients = len(all_clients)
    total_tasks = len(items)
    start = (page - 1) * page_size
    paginated_clients = all_clients[start: start + page_size]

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
    return store[TASKS].get(task_id)


def update_task_status(
    store: dict[str, Any],
    task_id: str,
    data: TaskStatusUpdate,
) -> Optional[dict]:
    task = store[TASKS].get(task_id)
    if not task:
        return None
    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()
    return task


# Client Functions
def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
) -> dict:
    items = list(store[CLIENTS].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    items.sort(key=lambda i: i.get("name", ""))

    return {"items": items}


def _get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store[CLIENTS].get(client_id)


# Project Functions
def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store[PROJECTS].values())

    # Enrich with client_name
    for item in items:
        client = store[CLIENTS].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else None

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Filters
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
    paginated = items[start: start + page_size]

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
    project = store[PROJECTS].get(project_id)
    if not project:
        return None
    client = store[CLIENTS].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else None
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    # Validate client exists
    client = store[CLIENTS].get(data.client_id)
    if not client:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS][record_id] = record

    # Add client_name for response
    record["client_name"] = client["name"]
    return record


def update_project(
    store: dict[str, Any],
    project_id: str,
    data: ProjectUpdate,
) -> Optional[dict]:
    project = store[PROJECTS].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            project[field] = value
    project["updated_at"] = datetime.utcnow()

    # Add client_name for response
    client = store[CLIENTS].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else None
    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store[PROJECTS]:
        return False
    del store[PROJECTS][project_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[TASKS].values())
    total = len(tasks)
    pending = sum(1 for t in tasks if t.get("status") == "pending")
    completed = sum(1 for t in tasks if t.get("status") == "completed")

    # Tasks by type
    by_type: dict[str, int] = {}
    for task in tasks:
        tt = task.get("task_type")
        by_type[tt] = by_type.get(tt, 0) + 1

    tasks_by_type = [
        {"task_type": tt, "count": count}
        for tt, count in by_type.items()
    ]

    # Tasks by client
    by_client: dict[str, int] = {}
    for task in tasks:
        cn = task.get("client_name")
        by_client[cn] = by_client.get(cn, 0) + 1

    tasks_by_client = [
        {"client_name": cn, "count": count}
        for cn, count in by_client.items()
    ]

    # Recent 5 tasks
    sorted_tasks = sorted(tasks, key=lambda t: t.get("assigned_at", ""), reverse=True)
    recent_tasks = sorted_tasks[:5]

    return {
        "total_tasks": total,
        "pending_tasks": pending,
        "completed_tasks": completed,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
        "recent_tasks": recent_tasks,
    }


# Marketplace Functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    is_featured: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[MARKETPLACE_ITEMS].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Filters
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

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
    return store[MARKETPLACE_ITEMS].get(item_id)


# Favorite Functions
def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[FAVORITES].values())

    # Enrich with item_name
    for fav in items:
        if fav.get("item_type") == "project":
            project = store[PROJECTS].get(fav.get("item_id"))
            fav["item_name"] = project["name"] if project else None
        elif fav.get("item_type") == "marketplace_item":
            mp_item = store[MARKETPLACE_ITEMS].get(fav.get("item_id"))
            fav["item_name"] = mp_item["name"] if mp_item else None

    # Filter
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[Any]:
    # Validate item exists
    if data.item_type == "project":
        if data.item_id not in store[PROJECTS]:
            return None
    elif data.item_type == "marketplace_item":
        if data.item_id not in store[MARKETPLACE_ITEMS]:
            return None

    # Check for duplicate
    for fav in store[FAVORITES].values():
        if fav.get("item_type") == data.item_type and fav.get("item_id") == data.item_id:
            return "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[FAVORITES][record_id] = record

    # Add item_name for response
    if data.item_type == "project":
        project = store[PROJECTS].get(data.item_id)
        record["item_name"] = project["name"] if project else None
    elif data.item_type == "marketplace_item":
        mp_item = store[MARKETPLACE_ITEMS].get(data.item_id)
        record["item_name"] = mp_item["name"] if mp_item else None

    return record


def delete_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store[FAVORITES]:
        return False
    del store[FAVORITES][favorite_id]
    return True


# Filter Options Function
def get_filter_options(store: dict[str, Any]) -> dict:
    tasks = list(store[TASKS].values())

    clients = sorted(set(t.get("client_name") for t in tasks if t.get("client_name")))
    projects = sorted(set(t.get("project_name") for t in tasks if t.get("project_name")))
    task_types = ["Review", "Approval", "Input Required"]

    return {
        "clients": clients,
        "projects": projects,
        "task_types": task_types,
    }


# Helper functions for creating seed data
def _create_client(store: dict[str, Any], name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "created_at": now,
        "updated_at": now,
    }
    store[CLIENTS][record_id] = record
    return record


def _create_project_internal(
    store: dict[str, Any],
    name: str,
    client_id: str,
    description: Optional[str] = None,
    status: str = "active",
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "client_id": client_id,
        "description": description,
        "status": status,
        "created_at": now,
        "updated_at": now,
    }
    store[PROJECTS][record_id] = record
    return record


def _create_task(
    store: dict[str, Any],
    client_name: str,
    project_name: str,
    step_name: str,
    task_type: str,
    status: str = "pending",
    assigned_at: Optional[datetime] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "client_name": client_name,
        "project_name": project_name,
        "step_name": step_name,
        "task_type": task_type,
        "status": status,
        "assigned_at": assigned_at or now,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS][record_id] = record
    return record


def _create_marketplace_item(
    store: dict[str, Any],
    name: str,
    category: str,
    description: Optional[str] = None,
    icon_url: Optional[str] = None,
    is_featured: bool = False,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "icon_url": icon_url,
        "is_featured": is_featured,
        "created_at": now,
        "updated_at": now,
    }
    store[MARKETPLACE_ITEMS][record_id] = record
    return record


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    # Check if already seeded
    if store[CLIENTS]:
        return

    now = datetime.utcnow()

    # Create clients
    client1 = _create_client(store, "Acme Corporation")
    client2 = _create_client(store, "TechStart Inc")
    client3 = _create_client(store, "Global Finance Ltd")
    client4 = _create_client(store, "Healthcare Plus")

    # Create projects
    proj1 = _create_project_internal(
        store,
        "Website Redesign",
        client1["id"],
        "Complete overhaul of corporate website",
        "active",
    )
    proj2 = _create_project_internal(
        store,
        "Mobile App Development",
        client1["id"],
        "iOS and Android application",
        "active",
    )
    proj3 = _create_project_internal(
        store,
        "Data Migration",
        client2["id"],
        "Migrate legacy systems to cloud",
        "active",
    )
    proj4 = _create_project_internal(
        store,
        "Security Audit",
        client3["id"],
        "Annual security assessment",
        "completed",
    )
    proj5 = _create_project_internal(
        store,
        "Patient Portal",
        client4["id"],
        "Online patient management system",
        "active",
    )

    # Create tasks
    _create_task(
        store,
        "Acme Corporation",
        "Website Redesign",
        "Design Review",
        "Review",
        "pending",
        now - timedelta(days=2),
    )
    _create_task(
        store,
        "Acme Corporation",
        "Website Redesign",
        "Content Approval",
        "Approval",
        "pending",
        now - timedelta(days=1),
    )
    _create_task(
        store,
        "Acme Corporation",
        "Mobile App Development",
        "Wireframe Review",
        "Review",
        "completed",
        now - timedelta(days=5),
    )
    _create_task(
        store,
        "TechStart Inc",
        "Data Migration",
        "Schema Validation",
        "Input Required",
        "pending",
        now - timedelta(hours=12),
    )
    _create_task(
        store,
        "TechStart Inc",
        "Data Migration",
        "Test Environment Setup",
        "Approval",
        "pending",
        now - timedelta(days=3),
    )
    _create_task(
        store,
        "Global Finance Ltd",
        "Security Audit",
        "Vulnerability Report",
        "Review",
        "completed",
        now - timedelta(days=7),
    )
    _create_task(
        store,
        "Global Finance Ltd",
        "Security Audit",
        "Remediation Plan",
        "Approval",
        "completed",
        now - timedelta(days=4),
    )
    _create_task(
        store,
        "Healthcare Plus",
        "Patient Portal",
        "HIPAA Compliance Check",
        "Input Required",
        "pending",
        now - timedelta(hours=6),
    )
    _create_task(
        store,
        "Healthcare Plus",
        "Patient Portal",
        "UI/UX Feedback",
        "Review",
        "pending",
        now - timedelta(days=1),
    )

    # Create marketplace items
    _create_marketplace_item(
        store,
        "Document Intelligence",
        "AI Starters",
        "Automated document processing and extraction using AI",
        "/icons/doc-intel.svg",
        True,
    )
    _create_marketplace_item(
        store,
        "Sentiment Analyzer",
        "AI Starters",
        "Real-time sentiment analysis for customer feedback",
        "/icons/sentiment.svg",
        True,
    )
    _create_marketplace_item(
        store,
        "Code Assistant",
        "AI Starters",
        "AI-powered code completion and review",
        "/icons/code.svg",
        False,
    )
    _create_marketplace_item(
        store,
        "Chatbot Builder",
        "Solutions",
        "No-code chatbot creation platform",
        "/icons/chatbot.svg",
        True,
    )
    _create_marketplace_item(
        store,
        "Data Pipeline Manager",
        "Solutions",
        "Visual ETL and data orchestration tool",
        "/icons/pipeline.svg",
        False,
    )
    _create_marketplace_item(
        store,
        "Compliance Monitor",
        "Solutions",
        "Automated regulatory compliance tracking",
        "/icons/compliance.svg",
        False,
    )