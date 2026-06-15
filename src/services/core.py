import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    ChatCreate, ChatUpdate
)
from src.database import get_store


def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    # Check for duplicate name
    for client in store["clients"].values():
        if client["name"].lower() == data.name.lower():
            return None
    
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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "clients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[Any]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        for client in store["clients"].values():
            if client["id"] != client_id and client["name"].lower() == update_data["name"].lower():
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            return "has_projects"
    
    del store["clients"][client_id]
    return "success"


def create_project(store: dict[str, Any], data: ProjectCreate, user_id: str) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    return _enrich_project(store, record, user_id)


def get_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    enriched = _enrich_project(store, project, user_id)
    
    tasks = [t for t in store["worklist_tasks"].values() if _get_task_project_id(store, t) == project_id]
    enriched["task_count"] = len(tasks)
    enriched["pending_task_count"] = len([t for t in tasks if t.get("status") == "pending"])
    
    return enriched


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
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_project(store, p, user_id) for p in paginated]
    
    return {
        "projects": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate, user_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_project(store, record, user_id)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    # Cascade delete journeys
    journey_ids = [j["id"] for j in store["journeys"].values() if j.get("project_id") == project_id]
    for jid in journey_ids:
        del store["journeys"][jid]
    
    # Cascade delete steps
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in step_ids:
        del store["steps"][sid]
    
    # Cascade delete tasks
    task_ids = [t["id"] for t in store["worklist_tasks"].values() if _get_task_project_id(store, t) == project_id]
    for tid in task_ids:
        del store["worklist_tasks"][tid]
    
    # Remove favorites
    fav_ids = [f["id"] for f in store["user_favorites"].values() if f.get("project_id") == project_id]
    for fid in fav_ids:
        del store["user_favorites"][fid]
    
    del store["projects"][project_id]
    return True


def _enrich_project(store: dict[str, Any], project: dict, user_id: str) -> dict:
    client = store["clients"].get(project.get("client_id"), {})
    is_favorite = any(
        f.get("user_id") == user_id and f.get("project_id") == project["id"]
        for f in store["user_favorites"].values()
    )
    return {
        **project,
        "client_name": client.get("name", ""),
        "is_favorite": is_favorite
    }


def _get_task_project_id(store: dict[str, Any], task: dict) -> Optional[str]:
    step = store["steps"].get(task.get("step_id"))
    if step:
        return step.get("project_id")
    return None


def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: List[str] = None, project_ids: List[str] = None,
                       task_types: List[str] = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    tasks = _filter_worklist_tasks(store, user_id, search, client_ids, project_ids, task_types, status)
    
    reverse = (order == "desc")
    if sort_by in ["client_name", "project_name", "step_name", "task_type"]:
        tasks.sort(key=lambda t: str(t.get(sort_by, "")).lower(), reverse=reverse)
    else:
        tasks.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]
    
    return {
        "tasks": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                               client_ids: List[str] = None, project_ids: List[str] = None,
                               task_types: List[str] = None, clients_per_page: int = 10) -> dict:
    tasks = _filter_worklist_tasks(store, user_id, search, client_ids, project_ids, task_types, None)
    
    client_map = {}
    for task in tasks:
        cid = task["client_id"]
        if cid not in client_map:
            client_map[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {}
            }
        
        pid = task["project_id"]
        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "steps": set(),
                "tasks": []
            }
        
        client_map[cid]["projects"][pid]["steps"].add(task["step_id"])
        client_map[cid]["projects"][pid]["tasks"].append(task)
    
    clients = []
    for cid, cdata in list(client_map.items())[:clients_per_page]:
        projects = []
        for pid, pdata in cdata["projects"].items():
            projects.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"]
            })
        
        clients.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects
        })
    
    return {
        "clients": clients,
        "total_tasks": len(tasks),
        "total_clients": len(client_map)
    }


