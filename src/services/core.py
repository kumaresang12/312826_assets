import uuid
from datetime import datetime, date
from typing import Any, Optional, Tuple

from src.schemas import (
    ClientCreateRequest,
    ClientUpdateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
    ChatUpdateRequest,
    UserProfileUpdateRequest,
)
from src.database import get_store


# ===================== CLIENTS =====================


def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "industry": data.industry,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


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

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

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


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_client(store: dict[str, Any], client_id: str) -> Tuple[bool, Optional[str]]:
    if client_id not in store["clients"]:
        return False, "not_found"

    # Check if client has projects
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            return False, "has_projects"

    del store["clients"][client_id]
    return True, None


# ===================== PROJECTS =====================


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client["name"],
        "status": data.status or "Active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    # Count journeys and tasks
    journey_count = sum(1 for j in store["journeys"].values() if j.get("project_id") == project_id)

    task_count = 0
    for journey in store["journeys"].values():
        if journey.get("project_id") == project_id:
            for step in store["steps"].values():
                if step.get("journey_id") == journey["id"]:
                    task_count += sum(
                        1 for t in store["worklist_tasks"].values() if t.get("step_id") == step["id"]
                    )

    return {
        **project,
        "journey_count": journey_count,
        "task_count": task_count,
    }


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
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

    # Sort
    sort_field = sort_by if sort_by in ["name", "created_at", "updated_at"] else "created_at"
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)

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


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "client_id":  # client_id is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete journeys, steps, tasks
    journey_ids = [j["id"] for j in store["journeys"].values() if j.get("project_id") == project_id]

    for journey_id in journey_ids:
        step_ids = [s["id"] for s in store["steps"].values() if s.get("journey_id") == journey_id]
        for step_id in step_ids:
            task_ids = [t["id"] for t in store["worklist_tasks"].values() if t.get("step_id") == step_id]
            for task_id in task_ids:
                del store["worklist_tasks"][task_id]
            del store["steps"][step_id]
        del store["journeys"][journey_id]

    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["status"] = "Archived"
    record["updated_at"] = datetime.utcnow()
    return record


# ===================== WORKLIST TASKS =====================


def _enrich_task(store: dict[str, Any], task: dict) -> Optional[dict]:
    """Add denormalized fields to task."""
    step = store["steps"].get(task.get("step_id"))
    if not step:
        return None

    journey = store["journeys"].get(step.get("journey_id"))
    if not journey:
        return None

    project = store["projects"].get(journey.get("project_id"))
    if not project:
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
        "journey_id": journey["id"],
        "step_name": step["name"],
    }


def get_worklist_tasks(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    # Get tasks assigned to user
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]

    # Enrich with related data
    enriched = []
    for task in tasks:
        enriched_task = _enrich_task(store, task)
        if enriched_task:
            enriched.append(enriched_task)

    items = enriched

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    # Filters
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]

    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]

    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]

    # Sort
    sort_field = sort_by if sort_by in ["client_name", "project_name", "step_name", "task_type", "assigned_at"] else "assigned_at"
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)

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


def get_worklist_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    clients_per_page: int = 10,
    page: int = 1,
) -> dict:
    # Get all tasks for user
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]

    # Enrich
    enriched = []
    for task in tasks:
        enriched_task = _enrich_task(store, task)
        if enriched_task:
            enriched.append(enriched_task)

    items = enriched

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    # Filters
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]

    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]

    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]

    # Group by client then project
    client_groups = {}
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

        client_groups[client_id]["projects"][project_id]["tasks"].append({
            "id": task["id"],
            "step_name": task["step_name"],
            "task_type": task["task_type"],
            "status": task["status"],
        })
        client_groups[client_id]["projects"][project_id]["steps"].add(task["step_id"])

    # Build response
    clients_list = []
    for client_data in client_groups.values():
        projects_list = []
        total_client_tasks = 0
        for proj_data in client_data["projects"].values():
            projects_list.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"],
            })
            total_client_tasks += len(proj_data["tasks"])

        clients_list.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": total_client_tasks,
            "projects": projects_list,
        })

    total_clients = len(clients_list)
    total_tasks = len(items)

    # Paginate clients
    start = (page - 1) * clients_per_page
    paginated_clients = clients_list[start : start + clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        },
    }


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None
    return _enrich_task(store, task)


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None

    task["status"] = status
    task["updated_at"] = datetime.utcnow()

    if status == "Completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None

    return _enrich_task(store, task)


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]

    clients = {}
    projects = {}
    task_types = set()

    for task in tasks:
        enriched = _enrich_task(store, task)
        if enriched:
            clients[enriched["client_id"]] = enriched["client_name"]
            projects[enriched["project_id"]] = enriched["project_name"]
            task_types.add(enriched["task_type"])

    return {
        "clients": [{"id": k, "name": v} for k, v in clients.items()],
        "projects": [{"id": k, "name": v} for k, v in projects.items()],
        "task_types": list(task_types),
    }


