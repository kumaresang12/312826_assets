import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ProjectCreate,
    ChatCreate,
    ChatUpdate,
    FavoriteCreate,
)


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _uuid() -> str:
    return str(uuid.uuid4())


# Client functions
def get_clients(store: dict[str, Any], search: Optional[str] = None) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    items.sort(key=lambda c: c.get("name", ""))
    return {"items": items}


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def create_client(store: dict[str, Any], name: str) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


# Project functions
def get_projects(
    store: dict[str, Any],
    client_id: Optional[str] = None,
    search: Optional[str] = None,
) -> dict:
    items = list(store["projects"].values())
    if client_id:
        items = [p for p in items if p.get("client_id") == client_id]
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    
    # Add client_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client.get("name") if client else "Unknown"
    
    items.sort(key=lambda p: p.get("name", ""))
    return {"items": items}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client.get("name") if client else "Unknown"
    return project


def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None
    
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
        "client_name": client.get("name"),
    }
    store["projects"][record_id] = record
    return record


# Step functions
def create_step(
    store: dict[str, Any],
    name: str,
    project_id: str,
    journey_id: Optional[str] = None,
) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "journey_id": journey_id,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store["steps"].get(step_id)


# Journey functions
def create_journey(store: dict[str, Any], name: str, project_id: str) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "name": name,
        "project_id": project_id,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["journeys"][record_id] = record
    return record


def get_journey(store: dict[str, Any], journey_id: str) -> Optional[dict]:
    return store["journeys"].get(journey_id)