def _filter_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                           client_ids: List[str] = None, project_ids: List[str] = None,
                           task_types: List[str] = None, status: str = None) -> List[dict]:
    tasks = []
    
    for task in store["worklist_tasks"].values():
        if task.get("user_id") != user_id:
            continue
        
        step = store["steps"].get(task.get("step_id"))
        if not step or step.get("is_deleted"):
            continue
        
        project = store["projects"].get(step.get("project_id"))
        if not project:
            continue
        
        if step.get("journey_id"):
            journey = store["journeys"].get(step["journey_id"])
            if journey and journey.get("is_deleted"):
                continue
        
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        
        enriched = {
            **task,
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_name": step["name"]
        }
        tasks.append(enriched)
    
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if (
            search_lower in t.get("client_name", "").lower() or
            search_lower in t.get("project_name", "").lower() or
            search_lower in t.get("step_name", "").lower() or
            search_lower in t.get("task_type", "").lower()
        )]
    
    if client_ids:
        tasks = [t for t in tasks if t.get("client_id") in client_ids]
    
    if project_ids:
        tasks = [t for t in tasks if t.get("project_id") in project_ids]
    
    if task_types:
        tasks = [t for t in tasks if t.get("task_type") in task_types]
    
    if status:
        tasks = [t for t in tasks if t.get("status") == status]
    
    return tasks


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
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
    
    return {
        **task,
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_name": step["name"]
    }


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    if status == "completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    
    return get_worklist_task(store, task_id, user_id)


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = _filter_worklist_tasks(store, user_id)
    
    clients_set = {}
    projects_set = {}
    task_types_set = set()
    
    for task in tasks:
        cid = task["client_id"]
        if cid not in clients_set:
            clients_set[cid] = {"id": cid, "name": task["client_name"]}
        
        pid = task["project_id"]
        if pid not in projects_set:
            projects_set[pid] = {"id": pid, "name": task["project_name"], "client_id": cid}
        
        task_types_set.add(task["task_type"])
    
    return {
        "clients": list(clients_set.values()),
        "projects": list(projects_set.values()),
        "task_types": list(task_types_set)
    }


def add_favorite(store: dict[str, Any], user_id: str, project_id: str) -> Any:
    if project_id not in store["projects"]:
        return "not_found"
    
    for fav in store["user_favorites"].values():
        if fav.get("user_id") == user_id and fav.get("project_id") == project_id:
            return "already_favorited"
    
    fav_id = str(uuid.uuid4())
    store["user_favorites"][fav_id] = {
        "id": fav_id,
        "user_id": user_id,
        "project_id": project_id,
        "created_at": datetime.utcnow()
    }
    
    return {"project_id": project_id, "is_favorite": True}


def remove_favorite(store: dict[str, Any], user_id: str, project_id: str) -> bool:
    for fav_id, fav in list(store["user_favorites"].items()):
        if fav.get("user_id") == user_id and fav.get("project_id") == project_id:
            del store["user_favorites"][fav_id]
            return True
    return False


def get_favorites(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    fav_project_ids = [
        f["project_id"] for f in store["user_favorites"].values()
        if f.get("user_id") == user_id
    ]
    
    projects = [
        _enrich_project(store, store["projects"][pid], user_id)
        for pid in fav_project_ids if pid in store["projects"]
    ]
    
    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start:start + page_size]
    
    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = _filter_worklist_tasks(store, user_id)
    pending_tasks = [t for t in tasks if t.get("status") == "pending"]
    
    tasks_by_type = {"review": 0, "approval": 0, "input_required": 0}
    for task in pending_tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    
    projects = list(store["projects"].values())
    active_projects = [p for p in projects if p.get("status") == "active"]
    
    return {
        "total_pending_tasks": len(pending_tasks),
        "tasks_by_type": tasks_by_type,
        "total_projects": len(projects),
        "active_projects": len(active_projects),
        "total_clients": len(store["clients"])
    }


