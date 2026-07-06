import uuid
from datetime import datetime
from typing import Any, Optional, List


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Client functions
def list_clients(store: dict[str, Any], user_id: str, search: str = None) -> List[dict]:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    client_data = {}
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        client_id = client["id"]
        if client_id not in client_data:
            client_data[client_id] = {
                "id": client_id,
                "client_name": client["client_name"],
                "projects": set(),
                "task_count": 0
            }
        client_data[client_id]["projects"].add(project["id"])
        client_data[client_id]["task_count"] += 1
    
    results = []
    for data in client_data.values():
        if search and search.lower() not in data["client_name"].lower():
            continue
        results.append({
            "id": data["id"],
            "client_name": data["client_name"],
            "project_count": len(data["projects"]),
            "total_task_count": data["task_count"]
        })
    
    return results


def get_client(store: dict[str, Any], client_id: str, user_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    projects = set()
    task_count = 0
    
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project or project.get("client_id") != client_id:
            continue
        projects.add(project["id"])
        task_count += 1
    
    return {
        "id": client["id"],
        "client_name": client["client_name"],
        "project_count": len(projects),
        "total_task_count": task_count
    }


# Project functions
def list_projects(store: dict[str, Any], user_id: str, search: str = None, client_id: str = None) -> List[dict]:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    project_data = {}
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        if client_id and project.get("client_id") != client_id:
            continue
        
        project_id = project["id"]
        if project_id not in project_data:
            client = store["clients"].get(project.get("client_id"), {})
            project_data[project_id] = {
                "id": project_id,
                "project_name": project["project_name"],
                "client_id": project["client_id"],
                "client_name": client.get("client_name", ""),
                "steps": set(),
                "task_count": 0,
                "created_at": project.get("created_at")
            }
        project_data[project_id]["steps"].add(step["id"])
        project_data[project_id]["task_count"] += 1
    
    results = []
    for data in project_data.values():
        if search and search.lower() not in data["project_name"].lower():
            continue
        results.append({
            "id": data["id"],
            "project_name": data["project_name"],
            "client_id": data["client_id"],
            "client_name": data["client_name"],
            "step_count": len(data["steps"]),
            "task_count": data["task_count"],
            "created_at": data["created_at"]
        })
    
    return results


def get_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"), {})
    
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    step_data = {}
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step or step.get("project_id") != project_id:
            continue
        
        step_id = step["id"]
        if step_id not in step_data:
            step_data[step_id] = {
                "id": step_id,
                "step_name": step["step_name"],
                "phase_name": step.get("phase_name"),
                "project_id": project_id,
                "tasks": []
            }
        step_data[step_id]["tasks"].append({
            "id": task["id"],
            "task_name": task["task_name"],
            "step_id": step_id,
            "status": task["status"],
            "assigned_user_id": task.get("assigned_user_id")
        })
    
    steps_list = list(step_data.values())
    total_tasks = sum(len(s["tasks"]) for s in steps_list)
    
    return {
        "id": project["id"],
        "project_name": project["project_name"],
        "client_id": project["client_id"],
        "client_name": client.get("client_name", ""),
        "description": project.get("description"),
        "step_count": len(steps_list),
        "task_count": total_tasks,
        "steps": steps_list,
        "created_at": project.get("created_at"),
        "updated_at": project.get("updated_at")
    }


# Step functions
def list_steps(store: dict[str, Any], user_id: str, search: str = None, project_id: str = None) -> List[dict]:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    step_data = {}
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        if project_id and step.get("project_id") != project_id:
            continue
        
        step_id = step["id"]
        if step_id not in step_data:
            step_data[step_id] = {
                "id": step_id,
                "step_name": step["step_name"],
                "phase_name": step.get("phase_name"),
                "project_id": step["project_id"],
                "task_count": 0
            }
        step_data[step_id]["task_count"] += 1
    
    results = []
    for data in step_data.values():
        if search and search.lower() not in data["step_name"].lower():
            continue
        results.append(data)
    
    return results


# Task functions
def get_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    
    step = store["steps"].get(task.get("step_id"), {})
    project = store["projects"].get(step.get("project_id"), {})
    client = store["clients"].get(project.get("client_id"), {})
    
    return {
        "id": task["id"],
        "task_name": task["task_name"],
        "description": task.get("description"),
        "step_id": task["step_id"],
        "step_name": step.get("step_name", ""),
        "project_id": step.get("project_id", ""),
        "project_name": project.get("project_name", ""),
        "client_id": project.get("client_id", ""),
        "client_name": client.get("client_name", ""),
        "status": task["status"],
        "assigned_user_id": task.get("assigned_user_id"),
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at")
    }


def update_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    
    valid_statuses = ["review", "completed", "input_required", "approval"]
    if status not in valid_statuses:
        return {"error": f"Invalid status. Must be one of: {valid_statuses}"}
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    return {
        "id": task["id"],
        "task_name": task["task_name"],
        "step_id": task["step_id"],
        "status": task["status"],
        "assigned_user_id": task.get("assigned_user_id")
    }


def mark_task_complete(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None
    
    if task["status"] == "completed":
        return {"error": "Task is already completed"}
    
    eligible_statuses = ["review", "input_required", "approval"]
    if task["status"] not in eligible_statuses:
        return {"error": f"Task must be in one of these statuses to complete: {eligible_statuses}"}
    
    task["status"] = "completed"
    task["updated_at"] = datetime.utcnow()
    
    return {
        "id": task["id"],
        "task_name": task["task_name"],
        "step_id": task["step_id"],
        "status": task["status"],
        "assigned_user_id": task.get("assigned_user_id")
    }


# Worklist functions
def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    step_ids: List[str] = None,
    statuses: List[str] = None,
    page: int = 1,
    page_size: int = 10
) -> dict:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    client_data = {}
    total_tasks = 0
    
    for task in user_tasks:
        if statuses and task.get("status") not in statuses:
            continue
        
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        if step_ids and step["id"] not in step_ids:
            continue
        
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        if project_ids and project["id"] not in project_ids:
            continue
        
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        if client_ids and client["id"] not in client_ids:
            continue
        
        if search:
            search_lower = search.lower()
            if not (
                search_lower in client["client_name"].lower() or
                search_lower in project["project_name"].lower() or
                search_lower in step["step_name"].lower()
            ):
                continue
        
        total_tasks += 1
        client_id = client["id"]
        
        if client_id not in client_data:
            client_data[client_id] = {
                "id": client_id,
                "client_name": client["client_name"],
                "projects": {}
            }
        
        project_id = project["id"]
        if project_id not in client_data[client_id]["projects"]:
            client_data[client_id]["projects"][project_id] = {
                "id": project_id,
                "project_name": project["project_name"],
                "steps": {}
            }
        
        step_id = step["id"]
        if step_id not in client_data[client_id]["projects"][project_id]["steps"]:
            client_data[client_id]["projects"][project_id]["steps"][step_id] = {
                "id": step_id,
                "step_name": step["step_name"],
                "phase_name": step.get("phase_name"),
                "tasks": []
            }
        
        client_data[client_id]["projects"][project_id]["steps"][step_id]["tasks"].append({
            "id": task["id"],
            "task_name": task["task_name"],
            "status": task["status"]
        })
    
    clients_list = []
    for c_data in client_data.values():
        projects_list = []
        total_client_tasks = 0
        for p_data in c_data["projects"].values():
            steps_list = list(p_data["steps"].values())
            project_tasks = sum(len(s["tasks"]) for s in steps_list)
            total_client_tasks += project_tasks
            projects_list.append({
                "id": p_data["id"],
                "project_name": p_data["project_name"],
                "step_count": len(steps_list),
                "task_count": project_tasks,
                "steps": steps_list
            })
        clients_list.append({
            "id": c_data["id"],
            "client_name": c_data["client_name"],
            "project_count": len(projects_list),
            "total_task_count": total_client_tasks,
            "projects": projects_list
        })
    
    total_clients = len(clients_list)
    start = (page - 1) * page_size
    paginated_clients = clients_list[start:start + page_size]
    
    return {
        "clients": paginated_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
        },
        "total_tasks": total_tasks,
        "total_clients": total_clients
    }


