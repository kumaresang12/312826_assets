import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest,
    UserUpdateRequest,
)


# ==================== USER OPERATIONS ====================

def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_current_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user


# ==================== CLIENT OPERATIONS ====================

def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    items.sort(key=lambda i: i.get("name", "").lower())

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    # Check name uniqueness (case-insensitive)
    for client in store["clients"].values():
        if client["name"].lower() == data.name.lower():
            return {"error": "Client with this name already exists"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check name uniqueness if changed
    if "name" in update_data:
        for c in store["clients"].values():
            if c["id"] != client_id and c["name"].lower() == update_data["name"].lower():
                return {"error": "Client with this name already exists"}

    for field, value in update_data.items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    return client


def delete_client(store: dict[str, Any], client_id: str) -> dict:
    if client_id not in store["clients"]:
        return {"error": "not_found"}

    # Check for existing projects
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            return {"error": "has_projects"}

    del store["clients"][client_id]
    return {"success": True}


# ==================== PROJECT OPERATIONS ====================

def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    is_favorite: bool = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    # Add client_name to each project
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else None

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else None

    # Get journeys with steps
    journeys = [j for j in store["journeys"].values() if j.get("project_id") == project_id]
    journeys.sort(key=lambda j: j.get("order_index", 0))

    for journey in journeys:
        steps = [s for s in store["steps"].values() if s.get("journey_id") == journey["id"]]
        steps.sort(key=lambda s: s.get("order_index", 0))
        journey["steps"] = steps

    project["journeys"] = journeys
    return project


def create_project(store: dict[str, Any], data: ProjectCreateRequest, user_id: str) -> dict:
    # Validate client_id exists
    if data.client_id not in store["clients"]:
        return {"error": "client_not_found"}

    client = store["clients"][data.client_id]

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "is_favorite": False,
        "client_name": client["name"],
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record

    # Create activity
    user = store["users"].get(user_id, {})
    create_activity(store, user_id, user.get("full_name", "User"), "project_created",
                    f"Created project '{record['name']}'", record_id, record["name"])

    return record


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()

    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else None

    return project


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete journeys, steps, and tasks
    journey_ids = [j["id"] for j in store["journeys"].values() if j.get("project_id") == project_id]
    step_ids = [s["id"] for s in store["steps"].values() if s.get("journey_id") in journey_ids]

    # Delete tasks
    task_ids_to_delete = [t["id"] for t in store["worklist_tasks"].values() if t.get("step_id") in step_ids]
    for task_id in task_ids_to_delete:
        del store["worklist_tasks"][task_id]

    # Delete steps
    for step_id in step_ids:
        del store["steps"][step_id]

    # Delete journeys
    for journey_id in journey_ids:
        del store["journeys"][journey_id]

    del store["projects"][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str, is_favorite: bool) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    project["is_favorite"] = is_favorite
    project["updated_at"] = datetime.utcnow()

    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else None

    return project


def archive_project(store: dict[str, Any], project_id: str, archived: bool) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    project["status"] = "archived" if archived else "active"
    project["updated_at"] = datetime.utcnow()

    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else None

    return project


# ==================== WORKLIST TASK OPERATIONS ====================

def get_worklist_tasks(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: list[str] = None,
    project_id: list[str] = None,
    task_type: list[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]

    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]

    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_worklist_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: str = None,
    clients_per_page: int = 10,
) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]

    # Group by client
    clients_dict = {}
    for task in items:
        cid = task.get("client_id")
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name"),
                "projects": {},
            }

        pid = task.get("project_id")
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name"),
                "tasks": [],
            }

        clients_dict[cid]["projects"][pid]["tasks"].append(task)

    # Build response
    client_groups = []
    for client_data in list(clients_dict.values())[:clients_per_page]:
        project_groups = []
        for project_data in client_data["projects"].values():
            step_ids = set(t.get("step_id") for t in project_data["tasks"])
            project_groups.append({
                "project_id": project_data["project_id"],
                "project_name": project_data["project_name"],
                "step_count": len(step_ids),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"],
            })

        client_groups.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(project_groups),
            "task_count": sum(p["task_count"] for p in project_groups),
            "projects": project_groups,
        })

    return {
        "clients": client_groups,
        "total_tasks": len(items),
        "total_clients": len(clients_dict),
    }


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None
    return task


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None

    task["status"] = status
    task["updated_at"] = datetime.utcnow()

    if status == "completed":
        task["completed_at"] = datetime.utcnow()
        user = store["users"].get(user_id, {})
        create_activity(store, user_id, user.get("full_name", "User"), "task_completed",
                        f"Completed task '{task.get('step_name')}'",
                        task.get("project_id"), task.get("project_name"))
    else:
        task["completed_at"] = None

    return task


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]

    clients = {}
    projects = {}

    for task in tasks:
        cid = task.get("client_id")
        if cid and cid not in clients:
            clients[cid] = {"id": cid, "name": task.get("client_name")}

        pid = task.get("project_id")
        if pid and pid not in projects:
            projects[pid] = {"id": pid, "name": task.get("project_name"), "client_id": cid}

    return {
        "clients": list(clients.values()),
        "projects": list(projects.values()),
        "task_types": ["review", "approval", "input_required"],
    }