def get_recent_tasks(store: dict[str, Any], user_id: str, limit: int = 5) -> dict:
    tasks = _filter_worklist_tasks(store, user_id, status="pending")
    tasks.sort(key=lambda t: t.get("assigned_at") or datetime.min, reverse=True)
    return {"tasks": tasks[:limit]}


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
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    else:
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_chats(store: dict[str, Any], user_id: str, project_id: str = None,
              archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    chats = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    if not archived:
        chats = [c for c in chats if not c.get("is_archived")]
    
    if project_id:
        chats = [c for c in chats if c.get("project_id") == project_id]
    
    chats.sort(key=lambda c: c.get("last_message_at") or c.get("created_at") or datetime.min, reverse=True)
    
    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]
    
    enriched = [_enrich_chat(store, c) for c in paginated]
    
    return {
        "chats": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None
    
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][chat_id] = chat
    
    return _enrich_chat(store, chat)


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    enriched = _enrich_chat(store, chat)
    enriched["messages"] = messages
    
    return enriched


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
    
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def send_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    now = datetime.utcnow()
    
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now
    }
    store["chat_messages"][user_msg_id] = user_msg
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I received your message: '{content[:50]}...' This is a mock AI response.",
        "created_at": now + timedelta(milliseconds=100)
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    
    chat["last_message_at"] = now
    chat["updated_at"] = now
    
    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project.get("name")
    
    return {
        **chat,
        "project_name": project_name
    }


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


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    user_id = "user-001"
    
    # Create user
    store["users"][user_id] = {
        "id": user_id,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now - timedelta(days=90)
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global manufacturing and technology solutions provider",
        "industry": "Manufacturing",
        "is_active": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=30)
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "TechStart Inc",
        "description": "Innovative startup focused on AI-driven solutions",
        "industry": "Technology",
        "is_active": True,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=15)
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Global Finance Partners",
        "description": "International financial services and consulting",
        "industry": "Finance",
        "is_active": True,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=5)
    }
    
    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Complete digital overhaul of legacy systems and processes",
        "client_id": client1_id,
        "status": "active",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2)
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "AI Customer Service Platform",
        "description": "Building intelligent chatbot and customer service automation",
        "client_id": client2_id,
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1)
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Risk Assessment Framework",
        "description": "Comprehensive risk analysis and compliance system",
        "client_id": client3_id,
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Supply Chain Optimization",
        "description": "Streamlining supply chain operations with predictive analytics",
        "client_id": client1_id,
        "status": "on_hold",
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10)
    }
    
    # Create journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())
    
    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "name": "Customer Onboarding Journey",
        "project_id": project1_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=5)
    }
    
    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "name": "Support Ticket Flow",
        "project_id": project2_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=3)
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Gathering",
        "project_id": project1_id,
        "journey_id": journey1_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=38),
        "updated_at": now - timedelta(days=5)
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Design Review",
        "project_id": project1_id,
        "journey_id": journey1_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=3)
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "AI Model Training",
        "project_id": project2_id,
        "journey_id": journey2_id,
        "is_deleted": False,
        "created_at": now - timedelta(days=22),
        "updated_at": now - timedelta(days=2)
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Compliance Check",
        "project_id": project3_id,
        "journey_id": None,
        "is_deleted": False,
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(days=1)
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Final Approval",
        "project_id": project3_id,
        "journey_id": None,
        "is_deleted": False,
        "created_at": now - timedelta(days=10),
        "updated_at": now
    }
    
    # Create worklist tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["worklist_tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "user_id": user_id,
        "task_type": "review",
        "status": "pending",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5)
    }
    
    store["worklist_tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "user_id": user_id,
        "task_type": "approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }
    
    store["worklist_tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "user_id": user_id,
        "task_type": "input_required",
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2)
    }
    
    store["worklist_tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step4_id,
        "user_id": user_id,
        "task_type": "review",
        "status": "completed",
        "assigned_at": now - timedelta(days=7),
        "completed_at": now - timedelta(days=4),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=4)
    }
    
    store["worklist_tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step5_id,
        "user_id": user_id,
        "task_type": "approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1)
    }
    
    # Create user favorites
    fav1_id = str(uuid.uuid4())
    store["user_favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user_id,
        "project_id": project1_id,
        "created_at": now - timedelta(days=10)
    }
    
    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Document Analysis AI",
        "description": "AI-powered document processing and extraction",
        "long_description": "Advanced machine learning model for extracting structured data from unstructured documents. Supports PDF, images, and scanned documents.",
        "category": "ai_starter",
        "icon_url": None,
        "popularity_score": 95,
        "features": ["OCR Support", "Multi-language", "API Integration", "Batch Processing"],
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5)
    }
    
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Comprehensive project management dashboard",
        "long_description": "Ready-to-use dashboard template with KPI tracking, timeline visualization, and resource allocation views.",
        "category": "template",
        "icon_url": None,
        "popularity_score": 82,
        "features": ["Customizable Widgets", "Real-time Updates", "Export Options"],
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=10)
    }
    
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack notifications",
        "long_description": "Seamlessly integrate task updates, approvals, and alerts with your Slack channels.",
        "category": "integration",
        "icon_url": None,
        "popularity_score": 78,
        "features": ["Channel Notifications", "DM Alerts", "Slash Commands"],
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=2)
    }
    
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Data Validation Tool",
        "description": "Automated data quality and validation checks",
        "long_description": "Comprehensive tool for validating data integrity, format compliance, and business rules.",
        "category": "tool",
        "icon_url": None,
        "popularity_score": 65,
        "features": ["Rule Builder", "Batch Validation", "Error Reports"],
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1)
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Project Requirements Discussion",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=2),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(hours=2)
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": user_id,
        "title": "AI Model Configuration",
        "project_id": project2_id,
        "is_archived": False,
        "last_message_at": now - timedelta(hours=5),
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=5)
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    msg3_id = str(uuid.uuid4())
    msg4_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key requirements for the digital transformation project?",
        "created_at": now - timedelta(hours=3)
    }
    
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The key requirements include: 1) Legacy system migration, 2) Cloud infrastructure setup, 3) API integration layer, 4) User training program. Would you like me to elaborate on any of these?",
        "created_at": now - timedelta(hours=2, minutes=59)
    }
    
    store["chat_messages"][msg3_id] = {
        "id": msg3_id,
        "chat_id": chat2_id,
        "role": "user",
        "content": "How should we configure the chatbot model for customer service?",
        "created_at": now - timedelta(hours=6)
    }
    
    store["chat_messages"][msg4_id] = {
        "id": msg4_id,
        "chat_id": chat2_id,
        "role": "assistant",
        "content": "For customer service, I recommend configuring the model with: intent classification, entity extraction, sentiment analysis, and escalation rules. The training data should include common support queries.",
        "created_at": now - timedelta(hours=5, minutes=59)
    }