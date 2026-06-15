import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate,
)
from src.database import get_store


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _uuid() -> str:
    return str(uuid.uuid4())


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if not user:
        return {
            "id": user_id,
            "name": "Demo User",
            "email": "demo@example.com",
            "role": "Project Manager",
            "avatar_url": None,
            "created_at": _now(),
        }
    return user


# Client functions
def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return {**record, "project_count": 0}


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    project_count = len([p for p in store["projects"].values() if p.get("client_id") == client_id])
    return {**client, "project_count": project_count}


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for client in paginated:
        project_count = len([p for p in store["projects"].values() if p.get("client_id") == client["id"]])
        result_items.append({**client, "project_count": project_count})
    
    return {
        "items": result_items,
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
    record["updated_at"] = _now()
    project_count = len([p for p in store["projects"].values() if p.get("client_id") == client_id])
    return {**record, "project_count": project_count}


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for project_id in project_ids:
        delete_project(store, project_id)
    
    del store["clients"][client_id]
    return True


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = _uuid()
    now = _now()
    client = store["clients"].get(data.client_id)
    client_name = client["name"] if client else "Unknown"
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client_name,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    _log_activity(store, "00000000-0000-0000-0000-000000000001", "project_created", 
                  f"Project '{record['name']}' created", "project", record_id, record["name"])
    
    return {**record, "step_count": 0, "task_count": 0}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store["projects"].get(project_id)


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    client_name = client["name"] if client else "Unknown"
    
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("order", 0))
    
    return {**project, "client_name": client_name, "steps": steps}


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
    
    sort_key = sort_by if sort_by != "client_name" else "client_name"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for project in paginated:
        client = store["clients"].get(project.get("client_id"))
        client_name = client["name"] if client else "Unknown"
        step_count = len([s for s in store["steps"].values() if s.get("project_id") == project["id"]])
        task_count = len([t for t in store["worklist_tasks"].values() if t.get("project_id") == project["id"]])
        result_items.append({**project, "client_name": client_name, "step_count": step_count, "task_count": task_count})
    
    return {
        "items": result_items,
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
    record["updated_at"] = _now()
    
    client = store["clients"].get(record.get("client_id"))
    client_name = client["name"] if client else "Unknown"
    step_count = len([s for s in store["steps"].values() if s.get("project_id") == project_id])
    task_count = len([t for t in store["worklist_tasks"].values() if t.get("project_id") == project_id])
    
    _log_activity(store, "00000000-0000-0000-0000-000000000001", "project_updated",
                  f"Project '{record['name']}' updated", "project", project_id, record["name"])
    
    return {**record, "client_name": client_name, "step_count": step_count, "task_count": task_count}


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in step_ids:
        del store["steps"][step_id]
    
    task_ids = [t["id"] for t in store["worklist_tasks"].values() if t.get("project_id") == project_id]
    for task_id in task_ids:
        del store["worklist_tasks"][task_id]
    
    del store["projects"][project_id]
    return True


# Worklist Task functions
def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: List[str] = None, project_ids: List[str] = None,
                       task_types: List[str] = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]
    
    valid_project_ids = set(store["projects"].keys())
    valid_step_ids = set(store["steps"].keys())
    items = [t for t in items if t.get("project_id") in valid_project_ids and t.get("step_id") in valid_step_ids]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]
    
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                               client_ids: List[str] = None, project_ids: List[str] = None,
                               task_types: List[str] = None, clients_per_page: int = 10,
                               page: int = 1) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]
    
    valid_project_ids = set(store["projects"].keys())
    valid_step_ids = set(store["steps"].keys())
    items = [t for t in items if t.get("project_id") in valid_project_ids and t.get("step_id") in valid_step_ids]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("client_name", "").lower() or
            search_lower in i.get("project_name", "").lower() or
            search_lower in i.get("step_name", "").lower() or
            search_lower in i.get("task_type", "").lower()
        )]
    
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]
    
    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]
    
    client_groups = {}
    for task in items:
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
    
    client_list = []
    for client_id, client_data in client_groups.items():
        projects_list = []
        for project_id, project_data in client_data["projects"].items():
            step_ids = set(t.get("step_id") for t in project_data["tasks"])
            projects_list.append({
                "project_id": project_data["project_id"],
                "project_name": project_data["project_name"],
                "step_count": len(step_ids),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"]
            })
        
        client_list.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list
        })
    
    client_list.sort(key=lambda c: c["client_name"])
    
    total_clients = len(client_list)
    start = (page - 1) * clients_per_page
    paginated_clients = client_list[start:start + clients_per_page]
    
    total_tasks = len(items)
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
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
    if not task or task.get("user_id") != user_id:
        return None
    return task


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = _now()
    
    if status == "completed":
        task["completed_at"] = _now()
        _log_activity(store, user_id, "task_completed", 
                      f"Task '{task.get('step_name')}' completed", "task", task_id, task.get("step_name"))
    else:
        task["completed_at"] = None
    
    return task


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]
    
    clients_dict = {}
    projects_dict = {}
    task_types_set = set()
    
    for task in tasks:
        client_id = task.get("client_id")
        if client_id and client_id not in clients_dict:
            clients_dict[client_id] = {"id": client_id, "name": task.get("client_name")}
        
        project_id = task.get("project_id")
        if project_id and project_id not in projects_dict:
            projects_dict[project_id] = {"id": project_id, "name": task.get("project_name")}
        
        task_type = task.get("task_type")
        if task_type:
            task_types_set.add(task_type)
    
    return {
        "clients": list(clients_dict.values()),
        "projects": list(projects_dict.values()),
        "task_types": list(task_types_set)
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("user_id") == user_id]
    projects = list(store["projects"].values())
    
    total_tasks = len(tasks)
    pending_tasks = len([t for t in tasks if t.get("status") == "pending"])
    completed_tasks = len([t for t in tasks if t.get("status") == "completed"])
    
    total_projects = len(projects)
    active_projects = len([p for p in projects if p.get("status") == "active"])
    
    tasks_by_type_dict = {}
    for task in tasks:
        task_type = task.get("task_type")
        if task_type:
            tasks_by_type_dict[task_type] = tasks_by_type_dict.get(task_type, 0) + 1
    
    tasks_by_type = [{"task_type": k, "count": v} for k, v in tasks_by_type_dict.items()]
    
    tasks_by_client_dict = {}
    for task in tasks:
        client_id = task.get("client_id")
        client_name = task.get("client_name")
        if client_id:
            if client_id not in tasks_by_client_dict:
                tasks_by_client_dict[client_id] = {"client_id": client_id, "client_name": client_name, "count": 0}
            tasks_by_client_dict[client_id]["count"] += 1
    
    tasks_by_client = list(tasks_by_client_dict.values())
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "tasks_by_type": tasks_by_type,
        "tasks_by_client": tasks_by_client
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [a for a in store["activity_logs"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


def _log_activity(store: dict[str, Any], user_id: str, activity_type: str, 
                  description: str, entity_type: str, entity_id: str, entity_name: str = None) -> dict:
    record_id = _uuid()
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["activity_logs"][record_id] = record
    return record


# Marketplace functions
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          sort_by: str = "popularity", order: str = "desc",
                          page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    sort_key = "popularity_score" if sort_by == "popularity" else sort_by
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


# Favorite functions
def get_favorites(store: dict[str, Any], user_id: str, entity_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for fav in paginated:
        entity_name = _resolve_entity_name(store, fav.get("entity_type"), fav.get("entity_id"))
        result_items.append({**fav, "entity_name": entity_name})
    
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def _resolve_entity_name(store: dict[str, Any], entity_type: str, entity_id: str) -> str:
    if entity_type == "project":
        entity = store["projects"].get(entity_id)
        return entity.get("name") if entity else "Unknown"
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
        return entity.get("name") if entity else "Unknown"
    elif entity_type == "chat":
        entity = store["chats"].get(entity_id)
        return entity.get("title") if entity else "Unknown"
    return "Unknown"


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreate) -> Any:
    entity_type = data.entity_type
    entity_id = data.entity_id
    
    if entity_type == "project" and entity_id not in store["projects"]:
        return None
    elif entity_type == "marketplace_item" and entity_id not in store["marketplace_items"]:
        return None
    elif entity_type == "chat" and entity_id not in store["chats"]:
        return None
    
    for fav in store["favorites"].values():
        if (fav.get("user_id") == user_id and 
            fav.get("entity_type") == entity_type and 
            fav.get("entity_id") == entity_id):
            return "duplicate"
    
    record_id = _uuid()
    now = _now()
    entity_name = _resolve_entity_name(store, entity_type, entity_id)
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def get_chats(store: dict[str, Any], user_id: str, search: str = None,
              is_archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    items = [c for c in items if c.get("is_archived", False) == is_archived]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for chat in paginated:
        message_count = len([m for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"]])
        project_name = None
        if chat.get("project_id"):
            project = store["projects"].get(chat["project_id"])
            project_name = project.get("name") if project else None
        result_items.append({**chat, "message_count": message_count, "project_name": project_name})
    
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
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
        project = store["projects"].get(chat["project_id"])
        project_name = project.get("name") if project else None
    
    return {**chat, "messages": messages, "project_name": project_name}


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
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    _log_activity(store, user_id, "chat_started", f"Chat '{title}' started", "chat", record_id, title)
    
    return {**record, "message_count": 0, "project_name": project_name}


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, data: ChatUpdate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = _now()
    
    message_count = len([m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id])
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project.get("name") if project else None
    
    return {**chat, "message_count": message_count, "project_name": project_name}


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for msg_id in message_ids:
        del store["chat_messages"][msg_id]
    
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, 
                      content: str, agent: str = None) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    now = _now()
    
    user_msg_id = _uuid()
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    assistant_response = f"Thank you for your message. I've received: '{content[:50]}{'...' if len(content) > 50 else ''}'. How can I help you further?"
    if agent:
        assistant_response = f"[{agent}] {assistant_response}"
    
    assistant_msg_id = _uuid()
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_response,
        "created_at": _now(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    chat["last_message_at"] = _now()
    chat["updated_at"] = _now()
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store.get("clients"):
        return
    
    now = _now()
    user_id = "00000000-0000-0000-0000-000000000001"
    
    user = {
        "id": user_id,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user
    
    client1_id = _uuid()
    client2_id = _uuid()
    client3_id = _uuid()
    
    clients = [
        {"id": client1_id, "name": "Acme Corporation", "description": "Global technology solutions provider", "created_at": now, "updated_at": now},
        {"id": client2_id, "name": "TechStart Industries", "description": "Innovative startup accelerator", "created_at": now, "updated_at": now},
        {"id": client3_id, "name": "Global Finance Partners", "description": "Financial services and consulting", "created_at": now, "updated_at": now},
    ]
    for c in clients:
        store["clients"][c["id"]] = c
    
    project1_id = _uuid()
    project2_id = _uuid()
    project3_id = _uuid()
    project4_id = _uuid()
    
    projects = [
        {"id": project1_id, "client_id": client1_id, "name": "Website Redesign", "description": "Complete overhaul of corporate website", "status": "active", "client_name": "Acme Corporation", "created_at": now, "updated_at": now},
        {"id": project2_id, "client_id": client1_id, "name": "Mobile App Development", "description": "iOS and Android application", "status": "active", "client_name": "Acme Corporation", "created_at": now, "updated_at": now},
        {"id": project3_id, "client_id": client2_id, "name": "Data Migration", "description": "Legacy system data migration", "status": "on_hold", "client_name": "TechStart Industries", "created_at": now, "updated_at": now},
        {"id": project4_id, "client_id": client3_id, "name": "Compliance Audit", "description": "Annual compliance review", "status": "active", "client_name": "Global Finance Partners", "created_at": now, "updated_at": now},
    ]
    for p in projects:
        store["projects"][p["id"]] = p
    
    step1_id = _uuid()
    step2_id = _uuid()
    step3_id = _uuid()
    step4_id = _uuid()
    step5_id = _uuid()
    
    steps = [
        {"id": step1_id, "project_id": project1_id, "name": "Design Review", "description": "Review initial design mockups", "order": 1, "created_at": now, "updated_at": now},
        {"id": step2_id, "project_id": project1_id, "name": "Development Phase", "description": "Frontend development", "order": 2, "created_at": now, "updated_at": now},
        {"id": step3_id, "project_id": project2_id, "name": "Requirements Gathering", "description": "Collect app requirements", "order": 1, "created_at": now, "updated_at": now},
        {"id": step4_id, "project_id": project3_id, "name": "Data Assessment", "description": "Assess current data structure", "order": 1, "created_at": now, "updated_at": now},
        {"id": step5_id, "project_id": project4_id, "name": "Document Review", "description": "Review compliance documents", "order": 1, "created_at": now, "updated_at": now},
    ]
    for s in steps:
        store["steps"][s["id"]] = s
    
    tasks = [
        {"id": _uuid(), "user_id": user_id, "client_id": client1_id, "client_name": "Acme Corporation", "project_id": project1_id, "project_name": "Website Redesign", "step_id": step1_id, "step_name": "Design Review", "task_type": "review", "status": "pending", "assigned_at": now - timedelta(days=2), "completed_at": None, "created_at": now, "updated_at": now},
        {"id": _uuid(), "user_id": user_id, "client_id": client1_id, "client_name": "Acme Corporation", "project_id": project1_id, "project_name": "Website Redesign", "step_id": step2_id, "step_name": "Development Phase", "task_type": "approval", "status": "pending", "assigned_at": now - timedelta(days=1), "completed_at": None, "created_at": now, "updated_at": now},
        {"id": _uuid(), "user_id": user_id, "client_id": client1_id, "client_name": "Acme Corporation", "project_id": project2_id, "project_name": "Mobile App Development", "step_id": step3_id, "step_name": "Requirements Gathering", "task_type": "input_required", "status": "pending", "assigned_at": now - timedelta(hours=12), "completed_at": None, "created_at": now, "updated_at": now},
        {"id": _uuid(), "user_id": user_id, "client_id": client2_id, "client_name": "TechStart Industries", "project_id": project3_id, "project_name": "Data Migration", "step_id": step4_id, "step_name": "Data Assessment", "task_type": "review", "status": "completed", "assigned_at": now - timedelta(days=5), "completed_at": now - timedelta(days=3), "created_at": now, "updated_at": now},
        {"id": _uuid(), "user_id": user_id, "client_id": client3_id, "client_name": "Global Finance Partners", "project_id": project4_id, "project_name": "Compliance Audit", "step_id": step5_id, "step_name": "Document Review", "task_type": "approval", "status": "pending", "assigned_at": now - timedelta(hours=6), "completed_at": None, "created_at": now, "updated_at": now},
    ]
    for t in tasks:
        store["worklist_tasks"][t["id"]] = t
    
    marketplace_items = [
        {"id": _uuid(), "name": "AI Document Analyzer", "category": "ai_starter", "description": "Automatically analyze and summarize documents using AI", "full_description": "The AI Document Analyzer uses advanced natural language processing to extract key information, generate summaries, and identify important clauses in legal and business documents. Perfect for legal teams and compliance officers.", "icon_url": None, "popularity_score": 250, "is_featured": True, "features": ["Auto-summarization", "Key phrase extraction", "Multi-language support"], "created_at": now, "updated_at": now},
        {"id": _uuid(), "name": "Project Timeline Template", "category": "template", "description": "Pre-built project timeline with milestones", "full_description": "A comprehensive project timeline template that includes predefined milestones, dependencies, and resource allocation fields. Ideal for project managers looking to kickstart their planning.", "icon_url": None, "popularity_score": 180, "is_featured": False, "features": ["Gantt chart view", "Milestone tracking", "Export to PDF"], "created_at": now, "updated_at": now},
        {"id": _uuid(), "name": "Slack Integration", "category": "integration", "description": "Connect your workspace with Slack for notifications", "full_description": "Seamlessly integrate with Slack to receive real-time notifications about task updates, deadlines, and team activities. Configure custom notification rules and channels.", "icon_url": None, "popularity_score": 320, "is_featured": True, "features": ["Real-time notifications", "Custom channels", "Slash commands"], "created_at": now, "updated_at": now},
        {"id": _uuid(), "name": "Report Generator", "category": "tool", "description": "Generate custom reports from your project data", "full_description": "Create beautiful, customizable reports from your project data. Choose from multiple templates, add charts and graphs, and export in various formats including PDF, Excel, and PowerPoint.", "icon_url": None, "popularity_score": 150, "is_featured": False, "features": ["Multiple templates", "Chart generation", "Scheduled reports"], "created_at": now, "updated_at": now},
    ]
    for item in marketplace_items:
        store["marketplace_items"][item["id"]] = item
    
    chat1_id = _uuid()
    chat = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now - timedelta(hours=2),
        "updated_at": now,
    }
    store["chats"][chat1_id] = chat
    
    messages = [
        {"id": _uuid(), "chat_id": chat1_id, "role": "user", "content": "Can you help me plan the website redesign project?", "created_at": now - timedelta(hours=2)},
        {"id": _uuid(), "chat_id": chat1_id, "role": "assistant", "content": "Of course! I'd be happy to help you plan the website redesign project. Let's start by identifying the key phases and milestones. What's your target launch date?", "created_at": now - timedelta(hours=2) + timedelta(seconds=30)},
    ]
    for m in messages:
        store["chat_messages"][m["id"]] = m
    
    activities = [
        {"id": _uuid(), "user_id": user_id, "activity_type": "task_assigned", "description": "New review task assigned for Design Review", "entity_type": "task", "entity_id": tasks[0]["id"], "entity_name": "Design Review", "created_at": now - timedelta(days=2)},
        {"id": _uuid(), "user_id": user_id, "activity_type": "project_created", "description": "Project 'Website Redesign' created", "entity_type": "project", "entity_id": project1_id, "entity_name": "Website Redesign", "created_at": now - timedelta(days=3)},
        {"id": _uuid(), "user_id": user_id, "activity_type": "task_completed", "description": "Task 'Data Assessment' completed", "entity_type": "task", "entity_id": tasks[3]["id"], "entity_name": "Data Assessment", "created_at": now - timedelta(days=3)},
        {"id": _uuid(), "user_id": user_id, "activity_type": "chat_started", "description": "Chat 'Project Planning Discussion' started", "entity_type": "chat", "entity_id": chat1_id, "entity_name": "Project Planning Discussion", "created_at": now - timedelta(hours=2)},
    ]
    for a in activities:
        store["activity_logs"][a["id"]] = a