# ==================== DASHBOARD OPERATIONS ====================

def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]
    total_tasks = len(tasks)
    pending_tasks = len([t for t in tasks if t.get("status") == "pending"])
    completed_tasks = len([t for t in tasks if t.get("status") == "completed"])

    active_projects = len([p for p in store["projects"].values() if p.get("status") == "active"])
    total_clients = len(store["clients"])

    tasks_by_type = {"review": 0, "approval": 0, "input_required": 0}
    for task in tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1

    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0.0

    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
        "completion_rate": round(completion_rate, 2),
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def create_activity(
    store: dict[str, Any],
    user_id: str,
    user_name: str,
    activity_type: str,
    description: str,
    project_id: str = None,
    project_name: str = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "user_name": user_name,
        "activity_type": activity_type,
        "description": description,
        "project_id": project_id,
        "project_name": project_name,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


# ==================== MARKETPLACE OPERATIONS ====================

def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]

    if category:
        items = [i for i in items if i.get("category") == category]

    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=True)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower())
    else:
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ==================== CHAT OPERATIONS ====================

def get_chats(
    store: dict[str, Any],
    user_id: str,
    project_id: str = None,
    is_archived: bool = False,
    limit: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    items = [c for c in items if c.get("is_archived") == is_archived]

    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]

    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or datetime.min, reverse=True)

    # Add project_name
    for item in items:
        pid = item.get("project_id")
        if pid:
            project = store["projects"].get(pid)
            item["project_name"] = project["name"] if project else None
        else:
            item["project_name"] = None

    return {"items": items[:limit]}


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    pid = chat.get("project_id")
    if pid:
        project = store["projects"].get(pid)
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    chat["messages"] = messages

    return chat


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    if data.project_id and data.project_id not in store["projects"]:
        return {"error": "project_not_found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None

    record = {
        "id": record_id,
        "user_id": user_id,
        "title": data.title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    # Delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str, archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    chat["is_archived"] = archived
    chat["updated_at"] = datetime.utcnow()

    pid = chat.get("project_id")
    if pid:
        project = store["projects"].get(pid)
        chat["project_name"] = project["name"] if project else None
    else:
        chat["project_name"] = None

    return chat


def send_chat_message(
    store: dict[str, Any],
    chat_id: str,
    user_id: str,
    content: str,
    agent: str = None,
    mode: str = "auto",
) -> dict:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return {"error": "chat_not_found"}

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

    # Generate assistant response (placeholder)
    assistant_msg_id = str(uuid.uuid4())
    assistant_content = f"Thank you for your message. I received: '{content[:50]}{'...' if len(content) > 50 else ''}'"
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_content,
        "created_at": now,
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now

    # Create activity
    user = store["users"].get(user_id, {})
    create_activity(store, user_id, user.get("full_name", "User"), "chat_message",
                    f"Sent message in chat '{chat.get('title')}'",
                    chat.get("project_id"), chat.get("project_name"))

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# ==================== NOTIFICATION OPERATIONS ====================

def get_notifications(store: dict[str, Any], user_id: str, unread_only: bool = False, limit: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]

    if unread_only:
        items = [n for n in items if not n.get("is_read")]

    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)

    unread_count = len([n for n in store["notifications"].values()
                        if n.get("user_id") == user_id and not n.get("is_read")])

    return {
        "items": items[:limit],
        "unread_count": unread_count,
    }


def mark_notification_read(store: dict[str, Any], notification_id: str, user_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification or notification.get("user_id") != user_id:
        return None

    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"marked_count": count}


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create default user
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "email": "john.smith@example.com",
        "full_name": "John Smith",
        "job_title": "Project Manager",
        "avatar_url": None,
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
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "logo_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Enterprises",
        "description": "Multinational conglomerate",
        "industry": "Finance",
        "logo_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Tech Innovators Inc",
        "description": "Cutting-edge software development",
        "industry": "Software",
        "logo_url": None,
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
        "client_id": client1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of corporate website",
        "status": "active",
        "is_favorite": True,
        "created_at": now,
        "updated_at": now,
    }

    store["projects"][project2_id] = {
        "id": project2_id,
        "client_id": client2_id,
        "name": "Mobile App Development",
        "description": "iOS and Android mobile application",
        "status": "active",
        "is_favorite": False,
        "created_at": now - timedelta(days=7),
        "updated_at": now,
    }

    store["projects"][project3_id] = {
        "id": project3_id,
        "client_id": client3_id,
        "name": "Data Migration",
        "description": "Legacy system data migration project",
        "status": "on_hold",
        "is_favorite": False,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=3),
    }

    # Create journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())

    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "project_id": project1_id,
        "name": "Discovery Phase",
        "description": "Initial research and planning",
        "order_index": 0,
        "created_at": now,
        "updated_at": now,
    }

    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "project_id": project1_id,
        "name": "Design Phase",
        "description": "UI/UX design work",
        "order_index": 1,
        "created_at": now,
        "updated_at": now,
    }

    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "journey_id": journey1_id,
        "name": "Requirements Gathering",
        "description": "Collect and document requirements",
        "order_index": 0,
        "status": "completed",
        "created_at": now,
        "updated_at": now,
    }

    store["steps"][step2_id] = {
        "id": step2_id,
        "journey_id": journey1_id,
        "name": "Stakeholder Interviews",
        "description": "Interview key stakeholders",
        "order_index": 1,
        "status": "in_progress",
        "created_at": now,
        "updated_at": now,
    }

    store["steps"][step3_id] = {
        "id": step3_id,
        "journey_id": journey2_id,
        "name": "Wireframe Creation",
        "description": "Create initial wireframes",
        "order_index": 0,
        "status": "not_started",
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
        "assigned_to_user_id": user_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Website Redesign",
        "step_name": "Requirements Gathering",
        "task_type": "review",
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }

    store["worklist_tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "assigned_to_user_id": user_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Website Redesign",
        "step_name": "Stakeholder Interviews",
        "task_type": "approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }

    store["worklist_tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "assigned_to_user_id": user_id,
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "project_id": project1_id,
        "project_name": "Website Redesign",
        "step_name": "Wireframe Creation",
        "task_type": "input_required",
        "status": "pending",
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }

    store["worklist_tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step1_id,
        "assigned_to_user_id": user_id,
        "client_id": client2_id,
        "client_name": "Global Enterprises",
        "project_id": project2_id,
        "project_name": "Mobile App Development",
        "step_name": "Requirements Gathering",
        "task_type": "review",
        "status": "completed",
        "assigned_at": now - timedelta(days=5),
        "completed_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3),
    }

    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "AI Document Analyzer",
        "description": "Automatically analyze and extract insights from documents",
        "full_description": "Our AI Document Analyzer uses advanced NLP to process and understand documents, extracting key information and providing actionable insights.",
        "category": "ai_starter",
        "icon_url": None,
        "popularity_score": 150,
        "is_featured": True,
        "features": ["Automatic text extraction", "Sentiment analysis", "Key phrase identification"],
        "requirements": ["Python 3.8+", "API key"],
        "created_at": now - timedelta(days=30),
    }

    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Pre-built dashboard for project management",
        "full_description": "A comprehensive dashboard template with built-in charts, progress tracking, and team collaboration features.",
        "category": "template",
        "icon_url": None,
        "popularity_score": 85,
        "is_featured": False,
        "features": ["Customizable widgets", "Real-time updates", "Export functionality"],
        "requirements": ["Modern browser"],
        "created_at": now - timedelta(days=15),
    }

    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack",
        "full_description": "Seamlessly integrate with Slack to receive notifications, share updates, and collaborate with your team.",
        "category": "integration",
        "icon_url": None,
        "popularity_score": 200,
        "is_featured": True,
        "features": ["Real-time notifications", "Channel integration", "Command shortcuts"],
        "requirements": ["Slack workspace", "Admin permissions"],
        "created_at": now - timedelta(days=60),
    }

    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "project_id": project1_id,
        "title": "Website Requirements Discussion",
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=2),
    }

    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": user_id,
        "project_id": None,
        "title": "General Questions",
        "is_archived": False,
        "last_message_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }

    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())

    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the main requirements for the new website?",
        "created_at": now - timedelta(hours=3),
    }

    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Based on our analysis, the main requirements include: responsive design, fast load times, modern UI, and integration with existing systems.",
        "created_at": now - timedelta(hours=2),
    }

    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())

    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user_id,
        "type": "task_assigned",
        "title": "New Task Assigned",
        "message": "You have been assigned a new review task for Website Redesign",
        "is_read": False,
        "link_url": f"/tasks/{task1_id}",
        "created_at": now - timedelta(hours=1),
    }

    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user_id,
        "type": "task_completed",
        "title": "Task Completed",
        "message": "Review task for Mobile App Development has been completed",
        "is_read": True,
        "link_url": f"/tasks/{task4_id}",
        "created_at": now - timedelta(days=3),
    }

    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user_id,
        "type": "system",
        "title": "Welcome",
        "message": "Welcome to My Worklist! Start by exploring your tasks.",
        "is_read": True,
        "link_url": "/worklist",
        "created_at": now - timedelta(days=7),
    }

    # Create activities
    create_activity(store, user_id, "John Smith", "project_created",
                    "Created project 'Website Redesign'", project1_id, "Website Redesign")
    create_activity(store, user_id, "John Smith", "task_assigned",
                    "Assigned to review task", project1_id, "Website Redesign")
    create_activity(store, user_id, "John Smith", "task_completed",
                    "Completed review task", project2_id, "Mobile App Development")