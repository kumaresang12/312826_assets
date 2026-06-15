import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
    ChatCreate,
)
from src.database import get_store


# Helper functions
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


# Client functions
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
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 10) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    enriched = [_enrich_client(store, i) for i in items]
    return _paginate(enriched, page, page_size)


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if record:
        return _enrich_client(store, record)
    return None


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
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
    # Cascade delete projects
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        delete_project(store, pid)
    del store["clients"][client_id]
    return True


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    client_id = client["id"]
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    task_count = 0
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            task_count += sum(1 for t in store["tasks"].values() if t.get("project_id") == project["id"])
    return {**client, "project_count": project_count, "task_count": task_count}


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_favorite": False,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 is_favorite: bool = None, is_archived: bool = None,
                 page: int = 1, page_size: int = 10) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]
    
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    enriched = [_enrich_project(store, i) for i in items]
    return _paginate(enriched, page, page_size)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if record:
        return _enrich_project(store, record)
    return None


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
    # Cascade delete tasks
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        delete_task(store, tid)
    del store["projects"][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str, is_favorite: bool) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["is_favorite"] = is_favorite
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def toggle_project_archive(store: dict[str, Any], project_id: str, is_archived: bool) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["is_archived"] = is_archived
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    project_id = project["id"]
    client_id = project.get("client_id")
    client = store["clients"].get(client_id)
    client_name = client["name"] if client else ""
    
    tasks = [t for t in store["tasks"].values() if t.get("project_id") == project_id]
    task_count = len(tasks)
    step_names = set(t.get("step_name") for t in tasks if t.get("step_name"))
    step_count = len(step_names)
    
    return {
        **project,
        "client_name": client_name,
        "task_count": task_count,
        "step_count": step_count,
    }


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    # Create notification for assignee if assigned
    if data.assignee_id:
        _create_notification(
            store,
            user_id=data.assignee_id,
            notification_type="task_assigned",
            title="New Task Assigned",
            message=f"You have been assigned to task: {data.step_name}",
            reference_type="task",
            reference_id=record_id,
        )
    
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], search: str = None, client_id: list[str] = None,
              project_id: list[str] = None, task_type: list[str] = None, status: str = None,
              assignee_id: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    
    # Enrich all tasks first for searching
    enriched_items = [_enrich_task(store, t) for t in items]
    
    if search:
        search_lower = search.lower()
        enriched_items = [
            i for i in enriched_items
            if search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
        ]
    
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_id]
    
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_id]
    
    if task_type:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_type]
    
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    
    if assignee_id:
        enriched_items = [i for i in enriched_items if i.get("assignee_id") == assignee_id]
    
    reverse = (order == "desc")
    enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return _paginate(enriched_items, page, page_size)


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_id: list[str] = None,
                      project_id: list[str] = None, task_type: list[str] = None, status: str = None,
                      page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    enriched_items = [_enrich_task(store, t) for t in items]
    
    if search:
        search_lower = search.lower()
        enriched_items = [
            i for i in enriched_items
            if search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
        ]
    
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") in client_id]
    
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") in project_id]
    
    if task_type:
        enriched_items = [i for i in enriched_items if i.get("task_type") in task_type]
    
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    
    # Group by client
    clients_dict = {}
    for task in enriched_items:
        cid = task.get("client_id", "")
        cname = task.get("client_name", "")
        pid = task.get("project_id", "")
        pname = task.get("project_name", "")
        
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": cname,
                "projects": {},
            }
        
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": pname,
                "tasks": [],
            }
        
        clients_dict[cid]["projects"][pid]["tasks"].append(task)
    
    # Build final structure
    clients_list = []
    for client_data in clients_dict.values():
        projects_list = []
        for proj_data in client_data["projects"].values():
            tasks = proj_data["tasks"]
            step_names = set(t.get("step_name") for t in tasks)
            projects_list.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(step_names),
                "task_count": len(tasks),
                "tasks": tasks,
            })
        
        total_tasks = sum(p["task_count"] for p in projects_list)
        clients_list.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects_list),
            "task_count": total_tasks,
            "projects": projects_list,
        })
    
    total_tasks = sum(c["task_count"] for c in clients_list)
    total_clients = len(clients_list)
    
    # Paginate clients
    start = (page - 1) * page_size
    paginated_clients = clients_list[start:start + page_size]
    
    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if record:
        return _enrich_task(store, record)
    return None


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_assignee = record.get("assignee_id")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Notification if assignee changed
    new_assignee = record.get("assignee_id")
    if new_assignee and new_assignee != old_assignee:
        _create_notification(
            store,
            user_id=new_assignee,
            notification_type="task_assigned",
            title="Task Assigned",
            message=f"You have been assigned to task: {record.get('step_name')}",
            reference_type="task",
            reference_id=task_id,
        )
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