def get_worklist_flat(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    step_ids: List[str] = None,
    statuses: List[str] = None,
    sort_by: str = "client",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10
) -> dict:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    items = []
    for task in user_tasks:
        if statuses and task.get("status") not in statuses:
            continue
        
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        if step_ids and step["id"] not in step_ids:
            continue
        
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        if project_ids and project["id"] not in project_ids:
            continue
        
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        if client_ids and client["id"] not in client_ids:
            continue
        
        if search:
            search_lower = search.lower()
            if not (
                search_lower in client["client_name"].lower() or
                search_lower in project["project_name"].lower() or
                search_lower in step["step_name"].lower()
            ):
                continue
        
        items.append({
            "task_id": task["id"],
            "task_name": task["task_name"],
            "status": task["status"],
            "step_id": step["id"],
            "step_name": step["step_name"],
            "project_id": project["id"],
            "project_name": project["project_name"],
            "client_id": client["id"],
            "client_name": client["client_name"]
        })
    
    sort_key_map = {
        "client": "client_name",
        "project": "project_name",
        "step": "step_name",
        "task": "task_name",
        "status": "status"
    }
    key = sort_key_map.get(sort_by, "client_name")
    reverse = (order == "desc")
    items.sort(key=lambda x: x.get(key, "").lower(), reverse=reverse)
    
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


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    clients_set = {}
    projects_set = {}
    steps_set = {}
    
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"))
        if not step:
            continue
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        clients_set[client["id"]] = client["client_name"]
        projects_set[project["id"]] = project["project_name"]
        steps_set[step["id"]] = step["step_name"]
    
    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_set.items()],
        "steps": [{"id": k, "name": v} for k, v in steps_set.items()],
        "statuses": ["review", "completed", "input_required", "approval"]
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    total_tasks = len(user_tasks)
    tasks_review = sum(1 for t in user_tasks if t.get("status") == "review")
    tasks_input_required = sum(1 for t in user_tasks if t.get("status") == "input_required")
    tasks_approval = sum(1 for t in user_tasks if t.get("status") == "approval")
    tasks_completed = sum(1 for t in user_tasks if t.get("status") == "completed")
    
    client_ids = set()
    project_ids = set()
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"))
        if step:
            project = store["projects"].get(step.get("project_id"))
            if project:
                project_ids.add(project["id"])
                client_ids.add(project.get("client_id"))
    
    return {
        "total_tasks": total_tasks,
        "tasks_review": tasks_review,
        "tasks_input_required": tasks_input_required,
        "tasks_approval": tasks_approval,
        "tasks_completed": tasks_completed,
        "total_clients": len(client_ids),
        "total_projects": len(project_ids)
    }


