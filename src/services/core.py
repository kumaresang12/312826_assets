import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    ChatCreate, ChatUpdate,
    FavoriteCreate,
)
from src.database import get_store


# ==================== CLIENTS ====================

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "industry": data.industry,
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
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_client(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    
    has_projects = any(p.get("client_id") == client_id for p in store["projects"].values())
    if has_projects:
        return "has_projects"
    
    del store["clients"][client_id]
    return "deleted"


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client["id"])
    return {**client, "project_count": project_count}


# ==================== PROJECTS ====================

def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        "client_id": data.client_id,
        "name": data.name,
        "description": data.description,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    _log_activity(store, "00000000-0000-0000-0000-000000000001", "project_created", 
                  f"Project '{data.name}' created", "project", record_id)
    
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    client = store["clients"].get(record.get("client_id"))
    client_name = client.get("name") if client else "Unknown"
    
    steps = [s for s in store["project_steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("order_index", 0))
    
    enriched_steps = []
    for step in steps:
        task_count = sum(1 for t in store["worklist_tasks"].values() if t.get("step_id") == step["id"])
        enriched_steps.append({**step, "task_count": task_count})
    
    return {
        **record,
        "client_name": client_name,
        "steps": enriched_steps,
    }


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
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
    
    sort_key = sort_by if sort_by in ["name", "created_at", "updated_at"] else "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    step_ids = [s["id"] for s in store["project_steps"].values() if s.get("project_id") == project_id]
    for step_id in step_ids:
        task_ids = [t["id"] for t in store["worklist_tasks"].values() if t.get("step_id") == step_id]
        for task_id in task_ids:
            del store["worklist_tasks"][task_id]
        del store["project_steps"][step_id]
    
    del store["projects"][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"))
    client_name = client.get("name") if client else "Unknown"
    
    step_count = sum(1 for s in store["project_steps"].values() if s.get("project_id") == project["id"])
    
    step_ids = [s["id"] for s in store["project_steps"].values() if s.get("project_id") == project["id"]]
    task_count = sum(1 for t in store["worklist_tasks"].values() if t.get("step_id") in step_ids)
    
    return {
        **project,
        "client_name": client_name,
        "step_count": step_count,
        "task_count": task_count,
    }


# ==================== WORKLIST TASKS ====================

def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: List[str] = None, project_ids: List[str] = None,
                       task_types: List[str] = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("assigned_user_id") == user_id]
    
    enriched_items = []
    for task in items:
        enriched = _enrich_task(store, task)
        if enriched:
            enriched_items.append(enriched)
    
    if search:
        search_lower = search.lower()
        enriched_items = [i for i in enriched_items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    if client_ids:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_ids]
    
    if project_ids:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_ids]
    
    if task_types:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_types]
    
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    
    sort_key = sort_by if sort_by in ["client_name", "project_name", "step_name", "task_type", "assigned_at"] else "assigned_at"
    reverse = (order == "desc")
    enriched_items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                               client_ids: List[str] = None, project_ids: List[str] = None,
                               task_types: List[str] = None, page: int = 1, 
                               clients_per_page: int = 10) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("assigned_user_id") == user_id]
    
    enriched_items = []
    for task in items:
        enriched = _enrich_task(store, task)
        if enriched:
            enriched_items.append(enriched)
    
    if search:
        search_lower = search.lower()
        enriched_items = [i for i in enriched_items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    if client_ids:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_ids]
    
    if project_ids:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_ids]
    
    if task_types:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_types]
    
    client_groups = {}
    for task in enriched_items:
        client_id = task.get("client_id")
        if client_id not in client_groups:
            client_groups[client_id] = {
                "client_id": client_id,
                "client_name": task.get("client_name"),
                "projects": {}
            }
        
        project_id = task.get("project_id")
        if project_id not in client_groups[client_id]["projects"]:
            client_groups[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task.get("project_name"),
                "tasks": []
            }
        
        client_groups[client_id]["projects"][project_id]["tasks"].append(task)
    
    clients_list = []
    for client_id, client_data in client_groups.items():
        projects_list = []
        for project_id, project_data in client_data["projects"].items():
            step_ids = set(t.get("step_id") for t in project_data["tasks"])
            projects_list.append({
                "project_id": project_id,
                "project_name": project_data["project_name"],
                "step_count": len(step_ids),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"],
            })
        
        clients_list.append({
            "client_id": client_id,
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list,
        })
    
    clients_list.sort(key=lambda c: c.get("client_name", ""))
    
    total_clients = len(clients_list)
    start = (page - 1) * clients_per_page
    paginated_clients = clients_list[start:start + clients_per_page]
    
    return {
        "clients": paginated_clients,
        "total_tasks": len(enriched_items),
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        }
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
    
    if status == "completed":
        task["completed_at"] = datetime.utcnow()
        _log_activity(store, user_id, "task_completed", f"Task completed", "task", task_id)
    else:
        task["completed_at"] = None
    
    return _enrich_task(store, task)


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    user_tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_user_id") == user_id]
    
    client_ids = set()
    project_ids = set()
    
    for task in user_tasks:
        step = store["project_steps"].get(task.get("step_id"))
        if step:
            project = store["projects"].get(step.get("project_id"))
            if project:
                project_ids.add(project["id"])
                client_ids.add(project.get("client_id"))
    
    clients = []
    for client_id in client_ids:
        client = store["clients"].get(client_id)
        if client:
            clients.append({"id": client["id"], "name": client.get("name")})
    
    projects = []
    for project_id in project_ids:
        project = store["projects"].get(project_id)
        if project:
            projects.append({"id": project["id"], "name": project.get("name")})
    
    return {
        "clients": sorted(clients, key=lambda c: c.get("name", "")),
        "projects": sorted(projects, key=lambda p: p.get("name", "")),
        "task_types": ["Review", "Approval", "Input Required"],
    }


