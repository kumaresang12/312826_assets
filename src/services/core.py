import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest, ChatUpdateRequest,
    UserProfileUpdateRequest,
)


# ===== User Services =====

def get_user_profile(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user_profile(store: dict[str, Any], user_id: str, data: UserProfileUpdateRequest) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["name", "avatar_url"]:
            user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user


# ===== Client Services =====

def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_client(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return _enrich_client(store, client)


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    return _enrich_client(store, client)


def delete_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    if client_id not in store["clients"]:
        return None
    
    projects_for_client = [p for p in store["projects"].values() if p.get("client_id") == client_id]
    if projects_for_client:
        return {"error": "Cannot delete client with associated projects"}
    
    del store["clients"][client_id]
    return {"success": True}


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ===== Project Services =====

def create_project(store: dict[str, Any], data: ProjectCreateRequest, user_id: str) -> dict:
    client = store["clients"].get(data.client_id)
    if not client:
        return {"error": "Client not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "description": data.description,
        "status": data.status or "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    _create_activity(store, user_id, "project_created", f"Created project '{data.name}'", "project", record_id, data.name)
    
    return _enrich_project(store, record, user_id)


def get_projects(store: dict[str, Any], user_id: str, search: str = None, client_id: str = None,
                 status: str = None, is_favorite: bool = None, sort_by: str = "updated_at",
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if is_favorite is not None:
        favorite_project_ids = {f["project_id"] for f in store["project_favorites"].values() if f.get("user_id") == user_id}
        if is_favorite:
            items = [i for i in items if i["id"] in favorite_project_ids]
        else:
            items = [i for i in items if i["id"] not in favorite_project_ids]
    
    sort_key = sort_by
    if sort_by == "client":
        for item in items:
            client = store["clients"].get(item.get("client_id"))
            item["_sort_client"] = client.get("name", "") if client else ""
        sort_key = "_sort_client"
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p, user_id) for p in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("order", 0))
    
    step_summaries = []
    total_tasks = 0
    total_completed = 0
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
        completed = sum(1 for t in tasks if t.get("status") == "completed")
        step_summaries.append({
            "id": step["id"],
            "name": step["name"],
            "order": step.get("order", 0),
            "task_count": len(tasks),
            "completed_task_count": completed,
        })
        total_tasks += len(tasks)
        total_completed += completed
    
    favorite_ids = {f["project_id"] for f in store["project_favorites"].values() if f.get("user_id") == user_id}
    
    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "client": {
            "id": client["id"] if client else "",
            "name": client["name"] if client else "",
        },
        "status": project.get("status", "active"),
        "is_favorite": project["id"] in favorite_ids,
        "steps": step_summaries,
        "task_count": total_tasks,
        "completed_task_count": total_completed,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"],
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "client_id":
            project[field] = value
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project, user_id)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    steps_to_delete = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in steps_to_delete:
        tasks_to_delete = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
        for task_id in tasks_to_delete:
            del store["tasks"][task_id]
        del store["steps"][step_id]
    
    favs_to_delete = [f["id"] for f in store["project_favorites"].values() if f.get("project_id") == project_id]
    for fav_id in favs_to_delete:
        del store["project_favorites"][fav_id]
    
    access_to_delete = [a["id"] for a in store["project_accesses"].values() if a.get("project_id") == project_id]
    for access_id in access_to_delete:
        del store["project_accesses"][access_id]
    
    del store["projects"][project_id]
    return True


def get_recent_projects(store: dict[str, Any], user_id: str, limit: int = 5) -> list:
    accesses = [a for a in store["project_accesses"].values() if a.get("user_id") == user_id]
    accesses.sort(key=lambda a: a.get("accessed_at") or datetime.min, reverse=True)
    
    seen = set()
    recent = []
    for access in accesses:
        pid = access.get("project_id")
        if pid not in seen:
            seen.add(pid)
            project = store["projects"].get(pid)
            if project:
                client = store["clients"].get(project.get("client_id"))
                favorite_ids = {f["project_id"] for f in store["project_favorites"].values() if f.get("user_id") == user_id}
                recent.append({
                    "id": project["id"],
                    "name": project["name"],
                    "client_name": client["name"] if client else "",
                    "is_favorite": project["id"] in favorite_ids,
                    "last_accessed_at": access.get("accessed_at"),
                })
        if len(recent) >= limit:
            break
    
    return recent


def toggle_project_favorite(store: dict[str, Any], user_id: str, project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    existing = None
    for fav_id, fav in store["project_favorites"].items():
        if fav.get("user_id") == user_id and fav.get("project_id") == project_id:
            existing = fav_id
            break
    
    if existing:
        del store["project_favorites"][existing]
    else:
        fav_id = str(uuid.uuid4())
        store["project_favorites"][fav_id] = {
            "id": fav_id,
            "user_id": user_id,
            "project_id": project_id,
            "created_at": datetime.utcnow(),
        }
    
    return _enrich_project(store, project, user_id)


def record_project_access(store: dict[str, Any], user_id: str, project_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project:
        return False
    
    existing = None
    for acc_id, acc in store["project_accesses"].items():
        if acc.get("user_id") == user_id and acc.get("project_id") == project_id:
            existing = acc_id
            break
    
    if existing:
        store["project_accesses"][existing]["accessed_at"] = datetime.utcnow()
    else:
        acc_id = str(uuid.uuid4())
        store["project_accesses"][acc_id] = {
            "id": acc_id,
            "user_id": user_id,
            "project_id": project_id,
            "accessed_at": datetime.utcnow(),
        }
    
    return True


def get_favorites(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    favorite_project_ids = {f["project_id"] for f in store["project_favorites"].values() if f.get("user_id") == user_id}
    items = [p for p in store["projects"].values() if p["id"] in favorite_project_ids]
    
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p, user_id) for p in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def _enrich_project(store: dict[str, Any], project: dict, user_id: str) -> dict:
    client = store["clients"].get(project.get("client_id"))
    
    steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
    total_tasks = 0
    completed_tasks = 0
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
        total_tasks += len(tasks)
        completed_tasks += sum(1 for t in tasks if t.get("status") == "completed")
    
    favorite_ids = {f["project_id"] for f in store["project_favorites"].values() if f.get("user_id") == user_id}
    
    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "client_id": project.get("client_id"),
        "client_name": client["name"] if client else "",
        "status": project.get("status", "active"),
        "is_favorite": project["id"] in favorite_ids,
        "task_count": total_tasks,
        "completed_task_count": completed_tasks,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"],
    }


# ===== Worklist Services =====

def get_worklist(store: dict[str, Any], user_id: str, search: str = None, status: str = None,
                 client_id: str = None, project_id: str = None, sort_by: str = "created_at",
                 order: str = "desc", page: int = 1, page_size: int = 10) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_to") == user_id]
    
    enriched_tasks = []
    for task in tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        enriched_tasks.append({
            "id": task["id"],
            "task_name": task["name"],
            "task_status": task.get("status", "pending"),
            "step_name": step["name"],
            "step_id": step["id"],
            "project_id": project["id"],
            "project_name": project["name"],
            "client_id": client["id"],
            "client_name": client["name"],
            "can_complete": task.get("status") != "completed",
            "created_at": task["created_at"],
            "completed_at": task.get("completed_at"),
        })
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [t for t in enriched_tasks if (
            search_lower in t["client_name"].lower() or
            search_lower in t["project_name"].lower() or
            search_lower in t["step_name"].lower() or
            search_lower in t["task_name"].lower()
        )]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t["task_status"] == status]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t["client_id"] == client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t["project_id"] == project_id]
    
    sort_field_map = {
        "client": "client_name",
        "project": "project_name",
        "step": "step_name",
        "task": "task_name",
        "status": "task_status",
        "created_at": "created_at",
    }
    sort_key = sort_field_map.get(sort_by, "created_at")
    
    reverse = (order == "desc")
    enriched_tasks.sort(key=lambda t: t.get(sort_key) or "", reverse=reverse)
    
    total = len(enriched_tasks)
    start = (page - 1) * page_size
    paginated = enriched_tasks[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def export_worklist(store: dict[str, Any], user_id: str) -> list:
    result = get_worklist(store, user_id, page_size=1000)
    return result["items"]


# ===== Task Services =====

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    step = store["steps"].get(task.get("step_id"))
    if not step:
        return None
    
    project = store["projects"].get(step.get("project_id"))
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    user = store["users"].get(task.get("assigned_to"))
    
    return {
        "id": task["id"],
        "name": task["name"],
        "status": task.get("status", "pending"),
        "description": task.get("description"),
        "step": {
            "id": step["id"],
            "name": step["name"],
            "order": step.get("order", 0),
        },
        "project": {
            "id": project["id"],
            "name": project["name"],
        },
        "client": {
            "id": client["id"],
            "name": client["name"],
        },
        "assigned_to": {
            "id": user["id"] if user else "",
            "name": user["name"] if user else "",
            "role": user["role"] if user else "",
        },
        "can_complete": task.get("status") != "completed",
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
        "completed_at": task.get("completed_at"),
    }


def complete_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    if task.get("status") == "completed":
        return {"error": "Task is already completed"}
    
    task["status"] = "completed"
    task["completed_at"] = datetime.utcnow()
    task["updated_at"] = datetime.utcnow()
    
    _create_activity(store, user_id, "task_completed", f"Completed task '{task['name']}'", "task", task_id, task["name"])
    
    return get_task(store, task_id)


# ===== Chat Services =====

def create_chat(store: dict[str, Any], user_id: str, data: Optional[ChatCreateRequest] = None) -> dict:
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    title = None
    if data and data.title:
        title = data.title
    elif data and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": title,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat
    
    if data and data.initial_message:
        _create_message(store, chat_id, "user", data.initial_message)
        _create_message(store, chat_id, "assistant", f"Thank you for your message. I understand you want to discuss: {data.initial_message[:100]}. How can I help you further?")
        chat["updated_at"] = datetime.utcnow()
    
    _create_activity(store, user_id, "chat_started", f"Started chat '{title or 'New Chat'}'", "chat", chat_id, title)
    
    return _enrich_chat(store, chat)


def get_chats(store: dict[str, Any], user_id: str, is_archived: bool = False, search: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id and c.get("is_archived", False) == is_archived]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if i.get("title") and search_lower in i["title"].lower()]
    
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_chat(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_recent_chats(store: dict[str, Any], user_id: str, limit: int = 5) -> list:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id and not c.get("is_archived", False)]
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    
    recent = []
    for chat in items[:limit]:
        messages = [m for m in store["messages"].values() if m.get("chat_id") == chat["id"]]
        messages.sort(key=lambda m: m.get("created_at") or datetime.min, reverse=True)
        last_preview = None
        if messages:
            last_preview = messages[0]["content"][:100] + ("..." if len(messages[0]["content"]) > 100 else "")
        recent.append({
            "id": chat["id"],
            "title": chat.get("title"),
            "is_archived": chat.get("is_archived", False),
            "last_message_preview": last_preview,
            "updated_at": chat["updated_at"],
        })
    
    return recent


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    return {
        "id": chat["id"],
        "title": chat.get("title"),
        "is_archived": chat.get("is_archived", False),
        "messages": messages,
        "created_at": chat["created_at"],
        "updated_at": chat["updated_at"],
    }


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    
    return _enrich_chat(store, chat)


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    messages_to_delete = [m["id"] for m in store["messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in messages_to_delete:
        del store["messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat["is_archived"] = not chat.get("is_archived", False)
    chat["updated_at"] = datetime.utcnow()
    
    return _enrich_chat(store, chat)


def send_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    user_msg = _create_message(store, chat_id, "user", content)
    
    ai_response = f"I've received your message: '{content[:100]}'. Let me help you with that. Based on your input, I suggest checking the worklist for related tasks or exploring the marketplace for relevant tools."
    assistant_msg = _create_message(store, chat_id, "assistant", ai_response)
    
    chat["updated_at"] = datetime.utcnow()
    
    if not chat.get("title"):
        chat["title"] = content[:50] + ("..." if len(content) > 50 else "")
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


def _create_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    msg_id = str(uuid.uuid4())
    now = datetime.utcnow()
    msg = {
        "id": msg_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["messages"][msg_id] = msg
    return msg


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["messages"].values() if m.get("chat_id") == chat["id"])
    return {
        "id": chat["id"],
        "title": chat.get("title"),
        "is_archived": chat.get("is_archived", False),
        "message_count": message_count,
        "created_at": chat["created_at"],
        "updated_at": chat["updated_at"],
    }


# ===== Dashboard Services =====

def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t.get("assigned_to") == user_id]
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    input_required_tasks = sum(1 for t in tasks if t.get("status") == "input_required")
    
    tasks_by_status = {}
    for task in tasks:
        status = task.get("status", "pending")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1
    
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    
    week_start = datetime.utcnow() - timedelta(days=datetime.utcnow().weekday())
    week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
    tasks_completed_this_week = sum(
        1 for t in tasks
        if t.get("status") == "completed" and t.get("completed_at") and t["completed_at"] >= week_start
    )
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "input_required_tasks": input_required_tasks,
        "active_projects": active_projects,
        "tasks_by_status": tasks_by_status,
        "tasks_completed_this_week": tasks_completed_this_week,
        "tasks_due_today": 0,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> list:
    activities = [a for a in store["activities"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return activities[:limit]


def _create_activity(store: dict[str, Any], user_id: str, activity_type: str, description: str,
                     entity_type: str = None, entity_id: str = None, entity_name: str = None) -> dict:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    activity = {
        "id": activity_id,
        "user_id": user_id,
        "type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["activities"][activity_id] = activity
    return activity


# ===== Marketplace Services =====

def get_marketplace_items(store: dict[str, Any], user_id: str, search: str = None, category: str = None,
                          sort_by: str = "popularity", order: str = "desc", page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower() or
            search_lower in i.get("description_short", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    sort_field_map = {
        "name": "name",
        "popularity": "install_count",
        "created_at": "created_at",
        "rating": "rating",
    }
    sort_key = sort_field_map.get(sort_by, "install_count")
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or 0, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_marketplace_item(store, i, user_id) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str, user_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    installed_project_ids = {
        i["project_id"] for i in store["marketplace_installations"].values()
        if i.get("item_id") == item_id and i.get("user_id") == user_id
    }
    
    return {
        "id": item["id"],
        "name": item["name"],
        "category": item.get("category"),
        "description": item.get("description", ""),
        "description_short": item.get("description_short", ""),
        "icon_url": item.get("icon_url"),
        "screenshots": item.get("screenshots", []),
        "install_count": item.get("install_count", 0),
        "rating": item.get("rating", 0.0),
        "review_count": item.get("review_count", 0),
        "features": item.get("features", []),
        "requirements": item.get("requirements", []),
        "version": item.get("version"),
        "author": item.get("author"),
        "is_installed": len(installed_project_ids) > 0,
        "created_at": item["created_at"],
        "updated_at": item["updated_at"],
    }


def install_marketplace_item(store: dict[str, Any], item_id: str, user_id: str, project_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for inst in store["marketplace_installations"].values():
        if inst.get("item_id") == item_id and inst.get("project_id") == project_id:
            return {"error": "Item is already installed on this project"}
    
    install_id = str(uuid.uuid4())
    now = datetime.utcnow()
    installation = {
        "id": install_id,
        "item_id": item_id,
        "project_id": project_id,
        "user_id": user_id,
        "installed_at": now,
    }
    store["marketplace_installations"][install_id] = installation
    
    item["install_count"] = item.get("install_count", 0) + 1
    
    return {
        "id": install_id,
        "item_id": item_id,
        "item_name": item["name"],
        "project_id": project_id,
        "project_name": project["name"],
        "installed_at": now,
    }


def _enrich_marketplace_item(store: dict[str, Any], item: dict, user_id: str) -> dict:
    installed = any(
        i.get("item_id") == item["id"] and i.get("user_id") == user_id
        for i in store["marketplace_installations"].values()
    )
    return {
        "id": item["id"],
        "name": item["name"],
        "category": item.get("category"),
        "description_short": item.get("description_short", ""),
        "icon_url": item.get("icon_url"),
        "install_count": item.get("install_count", 0),
        "rating": item.get("rating", 0.0),
        "is_installed": installed,
    }


# ===== Seed Data =====

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    # Create default user
    user_id = "11111111-1111-1111-1111-111111111111"
    store["users"][user_id] = {
        "id": user_id,
        "name": "Alex Johnson",
        "email": "alex.johnson@example.com",
        "role": "Senior Analyst",
        "avatar_url": None,
        "created_at": now - timedelta(days=90),
        "updated_at": now,
        "last_login": now,
    }
    
    # Create clients
    clients = [
        {"name": "Acme Corporation", "description": "Global manufacturing and technology company"},
        {"name": "TechVentures Inc", "description": "Venture capital firm focused on tech startups"},
        {"name": "Global Finance Partners", "description": "International financial services provider"},
        {"name": "Healthcare Solutions Ltd", "description": "Healthcare technology and consulting"},
    ]
    
    client_ids = []
    for i, c in enumerate(clients):
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {
            "id": cid,
            "name": c["name"],
            "description": c["description"],
            "created_at": now - timedelta(days=60 - i * 10),
            "updated_at": now - timedelta(days=30 - i * 5),
        }
    
    # Create projects
    projects = [
        {"name": "Q4 Financial Audit", "client_idx": 0, "status": "active"},
        {"name": "Digital Transformation Initiative", "client_idx": 1, "status": "active"},
        {"name": "Risk Assessment Review", "client_idx": 2, "status": "on_hold"},
        {"name": "Compliance Modernization", "client_idx": 3, "status": "active"},
        {"name": "Annual Report Preparation", "client_idx": 0, "status": "completed"},
    ]
    
    project_ids = []
    for i, p in enumerate(projects):
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {
            "id": pid,
            "name": p["name"],
            "client_id": client_ids[p["client_idx"]],
            "description": f"Project description for {p['name']}",
            "status": p["status"],
            "created_at": now - timedelta(days=45 - i * 5),
            "updated_at": now - timedelta(days=10 - i),
        }
    
    # Create steps for each project
    step_names = ["Data Collection", "Analysis", "Review", "Approval", "Finalization"]
    step_ids = []
    for pid in project_ids:
        for j, sname in enumerate(step_names):
            sid = str(uuid.uuid4())
            step_ids.append(sid)
            store["steps"][sid] = {
                "id": sid,
                "project_id": pid,
                "name": sname,
                "order": j + 1,
                "created_at": now - timedelta(days=40),
                "updated_at": now - timedelta(days=5),
            }
    
    # Create tasks
    task_templates = [
        {"name": "Gather financial documents", "status": "completed"},
        {"name": "Review quarterly statements", "status": "in_review"},
        {"name": "Verify compliance checklist", "status": "input_required"},
        {"name": "Prepare executive summary", "status": "pending"},
        {"name": "Final approval sign-off", "status": "approval"},
    ]
    
    task_count = 0
    for sid in step_ids[:15]:
        template = task_templates[task_count % len(task_templates)]
        tid = str(uuid.uuid4())
        completed_at = now - timedelta(days=2) if template["status"] == "completed" else None
        store["tasks"][tid] = {
            "id": tid,
            "step_id": sid,
            "assigned_to": user_id,
            "name": template["name"],
            "description": f"Detailed description for: {template['name']}",
            "status": template["status"],
            "created_at": now - timedelta(days=30 - task_count),
            "updated_at": now - timedelta(days=5),
            "completed_at": completed_at,
        }
        task_count += 1
    
    # Add project favorites
    fav_id = str(uuid.uuid4())
    store["project_favorites"][fav_id] = {
        "id": fav_id,
        "user_id": user_id,
        "project_id": project_ids[0],
        "created_at": now - timedelta(days=10),
    }
    
    fav_id2 = str(uuid.uuid4())
    store["project_favorites"][fav_id2] = {
        "id": fav_id2,
        "user_id": user_id,
        "project_id": project_ids[1],
        "created_at": now - timedelta(days=5),
    }
    
    # Add project accesses
    for i, pid in enumerate(project_ids[:3]):
        acc_id = str(uuid.uuid4())
        store["project_accesses"][acc_id] = {
            "id": acc_id,
            "user_id": user_id,
            "project_id": pid,
            "accessed_at": now - timedelta(hours=i * 2),
        }
    
    # Create chats
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": user_id,
        "title": "Help with financial analysis",
        "is_archived": False,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }
    
    msg1_id = str(uuid.uuid4())
    store["messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "How do I run a variance analysis on the Q4 data?",
        "created_at": now - timedelta(hours=3),
    }
    
    msg2_id = str(uuid.uuid4())
    store["messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "To run a variance analysis on Q4 data, you'll want to compare actual results against budgeted figures. Start by gathering your actual revenue and expense data, then calculate the difference from your projections.",
        "created_at": now - timedelta(hours=2),
    }
    
    chat_id2 = str(uuid.uuid4())
    store["chats"][chat_id2] = {
        "id": chat_id2,
        "user_id": user_id,
        "title": "Compliance requirements question",
        "is_archived": True,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create marketplace items
    marketplace_items = [
        {
            "name": "Advanced Analytics Dashboard",
            "category": "analytics",
            "description": "Comprehensive analytics dashboard with real-time data visualization, trend analysis, and customizable reports. Perfect for financial analysis and performance tracking.",
            "description_short": "Real-time analytics and data visualization",
            "features": ["Real-time data sync", "Custom dashboards", "Export to PDF/Excel"],
            "requirements": ["Active project", "Data access permissions"],
            "version": "2.1.0",
            "author": "AIRE Team",
            "install_count": 1250,
            "rating": 4.8,
            "review_count": 89,
        },
        {
            "name": "Automated Workflow Engine",
            "category": "automation",
            "description": "Streamline your processes with automated workflows. Set triggers, conditions, and actions to automate repetitive tasks.",
            "description_short": "Automate repetitive tasks and workflows",
            "features": ["Drag-and-drop builder", "Conditional logic", "Email notifications"],
            "requirements": ["Admin privileges"],
            "version": "1.5.2",
            "author": "AIRE Team",
            "install_count": 890,
            "rating": 4.5,
            "review_count": 62,
        },
        {
            "name": "Document Intelligence",
            "category": "ai_assistant",
            "description": "AI-powered document analysis and extraction. Automatically extract key information from financial documents, contracts, and reports.",
            "description_short": "AI document analysis and data extraction",
            "features": ["OCR processing", "Key data extraction", "Multi-language support"],
            "requirements": ["Document upload access"],
            "version": "3.0.1",
            "author": "AIRE Labs",
            "install_count": 2100,
            "rating": 4.9,
            "review_count": 156,
        },
        {
            "name": "Compliance Checker",
            "category": "workflow",
            "description": "Automated compliance verification against regulatory requirements. Stay compliant with real-time monitoring and alerts.",
            "description_short": "Automated regulatory compliance verification",
            "features": ["Rule engine", "Compliance reports", "Alert system"],
            "requirements": ["Compliance module enabled"],
            "version": "1.2.0",
            "author": "AIRE Compliance",
            "install_count": 675,
            "rating": 4.6,
            "review_count": 41,
        },
        {
            "name": "Report Generator Pro",
            "category": "reporting",
            "description": "Generate professional reports with customizable templates. Support for financial statements, audit reports, and management summaries.",
            "description_short": "Professional report generation with templates",
            "features": ["Template library", "Brand customization", "Scheduled reports"],
            "requirements": ["Report access"],
            "version": "2.0.0",
            "author": "AIRE Reports",
            "install_count": 1560,
            "rating": 4.7,
            "review_count": 98,
        },
    ]
    
    for item in marketplace_items:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "name": item["name"],
            "category": item["category"],
            "description": item["description"],
            "description_short": item["description_short"],
            "icon_url": None,
            "screenshots": [],
            "features": item["features"],
            "requirements": item["requirements"],
            "version": item["version"],
            "author": item["author"],
            "install_count": item["install_count"],
            "rating": item["rating"],
            "review_count": item["review_count"],
            "created_at": now - timedelta(days=90),
            "updated_at": now - timedelta(days=10),
        }
    
    # Create activities
    activities = [
        {"type": "task_completed", "desc": "Completed task 'Gather financial documents'", "entity_type": "task"},
        {"type": "project_created", "desc": "Created project 'Q4 Financial Audit'", "entity_type": "project"},
        {"type": "chat_started", "desc": "Started chat 'Help with financial analysis'", "entity_type": "chat"},
        {"type": "task_assigned", "desc": "Assigned to task 'Review quarterly statements'", "entity_type": "task"},
    ]
    
    for i, act in enumerate(activities):
        aid = str(uuid.uuid4())
        store["activities"][aid] = {
            "id": aid,
            "user_id": user_id,
            "type": act["type"],
            "description": act["desc"],
            "entity_type": act["entity_type"],
            "entity_id": str(uuid.uuid4()),
            "entity_name": act["desc"].split("'")[1] if "'" in act["desc"] else None,
            "created_at": now - timedelta(hours=i * 6),
        }