def get_recent_tasks(store: dict[str, Any], user_id: str, limit: int = 5) -> List[dict]:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    user_tasks.sort(key=lambda x: x.get("updated_at") or datetime.min, reverse=True)
    
    results = []
    for task in user_tasks[:limit]:
        step = store["steps"].get(task.get("step_id"), {})
        project = store["projects"].get(step.get("project_id"), {})
        client = store["clients"].get(project.get("client_id"), {})
        
        results.append({
            "id": task["id"],
            "task_name": task["task_name"],
            "status": task["status"],
            "client_name": client.get("client_name", ""),
            "project_name": project.get("project_name", ""),
            "updated_at": task.get("updated_at")
        })
    
    return results


def get_tasks_by_status(store: dict[str, Any], user_id: str) -> List[dict]:
    user_tasks = [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]
    
    status_counts = {
        "review": 0,
        "completed": 0,
        "input_required": 0,
        "approval": 0
    }
    
    for task in user_tasks:
        status = task.get("status")
        if status in status_counts:
            status_counts[status] += 1
    
    return [{"status": k, "count": v} for k, v in status_counts.items()]


# Marketplace functions
def list_marketplace_items(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 12
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description_short", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    user_favorites = [f for f in store["favorites"].values() 
                      if f.get("user_id") == user_id and f.get("entity_type") == "marketplace_item"]
    favorited_ids = {f.get("entity_id") for f in user_favorites}
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    results = []
    for item in paginated:
        results.append({
            "id": item["id"],
            "name": item["name"],
            "category": item["category"],
            "description_short": item.get("description_short", ""),
            "icon_url": item.get("icon_url"),
            "is_favorited": item["id"] in favorited_ids
        })
    
    return {
        "items": results,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str, user_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    
    user_favorites = [f for f in store["favorites"].values() 
                      if f.get("user_id") == user_id and f.get("entity_type") == "marketplace_item"]
    favorited_ids = {f.get("entity_id") for f in user_favorites}
    
    return {
        "id": item["id"],
        "name": item["name"],
        "category": item["category"],
        "description": item.get("description", ""),
        "description_short": item.get("description_short"),
        "version": item.get("version", "1.0.0"),
        "icon_url": item.get("icon_url"),
        "documentation_url": item.get("documentation_url"),
        "is_favorited": item["id"] in favorited_ids,
        "created_at": item.get("created_at"),
        "updated_at": item.get("updated_at")
    }


# Favorite functions
def list_favorites(store: dict[str, Any], user_id: str, entity_type: str = None) -> List[dict]:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if entity_type:
        favorites = [f for f in favorites if f.get("entity_type") == entity_type]
    
    results = []
    for fav in favorites:
        entity_name = ""
        etype = fav.get("entity_type")
        eid = fav.get("entity_id")
        
        if etype == "project":
            entity = store["projects"].get(eid, {})
            entity_name = entity.get("project_name", "")
        elif etype == "client":
            entity = store["clients"].get(eid, {})
            entity_name = entity.get("client_name", "")
        elif etype == "marketplace_item":
            entity = store["marketplace_items"].get(eid, {})
            entity_name = entity.get("name", "")
        
        results.append({
            "id": fav["id"],
            "entity_type": etype,
            "entity_id": eid,
            "entity_name": entity_name,
            "created_at": fav.get("created_at")
        })
    
    return results


def add_favorite(store: dict[str, Any], user_id: str, entity_type: str, entity_id: str) -> Optional[dict]:
    if entity_type == "project":
        if entity_id not in store["projects"]:
            return None
        entity_name = store["projects"][entity_id].get("project_name", "")
    elif entity_type == "client":
        if entity_id not in store["clients"]:
            return None
        entity_name = store["clients"][entity_id].get("client_name", "")
    elif entity_type == "marketplace_item":
        if entity_id not in store["marketplace_items"]:
            return None
        entity_name = store["marketplace_items"][entity_id].get("name", "")
    else:
        return None
    
    existing = [f for f in store["favorites"].values() 
                if f.get("user_id") == user_id and f.get("entity_type") == entity_type and f.get("entity_id") == entity_id]
    if existing:
        return {"error": "Already favorited"}
    
    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now
    }
    store["favorites"][fav_id] = favorite
    
    return {
        "id": fav_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now
    }


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def list_chats(store: dict[str, Any], user_id: str, archived: bool = False, limit: int = 10) -> List[dict]:
    chats = [c for c in store["chats"].values() 
             if c.get("user_id") == user_id and c.get("is_archived") == archived]
    
    chats.sort(key=lambda x: x.get("updated_at") or datetime.min, reverse=True)
    
    return [{
        "id": c["id"],
        "title": c["title"],
        "is_archived": c.get("is_archived", False),
        "project_id": c.get("project_id"),
        "created_at": c.get("created_at"),
        "updated_at": c.get("updated_at")
    } for c in chats[:limit]]