def _enrich_task(store: dict[str, Any], task: dict) -> Optional[dict]:
    step = store["project_steps"].get(task.get("step_id"))
    if not step:
        return None
    
    project = store["projects"].get(step.get("project_id"))
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None
    
    return {
        **task,
        "client_id": client["id"],
        "client_name": client.get("name"),
        "project_id": project["id"],
        "project_name": project.get("name"),
        "step_name": step.get("name"),
    }


# ==================== DASHBOARD ====================

def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    user_tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_user_id") == user_id]
    
    pending_tasks = sum(1 for t in user_tasks if t.get("status") == "pending")
    
    today = date.today()
    completed_today = sum(1 for t in user_tasks 
                         if t.get("status") == "completed" and t.get("completed_at") 
                         and t["completed_at"].date() == today)
    
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    total_clients = len(store["clients"])
    
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in user_tasks:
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


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [a for a in store["activity_logs"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a.get("timestamp") or datetime.min, reverse=True)
    
    return {"items": activities[:limit]}


def _log_activity(store: dict[str, Any], user_id: str, activity_type: str, 
                  description: str, entity_type: str = None, entity_id: str = None) -> None:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "timestamp": datetime.utcnow(),
    }
    store["activity_logs"][record_id] = record


# ==================== MARKETPLACE ====================

def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          sort_by: str = "popularity", order: str = "desc",
                          page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("short_description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if sort_by == "popularity":
        sort_key = "popularity_score"
    elif sort_by == "name":
        sort_key = "name"
    else:
        sort_key = "created_at"
    
    reverse = (order == "desc")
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ==================== FAVORITES ====================

def get_favorites(store: dict[str, Any], user_id: str, item_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate):
    item_name = None
    if data.item_type == "project":
        item = store["projects"].get(data.item_id)
        item_name = item.get("name") if item else None
    elif data.item_type == "marketplace_item":
        item = store["marketplace_items"].get(data.item_id)
        item_name = item.get("name") if item else None
    elif data.item_type == "chat":
        item = store["chats"].get(data.item_id)
        item_name = item.get("title") if item else None
    
    if not item_name:
        return "not_found"
    
    existing = any(
        f.get("user_id") == user_id and 
        f.get("item_type") == data.item_type and 
        f.get("item_id") == data.item_id
        for f in store["favorites"].values()
    )
    if existing:
        return "duplicate"
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": datetime.utcnow(),
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# ==================== CHATS ====================

def get_chats(store: dict[str, Any], user_id: str, project_id: str = None,
              is_archived: bool = False, limit: int = 20) -> dict:
    items = [c for c in store["chats"].values() 
             if c.get("user_id") == user_id and c.get("is_archived") == is_archived]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)
    
    enriched = [_enrich_chat(store, c) for c in items[:limit]]
    
    return {"items": enriched}