# WorklistTask functions
def _is_task_valid(store: dict[str, Any], task: dict, user_id: str) -> bool:
    """Check if task should be included (not deleted, assigned to user)."""
    if task.get("user_id") != user_id:
        return False
    
    project = store["projects"].get(task.get("project_id"))
    if not project:
        return False
    
    step = store["steps"].get(task.get("step_id"))
    if not step or step.get("is_deleted", False):
        return False
    
    journey_id = step.get("journey_id")
    if journey_id:
        journey = store["journeys"].get(journey_id)
        if not journey or journey.get("is_deleted", False):
            return False
    
    return True


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add denormalized fields to task."""
    client = store["clients"].get(task.get("client_id"))
    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id"))
    
    task["client_name"] = client.get("name") if client else "Unknown"
    task["project_name"] = project.get("name") if project else "Unknown"
    task["step_name"] = step.get("name") if step else "Unknown"
    return task


def get_worklist_tasks(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [
        _enrich_task(store, task.copy())
        for task in store["worklist_tasks"].values()
        if _is_task_valid(store, task, user_id)
    ]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if (search_lower in t.get("client_name", "").lower() or
                search_lower in t.get("project_name", "").lower() or
                search_lower in t.get("step_name", "").lower() or
                search_lower in t.get("task_type", "").lower())
        ]
    
    # Filters
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    if status:
        items = [t for t in items if t.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)
    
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


def get_worklist_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[list[str]] = None,
    project_ids: Optional[list[str]] = None,
    task_types: Optional[list[str]] = None,
    clients_per_page: int = 10,
) -> dict:
    items = [
        _enrich_task(store, task.copy())
        for task in store["worklist_tasks"].values()
        if _is_task_valid(store, task, user_id)
    ]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if (search_lower in t.get("client_name", "").lower() or
                search_lower in t.get("project_name", "").lower() or
                search_lower in t.get("step_name", "").lower() or
                search_lower in t.get("task_type", "").lower())
        ]
    
    # Filters
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    
    # Group by client -> project
    client_groups: dict[str, dict] = {}
    for task in items:
        client_id = task.get("client_id")
        project_id = task.get("project_id")
        
        if client_id not in client_groups:
            client_groups[client_id] = {
                "client_id": client_id,
                "client_name": task.get("client_name"),
                "projects": {},
            }
        
        if project_id not in client_groups[client_id]["projects"]:
            client_groups[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task.get("project_name"),
                "tasks": [],
                "steps": set(),
            }
        
        client_groups[client_id]["projects"][project_id]["tasks"].append(task)
        client_groups[client_id]["projects"][project_id]["steps"].add(task.get("step_id"))
    
    # Build response
    clients = []
    for client_data in list(client_groups.values())[:clients_per_page]:
        projects = []
        for proj_data in client_data["projects"].values():
            projects.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"],
            })
        clients.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })
    
    return {
        "clients": clients,
        "total_tasks": len(items),
        "total_clients": len(client_groups),
    }


def get_worklist_task(
    store: dict[str, Any],
    task_id: str,
    user_id: str,
) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or not _is_task_valid(store, task, user_id):
        return None
    return _enrich_task(store, task.copy())


def update_worklist_task_status(
    store: dict[str, Any],
    task_id: str,
    user_id: str,
    status: str,
) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or not _is_task_valid(store, task, user_id):
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    if status == "completed":
        task["completed_at"] = _now()
    else:
        task["completed_at"] = None
    
    return _enrich_task(store, task.copy())


def create_worklist_task(
    store: dict[str, Any],
    user_id: str,
    client_id: str,
    project_id: str,
    step_id: str,
    task_type: str,
) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "client_id": client_id,
        "project_id": project_id,
        "step_id": step_id,
        "task_type": task_type,
        "status": "pending",
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["worklist_tasks"][record_id] = record
    return record


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def create_user(
    store: dict[str, Any],
    user_id: str,
    name: str,
    email: str,
    role: str = "User",
    avatar_url: Optional[str] = None,
) -> dict:
    now = _now()
    record = {
        "id": user_id,
        "name": name,
        "email": email,
        "role": role,
        "avatar_url": avatar_url,
        "created_at": now,
    }
    store["users"][user_id] = record
    return record


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = [
        _enrich_task(store, task.copy())
        for task in store["worklist_tasks"].values()
        if _is_task_valid(store, task, user_id)
    ]
    
    pending = sum(1 for t in tasks if t.get("status") == "pending")
    completed = sum(1 for t in tasks if t.get("status") == "completed")
    
    review = sum(1 for t in tasks if t.get("task_type") == "Review" and t.get("status") == "pending")
    approval = sum(1 for t in tasks if t.get("task_type") == "Approval" and t.get("status") == "pending")
    input_required = sum(1 for t in tasks if t.get("task_type") == "Input Required" and t.get("status") == "pending")
    
    # Recent projects
    projects = list(store["projects"].values())
    for p in projects:
        client = store["clients"].get(p.get("client_id"))
        p["client_name"] = client.get("name") if client else "Unknown"
    projects.sort(key=lambda p: p.get("created_at") or "", reverse=True)
    recent_projects = projects[:5]
    
    # Recent tasks
    tasks.sort(key=lambda t: t.get("assigned_at") or "", reverse=True)
    recent_tasks = tasks[:5]
    
    return {
        "total_pending_tasks": pending,
        "total_completed_tasks": completed,
        "tasks_by_type": {
            "review": review,
            "approval": approval,
            "input_required": input_required,
        },
        "recent_projects": recent_projects,
        "recent_tasks": recent_tasks,
    }


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if (search_lower in i.get("name", "").lower() or
                search_lower in i.get("description", "").lower())
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    items.sort(key=lambda i: (not i.get("is_featured", False), i.get("name", "")))
    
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


def create_marketplace_item(
    store: dict[str, Any],
    name: str,
    description: str,
    category: str,
    icon_url: Optional[str] = None,
    is_featured: bool = False,
) -> dict:
    record_id = _uuid()
    now = _now()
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
    store["marketplace_items"][record_id] = record
    return record


# Favorite functions
def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = None,
) -> dict:
    items = [
        f for f in store["favorites"].values()
        if f.get("user_id") == user_id
    ]
    
    if item_type:
        items = [f for f in items if f.get("item_type") == item_type]
    
    # Enrich with item names
    for fav in items:
        fav["item_name"] = _get_item_name(store, fav.get("item_type"), fav.get("item_id"))
    
    items.sort(key=lambda f: f.get("created_at") or "", reverse=True)
    return {"items": items}


def _get_item_name(store: dict[str, Any], item_type: str, item_id: str) -> str:
    if item_type == "project":
        item = store["projects"].get(item_id)
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
    elif item_type == "chat":
        item = store["chats"].get(item_id)
        return item.get("title", "Untitled Chat") if item else "Unknown"
    else:
        return "Unknown"
    return item.get("name", "Unknown") if item else "Unknown"


def add_favorite(
    store: dict[str, Any],
    user_id: str,
    data: FavoriteCreate,
) -> Optional[dict]:
    # Check if item exists
    if data.item_type == "project":
        if data.item_id not in store["projects"]:
            return None
    elif data.item_type == "marketplace_item":
        if data.item_id not in store["marketplace_items"]:
            return None
    elif data.item_type == "chat":
        chat = store["chats"].get(data.item_id)
        if not chat or chat.get("user_id") != user_id:
            return None
    
    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav.get("user_id") == user_id and
            fav.get("item_type") == data.item_type and
            fav.get("item_id") == data.item_id):
            return "duplicate"
    
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    
    record["item_name"] = _get_item_name(store, data.item_type, data.item_id)
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        c for c in store["chats"].values()
        if c.get("user_id") == user_id and c.get("archived", False) == archived
    ]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("title", "").lower()]
    
    # Enrich with message count and project name
    for chat in items:
        chat["message_count"] = sum(
            1 for m in store["chat_messages"].values()
            if m.get("chat_id") == chat.get("id")
        )
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            chat["project_name"] = project.get("name") if project else None
        else:
            chat["project_name"] = None
    
    items.sort(key=lambda c: c.get("updated_at") or "", reverse=True)
    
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


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat = chat.copy()
    
    # Get messages
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or "")
    chat["messages"] = messages
    
    # Get project name
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project.get("name") if project else None
    else:
        chat["project_name"] = None
    
    return chat


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> dict:
    record_id = _uuid()
    now = _now()
    
    title = data.title or "New Chat"
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project.get("name") if project else None
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": title,
        "project_id": data.project_id,
        "archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    result = record.copy()
    result["message_count"] = 0
    result["project_name"] = project_name
    return result


def update_chat(
    store: dict[str, Any],
    chat_id: str,
    user_id: str,
    data: ChatUpdate,
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    if data.title is not None:
        chat["title"] = data.title
    if data.archived is not None:
        chat["archived"] = data.archived
    chat["updated_at"] = _now()
    
    result = chat.copy()
    result["message_count"] = sum(
        1 for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    )
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        result["project_name"] = project.get("name") if project else None
    else:
        result["project_name"] = None
    
    return result


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    # Delete messages
    messages_to_delete = [
        m_id for m_id, m in store["chat_messages"].items()
        if m.get("chat_id") == chat_id
    ]
    for m_id in messages_to_delete:
        del store["chat_messages"][m_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(
    store: dict[str, Any],
    chat_id: str,
    user_id: str,
    content: str,
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    # Create user message
    message_id = _uuid()
    now = _now()
    message = {
        "id": message_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][message_id] = message
    
    # Update chat timestamp
    chat["updated_at"] = now
    
    # Generate assistant response
    assistant_message_id = _uuid()
    assistant_message = {
        "id": assistant_message_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I received your message: '{content}'. How can I help you further?",
        "created_at": _now(),
    }
    store["chat_messages"][assistant_message_id] = assistant_message
    
    return message


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create default user
    default_user_id = "550e8400-e29b-41d4-a716-446655440000"
    create_user(
        store,
        user_id=default_user_id,
        name="John Smith",
        email="john.smith@example.com",
        role="Project Manager",
        avatar_url="https://api.dicebear.com/7.x/avataaars/svg?seed=john",
    )
    
    # Create clients
    client1 = create_client(store, "Acme Corporation")
    client2 = create_client(store, "TechStart Industries")
    client3 = create_client(store, "Global Finance Ltd")
    
    # Create projects
    from src.schemas import ProjectCreate
    
    project1 = create_project(store, ProjectCreate(
        name="Digital Transformation Initiative",
        client_id=client1["id"],
        description="Complete digital overhaul of legacy systems",
    ))
    project2 = create_project(store, ProjectCreate(
        name="Mobile App Development",
        client_id=client1["id"],
        description="Customer-facing mobile application",
    ))
    project3 = create_project(store, ProjectCreate(
        name="AI Integration Platform",
        client_id=client2["id"],
        description="Integration of AI capabilities into existing systems",
    ))
    project4 = create_project(store, ProjectCreate(
        name="Financial Dashboard",
        client_id=client3["id"],
        description="Real-time financial analytics dashboard",
    ))
    
    # Create journeys
    journey1 = create_journey(store, "Customer Onboarding", project1["id"])
    journey2 = create_journey(store, "User Authentication", project3["id"])
    
    # Create steps
    step1 = create_step(store, "Requirements Gathering", project1["id"], journey1["id"])
    step2 = create_step(store, "Design Review", project1["id"], journey1["id"])
    step3 = create_step(store, "UI/UX Design", project2["id"])
    step4 = create_step(store, "API Development", project3["id"], journey2["id"])
    step5 = create_step(store, "Data Integration", project4["id"])
    step6 = create_step(store, "Security Audit", project3["id"])
    
    # Create worklist tasks
    now = _now()
    
    create_worklist_task(
        store, default_user_id, client1["id"], project1["id"], step1["id"], "Review"
    )
    create_worklist_task(
        store, default_user_id, client1["id"], project1["id"], step2["id"], "Approval"
    )
    create_worklist_task(
        store, default_user_id, client1["id"], project2["id"], step3["id"], "Input Required"
    )
    create_worklist_task(
        store, default_user_id, client2["id"], project3["id"], step4["id"], "Review"
    )
    create_worklist_task(
        store, default_user_id, client2["id"], project3["id"], step6["id"], "Approval"
    )
    create_worklist_task(
        store, default_user_id, client3["id"], project4["id"], step5["id"], "Input Required"
    )
    
    # Mark one task as completed
    tasks = list(store["worklist_tasks"].values())
    if tasks:
        tasks[0]["status"] = "completed"
        tasks[0]["completed_at"] = now
    
    # Create marketplace items
    create_marketplace_item(
        store,
        name="Document Analyzer AI",
        description="AI-powered document analysis and extraction tool for legal and financial documents",
        category="ai_starter",
        icon_url="https://api.dicebear.com/7.x/icons/svg?seed=doc",
        is_featured=True,
    )
    create_marketplace_item(
        store,
        name="Project Template Pro",
        description="Comprehensive project management template with built-in workflows",
        category="template",
        icon_url="https://api.dicebear.com/7.x/icons/svg?seed=project",
        is_featured=True,
    )
    create_marketplace_item(
        store,
        name="Data Migration Accelerator",
        description="Streamlined data migration toolkit with automated validation",
        category="accelerator",
        icon_url="https://api.dicebear.com/7.x/icons/svg?seed=data",
        is_featured=False,
    )
    create_marketplace_item(
        store,
        name="Code Review Assistant",
        description="AI-assisted code review tool with security scanning",
        category="tool",
        icon_url="https://api.dicebear.com/7.x/icons/svg?seed=code",
        is_featured=False,
    )
    create_marketplace_item(
        store,
        name="Customer Insights AI",
        description="Machine learning model for customer behavior prediction",
        category="ai_starter",
        icon_url="https://api.dicebear.com/7.x/icons/svg?seed=customer",
        is_featured=True,
    )
    
    # Create chats
    chat1 = create_chat(store, default_user_id, ChatCreate(
        title="Project Requirements Discussion",
        project_id=project1["id"],
    ))
    chat2 = create_chat(store, default_user_id, ChatCreate(
        title="API Design Consultation",
        project_id=project3["id"],
    ))
    chat3 = create_chat(store, default_user_id, ChatCreate(
        title="General Questions",
    ))
    
    # Add messages to chats
    chat1_id = chat1["id"]
    chat2_id = chat2["id"]
    
    now = _now()
    store["chat_messages"][_uuid()] = {
        "id": _uuid(),
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key requirements for the digital transformation project?",
        "created_at": now - timedelta(hours=2),
    }
    store["chat_messages"][_uuid()] = {
        "id": _uuid(),
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The key requirements include: 1) Legacy system migration, 2) Cloud infrastructure setup, 3) API modernization, and 4) User training programs.",
        "created_at": now - timedelta(hours=1, minutes=55),
    }
    store["chat_messages"][_uuid()] = {
        "id": _uuid(),
        "chat_id": chat2_id,
        "role": "user",
        "content": "Can you recommend a REST API design pattern?",
        "created_at": now - timedelta(hours=1),
    }
    store["chat_messages"][_uuid()] = {
        "id": _uuid(),
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "I recommend using RESTful design with resource-based URLs, proper HTTP methods, and JSON responses. Consider implementing HATEOAS for discoverability.",
        "created_at": now - timedelta(minutes=55),
    }
    
    # Add favorites
    if project1:
        add_favorite(store, default_user_id, FavoriteCreate(
            item_type="project",
            item_id=project1["id"],
        ))
    
    marketplace_items = list(store["marketplace_items"].values())
    if marketplace_items:
        add_favorite(store, default_user_id, FavoriteCreate(
            item_type="marketplace_item",
            item_id=marketplace_items[0]["id"],
        ))