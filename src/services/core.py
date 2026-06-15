import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Tuple
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    ChatCreate, ChatUpdate
)


# ==================== CLIENTS ====================

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return {**record, "project_count": 0}


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    for item in items:
        item["project_count"] = sum(1 for p in store["projects"].values() if p.get("client_id") == item["id"])
    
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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return {**client, "project_count": project_count}


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    return {**record, "project_count": project_count}


def delete_client(store: dict[str, Any], client_id: str) -> Tuple[bool, Optional[str]]:
    if client_id not in store["clients"]:
        return False, "not_found"
    
    has_projects = any(p.get("client_id") == client_id for p in store["projects"].values())
    if has_projects:
        return False, "Client has associated projects and cannot be deleted"
    
    del store["clients"][client_id]
    return True, None


# ==================== PROJECTS ====================

def create_project(store: dict[str, Any], data: ProjectCreate, user_id: str) -> Tuple[Optional[dict], Optional[str]]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None, "Client not found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    is_favorite = any(
        f.get("user_id") == user_id and f.get("project_id") == record_id
        for f in store["favorites"].values()
    )
    
    return {
        **record,
        "client_name": client["name"],
        "is_favorite": is_favorite
    }, None


def get_projects(store: dict[str, Any], user_id: str, search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "client_name":
        items.sort(key=lambda i: store["clients"].get(i.get("client_id"), {}).get("name", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        client = store["clients"].get(item.get("client_id"), {})
        is_favorite = any(
            f.get("user_id") == user_id and f.get("project_id") == item["id"]
            for f in store["favorites"].values()
        )
        result_items.append({
            **item,
            "client_name": client.get("name", ""),
            "is_favorite": is_favorite
        })
    
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"), {})
    is_favorite = any(
        f.get("user_id") == user_id and f.get("project_id") == project_id
        for f in store["favorites"].values()
    )
    
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    step_ids = [s["id"] for s in steps]
    
    tasks = [t for t in store["worklist_tasks"].values() if t.get("step_id") in step_ids]
    task_count = len(tasks)
    completed_task_count = sum(1 for t in tasks if t.get("status") == "Completed")
    
    return {
        **project,
        "client_name": client.get("name", ""),
        "is_favorite": is_favorite,
        "task_count": task_count,
        "completed_task_count": completed_task_count
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate, user_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    client = store["clients"].get(record.get("client_id"), {})
    is_favorite = any(
        f.get("user_id") == user_id and f.get("project_id") == project_id
        for f in store["favorites"].values()
    )
    
    return {
        **record,
        "client_name": client.get("name", ""),
        "is_favorite": is_favorite
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    
    tasks_to_delete = [t_id for t_id, t in store["worklist_tasks"].items() if t.get("step_id") in step_ids]
    for task_id in tasks_to_delete:
        del store["worklist_tasks"][task_id]
    
    for step_id in step_ids:
        del store["steps"][step_id]
    
    favs_to_delete = [f_id for f_id, f in store["favorites"].items() if f.get("project_id") == project_id]
    for fav_id in favs_to_delete:
        del store["favorites"][fav_id]
    
    del store["projects"][project_id]
    return True


# ==================== WORKLIST TASKS ====================

def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id"), {})
    project = store["projects"].get(step.get("project_id"), {})
    client = store["clients"].get(project.get("client_id"), {})
    
    return {
        **task,
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("name", ""),
        "step_name": step.get("name", "")
    }


def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: list = None, project_ids: list = None,
                       task_types: list = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_user_id") == user_id]
    
    enriched = []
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
        
        enriched_task = {
            **task,
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_name": step["name"]
        }
        enriched.append(enriched_task)
    
    if search:
        search_lower = search.lower()
        enriched = [t for t in enriched if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    if client_ids:
        enriched = [t for t in enriched if t.get("client_id") in client_ids]
    
    if project_ids:
        enriched = [t for t in enriched if t.get("project_id") in project_ids]
    
    if task_types:
        enriched = [t for t in enriched if t.get("task_type") in task_types]
    
    if status:
        enriched = [t for t in enriched if t.get("status") == status]
    
    reverse = (order == "desc")
    sort_key = sort_by
    if sort_by == "popularity":
        sort_key = "assigned_at"
    enriched.sort(key=lambda t: t.get(sort_key) or "", reverse=reverse)
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                                client_ids: list = None, project_ids: list = None,
                                task_types: list = None, clients_per_page: int = 10) -> dict:
    result = get_worklist_tasks(store, user_id, search, client_ids, project_ids, task_types,
                                 None, "assigned_at", "desc", 1, 10000)
    all_tasks = result["items"]
    
    clients_dict = {}
    for task in all_tasks:
        client_id = task["client_id"]
        if client_id not in clients_dict:
            clients_dict[client_id] = {
                "client_id": client_id,
                "client_name": task["client_name"],
                "projects": {}
            }
        
        project_id = task["project_id"]
        if project_id not in clients_dict[client_id]["projects"]:
            clients_dict[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task["project_name"],
                "tasks": []
            }
        
        clients_dict[client_id]["projects"][project_id]["tasks"].append(task)
    
    client_groups = []
    for client_data in list(clients_dict.values())[:clients_per_page]:
        project_groups = []
        for proj_data in client_data["projects"].values():
            step_ids = set(t["step_id"] for t in proj_data["tasks"])
            project_groups.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(step_ids),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"]
            })
        
        client_groups.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(project_groups),
            "task_count": sum(pg["task_count"] for pg in project_groups),
            "projects": project_groups
        })
    
    return {
        "clients": client_groups,
        "total_tasks": len(all_tasks),
        "total_clients": len(clients_dict)
    }


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    return _enrich_task(store, task)


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    if status == "Completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    
    return _enrich_task(store, task)


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_user_id") == user_id]
    
    client_ids = set()
    project_ids = set()
    task_types = set()
    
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
        
        client_ids.add(client["id"])
        project_ids.add(project["id"])
        task_types.add(task.get("task_type"))
    
    clients = [{"id": c_id, "name": store["clients"][c_id]["name"]} for c_id in client_ids if c_id in store["clients"]]
    projects = [{"id": p_id, "name": store["projects"][p_id]["name"]} for p_id in project_ids if p_id in store["projects"]]
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": list(task_types)
    }