def get_chat_detail(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project.get("name") if project else None
    
    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "project_id": data.project_id,
        "title": data.title,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    if data.initial_message:
        _create_chat_message(store, record_id, "user", data.initial_message)
        ai_response = f"Thank you for your message. I've received: '{data.initial_message[:50]}...'. How can I help you further?"
        _create_chat_message(store, record_id, "assistant", ai_response)
        record["last_message_at"] = datetime.utcnow()
    
    _log_activity(store, user_id, "chat_started", f"Chat '{data.title}' started", "chat", record_id)
    
    return _enrich_chat(store, record)


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdate) -> Optional[dict]:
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
    
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in message_ids:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    user_msg = _create_chat_message(store, chat_id, "user", content)
    
    ai_response = f"I understand you said: '{content[:100]}'. Let me help you with that. This is a simulated AI response."
    assistant_msg = _create_chat_message(store, chat_id, "assistant", ai_response)
    
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


def _create_chat_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][record_id] = record
    return record


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
    
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project.get("name") if project else None
    
    return {
        **chat,
        "project_name": project_name,
        "message_count": message_count,
    }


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
        "created_at": datetime.utcnow(),
    }


# ==================== SEED DATA ====================

def seed_data() -> None:
    store = get_store()
    
    if store["users"]:
        return
    
    now = datetime.utcnow()
    
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
    }
    
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "description": "International financial services company",
        "industry": "Finance",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Healthcare Plus",
        "description": "Healthcare management solutions",
        "industry": "Healthcare",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=5),
    }
    
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "client_id": client1_id,
        "name": "Digital Transformation Initiative",
        "description": "Complete digital transformation of legacy systems",
        "status": "active",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "client_id": client1_id,
        "name": "Mobile App Development",
        "description": "Customer-facing mobile application",
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "client_id": client2_id,
        "name": "Risk Assessment Platform",
        "description": "Automated risk assessment and reporting",
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "client_id": client3_id,
        "name": "Patient Portal Upgrade",
        "description": "Modernization of patient portal interface",
        "status": "on_hold",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=10),
    }
    
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["project_steps"][step1_id] = {
        "id": step1_id,
        "project_id": project1_id,
        "name": "Requirements Analysis",
        "description": "Gather and document requirements",
        "order_index": 0,
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=50),
    }
    
    store["project_steps"][step2_id] = {
        "id": step2_id,
        "project_id": project1_id,
        "name": "Architecture Design",
        "description": "Design system architecture",
        "order_index": 1,
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=40),
    }
    
    store["project_steps"][step3_id] = {
        "id": step3_id,
        "project_id": project2_id,
        "name": "UI/UX Design Review",
        "description": "Review and approve UI designs",
        "order_index": 0,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=20),
    }
    
    store["project_steps"][step4_id] = {
        "id": step4_id,
        "project_id": project3_id,
        "name": "Data Model Approval",
        "description": "Approve data model specifications",
        "order_index": 0,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=35),
    }
    
    store["project_steps"][step5_id] = {
        "id": step5_id,
        "project_id": project3_id,
        "name": "Security Review",
        "description": "Security compliance review",
        "order_index": 1,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=30),
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["worklist_tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "assigned_user_id": user_id,
        "task_type": "Review",
        "status": "pending",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    store["worklist_tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "assigned_user_id": user_id,
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    store["worklist_tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "assigned_user_id": user_id,
        "task_type": "Review",
        "status": "completed",
        "assigned_at": now - timedelta(days=10),
        "completed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    
    store["worklist_tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step4_id,
        "assigned_user_id": user_id,
        "task_type": "Approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=7),
        "completed_at": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7),
    }
    
    store["worklist_tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step5_id,
        "assigned_user_id": user_id,
        "task_type": "Input Required",
        "status": "pending",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "AI Document Analyzer",
        "category": "ai_starter",
        "short_description": "Automatically analyze and extract insights from documents",
        "full_description": "A powerful AI-driven tool that analyzes documents, extracts key information, and provides actionable insights. Supports PDF, Word, and text files.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/ai-analyzer",
        "features": ["Document parsing", "Entity extraction", "Sentiment analysis", "Summary generation"],
        "popularity_score": 150,
        "is_featured": True,
        "created_at": now - timedelta(days=100),
        "updated_at": now - timedelta(days=10),
    }
    
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "category": "template",
        "short_description": "Pre-built dashboard for project management",
        "full_description": "A comprehensive project dashboard template with customizable widgets, charts, and reports. Perfect for tracking project progress and team performance.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/dashboard-template",
        "features": ["Gantt charts", "Resource allocation", "Budget tracking", "Team collaboration"],
        "popularity_score": 120,
        "is_featured": True,
        "created_at": now - timedelta(days=80),
        "updated_at": now - timedelta(days=5),
    }
    
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "category": "integration",
        "short_description": "Connect your workspace with Slack",
        "full_description": "Seamlessly integrate with Slack to receive notifications, share updates, and collaborate with your team without leaving your chat platform.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/slack-integration",
        "features": ["Real-time notifications", "Task creation from Slack", "Status updates", "Channel sync"],
        "popularity_score": 200,
        "is_featured": False,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=2),
    }
    
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Time Tracking Tool",
        "category": "tool",
        "short_description": "Track time spent on tasks and projects",
        "full_description": "An easy-to-use time tracking tool that helps you monitor productivity, generate timesheets, and analyze how time is spent across projects.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/time-tracking",
        "features": ["Timer", "Manual entry", "Reports", "Export to CSV"],
        "popularity_score": 85,
        "is_featured": False,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=15),
    }
    
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "project_id": project1_id,
        "title": "Digital Transformation Questions",
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2),
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": user_id,
        "project_id": None,
        "title": "General Assistance",
        "is_archived": False,
        "last_message_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key milestones for the digital transformation project?",
        "created_at": now - timedelta(days=5),
    }
    
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The key milestones for the Digital Transformation Initiative include: 1) Requirements gathering (Week 1-4), 2) Architecture design approval (Week 5-8), 3) Development phase (Week 9-20), 4) Testing and QA (Week 21-24), 5) Production deployment (Week 25).",
        "created_at": now - timedelta(days=5) + timedelta(minutes=1),
    }
    
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How do I create a new project in the system?",
        "created_at": now - timedelta(days=3),
    }
    
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "To create a new project: 1) Navigate to the Projects section, 2) Click the 'New Project' button, 3) Select the client from the dropdown, 4) Fill in the project name and description, 5) Set the initial status, 6) Click 'Create'. You can then add steps and tasks to your project.",
        "created_at": now - timedelta(days=3) + timedelta(minutes=1),
    }
    
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user_id,
        "item_type": "project",
        "item_id": project1_id,
        "item_name": "Digital Transformation Initiative",
        "created_at": now - timedelta(days=10),
    }
    
    activity1_id = str(uuid.uuid4())
    activity2_id = str(uuid.uuid4())
    activity3_id = str(uuid.uuid4())
    
    store["activity_logs"][activity1_id] = {
        "id": activity1_id,
        "user_id": user_id,
        "activity_type": "task_completed",
        "description": "Completed UI/UX Design Review task",
        "entity_type": "task",
        "entity_id": task3_id,
        "timestamp": now - timedelta(days=2),
    }
    
    store["activity_logs"][activity2_id] = {
        "id": activity2_id,
        "user_id": user_id,
        "activity_type": "project_created",
        "description": "Created project 'Patient Portal Upgrade'",
        "entity_type": "project",
        "entity_id": project4_id,
        "timestamp": now - timedelta(days=20),
    }
    
    store["activity_logs"][activity3_id] = {
        "id": activity3_id,
        "user_id": user_id,
        "activity_type": "chat_started",
        "description": "Started chat 'Digital Transformation Questions'",
        "entity_type": "chat",
        "entity_id": chat1_id,
        "timestamp": now - timedelta(days=5),
    }