import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    StepCreate, StepUpdate,
    TaskCreate, TaskUpdate,
    ChatCreate, FavoriteCreate
)

CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _now() -> datetime:
    return datetime.utcnow()


def _compute_client_counts(store: dict[str, Any], client_id: str) -> tuple[int, int]:
    projects = [p for p in store["projects"].values() if p["client_id"] == client_id]
    project_count = len(projects)
    task_count = 0
    for project in projects:
        steps = [s for s in store["steps"].values() if s["project_id"] == project["id"]]
        for step in steps:
            task_count += len([t for t in store["tasks"].values() if t["step_id"] == step["id"]])
    return project_count, task_count


def _compute_project_counts(store: dict[str, Any], project_id: str) -> tuple[int, int]:
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    step_count = len(steps)
    task_count = sum(len([t for t in store["tasks"].values() if t["step_id"] == s["id"]]) for s in steps)
    return step_count, task_count


def _compute_step_task_count(store: dict[str, Any], step_id: str) -> int:
    return len([t for t in store["tasks"].values() if t["step_id"] == step_id])


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else ""


def _get_step_name(store: dict[str, Any], step_id: str) -> str:
    step = store["steps"].get(step_id)
    return step["name"] if step else ""


def _get_user_name(store: dict[str, Any], user_id: str) -> Optional[str]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    return user["name"] if user else None


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count, task_count = _compute_client_counts(store, client["id"])
    return {**client, "project_count": project_count, "task_count": task_count}


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    step_count, task_count = _compute_project_counts(store, project["id"])
    client_name = _get_client_name(store, project["client_id"])
    return {**project, "step_count": step_count, "task_count": task_count, "client_name": client_name}


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    task_count = _compute_step_task_count(store, step["id"])
    project_name = _get_project_name(store, step["project_id"])
    return {**step, "task_count": task_count, "project_name": project_name}


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task["step_id"], {})
    project_id = step.get("project_id", "")
    project = store["projects"].get(project_id, {})
    client_id = project.get("client_id", "")
    return {
        **task,
        "step_name": step.get("name", ""),
        "project_id": project_id,
        "project_name": project.get("name", ""),
        "client_id": client_id,
        "client_name": _get_client_name(store, client_id),
        "assignee_name": _get_user_name(store, task.get("assignee_id"))
    }


def _paginate(items: list, page: int, page_size: int) -> dict:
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


# Client functions
def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    _add_activity(store, "project_created", f"Client '{data.name}' created")
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 10) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    enriched = [_enrich_client(store, i) for i in items]
    return _paginate(enriched, page, page_size)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return _enrich_client(store, client)


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    projects = [p for p in store["projects"].values() if p["client_id"] == client_id]
    for project in projects:
        delete_project(store, project["id"])
    del store["clients"][client_id]
    return True


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    _add_activity(store, "project_created", f"Project '{data.name}' created")
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 page: int = 1, page_size: int = 10) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    enriched = [_enrich_project(store, i) for i in items]
    return _paginate(enriched, page, page_size)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    for step in steps:
        delete_step(store, step["id"])
    del store["projects"][project_id]
    return True


# Step functions
def create_step(store: dict[str, Any], data: StepCreate) -> Optional[dict]:
    if data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    existing_steps = [s for s in store["steps"].values() if s["project_id"] == data.project_id]
    order_index = data.order_index if data.order_index > 0 else (max((s["order_index"] for s in existing_steps), default=-1) + 1)
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return _enrich_step(store, record)