def create_chat(store: dict[str, Any], user_id: str, title: str, project_id: str = None) -> dict:
    if project_id and project_id not in store["projects"]:
        return {"error": "Project not found"}
    
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": title,
        "is_archived": False,
        "project_id": project_id,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][chat_id] = chat
    
    return {
        "id": chat_id,
        "title": title,
        "is_archived": False,
        "project_id": project_id,
        "created_at": now,
        "updated_at": now
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda x: x.get("created_at") or datetime.min)
    
    return {
        "id": chat["id"],
        "title": chat["title"],
        "is_archived": chat.get("is_archived", False),
        "project_id": chat.get("project_id"),
        "messages": [{
            "id": m["id"],
            "role": m["role"],
            "content": m["content"],
            "created_at": m.get("created_at")
        } for m in messages],
        "created_at": chat.get("created_at"),
        "updated_at": chat.get("updated_at")
    }


def update_chat(store: dict[str, Any], chat_id: str, user_id: str, title: str = None, is_archived: bool = None) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    if title is not None:
        chat["title"] = title
    if is_archived is not None:
        chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()
    
    return {
        "id": chat["id"],
        "title": chat["title"],
        "is_archived": chat.get("is_archived", False),
        "project_id": chat.get("project_id"),
        "created_at": chat.get("created_at"),
        "updated_at": chat.get("updated_at")
    }


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    
    return {
        "id": chat["id"],
        "title": chat["title"],
        "is_archived": True,
        "project_id": chat.get("project_id"),
        "created_at": chat.get("created_at"),
        "updated_at": chat.get("updated_at")
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store.get("users"):
        return
    
    now = datetime.utcnow()
    
    # Create user
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "user_name": "John Smith",
        "role": "Senior Consultant",
        "email": "john.smith@company.com",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "client_name": "Acme Corporation",
        "created_at": now,
        "updated_at": now
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "client_name": "Global Industries",
        "created_at": now,
        "updated_at": now
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "client_name": "Tech Solutions Inc",
        "created_at": now,
        "updated_at": now
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "project_name": "ERP Implementation",
        "description": "Enterprise resource planning system implementation project",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "project_name": "Cloud Migration",
        "description": "Migrating on-premise infrastructure to cloud",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "project_name": "Digital Transformation",
        "description": "Company-wide digital transformation initiative",
        "client_id": client2_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "project_name": "Security Audit",
        "description": "Comprehensive security assessment and remediation",
        "client_id": client3_id,
        "created_at": now,
        "updated_at": now
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    step6_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "step_name": "Requirements Gathering",
        "phase_name": "Discovery",
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "step_name": "System Configuration",
        "phase_name": "Implementation",
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "step_name": "Infrastructure Assessment",
        "phase_name": "Planning",
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "step_name": "Process Analysis",
        "phase_name": "Assessment",
        "project_id": project3_id,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "step_name": "Vulnerability Scanning",
        "phase_name": "Assessment",
        "project_id": project4_id,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step6_id] = {
        "id": step6_id,
        "step_name": "Report Generation",
        "phase_name": "Reporting",
        "project_id": project4_id,
        "created_at": now,
        "updated_at": now
    }
    
    # Create tasks
    tasks = [
        {"task_name": "Interview stakeholders", "step_id": step1_id, "status": "review"},
        {"task_name": "Document business processes", "step_id": step1_id, "status": "input_required"},
        {"task_name": "Configure user roles", "step_id": step2_id, "status": "approval"},
        {"task_name": "Set up workflows", "step_id": step2_id, "status": "review"},
        {"task_name": "Inventory current systems", "step_id": step3_id, "status": "completed"},
        {"task_name": "Define migration strategy", "step_id": step3_id, "status": "review"},
        {"task_name": "Map current workflows", "step_id": step4_id, "status": "input_required"},
        {"task_name": "Identify automation opportunities", "step_id": step4_id, "status": "review"},
        {"task_name": "Run automated scans", "step_id": step5_id, "status": "completed"},
        {"task_name": "Manual penetration testing", "step_id": step5_id, "status": "approval"},
        {"task_name": "Compile findings", "step_id": step6_id, "status": "review"},
        {"task_name": "Create executive summary", "step_id": step6_id, "status": "input_required"},
    ]
    
    for task_data in tasks:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "task_name": task_data["task_name"],
            "description": f"Task description for {task_data['task_name']}",
            "step_id": task_data["step_id"],
            "status": task_data["status"],
            "assigned_user_id": user_id,
            "created_at": now,
            "updated_at": now
        }
    
    # Create marketplace items
    mp_items = [
        {
            "name": "Financial Close Template",
            "category": "template",
            "description": "Comprehensive template for managing financial close processes including reconciliations, journal entries, and reporting deadlines.",
            "description_short": "Template for financial close processes",
            "version": "2.1.0"
        },
        {
            "name": "Data Migration Accelerator",
            "category": "accelerator",
            "description": "Pre-built scripts and workflows for migrating data between systems with validation and error handling.",
            "description_short": "Accelerate data migration projects",
            "version": "1.5.0"
        },
        {
            "name": "Audit Trail Analyzer",
            "category": "tool",
            "description": "Tool for analyzing and visualizing audit trail data to identify anomalies and compliance issues.",
            "description_short": "Analyze audit trail data",
            "version": "3.0.0"
        },
        {
            "name": "Salesforce Integration",
            "category": "integration",
            "description": "Pre-built integration connector for Salesforce CRM with bi-directional data sync capabilities.",
            "description_short": "Connect with Salesforce CRM",
            "version": "4.2.0"
        },
        {
            "name": "Risk Assessment Framework",
            "category": "template",
            "description": "Comprehensive risk assessment template with scoring matrices and mitigation tracking.",
            "description_short": "Framework for risk assessment",
            "version": "1.8.0"
        }
    ]
    
    for item_data in mp_items:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **item_data,
            "icon_url": None,
            "documentation_url": None,
            "created_at": now,
            "updated_at": now
        }
    
    # Create a sample chat
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "user_id": user_id,
        "title": "Project Discussion",
        "is_archived": False,
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now
    }
    
    # Create sample chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "What are the key deliverables for the ERP implementation project?",
        "created_at": now
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "The key deliverables include: requirements documentation, system configuration, user training materials, and go-live support plan.",
        "created_at": now
    }