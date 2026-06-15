import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    CreateClientRequest, UpdateClientRequest,
    CreateProjectRequest, UpdateProjectRequest,
    AddFavoriteRequest, CreateChatRequest, UpdateChatRequest,
)
from src.database import get_store

MOCK_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


# ============ CLIENTS ============

def create_client(store: dict[str, Any], data: CreateClientRequest) -> dict:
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
    return _enrich_client(store, record)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    enriched = [_enrich_client(store, i) for i in items]
    return _paginate(enriched, page, page_size)


def update_client(store: dict[str, Any], client_id: str, data: UpdateClientRequest) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    del store["clients"][client_id]
    projects_to_delete = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in projects_to_delete:
        delete_project(store, pid)
    tasks_to_delete = [t["id"] for t in store["worklist_tasks"].values() if t.get("client_id") == client_id]
    for tid in tasks_to_delete:
        del store["worklist_tasks"][tid]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ============ PROJECTS ============

def create_project(store: dict[str, Any], data: CreateProjectRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        "client_id": data.client_id,
        "name": data.name,
        "description": data.description,
        "status": data.status or "active",
        "start_date": data.start_date,
        "end_date": data.end_date,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    _create_activity(store, "project_created", f"Project '{data.name}' created", "project", record_id)
    return _enrich_project(store, record, client)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    client = store["clients"].get(record.get("client_id"))
    return _enrich_project(store, record, client)


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    enriched = []
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        enriched.append(_enrich_project(store, item, client))
    return _paginate(enriched, page, page_size)


def update_project(store: dict[str, Any], project_id: str, data: UpdateProjectRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    client = store["clients"].get(record.get("client_id"))
    return _enrich_project(store, record, client)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in steps_to_delete:
        del store["steps"][sid]
    tasks_to_delete = [t["id"] for t in store["worklist_tasks"].values() if t.get("project_id") == project_id]
    for tid in tasks_to_delete:
        del store["worklist_tasks"][tid]
    return True


def _enrich_project(store: dict[str, Any], project: dict, client: Optional[dict]) -> dict:
    task_count = sum(1 for t in store["worklist_tasks"].values() if t.get("project_id") == project["id"])
    client_name = client["name"] if client else "Unknown"
    return {**project, "client_name": client_name, "task_count": task_count}


# ============ WORKLIST TASKS ============

def get_worklist_tasks(store: dict[str, Any], search: str = None, client_ids: List[str] = None,
                       project_ids: List[str] = None, task_types: List[str] = None,
                       status: str = None, sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    items = list(store["worklist_tasks"].values())
    items = [t for t in items if t.get("user_id") == MOCK_USER_ID]
    filtered = []
    for task in items:
        project = store["projects"].get(task.get("project_id"))
        if not project or project.get("status") == "archived":
            continue
        step = store["steps"].get(task.get("step_id"))
        if not step or step.get("is_deleted"):
            continue
        filtered.append(task)
    items = filtered
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    if status:
        items = [t for t in items if t.get("status") == status]
    reverse = (order == "desc")
    items.sort(key=lambda x: x.get(sort_by) or datetime.min, reverse=reverse)
    return _paginate(items, page, page_size)


def get_worklist_tasks_grouped(store: dict[str, Any], search: str = None, client_ids: List[str] = None,
                               project_ids: List[str] = None, task_types: List[str] = None,
                               clients_page: int = 1, clients_per_page: int = 10) -> dict:
    items = list(store["worklist_tasks"].values())
    items = [t for t in items if t.get("user_id") == MOCK_USER_ID]
    filtered = []
    for task in items:
        project = store["projects"].get(task.get("project_id"))
        if not project or project.get("status") == "archived":
            continue
        step = store["steps"].get(task.get("step_id"))
        if not step or step.get("is_deleted"):
            continue
        filtered.append(task)
    items = filtered
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    clients_dict = {}
    for task in items:
        cid = task.get("client_id")
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name"),
                "projects": {}
            }
        pid = task.get("project_id")
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name"),
                "tasks": [],
                "steps": set()
            }
        clients_dict[cid]["projects"][pid]["tasks"].append({
            "id": task["id"],
            "step_name": task.get("step_name"),
            "task_type": task.get("task_type"),
            "status": task.get("status"),
        })
        clients_dict[cid]["projects"][pid]["steps"].add(task.get("step_id"))
    grouped_clients = []
    for cid, cdata in clients_dict.items():
        projects_list = []
        total_tasks = 0
        for pid, pdata in cdata["projects"].items():
            projects_list.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
            total_tasks += len(pdata["tasks"])
        grouped_clients.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects_list),
            "task_count": total_tasks,
            "projects": projects_list,
        })
    grouped_clients.sort(key=lambda x: x["client_name"])
    total_clients = len(grouped_clients)
    start = (clients_page - 1) * clients_per_page
    paginated_clients = grouped_clients[start:start + clients_per_page]
    total_tasks_all = sum(c["task_count"] for c in grouped_clients)
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks_all,
        "total_clients": total_clients,
        "pagination": {
            "page": clients_page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        }
    }


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != MOCK_USER_ID:
        return None
    return task