# ===================== DASHBOARD =====================


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]

    pending_tasks = sum(1 for t in tasks if t.get("status") == "Mark as Completed")

    today = date.today()
    completed_today = sum(
        1
        for t in tasks
        if t.get("status") == "Completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )

    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "Active")
    total_clients = len(store["clients"])

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in tasks:
        task_type = task.get("task_type")
        if task_type in tasks_by_type:
            tasks_by_type[task_type] += 1

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int) -> dict:
    activities = [a for a in store["activities"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


# ===================== FAVORITES =====================


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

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


def add_favorite(
    store: dict[str, Any], user_id: str, data: FavoriteCreateRequest
) -> Tuple[Optional[dict], Optional[str]]:
    # Verify item exists
    item_name = None
    if data.item_type == "project":
        item = store["projects"].get(data.item_id)
        if item:
            item_name = item["name"]
    elif data.item_type == "journey":
        item = store["journeys"].get(data.item_id)
        if item:
            item_name = item["name"]
    elif data.item_type == "marketplace_item":
        item = store["marketplace_items"].get(data.item_id)
        if item:
            item_name = item["name"]

    if not item_name:
        return None, "not_found"

    # Check for duplicate
    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("item_type") == data.item_type
            and fav.get("item_id") == data.item_id
        ):
            return None, "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record, None


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# ===================== MARKETPLACE =====================


def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    # Sort
    if sort_by == "popularity":
        sort_field = "popularity_score"
    elif sort_by == "name":
        sort_field = "name"
    else:
        sort_field = "created_at"

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)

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


# ===================== CHATS =====================


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> Optional[dict]:
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        if not project:
            return None
        project_name = project["name"]

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title or "New Chat",
        "user_id": user_id,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def get_chats(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    project_id: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]

    items = [i for i in items if i.get("is_archived") == is_archived]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)

    # Update message_count
    for item in items:
        item["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == item["id"])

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


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)

    return {
        **chat,
        "messages": messages,
    }


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()

    # Update message_count
    chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)

    return chat


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    # Delete messages
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in msg_ids:
        del store["chat_messages"][msg_id]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    now = datetime.utcnow()

    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message

    # Simulate AI response
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I received your message: '{content[:50]}...' How can I help you further?",
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    # Update chat
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# ===================== USER PROFILE =====================