# ==================== FAVORITES ====================

def add_project_to_favorites(store: dict[str, Any], user_id: str, project_id: str) -> Tuple[Optional[dict], Optional[str]]:
    project = store["projects"].get(project_id)
    if not project:
        return None, "not_found"
    
    existing = any(
        f.get("user_id") == user_id and f.get("project_id") == project_id
        for f in store["favorites"].values()
    )
    if existing:
        return None, "Project is already in favorites"
    
    client = store["clients"].get(project.get("client_id"), {})
    
    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "project_id": project_id,
        "added_at": now
    }
    store["favorites"][fav_id] = favorite
    
    return {
        "id": fav_id,
        "project_id": project_id,
        "project_name": project.get("name", ""),
        "client_name": client.get("name", ""),
        "added_at": now
    }, None


def remove_project_from_favorites(store: dict[str, Any], user_id: str, project_id: str) -> bool:
    fav_to_delete = None
    for fav_id, fav in store["favorites"].items():
        if fav.get("user_id") == user_id and fav.get("project_id") == project_id:
            fav_to_delete = fav_id
            break
    
    if not fav_to_delete:
        return False
    
    del store["favorites"][fav_to_delete]
    return True


def get_favorites(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    favorites.sort(key=lambda f: f.get("added_at") or datetime.min, reverse=True)
    
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]
    
    result_items = []
    for fav in paginated:
        project = store["projects"].get(fav.get("project_id"), {})
        client = store["clients"].get(project.get("client_id"), {})
        result_items.append({
            "id": fav["id"],
            "project_id": fav["project_id"],
            "project_name": project.get("name", ""),
            "client_name": client.get("name", ""),
            "added_at": fav["added_at"]
        })
    
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


# ==================== DASHBOARD ====================