def update_worklist_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != MOCK_USER_ID:
        return None
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    if status == "completed":
        task["completed_at"] = datetime.utcnow()
        _create_activity(store, "task_completed", f"Task completed: {task.get('step_name')}", "task", task_id)
    else:
        task["completed_at"] = None
    return task


def get_worklist_filters(store: dict[str, Any]) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("user_id") == MOCK_USER_ID]
    clients_count = {}
    projects_count = {}
    task_types_count = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in items:
        cid = task.get("client_id")
        cname = task.get("client_name")
        if cid:
            if cid not in clients_count:
                clients_count[cid] = {"id": cid, "name": cname, "count": 0}
            clients_count[cid]["count"] += 1
        pid = task.get("project_id")
        pname = task.get("project_name")
        if pid:
            if pid not in projects_count:
                projects_count[pid] = {"id": pid, "name": pname, "count": 0}
            projects_count[pid]["count"] += 1
        tt = task.get("task_type")
        if tt in task_types_count:
            task_types_count[tt] += 1
    return {
        "clients": list(clients_count.values()),
        "projects": list(projects_count.values()),
        "task_types": [{"value": k, "count": v} for k, v in task_types_count.items() if v > 0],
    }


# ============ DASHBOARD ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("user_id") == MOCK_USER_ID]
    projects = list(store["projects"].values())
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    today = date.today()
    completed_today = sum(
        1 for t in tasks
        if t.get("status") == "completed" and t.get("completed_at") and t["completed_at"].date() == today
    )
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "active")
    tasks_by_type = {"review": 0, "approval": 0, "input_required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt == "Review":
            tasks_by_type["review"] += 1
        elif tt == "Approval":
            tasks_by_type["approval"] += 1
        elif tt == "Input Required":
            tasks_by_type["input_required"] += 1
    client_counts = {}
    for t in tasks:
        cname = t.get("client_name", "Unknown")
        client_counts[cname] = client_counts.get(cname, 0) + 1
    tasks_by_client = sorted(
        [{"client_name": k, "count": v} for k, v in client_counts.items()],
        key=lambda x: x["count"],
        reverse=True
    )[:5]
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = [a for a in store["activity_logs"].values() if a.get("user_id") == MOCK_USER_ID]
    activities.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def _create_activity(store: dict[str, Any], activity_type: str, description: str,
                     entity_type: str, entity_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["activity_logs"][record_id] = record
    return record


# ============ MARKETPLACE ============

def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          is_featured: bool = None, page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ FAVORITES ============

def get_favorites(store: dict[str, Any], entity_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == MOCK_USER_ID]
    if entity_type:
        items = [f for f in items if f.get("entity_type") == entity_type]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def add_favorite(store: dict[str, Any], data: AddFavoriteRequest) -> Any:
    entity_name = None
    if data.entity_type == "project":
        entity = store["projects"].get(data.entity_id)
        if not entity:
            return None
        entity_name = entity.get("name")
    elif data.entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(data.entity_id)
        if not entity:
            return None
        entity_name = entity.get("name")
    elif data.entity_type == "chat":
        entity = store["chats"].get(data.entity_id)
        if not entity:
            return None
        entity_name = entity.get("title")
    else:
        return None
    for f in store["favorites"].values():
        if (f.get("user_id") == MOCK_USER_ID and
            f.get("entity_type") == data.entity_type and
            f.get("entity_id") == data.entity_id):
            return "duplicate"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != MOCK_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ CHATS ============

def get_chats(store: dict[str, Any], project_id: str = None, is_archived: bool = False,
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == MOCK_USER_ID]
    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]
    if is_archived is not None:
        items = [c for c in items if c.get("is_archived") == is_archived]
    items.sort(key=lambda x: x.get("last_message_at") or x.get("created_at") or datetime.min, reverse=True)
    enriched = [_enrich_chat(store, c) for c in items]
    return _paginate(enriched, page, page_size)


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda x: x.get("created_at") or datetime.min)
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project.get("name")
    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: CreateChatRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    title = data.title or "New Chat"
    if data.initial_message and title == "New Chat":
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    record = {
        "id": record_id,
        "user_id": MOCK_USER_ID,
        "project_id": data.project_id,
        "title": title,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    if data.initial_message:
        _add_message(store, record_id, "user", data.initial_message)
        ai_response = f"Thank you for your message. I've received: '{data.initial_message[:50]}...'"
        _add_message(store, record_id, "assistant", ai_response)
        record["last_message_at"] = datetime.utcnow()
    return _enrich_chat(store, record)


def update_chat(store: dict[str, Any], chat_id: str, data: UpdateChatRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return False
    del store["chats"][chat_id]
    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != MOCK_USER_ID:
        return None
    user_msg = _add_message(store, chat_id, "user", content)
    ai_response = f"I received your message about: '{content[:100]}'. How can I help further?"
    assistant_msg = _add_message(store, chat_id, "assistant", ai_response)
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    _create_activity(store, "chat_message", f"Message sent in chat: {chat.get('title')}", "chat", chat_id)
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


def _add_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    return record


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project.get("name")
    return {
        **chat,
        "project_name": project_name,
        "message_count": message_count,
    }


# ============ USER ============

def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(MOCK_USER_ID)
    if user:
        return user
    return {
        "id": MOCK_USER_ID,
        "name": "Matthew Hogger",
        "email": "matthew.hogger@example.com",
        "role": "Solution Architect",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
    }


# ============ NOTIFICATIONS ============

def get_notifications(store: dict[str, Any], is_read: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == MOCK_USER_ID]
    if is_read is not None:
        items = [n for n in items if n.get("is_read") == is_read]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    unread_count = sum(1 for n in store["notifications"].values()
                       if n.get("user_id") == MOCK_USER_ID and not n.get("is_read"))
    result = _paginate(items, page, page_size)
    result["unread_count"] = unread_count
    return result


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notif = store["notifications"].get(notification_id)
    if not notif or notif.get("user_id") != MOCK_USER_ID:
        return None
    notif["is_read"] = True
    return notif


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for notif in store["notifications"].values():
        if notif.get("user_id") == MOCK_USER_ID and not notif.get("is_read"):
            notif["is_read"] = True
            count += 1
    return {"updated_count": count}


# ============ SEED DATA ============

def seed_data() -> None:
    store = get_store()
    if store["clients"]:
        return
    now = datetime.utcnow()
    user_id = MOCK_USER_ID
    user = {
        "id": user_id,
        "name": "Matthew Hogger",
        "email": "matthew.hogger@example.com",
        "role": "Solution Architect",
        "avatar_url": None,
        "created_at": now,
    }
    store["users"][user_id] = user
    clients_data = [
        {"name": "Acme Corporation", "description": "Global technology solutions provider", "industry": "Technology"},
        {"name": "Pinnacle Financial", "description": "Investment and wealth management firm", "industry": "Finance"},
        {"name": "HealthFirst Medical", "description": "Healthcare services network", "industry": "Healthcare"},
        {"name": "GreenLeaf Energy", "description": "Renewable energy solutions", "industry": "Energy"},
    ]
    client_ids = []
    for cd in clients_data:
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            "name": cd["name"],
            "description": cd["description"],
            "industry": cd["industry"],
            "is_active": True,
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        }
    projects_data = [
        {"client_idx": 0, "name": "Cloud Migration Initiative", "status": "active", "description": "Migrate legacy systems to AWS"},
        {"client_idx": 0, "name": "API Modernization", "status": "active", "description": "Upgrade REST APIs to GraphQL"},
        {"client_idx": 1, "name": "Risk Analytics Platform", "status": "active", "description": "Build ML-based risk assessment"},
        {"client_idx": 1, "name": "Customer Portal Redesign", "status": "on_hold", "description": "Modern UI for client portal"},
        {"client_idx": 2, "name": "Patient Records Digitization", "status": "active", "description": "Electronic health records system"},
        {"client_idx": 3, "name": "Solar Farm Monitoring", "status": "completed", "description": "IoT monitoring dashboard"},
    ]
    project_ids = []
    for pd in projects_data:
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            "client_id": client_ids[pd["client_idx"]],
            "name": pd["name"],
            "description": pd["description"],
            "status": pd["status"],
            "start_date": (date.today() - timedelta(days=60)),
            "end_date": (date.today() + timedelta(days=90)),
            "created_at": now - timedelta(days=25),
            "updated_at": now,
        }
    steps_data = [
        {"project_idx": 0, "name": "Infrastructure Assessment", "sequence_order": 1},
        {"project_idx": 0, "name": "Migration Planning", "sequence_order": 2},
        {"project_idx": 0, "name": "Data Transfer", "sequence_order": 3},
        {"project_idx": 1, "name": "API Design Review", "sequence_order": 1},
        {"project_idx": 1, "name": "Schema Definition", "sequence_order": 2},
        {"project_idx": 2, "name": "Model Training", "sequence_order": 1},
        {"project_idx": 2, "name": "Validation Testing", "sequence_order": 2},
        {"project_idx": 4, "name": "Requirements Gathering", "sequence_order": 1},
        {"project_idx": 4, "name": "System Design", "sequence_order": 2},
    ]
    step_ids = []
    for sd in steps_data:
        sid = str(uuid.uuid4())
        step_ids.append(sid)
        store["steps"][sid] = {
            "id": sid,
            "project_id": project_ids[sd["project_idx"]],
            "name": sd["name"],
            "description": f"Step for {sd['name']}",
            "sequence_order": sd["sequence_order"],
            "is_deleted": False,
            "created_at": now - timedelta(days=20),
            "updated_at": now,
        }
    tasks_data = [
        {"step_idx": 0, "task_type": "Review", "status": "pending"},
        {"step_idx": 1, "task_type": "Approval", "status": "pending"},
        {"step_idx": 2, "task_type": "Input Required", "status": "pending"},
        {"step_idx": 3, "task_type": "Review", "status": "pending"},
        {"step_idx": 4, "task_type": "Approval", "status": "completed"},
        {"step_idx": 5, "task_type": "Review", "status": "pending"},
        {"step_idx": 6, "task_type": "Input Required", "status": "pending"},
        {"step_idx": 7, "task_type": "Review", "status": "pending"},
        {"step_idx": 8, "task_type": "Approval", "status": "pending"},
    ]
    for i, td in enumerate(tasks_data):
        tid = str(uuid.uuid4())
        step = store["steps"][step_ids[td["step_idx"]]]
        project = store["projects"][step["project_id"]]
        client = store["clients"][project["client_id"]]
        completed_at = None
        if td["status"] == "completed":
            completed_at = now - timedelta(hours=2)
        store["worklist_tasks"][tid] = {
            "id": tid,
            "user_id": user_id,
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_id": step["id"],
            "step_name": step["name"],
            "task_type": td["task_type"],
            "status": td["status"],
            "assigned_at": now - timedelta(days=i + 1),
            "completed_at": completed_at,
            "created_at": now - timedelta(days=i + 1),
            "updated_at": now,
        }
    marketplace_data = [
        {"name": "Document Analyzer", "category": "ai_starter", "is_featured": True, "description": "AI-powered document analysis and extraction"},
        {"name": "Compliance Checker", "category": "ai_starter", "is_featured": True, "description": "Automated regulatory compliance verification"},
        {"name": "Project Dashboard", "category": "template", "is_featured": False, "description": "Customizable project tracking dashboard"},
        {"name": "Report Generator", "category": "tool", "is_featured": False, "description": "Automated report generation from data sources"},
        {"name": "Slack Integration", "category": "integration", "is_featured": True, "description": "Connect worklist tasks to Slack channels"},
    ]
    for md in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            "name": md["name"],
            "description": md["description"],
            "long_description": f"Detailed description for {md['name']}. This tool helps streamline your workflow.",
            "category": md["category"],
            "icon_url": None,
            "is_featured": md["is_featured"],
            "usage_count": 100 + hash(md["name"]) % 500,
            "instructions": f"To use {md['name']}, follow these steps: 1. Configure settings, 2. Run the tool.",
            "created_at": now - timedelta(days=60),
        }
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "project_id": project_ids[0],
        "title": "Cloud Migration Questions",
        "is_archived": False,
        "last_message_at": now - timedelta(hours=1),
        "created_at": now - timedelta(days=5),
        "updated_at": now,
    }
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key considerations for migrating to AWS?",
        "created_at": now - timedelta(hours=2),
    }
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Key considerations include: security compliance, data transfer costs, application compatibility, and team training.",
        "created_at": now - timedelta(hours=1),
    }
    notifications_data = [
        {"title": "New Task Assigned", "message": "You have been assigned to review Infrastructure Assessment", "type": "task_assigned"},
        {"title": "Task Completed", "message": "Schema Definition approval has been completed", "type": "task_completed"},
        {"title": "Project Update", "message": "Cloud Migration Initiative timeline has been updated", "type": "project_update"},
        {"title": "System Maintenance", "message": "Scheduled maintenance this weekend", "type": "system"},
    ]
    for i, nd in enumerate(notifications_data):
        nid = str(uuid.uuid4())
        store["notifications"][nid] = {
            "id": nid,
            "user_id": user_id,
            "title": nd["title"],
            "message": nd["message"],
            "notification_type": nd["type"],
            "is_read": i > 1,
            "entity_type": "task" if "task" in nd["type"] else None,
            "entity_id": None,
            "created_at": now - timedelta(hours=i * 3),
        }
    activities_data = [
        {"type": "task_assigned", "desc": "Task assigned: Infrastructure Assessment Review", "entity_type": "task"},
        {"type": "project_created", "desc": "Project created: Cloud Migration Initiative", "entity_type": "project"},
        {"type": "task_completed", "desc": "Task completed: Schema Definition Approval", "entity_type": "task"},
        {"type": "chat_message", "desc": "Message sent in: Cloud Migration Questions", "entity_type": "chat"},
    ]
    for i, ad in enumerate(activities_data):
        aid = str(uuid.uuid4())
        store["activity_logs"][aid] = {
            "id": aid,
            "user_id": user_id,
            "activity_type": ad["type"],
            "description": ad["desc"],
            "entity_type": ad["entity_type"],
            "entity_id": str(uuid.uuid4()),
            "created_at": now - timedelta(hours=i * 2),
        }