def get_user_profile(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if not user:
        # Create default user
        now = datetime.utcnow()
        user = {
            "id": user_id,
            "email": "user@example.com",
            "full_name": "Demo User",
            "job_title": "Project Manager",
            "avatar_url": None,
            "preferences": {
                "theme": "auto",
                "notifications_enabled": True,
                "email_notifications": True,
            },
            "created_at": now,
            "updated_at": now,
        }
        store["users"][user_id] = user
    return user


def update_user_profile(store: dict[str, Any], user_id: str, data: UserProfileUpdateRequest) -> dict:
    user = get_user_profile(store, user_id)

    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "preferences" and value:
            user["preferences"] = {**user.get("preferences", {}), **value.model_dump(exclude_unset=True)}
        else:
            user[field] = value

    user["updated_at"] = datetime.utcnow()
    return user


# ===================== NOTIFICATIONS =====================


def get_notifications(
    store: dict[str, Any],
    user_id: str,
    is_read: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]

    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    unread_count = sum(1 for n in store["notifications"].values() if n.get("user_id") == user_id and not n.get("is_read"))

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "unread_count": unread_count,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def mark_notification_read(store: dict[str, Any], notification_id: str, user_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification or notification.get("user_id") != user_id:
        return None

    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return count


# ===================== SEED DATA =====================


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["clients"]:
        return  # Already seeded

    now = datetime.utcnow()
    default_user_id = "00000000-0000-0000-0000-000000000001"

    # Create user
    store["users"][default_user_id] = {
        "id": default_user_id,
        "email": "user@example.com",
        "full_name": "Demo User",
        "job_title": "Project Manager",
        "avatar_url": None,
        "preferences": {
            "theme": "auto",
            "notifications_enabled": True,
            "email_notifications": True,
        },
        "created_at": now,
        "updated_at": now,
    }

    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global manufacturing company specializing in innovative products",
        "industry": "Manufacturing",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Fast-growing technology startup in the AI space",
        "industry": "Technology",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Green Energy Solutions",
        "description": "Renewable energy consulting and implementation",
        "industry": "Energy",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation project for manufacturing operations",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "Active",
        "created_at": now,
        "updated_at": now,
    }

    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "AI Integration Platform",
        "description": "Building an AI-powered customer service platform",
        "client_id": client2_id,
        "client_name": "TechStart Inc",
        "status": "Active",
        "created_at": now,
        "updated_at": now,
    }

    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Solar Farm Assessment",
        "description": "Site assessment and feasibility study for solar installation",
        "client_id": client3_id,
        "client_name": "Green Energy Solutions",
        "status": "On Hold",
        "created_at": now,
        "updated_at": now,
    }

    # Create journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())

    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "name": "Requirements Gathering",
        "project_id": project1_id,
        "sequence_order": 1,
        "created_at": now,
        "updated_at": now,
    }

    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "name": "Design Phase",
        "project_id": project2_id,
        "sequence_order": 1,
        "created_at": now,
        "updated_at": now,
    }

    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Stakeholder Interviews",
        "journey_id": journey1_id,
        "sequence_order": 1,
        "created_at": now,
        "updated_at": now,
    }

    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Technical Assessment",
        "journey_id": journey1_id,
        "sequence_order": 2,
        "created_at": now,
        "updated_at": now,
    }

    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Architecture Review",
        "journey_id": journey2_id,
        "sequence_order": 1,
        "created_at": now,
        "updated_at": now,
    }

    # Create worklist tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())

    store["worklist_tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "task_type": "Review",
        "status": "Mark as Completed",
        "assigned_to_user_id": default_user_id,
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }

    store["worklist_tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "task_type": "Approval",
        "status": "Mark as Completed",
        "assigned_to_user_id": default_user_id,
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }

    store["worklist_tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "task_type": "Input Required",
        "status": "Mark as Completed",
        "assigned_to_user_id": default_user_id,
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }

    store["worklist_tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step1_id,
        "task_type": "Review",
        "status": "Completed",
        "assigned_to_user_id": default_user_id,
        "assigned_at": now,
        "completed_at": now,
        "created_at": now,
        "updated_at": now,
    }

    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "AI Document Analyzer",
        "description": "Automatically analyze and extract insights from documents",
        "long_description": "This AI-powered tool uses advanced NLP to analyze documents, extract key information, and provide actionable insights.",
        "category": "AI Starter",
        "icon_url": "/icons/ai-doc.png",
        "popularity_score": 95,
        "is_featured": True,
        "features": ["Document parsing", "Entity extraction", "Sentiment analysis"],
        "use_cases": ["Contract review", "Research analysis", "Compliance checking"],
        "created_at": now,
        "updated_at": now,
    }

    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Pre-built dashboard template for project management",
        "long_description": "A comprehensive dashboard template that provides real-time project metrics and team performance indicators.",
        "category": "Template",
        "icon_url": "/icons/dashboard.png",
        "popularity_score": 82,
        "is_featured": False,
        "features": ["Real-time metrics", "Customizable widgets", "Export functionality"],
        "use_cases": ["Project tracking", "Team management", "Executive reporting"],
        "created_at": now,
        "updated_at": now,
    }

    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack for seamless communication",
        "long_description": "Integrate with Slack to receive notifications, updates, and collaborate with your team directly from Slack.",
        "category": "Integration",
        "icon_url": "/icons/slack.png",
        "popularity_score": 78,
        "is_featured": True,
        "features": ["Real-time notifications", "Two-way sync", "Custom commands"],
        "use_cases": ["Team collaboration", "Status updates", "Task management"],
        "created_at": now,
        "updated_at": now,
    }

    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())

    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": default_user_id,
        "title": "New Task Assigned",
        "message": "You have been assigned a new review task for Stakeholder Interviews",
        "notification_type": "task_assigned",
        "is_read": False,
        "entity_type": "task",
        "entity_id": task1_id,
        "created_at": now,
    }

    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": default_user_id,
        "title": "Project Update",
        "message": "Digital Transformation Initiative has been updated",
        "notification_type": "project_update",
        "is_read": True,
        "entity_type": "project",
        "entity_id": project1_id,
        "created_at": now,
    }

    # Create activities
    activity1_id = str(uuid.uuid4())
    activity2_id = str(uuid.uuid4())

    store["activities"][activity1_id] = {
        "id": activity1_id,
        "user_id": default_user_id,
        "activity_type": "project_created",
        "description": "Created project 'Digital Transformation Initiative'",
        "entity_type": "project",
        "entity_id": project1_id,
        "created_at": now,
    }

    store["activities"][activity2_id] = {
        "id": activity2_id,
        "user_id": default_user_id,
        "activity_type": "task_assigned",
        "description": "Assigned to review task for Stakeholder Interviews",
        "entity_type": "task",
        "entity_id": task1_id,
        "created_at": now,
    }

    # Create a chat
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Project Questions",
        "user_id": default_user_id,
        "project_id": project1_id,
        "project_name": "Digital Transformation Initiative",
        "is_archived": False,
        "message_count": 2,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }

    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())

    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What is the timeline for the digital transformation project?",
        "created_at": now,
    }

    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The Digital Transformation Initiative is planned to span 18 months, with key milestones at 6 and 12 months. Would you like more details about specific phases?",
        "created_at": now,
    }

    # Create a favorite
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": default_user_id,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "Digital Transformation Initiative",
        "created_at": now,
    }