def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_user_id") == user_id]
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "Completed")
    pending_tasks = total_tasks - completed_tasks
    
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    projects = list(store["projects"].values())
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p.get("status") == "Active")
    
    total_clients = len(store["clients"])
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [a for a in store["activity_logs"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a.get("occurred_at") or datetime.min, reverse=True)
    
    return {"items": activities[:limit]}


# ==================== MARKETPLACE ====================

def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          sort_by: str = "popularity", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ==================== CHATS ====================

def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> Tuple[Optional[dict], Optional[str]]:
    if data.project_id:
        project = store["projects"].get(data.project_id)
        if not project:
            return None, "Project not found"
    
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "project_id": data.project_id,
        "title": data.title,
        "is_archived": False,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][chat_id] = chat
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id, {})
        project_name = project.get("name")
    
    return {
        **chat,
        "project_name": project_name,
        "message_count": 0,
        "last_message_at": None
    }, None


def get_chats(store: dict[str, Any], user_id: str, project_id: str = None,
              is_archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    chats = [c for c in chats if c.get("is_archived", False) == is_archived]
    
    if project_id:
        chats = [c for c in chats if c.get("project_id") == project_id]
    
    chats.sort(key=lambda c: c.get("updated_at") or datetime.min, reverse=True)
    
    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]
    
    result_items = []
    for chat in paginated:
        messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]]
        message_count = len(messages)
        last_message_at = max((m.get("created_at") for m in messages), default=None) if messages else None
        
        project_name = None
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"], {})
            project_name = project.get("name")
        
        result_items.append({
            **chat,
            "project_name": project_name,
            "message_count": message_count,
            "last_message_at": last_message_at
        })
    
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"], {})
        project_name = project.get("name")
    
    return {
        **chat,
        "project_name": project_name,
        "messages": messages
    }


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    message_count = len(messages)
    last_message_at = max((m.get("created_at") for m in messages), default=None) if messages else None
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"], {})
        project_name = project.get("name")
    
    return {
        **chat,
        "project_name": project_name,
        "message_count": message_count,
        "last_message_at": last_message_at
    }


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    messages_to_delete = [m_id for m_id, m in store["chat_messages"].items() if m.get("chat_id") == chat_id]
    for msg_id in messages_to_delete:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    message_count = len(messages)
    last_message_at = max((m.get("created_at") for m in messages), default=None) if messages else None
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"], {})
        project_name = project.get("name")
    
    return {
        **chat,
        "project_name": project_name,
        "message_count": message_count,
        "last_message_at": last_message_at
    }


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Tuple[Optional[dict], Optional[str]]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None, "Chat not found"
    
    now = datetime.utcnow()
    
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now
    }
    store["chat_messages"][user_msg_id] = user_message
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_content = f"Thank you for your message. I've received your query about: '{content[:50]}...'. How can I help you further?"
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_content,
        "created_at": now + timedelta(milliseconds=100)
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    chat["updated_at"] = now
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message
    }, None


# ==================== USERS ====================

def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if user:
        return user
    
    return {
        "id": user_id,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": datetime.utcnow()
    }


# ==================== NOTIFICATIONS ====================

def get_notifications(store: dict[str, Any], user_id: str, is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    notifications = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if is_read is not None:
        notifications = [n for n in notifications if n.get("is_read", False) == is_read]
    
    notifications.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() 
                       if n.get("user_id") == user_id and not n.get("is_read", False))
    
    total = len(notifications)
    start = (page - 1) * page_size
    paginated = notifications[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        },
        "unread_count": unread_count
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
        if notification.get("user_id") == user_id and not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return count


def get_notification_count(store: dict[str, Any], user_id: str) -> int:
    return sum(1 for n in store["notifications"].values() 
               if n.get("user_id") == user_id and not n.get("is_read", False))


# ==================== SEED DATA ====================