def get_steps(store: dict[str, Any], search: str = None, project_id: str = None,
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["steps"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    items.sort(key=lambda i: i.get("order_index", 0))
    enriched = [_enrich_step(store, i) for i in items]
    return _paginate(enriched, page, page_size)


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    return _enrich_step(store, step)


def update_step(store: dict[str, Any], step_id: str, data: StepUpdate) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_step(store, record)


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    tasks = [t for t in store["tasks"].values() if t["step_id"] == step_id]
    for task in tasks:
        del store["tasks"][task["id"]]
    del store["steps"][step_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    step = store["steps"].get(data.step_id)
    if not step:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    _add_activity(store, "task_created", f"Task '{data.name}' created")
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], search: str = None, client_id: str = None,
              project_id: str = None, step_id: str = None, status: str = None,
              assignee_id: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    enriched = [_enrich_task(store, i) for i in items]
    if search:
        search_lower = search.lower()
        enriched = [i for i in enriched if search_lower in i.get("name", "").lower() or
                    search_lower in str(i.get("description", "")).lower()]
    if client_id:
        enriched = [i for i in enriched if i.get("client_id") == client_id]
    if project_id:
        enriched = [i for i in enriched if i.get("project_id") == project_id]
    if step_id:
        enriched = [i for i in enriched if i.get("step_id") == step_id]
    if status:
        enriched = [i for i in enriched if i.get("status") == status]
    if assignee_id:
        enriched = [i for i in enriched if i.get("assignee_id") == assignee_id]
    reverse = (order == "desc")
    enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    return _paginate(enriched, page, page_size)


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_id: str = None,
                      project_id: str = None, status: str = None, clients_per_page: int = 10) -> dict:
    tasks = list(store["tasks"].values())
    enriched = [_enrich_task(store, t) for t in tasks]
    if search:
        search_lower = search.lower()
        enriched = [t for t in enriched if search_lower in t.get("name", "").lower()]
    if client_id:
        enriched = [t for t in enriched if t.get("client_id") == client_id]
    if project_id:
        enriched = [t for t in enriched if t.get("project_id") == project_id]
    if status:
        enriched = [t for t in enriched if t.get("status") == status]
    client_map = {}
    for task in enriched:
        cid = task.get("client_id", "")
        if cid not in client_map:
            client_map[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {}
            }
        pid = task.get("project_id", "")
        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "tasks": []
            }
        client_map[cid]["projects"][pid]["tasks"].append({
            "id": task["id"],
            "name": task["name"],
            "step_name": task.get("step_name", ""),
            "status": task["status"]
        })
    clients_list = []
    for cid, cdata in list(client_map.items())[:clients_per_page]:
        projects_list = []
        for pid, pdata in cdata["projects"].items():
            step_ids = set(store["tasks"].get(t["id"], {}).get("step_id") for t in pdata["tasks"])
            projects_list.append({
                "project_id": pdata["project_id"],
                "project_name": pdata["project_name"],
                "step_count": len(step_ids),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"]
            })
        clients_list.append({
            "client_id": cdata["client_id"],
            "client_name": cdata["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list
        })
    return {
        "clients": clients_list,
        "total_tasks": len(enriched),
        "total_clients": len(client_map)
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


def complete_task(store: dict[str, Any], task_id: str):
    task = store["tasks"].get(task_id)
    if not task:
        return None
    if task.get("status") == "completed":
        return "already_completed"
    task["status"] = "completed"
    task["completed_at"] = _now()
    task["updated_at"] = _now()
    _add_activity(store, "task_completed", f"Task '{task['name']}' completed")
    return _enrich_task(store, task)


def bulk_complete_tasks(store: dict[str, Any], task_ids: List[str]) -> dict:
    success_count = 0
    failed_ids = []
    for tid in task_ids:
        result = complete_task(store, tid)
        if result is None or result == "already_completed":
            failed_ids.append(tid)
        else:
            success_count += 1
    return {
        "success_count": success_count,
        "failed_count": len(failed_ids),
        "failed_ids": failed_ids
    }


# User functions
def get_users(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["users"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    items.sort(key=lambda i: i.get("name", ""))
    return _paginate(items, page, page_size)


def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "name": "Current User",
        "email": "user@example.com",
        "title": None,
        "avatar_url": None,
        "created_at": _now()
    }


# Chat functions
def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "user_id": CURRENT_USER_ID,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def get_chats(store: dict[str, Any], page: int = 1, page_size: int = 10) -> dict:
    items = [c for c in store["chats"].values() if not c.get("is_archived", False)]
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def get_archived_chats(store: dict[str, Any], page: int = 1, page_size: int = 10) -> dict:
    items = [c for c in store["chats"].values() if c.get("is_archived", False)]
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or "")
    return {**chat, "messages": messages}


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    chat["is_archived"] = True
    chat["updated_at"] = _now()
    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    now = _now()
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I received your message: '{content[:50]}...' How can I help you further?",
        "created_at": now,
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    chat["last_message_at"] = now
    chat["updated_at"] = now
    _add_activity(store, "chat_message", f"Message sent in chat '{chat['title']}'")
    return {"user_message": user_message, "assistant_message": assistant_message}


# Favorite functions
def get_favorites(store: dict[str, Any], fav_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["favorites"].values())
    if fav_type:
        items = [i for i in items if i.get("type") == fav_type]
    for item in items:
        item["item_name"] = _get_favorite_item_name(store, item)
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def _get_favorite_item_name(store: dict[str, Any], fav: dict) -> str:
    fav_type = fav.get("type")
    item_id = fav.get("item_id")
    if fav_type == "project":
        item = store["projects"].get(item_id)
        return item["name"] if item else ""
    elif fav_type == "chat":
        item = store["chats"].get(item_id)
        return item["title"] if item else ""
    elif fav_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item["name"] if item else ""
    return ""


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    item_id = data.item_id
    fav_type = data.type
    if fav_type == "project" and item_id not in store["projects"]:
        return None
    elif fav_type == "chat" and item_id not in store["chats"]:
        return None
    elif fav_type == "marketplace_item" and item_id not in store["marketplace_items"]:
        return None
    for f in store["favorites"].values():
        if f.get("type") == fav_type and f.get("item_id") == item_id and f.get("user_id") == CURRENT_USER_ID:
            f["item_name"] = _get_favorite_item_name(store, f)
            return f
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "type": fav_type,
        "item_id": item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    record["item_name"] = _get_favorite_item_name(store, record)
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# Marketplace functions
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("description", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    return _paginate(items, page, page_size)


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    total_tasks = len(tasks)
    tasks_by_status = {"review": 0, "approval": 0, "input_required": 0, "completed": 0}
    for task in tasks:
        status = task.get("status", "input_required")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    total_projects = len(store["projects"])
    total_clients = len(store["clients"])
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp") or "", reverse=True)
    recent_activity = activities[:10]
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "total_projects": total_projects,
        "total_clients": total_clients,
        "recent_activity": recent_activity
    }


def _add_activity(store: dict[str, Any], activity_type: str, description: str) -> None:
    activity_id = str(uuid.uuid4())
    store["activities"][activity_id] = {
        "id": activity_id,
        "type": activity_type,
        "description": description,
        "timestamp": _now()
    }


# Notification functions
def get_notifications(store: dict[str, Any], unread_only: bool = False,
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    if unread_only:
        items = [i for i in items if not i.get("is_read", False)]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    unread_count = len([i for i in store["notifications"].values() if not i.get("is_read", False)])
    result = _paginate(items, page, page_size)
    result["unread_count"] = unread_count
    return result


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return {"marked_count": count}


# Seed data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    if store["clients"]:
        return
    now = _now()
    user1_id = CURRENT_USER_ID
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    store["users"][user1_id] = {
        "id": user1_id,
        "name": "John Smith",
        "email": "john.smith@example.com",
        "title": "Senior Developer",
        "avatar_url": None,
        "created_at": now
    }
    store["users"][user2_id] = {
        "id": user2_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@example.com",
        "title": "Project Manager",
        "avatar_url": None,
        "created_at": now
    }
    store["users"][user3_id] = {
        "id": user3_id,
        "name": "Michael Brown",
        "email": "michael.brown@example.com",
        "title": "Business Analyst",
        "avatar_url": None,
        "created_at": now
    }
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Leading technology solutions provider",
        "created_at": now,
        "updated_at": now
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Tech Industries",
        "description": "Enterprise software development company",
        "created_at": now,
        "updated_at": now
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Innovative Solutions Ltd",
        "description": "Digital transformation consultancy",
        "created_at": now,
        "updated_at": now
    }
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of corporate website",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Cross-platform mobile application",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "ERP Implementation",
        "description": "Enterprise resource planning system rollout",
        "client_id": client2_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Cloud Migration",
        "description": "Legacy system migration to cloud infrastructure",
        "client_id": client3_id,
        "created_at": now,
        "updated_at": now
    }
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "description": "Collect and document requirements",
        "project_id": project1_id,
        "order_index": 0,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Phase",
        "description": "Create wireframes and mockups",
        "project_id": project1_id,
        "order_index": 1,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Development",
        "description": "Build the application",
        "project_id": project1_id,
        "order_index": 2,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Planning",
        "description": "Project planning and resource allocation",
        "project_id": project3_id,
        "order_index": 0,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Assessment",
        "description": "Infrastructure assessment",
        "project_id": project4_id,
        "order_index": 0,
        "created_at": now,
        "updated_at": now
    }
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id,
        "name": "Interview stakeholders",
        "description": "Conduct interviews with key stakeholders to gather requirements",
        "status": "review",
        "step_id": step1_id,
        "assignee_id": user2_id,
        "due_date": (date.today() + timedelta(days=7)),
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "name": "Create user personas",
        "description": "Develop detailed user personas based on research",
        "status": "input_required",
        "step_id": step1_id,
        "assignee_id": user3_id,
        "due_date": (date.today() + timedelta(days=14)),
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "name": "Design homepage mockup",
        "description": "Create visual design for the homepage",
        "status": "approval",
        "step_id": step2_id,
        "assignee_id": user1_id,
        "due_date": (date.today() + timedelta(days=21)),
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "name": "Setup development environment",
        "description": "Configure development tools and environments",
        "status": "completed",
        "step_id": step3_id,
        "assignee_id": user1_id,
        "due_date": (date.today() - timedelta(days=3)),
        "completed_at": now,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "name": "Define project scope",
        "description": "Document detailed project scope and deliverables",
        "status": "review",
        "step_id": step4_id,
        "assignee_id": user2_id,
        "due_date": (date.today() + timedelta(days=10)),
        "completed_at": None,
        "created_at": now,
        "updated_at": now
    }
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "Website Redesign Discussion",
        "project_id": project1_id,
        "user_id": user1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "General Questions",
        "project_id": None,
        "user_id": user1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now
    }
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the main requirements for the website redesign?",
        "created_at": now
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The main requirements include: responsive design, improved navigation, faster load times, and accessibility compliance.",
        "created_at": now
    }
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Project Planner Agent",
        "description": "AI-powered agent that helps plan and schedule project tasks",
        "category": "agent",
        "icon_url": None,
        "is_featured": True,
        "created_at": now
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Sprint Template",
        "description": "Pre-configured template for agile sprint management",
        "category": "template",
        "icon_url": None,
        "is_featured": False,
        "created_at": now
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Time Tracker Tool",
        "description": "Integrated time tracking for task management",
        "category": "tool",
        "icon_url": None,
        "is_featured": True,
        "created_at": now
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Startup Project Kit",
        "description": "Complete starter kit for new software projects",
        "category": "starter",
        "icon_url": None,
        "is_featured": False,
        "created_at": now
    }
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user1_id,
        "type": "task_assigned",
        "title": "New Task Assigned",
        "message": "You have been assigned to 'Design homepage mockup'",
        "is_read": False,
        "link": f"/tasks/{task3_id}",
        "created_at": now
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user1_id,
        "type": "task_completed",
        "title": "Task Completed",
        "message": "'Setup development environment' has been marked as complete",
        "is_read": True,
        "link": f"/tasks/{task4_id}",
        "created_at": now
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user1_id,
        "type": "system",
        "title": "Welcome to Worklist",
        "message": "Your account has been set up successfully",
        "is_read": False,
        "link": None,
        "created_at": now
    }
    _add_activity(store, "project_created", "Project 'Website Redesign' created")
    _add_activity(store, "task_created", "Task 'Interview stakeholders' created")
    _add_activity(store, "task_completed", "Task 'Setup development environment' completed")