def complete_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["status"] = "completed"
    record["completed_at"] = now
    record["updated_at"] = now
    
    # Create notification for completion
    project = store["projects"].get(record.get("project_id"))
    if project:
        # Notify all users (in real app, this would be project stakeholders)
        for user in list(store["users"].values())[:3]:
            _create_notification(
                store,
                user_id=user["id"],
                notification_type="task_completed",
                title="Task Completed",
                message=f"Task '{record.get('step_name')}' has been completed",
                reference_type="task",
                reference_id=task_id,
            )
    
    return _enrich_task(store, record)


def assign_task(store: dict[str, Any], task_id: str, assignee_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    record["assignee_id"] = assignee_id
    record["updated_at"] = datetime.utcnow()
    
    _create_notification(
        store,
        user_id=assignee_id,
        notification_type="task_assigned",
        title="Task Assigned",
        message=f"You have been assigned to task: {record.get('step_name')}",
        reference_type="task",
        reference_id=task_id,
    )
    
    return _enrich_task(store, record)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    project_id = task.get("project_id")
    project = store["projects"].get(project_id)
    project_name = project["name"] if project else ""
    client_id = project.get("client_id") if project else ""
    client = store["clients"].get(client_id) if client_id else None
    client_name = client["name"] if client else ""
    
    assignee_id = task.get("assignee_id")
    assignee = store["users"].get(assignee_id) if assignee_id else None
    assignee_name = assignee["name"] if assignee else None
    
    return {
        **task,
        "project_name": project_name,
        "client_id": client_id,
        "client_name": client_name,
        "assignee_name": assignee_name,
    }


# User functions
def get_users(store: dict[str, Any], search: str = None, role: str = None,
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_current_user(store: dict[str, Any]) -> dict:
    users = list(store["users"].values())
    if users:
        return users[0]
    # Create a default user if none exists
    return _create_user(store, "Current User", "current.user@example.com", "Admin")


def _create_user(store: dict[str, Any], name: str, email: str, role: str, avatar_url: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "email": email,
        "role": role,
        "avatar_url": avatar_url,
        "created_at": now,
    }
    store["users"][record_id] = record
    return record


# Notification functions
def _create_notification(store: dict[str, Any], user_id: str, notification_type: str,
                         title: str, message: str, reference_type: str = None,
                         reference_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "reference_type": reference_type,
        "reference_id": reference_id,
        "is_read": False,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notifications(store: dict[str, Any], user_id: str, is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def get_notification_count(store: dict[str, Any], user_id: str) -> int:
    return sum(
        1 for n in store["notifications"].values()
        if n.get("user_id") == user_id and not n.get("is_read")
    )


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return count


# Chat functions
def create_chat(store: dict[str, Any], user_id: str, data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "user_id": user_id,
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def get_chats(store: dict[str, Any], user_id: str, is_archived: bool = False,
              page: int = 1, page_size: int = 10) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)
    return _paginate(items, page, page_size)


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    
    messages = [
        m for m in store["chat_messages"].values()
        if m.get("chat_id") == chat_id
    ]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    
    return {**record, "messages": messages}


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    # Delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    del store["chats"][chat_id]
    return True


def toggle_chat_archive(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    record["is_archived"] = is_archived
    record["updated_at"] = datetime.utcnow()
    return record


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> dict:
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
    
    # Create AI response
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"Thank you for your message. I've received: '{content[:50]}...' and I'm here to help with your task management needs.",
        "created_at": now,
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    # Update chat last_message_at
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = now
        chat["updated_at"] = now
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    
    tasks_by_type = {
        "Review": 0,
        "Approval": 0,
        "Input Required": 0,
    }
    for task in tasks:
        task_type = task.get("task_type")
        if task_type in tasks_by_type:
            tasks_by_type[task_type] += 1
    
    total_projects = len(store["projects"])
    total_clients = len(store["clients"])
    
    # Recent activity - last 5 tasks by updated_at
    sorted_tasks = sorted(tasks, key=lambda t: t.get("updated_at") or datetime.min, reverse=True)
    recent_activity = [_enrich_task(store, t) for t in sorted_tasks[:5]]
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_type": tasks_by_type,
        "total_projects": total_projects,
        "total_clients": total_clients,
        "recent_activity": recent_activity,
    }


# Marketplace functions
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    items.sort(key=lambda i: i.get("usage_count", 0), reverse=True)
    return _paginate(items, page, page_size)


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def _create_marketplace_item(store: dict[str, Any], name: str, description: str,
                              category: str, icon: str = None, usage_count: int = 0) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "category": category,
        "icon": icon,
        "usage_count": usage_count,
        "created_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


# Seed data
def seed_data() -> None:
    store = get_store()
    
    # Check if already seeded
    if store.get("users"):
        return
    
    # Create users
    user1 = _create_user(store, "Alice Johnson", "alice.johnson@reinvention.ai", "Project Manager")
    user2 = _create_user(store, "Bob Smith", "bob.smith@reinvention.ai", "Developer")
    user3 = _create_user(store, "Carol Williams", "carol.williams@reinvention.ai", "Designer")
    user4 = _create_user(store, "David Brown", "david.brown@reinvention.ai", "Analyst")
    
    # Create clients
    client1_data = ClientCreate(name="Acme Corporation", description="Enterprise software solutions provider")
    client1 = create_client(store, client1_data)
    
    client2_data = ClientCreate(name="TechStart Inc", description="Innovative startup in AI/ML space")
    client2 = create_client(store, client2_data)
    
    client3_data = ClientCreate(name="Global Finance Ltd", description="International financial services company")
    client3 = create_client(store, client3_data)
    
    # Create projects
    project1_data = ProjectCreate(
        name="Customer Portal Redesign",
        description="Modernize the customer-facing portal with new UX",
        client_id=client1["id"]
    )
    project1 = create_project(store, project1_data)
    
    project2_data = ProjectCreate(
        name="AI Chatbot Implementation",
        description="Deploy AI-powered customer support chatbot",
        client_id=client1["id"]
    )
    project2 = create_project(store, project2_data)
    
    project3_data = ProjectCreate(
        name="Mobile App Development",
        description="Build native mobile applications for iOS and Android",
        client_id=client2["id"]
    )
    project3 = create_project(store, project3_data)
    
    project4_data = ProjectCreate(
        name="Data Analytics Dashboard",
        description="Real-time analytics and reporting platform",
        client_id=client3["id"]
    )
    project4 = create_project(store, project4_data)
    
    # Create tasks
    today = date.today()
    
    task1_data = TaskCreate(
        project_id=project1["id"],
        step_name="UX Wireframes Review",
        task_type="Review",
        description="Review the initial wireframes for the customer portal",
        assignee_id=user3["id"],
        due_date=today + timedelta(days=7)
    )
    create_task(store, task1_data)
    
    task2_data = TaskCreate(
        project_id=project1["id"],
        step_name="Technical Architecture Approval",
        task_type="Approval",
        description="Approve the proposed technical architecture",
        assignee_id=user2["id"],
        due_date=today + timedelta(days=3)
    )
    create_task(store, task2_data)
    
    task3_data = TaskCreate(
        project_id=project2["id"],
        step_name="Training Data Collection",
        task_type="Input Required",
        description="Provide sample conversations for chatbot training",
        assignee_id=user1["id"],
        due_date=today + timedelta(days=14)
    )
    create_task(store, task3_data)
    
    task4_data = TaskCreate(
        project_id=project3["id"],
        step_name="Design Mockups Review",
        task_type="Review",
        description="Review mobile app design mockups",
        assignee_id=user3["id"],
        due_date=today + timedelta(days=5)
    )
    create_task(store, task4_data)
    
    task5_data = TaskCreate(
        project_id=project4["id"],
        step_name="KPI Requirements",
        task_type="Input Required",
        description="Define the key performance indicators for the dashboard",
        assignee_id=user4["id"],
        due_date=today + timedelta(days=10)
    )
    create_task(store, task5_data)
    
    # Create marketplace items
    _create_marketplace_item(
        store,
        name="Project Kickoff Assistant",
        description="AI-powered assistant to help structure and plan new projects with stakeholder analysis and timeline generation",
        category="ai_starter",
        icon="rocket",
        usage_count=1250
    )
    
    _create_marketplace_item(
        store,
        name="Weekly Status Report",
        description="Template for generating comprehensive weekly project status reports with automatic metrics aggregation",
        category="template",
        icon="document",
        usage_count=890
    )
    
    _create_marketplace_item(
        store,
        name="Risk Assessment Prompt",
        description="Structured prompt for identifying and evaluating project risks with mitigation strategies",
        category="prompt",
        icon="shield",
        usage_count=567
    )
    
    _create_marketplace_item(
        store,
        name="Meeting Notes Summarizer",
        description="AI assistant that summarizes meeting recordings and extracts action items automatically",
        category="ai_starter",
        icon="microphone",
        usage_count=2100
    )
    
    _create_marketplace_item(
        store,
        name="Sprint Planning Template",
        description="Agile sprint planning template with story point estimation and capacity planning",
        category="template",
        icon="calendar",
        usage_count=1456
    )