def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    default_user_id = "00000000-0000-0000-0000-000000000001"
    
    user = {
        "id": default_user_id,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now
    }
    store["users"][default_user_id] = user
    
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    clients = [
        {"id": client1_id, "name": "Acme Corporation", "description": "Global technology solutions provider", 
         "industry": "Technology", "contact_email": "contact@acme.com", "created_at": now, "updated_at": now},
        {"id": client2_id, "name": "GlobalTech Industries", "description": "Manufacturing and engineering firm",
         "industry": "Manufacturing", "contact_email": "info@globaltech.com", "created_at": now, "updated_at": now},
        {"id": client3_id, "name": "Pinnacle Financial", "description": "Financial services and consulting",
         "industry": "Finance", "contact_email": "support@pinnacle.com", "created_at": now, "updated_at": now},
    ]
    for client in clients:
        store["clients"][client["id"]] = client
    
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    projects = [
        {"id": project1_id, "name": "Digital Transformation Initiative", "client_id": client1_id,
         "description": "Complete digital transformation of legacy systems", "status": "Active",
         "start_date": (now - timedelta(days=30)).date(), "end_date": (now + timedelta(days=180)).date(),
         "created_at": now, "updated_at": now},
        {"id": project2_id, "name": "Cloud Migration Project", "client_id": client1_id,
         "description": "Migration of on-premise infrastructure to cloud", "status": "Active",
         "start_date": (now - timedelta(days=15)).date(), "end_date": (now + timedelta(days=90)).date(),
         "created_at": now, "updated_at": now},
        {"id": project3_id, "name": "ERP Implementation", "client_id": client2_id,
         "description": "Enterprise resource planning system implementation", "status": "On Hold",
         "start_date": (now - timedelta(days=60)).date(), "end_date": (now + timedelta(days=120)).date(),
         "created_at": now, "updated_at": now},
        {"id": project4_id, "name": "Risk Assessment Framework", "client_id": client3_id,
         "description": "Development of comprehensive risk assessment framework", "status": "Active",
         "start_date": now.date(), "end_date": (now + timedelta(days=60)).date(),
         "created_at": now, "updated_at": now},
    ]
    for project in projects:
        store["projects"][project["id"]] = project
    
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    steps = [
        {"id": step1_id, "name": "Requirements Gathering", "project_id": project1_id,
         "description": "Gather and document requirements", "order_index": 1, "created_at": now, "updated_at": now},
        {"id": step2_id, "name": "Architecture Design", "project_id": project1_id,
         "description": "Design system architecture", "order_index": 2, "created_at": now, "updated_at": now},
        {"id": step3_id, "name": "Infrastructure Setup", "project_id": project2_id,
         "description": "Setup cloud infrastructure", "order_index": 1, "created_at": now, "updated_at": now},
        {"id": step4_id, "name": "Data Migration Planning", "project_id": project3_id,
         "description": "Plan data migration strategy", "order_index": 1, "created_at": now, "updated_at": now},
        {"id": step5_id, "name": "Risk Analysis", "project_id": project4_id,
         "description": "Analyze and document risks", "order_index": 1, "created_at": now, "updated_at": now},
    ]
    for step in steps:
        store["steps"][step["id"]] = step
    
    tasks = [
        {"id": str(uuid.uuid4()), "step_id": step1_id, "assigned_user_id": default_user_id,
         "task_type": "Review", "status": "Mark as Completed", "assigned_at": now - timedelta(days=5),
         "completed_at": None, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "step_id": step1_id, "assigned_user_id": default_user_id,
         "task_type": "Approval", "status": "Mark as Completed", "assigned_at": now - timedelta(days=3),
         "completed_at": None, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "step_id": step2_id, "assigned_user_id": default_user_id,
         "task_type": "Input Required", "status": "Mark as Completed", "assigned_at": now - timedelta(days=2),
         "completed_at": None, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "step_id": step3_id, "assigned_user_id": default_user_id,
         "task_type": "Review", "status": "Completed", "assigned_at": now - timedelta(days=7),
         "completed_at": now - timedelta(days=1), "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "step_id": step4_id, "assigned_user_id": default_user_id,
         "task_type": "Approval", "status": "Mark as Completed", "assigned_at": now - timedelta(days=1),
         "completed_at": None, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "step_id": step5_id, "assigned_user_id": default_user_id,
         "task_type": "Review", "status": "Mark as Completed", "assigned_at": now,
         "completed_at": None, "created_at": now, "updated_at": now},
    ]
    for task in tasks:
        store["worklist_tasks"][task["id"]] = task
    
    fav_id = str(uuid.uuid4())
    store["favorites"][fav_id] = {
        "id": fav_id,
        "user_id": default_user_id,
        "project_id": project1_id,
        "added_at": now
    }
    
    marketplace_items = [
        {"id": str(uuid.uuid4()), "name": "Project Kickoff Template", "description": "Comprehensive template for project kickoff meetings",
         "long_description": "This template includes agenda items, stakeholder mapping, risk identification sections, and timeline planning tools.",
         "category": "Template", "icon_url": None, "popularity_score": 150, "features": ["Agenda Builder", "Stakeholder Matrix", "Risk Log"],
         "version": "2.1.0", "documentation_url": "https://docs.example.com/kickoff", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Agile Sprint Accelerator", "description": "Tools and templates for agile sprint planning",
         "long_description": "Complete toolkit for running efficient agile sprints including burndown charts, retrospective templates, and velocity tracking.",
         "category": "Accelerator", "icon_url": None, "popularity_score": 230, "features": ["Burndown Charts", "Velocity Tracking", "Retro Templates"],
         "version": "3.0.0", "documentation_url": "https://docs.example.com/agile", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Time Tracking Tool", "description": "Integrated time tracking for project tasks",
         "long_description": "Track time spent on tasks with automatic reports and billing integration.",
         "category": "Tool", "icon_url": None, "popularity_score": 180, "features": ["Auto Reports", "Billing Integration", "Team Views"],
         "version": "1.5.0", "documentation_url": "https://docs.example.com/timetrack", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Slack Integration", "description": "Connect your workspace with Slack notifications",
         "long_description": "Receive real-time notifications in Slack channels for task assignments, completions, and project updates.",
         "category": "Integration", "icon_url": None, "popularity_score": 320, "features": ["Real-time Notifications", "Channel Routing", "Custom Triggers"],
         "version": "2.0.0", "documentation_url": "https://docs.example.com/slack", "created_at": now, "updated_at": now},
    ]
    for item in marketplace_items:
        store["marketplace_items"][item["id"]] = item
    
    notifications = [
        {"id": str(uuid.uuid4()), "user_id": default_user_id, "title": "New Task Assigned",
         "message": "You have been assigned a new review task for Requirements Gathering",
         "notification_type": "task_assigned", "is_read": False, "entity_type": "task",
         "entity_id": tasks[0]["id"], "created_at": now - timedelta(hours=2)},
        {"id": str(uuid.uuid4()), "user_id": default_user_id, "title": "Task Completed",
         "message": "Infrastructure Setup review has been marked as completed",
         "notification_type": "task_completed", "is_read": True, "entity_type": "task",
         "entity_id": tasks[3]["id"], "created_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "user_id": default_user_id, "title": "System Maintenance",
         "message": "Scheduled maintenance window tonight from 2-4 AM UTC",
         "notification_type": "system", "is_read": False, "entity_type": None,
         "entity_id": None, "created_at": now - timedelta(hours=5)},
    ]
    for notification in notifications:
        store["notifications"][notification["id"]] = notification
    
    activities = [
        {"id": str(uuid.uuid4()), "user_id": default_user_id, "activity_type": "task_assigned",
         "description": "Task assigned: Review Requirements Gathering", "entity_type": "task",
         "entity_id": tasks[0]["id"], "occurred_at": now - timedelta(hours=2)},
        {"id": str(uuid.uuid4()), "user_id": default_user_id, "activity_type": "task_completed",
         "description": "Task completed: Review Infrastructure Setup", "entity_type": "task",
         "entity_id": tasks[3]["id"], "occurred_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "user_id": default_user_id, "activity_type": "project_created",
         "description": "Project created: Digital Transformation Initiative", "entity_type": "project",
         "entity_id": project1_id, "occurred_at": now - timedelta(days=30)},
    ]
    for activity in activities:
        store["activity_logs"][activity["id"]] = activity