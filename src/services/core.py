import uuid
import csv
import io
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    ChatCreateRequest,
)
from src.database import get_store


def create_user(store: dict[str, Any], name: str, email: str, role: str, avatar_url: Optional[str] = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "email": email,
        "role": role,
        "avatar_url": avatar_url,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_users(store: dict[str, Any], search: str = None, role: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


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
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    task_count = 0
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            for step in store["steps"].values():
                if step.get("project_id") == project["id"]:
                    task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    
    return {
        **client,
        "project_count": project_count,
        "task_count": task_count,
    }


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    
    has_projects = any(p.get("client_id") == client_id for p in store["projects"].values())
    if has_projects:
        return "has_projects"
    
    del store["clients"][client_id]
    return "deleted"


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Any:
    if data.client_id not in store["clients"]:
        return "client_not_found"
    
    client = store["clients"][data.client_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "client_id": data.client_id,
        "client_name": client["name"],
        "description": data.description,
        "status": data.status or "ACTIVE",
        "is_archived": False,
        "archived_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    
    create_activity(store, "00000000-0000-0000-0000-000000000001", "PROJECT_CREATED",
                   f"Project '{data.name}' was created", "PROJECT", record_id, data.name)
    
    return _enrich_project(store, record)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project["id"]]
    step_count = len(step_ids)
    task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") in step_ids)
    
    return {
        **project,
        "step_count": step_count,
        "task_count": task_count,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project["client_id"])
    steps = []
    for step in sorted(store["steps"].values(), key=lambda s: s.get("sequence", 0)):
        if step.get("project_id") == project_id:
            tasks = []
            for task in store["tasks"].values():
                if task.get("step_id") == step["id"]:
                    assignment = next((a for a in store["task_assignments"].values() if a.get("task_id") == task["id"]), None)
                    assigned_to = None
                    if assignment:
                        user = store["users"].get(assignment.get("user_id"))
                        if user:
                            assigned_to = user["name"]
                    tasks.append({
                        "id": task["id"],
                        "name": task["name"],
                        "status": task["status"],
                        "assigned_to": assigned_to,
                    })
            steps.append({
                "id": step["id"],
                "name": step["name"],
                "phase": step.get("phase"),
                "sequence": step.get("sequence", 0),
                "task_count": len(tasks),
                "tasks": tasks,
            })
    
    return {
        "id": project["id"],
        "name": project["name"],
        "client": client,
        "description": project.get("description"),
        "status": project["status"],
        "steps": steps,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"],
    }


def get_projects(store: dict[str, Any], search: str = None, client_ids: list = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 10) -> dict:
    items = [_enrich_project(store, p) for p in store["projects"].values() if not p.get("is_archived")]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "popularity":
        sort_by = "created_at"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "client_id":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") in step_ids]
    
    for task_id in task_ids:
        assignments_to_delete = [a["id"] for a in store["task_assignments"].values() if a.get("task_id") == task_id]
        for aid in assignments_to_delete:
            del store["task_assignments"][aid]
        del store["tasks"][task_id]
    
    for step_id in step_ids:
        del store["steps"][step_id]
    
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["is_archived"] = True
    record["status"] = "ARCHIVED"
    record["archived_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


def create_step(store: dict[str, Any], project_id: str, name: str, phase: str = None, sequence: int = 0) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "project_id": project_id,
        "name": name,
        "phase": phase,
        "sequence": sequence,
        "created_at": now,
    }
    store["steps"][record_id] = record
    return record


def create_task(store: dict[str, Any], step_id: str, name: str, status: str = "REVIEW", priority: int = 0) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "step_id": step_id,
        "name": name,
        "status": status,
        "priority": priority,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return record


def create_task_assignment(store: dict[str, Any], task_id: str, user_id: str, assigned_by: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": user_id,
        "assigned_at": now,
        "assigned_by": assigned_by,
    }
    store["task_assignments"][record_id] = record
    
    task = store["tasks"].get(task_id)
    if task:
        create_activity(store, user_id, "TASK_ASSIGNED",
                       f"Task '{task['name']}' was assigned", "TASK", task_id, task["name"])
    
    return record


def get_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    step = store["steps"].get(task["step_id"])
    if not step:
        return None
    
    project = store["projects"].get(step["project_id"])
    if not project:
        return None
    
    client = store["clients"].get(project["client_id"])
    
    assignment = next((a for a in store["task_assignments"].values() if a.get("task_id") == task_id), None)
    assigned_to = None
    if assignment:
        user = store["users"].get(assignment.get("user_id"))
        if user:
            assigned_to = {"id": user["id"], "name": user["name"]}
    
    return {
        "id": task["id"],
        "name": task["name"],
        "status": task["status"],
        "priority": task.get("priority", 0),
        "step": {
            "id": step["id"],
            "name": step["name"],
            "phase": step.get("phase"),
        },
        "project": {
            "id": project["id"],
            "name": project["name"],
        },
        "client": {
            "id": client["id"],
            "name": client["name"],
        } if client else None,
        "assigned_to": assigned_to,
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def update_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    task["updated_by"] = user_id
    
    if status == "COMPLETED":
        create_activity(store, user_id, "TASK_COMPLETED",
                       f"Task '{task['name']}' was completed", "TASK", task_id, task["name"])
    
    return {
        "id": task["id"],
        "status": task["status"],
        "updated_at": task["updated_at"],
        "updated_by": user_id,
    }


def get_worklist(store: dict[str, Any], user_id: str, search: str = None, client_ids: list = None,
                 project_ids: list = None, statuses: list = None, view: str = "hierarchical",
                 page: int = 1, page_size: int = 10) -> dict:
    assigned_task_ids = [a["task_id"] for a in store["task_assignments"].values() if a.get("user_id") == user_id]
    tasks = [t for t in store["tasks"].values() if t["id"] in assigned_task_ids]
    
    enriched_tasks = []
    for task in tasks:
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        project = store["projects"].get(step["project_id"])
        if not project or project.get("is_archived"):
            continue
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        
        enriched_tasks.append({
            "task": task,
            "step": step,
            "project": project,
            "client": client,
        })
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [e for e in enriched_tasks if 
                         search_lower in e["client"]["name"].lower() or
                         search_lower in e["project"]["name"].lower() or
                         search_lower in e["step"]["name"].lower() or
                         search_lower in e["task"]["name"].lower()]
    
    if client_ids:
        enriched_tasks = [e for e in enriched_tasks if e["client"]["id"] in client_ids]
    
    if project_ids:
        enriched_tasks = [e for e in enriched_tasks if e["project"]["id"] in project_ids]
    
    if statuses:
        enriched_tasks = [e for e in enriched_tasks if e["task"]["status"] in statuses]
    
    total_tasks = len(enriched_tasks)
    unique_clients = set(e["client"]["id"] for e in enriched_tasks)
    
    start = (page - 1) * page_size
    paginated = enriched_tasks[start:start + page_size]
    
    def get_actions(status):
        return ["MARK_COMPLETE"] if status != "COMPLETED" else []
    
    if view == "flat":
        flat_tasks = [{
            "id": e["task"]["id"],
            "client_name": e["client"]["name"],
            "client_id": e["client"]["id"],
            "project_name": e["project"]["name"],
            "project_id": e["project"]["id"],
            "step_name": e["step"]["name"],
            "task_name": e["task"]["name"],
            "status": e["task"]["status"],
            "actions": get_actions(e["task"]["status"]),
        } for e in paginated]
        
        return {
            "data": {
                "total_tasks": total_tasks,
                "total_clients": len(unique_clients),
                "clients": None,
                "flat_tasks": flat_tasks,
            },
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total_tasks,
                "total_pages": (total_tasks + page_size - 1) // page_size if total_tasks > 0 else 0,
            }
        }
    
    clients_dict = {}
    for e in paginated:
        client_id = e["client"]["id"]
        if client_id not in clients_dict:
            clients_dict[client_id] = {
                "id": client_id,
                "name": e["client"]["name"],
                "projects": {},
            }
        
        project_id = e["project"]["id"]
        if project_id not in clients_dict[client_id]["projects"]:
            clients_dict[client_id]["projects"][project_id] = {
                "id": project_id,
                "name": e["project"]["name"],
                "steps": set(),
                "tasks": [],
            }
        
        clients_dict[client_id]["projects"][project_id]["steps"].add(e["step"]["id"])
        clients_dict[client_id]["projects"][project_id]["tasks"].append({
            "id": e["task"]["id"],
            "step_name": e["step"]["name"],
            "task_name": e["task"]["name"],
            "status": e["task"]["status"],
            "actions": get_actions(e["task"]["status"]),
        })
    
    clients = []
    for client_id, client_data in clients_dict.items():
        projects = []
        for project_id, project_data in client_data["projects"].items():
            projects.append({
                "id": project_id,
                "name": project_data["name"],
                "step_count": len(project_data["steps"]),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"],
            })
        clients.append({
            "id": client_id,
            "name": client_data["name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })
    
    return {
        "data": {
            "total_tasks": total_tasks,
            "total_clients": len(unique_clients),
            "clients": clients,
            "flat_tasks": None,
        },
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_tasks,
            "total_pages": (total_tasks + page_size - 1) // page_size if total_tasks > 0 else 0,
        }
    }


def export_worklist(store: dict[str, Any], user_id: str, search: str = None,
                   client_ids: list = None, project_ids: list = None, statuses: list = None) -> str:
    assigned_task_ids = [a["task_id"] for a in store["task_assignments"].values() if a.get("user_id") == user_id]
    tasks = [t for t in store["tasks"].values() if t["id"] in assigned_task_ids]
    
    enriched_tasks = []
    for task in tasks:
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        project = store["projects"].get(step["project_id"])
        if not project or project.get("is_archived"):
            continue
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        enriched_tasks.append({
            "task": task,
            "step": step,
            "project": project,
            "client": client,
        })
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [e for e in enriched_tasks if 
                         search_lower in e["client"]["name"].lower() or
                         search_lower in e["project"]["name"].lower() or
                         search_lower in e["step"]["name"].lower()]
    
    if client_ids:
        enriched_tasks = [e for e in enriched_tasks if e["client"]["id"] in client_ids]
    
    if project_ids:
        enriched_tasks = [e for e in enriched_tasks if e["project"]["id"] in project_ids]
    
    if statuses:
        enriched_tasks = [e for e in enriched_tasks if e["task"]["status"] in statuses]
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Task ID", "Task Name", "Status", "Step", "Project", "Client"])
    
    for e in enriched_tasks:
        writer.writerow([
            e["task"]["id"],
            e["task"]["name"],
            e["task"]["status"],
            e["step"]["name"],
            e["project"]["name"],
            e["client"]["name"],
        ])
    
    return output.getvalue()


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> Any:
    if data.project_id and data.project_id not in store["projects"]:
        return "project_not_found"
    
    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        if project:
            project_name = project["name"]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "project_id": data.project_id,
        "project_name": project_name,
        "title": data.title,
        "is_archived": False,
        "archived_at": None,
        "last_message_at": None,
        "created_at": now,
    }
    store["chats"][record_id] = record
    
    create_activity(store, user_id, "CHAT_STARTED",
                   f"Chat '{data.title}' was started", "CHAT", record_id, data.title)
    
    return _enrich_chat(store, record)


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
    return {
        **chat,
        "message_count": message_count,
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    messages = sorted(
        [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id],
        key=lambda m: m["created_at"]
    )
    
    return {
        "id": chat["id"],
        "title": chat["title"],
        "project_id": chat.get("project_id"),
        "project_name": chat.get("project_name"),
        "messages": messages,
        "is_archived": chat.get("is_archived", False),
        "created_at": chat["created_at"],
    }


def get_chats(store: dict[str, Any], user_id: str, project_id: str = None,
              archived: bool = False, page: int = 1, page_size: int = 10) -> dict:
    items = [_enrich_chat(store, c) for c in store["chats"].values() 
             if c.get("user_id") == user_id and c.get("is_archived", False) == archived]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    items.sort(key=lambda c: c.get("last_message_at") or c.get("created_at"), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False
    
    messages_to_delete = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in messages_to_delete:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    chat["is_archived"] = True
    chat["archived_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "content": content,
        "role": "USER",
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    chat["last_message_at"] = now
    
    return record


def create_activity(store: dict[str, Any], user_id: str, activity_type: str,
                   description: str, entity_type: str, entity_id: str, entity_name: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }
    store["activities"][record_id] = record
    return record


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    assigned_task_ids = [a["task_id"] for a in store["task_assignments"].values() if a.get("user_id") == user_id]
    tasks = [t for t in store["tasks"].values() if t["id"] in assigned_task_ids]
    
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") == "COMPLETED")
    pending_tasks = total_tasks - completed_tasks
    
    tasks_by_status = {
        "REVIEW": 0,
        "COMPLETED": 0,
        "INPUT_REQUIRED": 0,
        "APPROVAL": 0,
    }
    for task in tasks:
        status = task.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    active_projects = sum(1 for p in store["projects"].values() 
                         if p.get("status") == "ACTIVE" and not p.get("is_archived"))
    total_clients = len(store["clients"])
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_status": tasks_by_status,
        "active_projects": active_projects,
        "total_clients": total_clients,
    }


def get_dashboard_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [a for a in store["activities"].values() if a.get("user_id") == user_id]
    activities.sort(key=lambda a: a["created_at"], reverse=True)
    return {"data": activities[:limit]}


def create_marketplace_item(store: dict[str, Any], name: str, description: str, category: str,
                           version: str, author: str, long_description: str = None,
                           icon_url: str = None, screenshots: list = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": name,
        "description": description,
        "long_description": long_description,
        "category": category,
        "icon_url": icon_url,
        "screenshots": screenshots or [],
        "popularity_score": 0,
        "install_count": 0,
        "version": version,
        "author": author,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                         sort_by: str = "popularity", order: str = "desc",
                         page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                search_lower in i.get("description", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    reverse = (order == "desc")
    sort_field = "popularity_score" if sort_by == "popularity" else sort_by
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def install_marketplace_item(store: dict[str, Any], item_id: str, project_id: str, user_id: str) -> Any:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return "item_not_found"
    
    if project_id not in store["projects"]:
        return "project_not_found"
    
    existing = any(i for i in store["marketplace_installations"].values()
                  if i.get("item_id") == item_id and i.get("project_id") == project_id)
    if existing:
        return "already_installed"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "item_id": item_id,
        "project_id": project_id,
        "user_id": user_id,
        "installed_at": now,
    }
    store["marketplace_installations"][record_id] = record
    
    item["install_count"] = item.get("install_count", 0) + 1
    item["popularity_score"] = item.get("popularity_score", 0) + 1
    
    return record


def get_favorites(store: dict[str, Any], user_id: str, entity_type: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    enriched = []
    for fav in items:
        entity_name = ""
        etype = fav.get("entity_type")
        eid = fav.get("entity_id")
        
        if etype == "PROJECT":
            entity = store["projects"].get(eid)
            entity_name = entity["name"] if entity else "Unknown"
        elif etype == "CHAT":
            entity = store["chats"].get(eid)
            entity_name = entity["title"] if entity else "Unknown"
        elif etype == "MARKETPLACE_ITEM":
            entity = store["marketplace_items"].get(eid)
            entity_name = entity["name"] if entity else "Unknown"
        
        enriched.append({
            **fav,
            "entity_name": entity_name,
        })
    
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, entity_type: str, entity_id: str) -> Any:
    if entity_type == "PROJECT" and entity_id not in store["projects"]:
        return "entity_not_found"
    elif entity_type == "CHAT" and entity_id not in store["chats"]:
        return "entity_not_found"
    elif entity_type == "MARKETPLACE_ITEM" and entity_id not in store["marketplace_items"]:
        return "entity_not_found"
    
    existing = any(f for f in store["favorites"].values()
                  if f.get("user_id") == user_id and f.get("entity_type") == entity_type and f.get("entity_id") == entity_id)
    if existing:
        return "already_favorited"
    
    entity_name = ""
    if entity_type == "PROJECT":
        entity_name = store["projects"][entity_id]["name"]
    elif entity_type == "CHAT":
        entity_name = store["chats"][entity_id]["title"]
    elif entity_type == "MARKETPLACE_ITEM":
        entity_name = store["marketplace_items"][entity_id]["name"]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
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


def get_archives(store: dict[str, Any], user_id: str, archive_type: str = None,
                search: str = None, page: int = 1, page_size: int = 20) -> dict:
    archives = []
    
    for project in store["projects"].values():
        if project.get("is_archived"):
            archives.append({
                "id": project["id"],
                "type": "PROJECT",
                "name": project["name"],
                "archived_at": project.get("archived_at") or project.get("updated_at"),
            })
    
    for chat in store["chats"].values():
        if chat.get("is_archived") and chat.get("user_id") == user_id:
            archives.append({
                "id": chat["id"],
                "type": "CHAT",
                "name": chat["title"],
                "archived_at": chat.get("archived_at") or chat.get("created_at"),
            })
    
    if archive_type:
        archives = [a for a in archives if a["type"] == archive_type]
    
    if search:
        search_lower = search.lower()
        archives = [a for a in archives if search_lower in a["name"].lower()]
    
    archives.sort(key=lambda a: a["archived_at"], reverse=True)
    
    total = len(archives)
    start = (page - 1) * page_size
    paginated = archives[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def restore_archive(store: dict[str, Any], archive_id: str, user_id: str) -> Optional[dict]:
    now = datetime.utcnow()
    
    if archive_id in store["projects"]:
        project = store["projects"][archive_id]
        if project.get("is_archived"):
            project["is_archived"] = False
            project["archived_at"] = None
            project["status"] = "ACTIVE"
            project["updated_at"] = now
            return {
                "id": project["id"],
                "type": "PROJECT",
                "restored": True,
                "restored_at": now,
            }
    
    if archive_id in store["chats"]:
        chat = store["chats"][archive_id]
        if chat.get("is_archived") and chat.get("user_id") == user_id:
            chat["is_archived"] = False
            chat["archived_at"] = None
            return {
                "id": chat["id"],
                "type": "CHAT",
                "restored": True,
                "restored_at": now,
            }
    
    return None


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["users"]:
        return
    
    user1 = create_user(store, "John Smith", "john.smith@taskflow.ai", "Project Manager", 
                       "https://api.dicebear.com/7.x/avataaars/svg?seed=john")
    user1_id = user1["id"]
    store["users"]["00000000-0000-0000-0000-000000000001"] = {
        **user1,
        "id": "00000000-0000-0000-0000-000000000001"
    }
    del store["users"][user1_id]
    user1_id = "00000000-0000-0000-0000-000000000001"
    
    user2 = create_user(store, "Sarah Johnson", "sarah.johnson@taskflow.ai", "Developer",
                       "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah")
    user3 = create_user(store, "Mike Wilson", "mike.wilson@taskflow.ai", "Designer",
                       "https://api.dicebear.com/7.x/avataaars/svg?seed=mike")
    user4 = create_user(store, "Emily Chen", "emily.chen@taskflow.ai", "Analyst",
                       "https://api.dicebear.com/7.x/avataaars/svg?seed=emily")
    
    client1 = create_client(store, ClientCreateRequest(
        name="Acme Corporation",
        description="Global technology solutions provider",
        industry="Technology"
    ))
    client2 = create_client(store, ClientCreateRequest(
        name="TechStart Inc",
        description="Innovative startup in AI space",
        industry="Artificial Intelligence"
    ))
    client3 = create_client(store, ClientCreateRequest(
        name="Global Finance Ltd",
        description="International financial services",
        industry="Finance"
    ))
    client4 = create_client(store, ClientCreateRequest(
        name="Healthcare Plus",
        description="Healthcare technology solutions",
        industry="Healthcare"
    ))
    
    project1 = store["projects"][list(store["projects"].keys())[-1]] if store["projects"] else None
    create_project(store, ProjectCreateRequest(
        name="Website Redesign",
        client_id=client1["id"],
        description="Complete redesign of corporate website with modern UX",
        status="ACTIVE"
    ))
    project1_id = list(store["projects"].keys())[-1]
    
    create_project(store, ProjectCreateRequest(
        name="Mobile App Development",
        client_id=client2["id"],
        description="Native mobile application for iOS and Android",
        status="ACTIVE"
    ))
    project2_id = list(store["projects"].keys())[-1]
    
    create_project(store, ProjectCreateRequest(
        name="Data Migration",
        client_id=client3["id"],
        description="Legacy system data migration to cloud",
        status="ON_HOLD"
    ))
    project3_id = list(store["projects"].keys())[-1]
    
    create_project(store, ProjectCreateRequest(
        name="Security Audit",
        client_id=client1["id"],
        description="Comprehensive security assessment and recommendations",
        status="ACTIVE"
    ))
    project4_id = list(store["projects"].keys())[-1]
    
    step1 = create_step(store, project1_id, "Requirements Gathering", "Planning", 1)
    step2 = create_step(store, project1_id, "Design Phase", "Design", 2)
    step3 = create_step(store, project1_id, "Development", "Build", 3)
    step4 = create_step(store, project1_id, "Testing", "QA", 4)
    
    step5 = create_step(store, project2_id, "UI/UX Design", "Design", 1)
    step6 = create_step(store, project2_id, "Backend Development", "Build", 2)
    step7 = create_step(store, project2_id, "Integration", "Build", 3)
    
    step8 = create_step(store, project3_id, "Data Assessment", "Analysis", 1)
    step9 = create_step(store, project3_id, "Migration Planning", "Planning", 2)
    
    step10 = create_step(store, project4_id, "Vulnerability Assessment", "Analysis", 1)
    step11 = create_step(store, project4_id, "Penetration Testing", "Testing", 2)
    
    task1 = create_task(store, step1["id"], "Stakeholder Interviews", "REVIEW", 1)
    task2 = create_task(store, step1["id"], "Document Requirements", "INPUT_REQUIRED", 2)
    task3 = create_task(store, step2["id"], "Create Wireframes", "APPROVAL", 1)
    task4 = create_task(store, step2["id"], "Design Mockups", "REVIEW", 2)
    task5 = create_task(store, step3["id"], "Frontend Development", "INPUT_REQUIRED", 1)
    task6 = create_task(store, step3["id"], "Backend API", "REVIEW", 2)
    task7 = create_task(store, step4["id"], "Unit Testing", "COMPLETED", 1)
    
    task8 = create_task(store, step5["id"], "App Wireframes", "REVIEW", 1)
    task9 = create_task(store, step5["id"], "User Flow Design", "APPROVAL", 2)
    task10 = create_task(store, step6["id"], "API Development", "INPUT_REQUIRED", 1)
    task11 = create_task(store, step7["id"], "Third-party Integrations", "REVIEW", 1)
    
    task12 = create_task(store, step8["id"], "Data Inventory", "COMPLETED", 1)
    task13 = create_task(store, step9["id"], "Migration Strategy", "REVIEW", 1)
    
    task14 = create_task(store, step10["id"], "Security Scan", "APPROVAL", 1)
    task15 = create_task(store, step11["id"], "Pen Test Execution", "INPUT_REQUIRED", 1)
    
    create_task_assignment(store, task1["id"], user1_id, user1_id)
    create_task_assignment(store, task2["id"], user1_id, user1_id)
    create_task_assignment(store, task3["id"], user1_id, user1_id)
    create_task_assignment(store, task4["id"], user1_id, user1_id)
    create_task_assignment(store, task5["id"], user1_id, user1_id)
    create_task_assignment(store, task6["id"], user2["id"], user1_id)
    create_task_assignment(store, task7["id"], user2["id"], user1_id)
    create_task_assignment(store, task8["id"], user1_id, user1_id)
    create_task_assignment(store, task9["id"], user3["id"], user1_id)
    create_task_assignment(store, task10["id"], user1_id, user1_id)
    create_task_assignment(store, task11["id"], user1_id, user1_id)
    create_task_assignment(store, task12["id"], user4["id"], user1_id)
    create_task_assignment(store, task13["id"], user1_id, user1_id)
    create_task_assignment(store, task14["id"], user1_id, user1_id)
    create_task_assignment(store, task15["id"], user1_id, user1_id)
    
    chat1_data = ChatCreateRequest(title="Project Discussion - Website Redesign", project_id=project1_id)
    chat1 = create_chat(store, user1_id, chat1_data)
    if isinstance(chat1, dict):
        send_chat_message(store, chat1["id"], user1_id, "What's the timeline for the wireframes?")
    
    chat2_data = ChatCreateRequest(title="Mobile App Feature Planning")
    chat2 = create_chat(store, user1_id, chat2_data)
    if isinstance(chat2, dict):
        send_chat_message(store, chat2["id"], user1_id, "Let's discuss the key features for the mobile app")
    
    create_marketplace_item(
        store, 
        "Project Kickoff Template",
        "Comprehensive template for project initiation with stakeholder mapping",
        "TEMPLATE",
        "1.2.0",
        "TaskFlow Team",
        "This template includes all necessary documents and checklists for a successful project kickoff...",
        "https://api.dicebear.com/7.x/shapes/svg?seed=kickoff",
        ["https://example.com/screenshot1.png", "https://example.com/screenshot2.png"]
    )
    
    create_marketplace_item(
        store,
        "Agile Sprint Board",
        "Kanban-style board for agile sprint management",
        "TOOL",
        "2.0.1",
        "Agile Solutions",
        "A powerful sprint board tool that integrates seamlessly with TaskFlow...",
        "https://api.dicebear.com/7.x/shapes/svg?seed=agile",
        []
    )
    
    create_marketplace_item(
        store,
        "AI Task Prioritizer",
        "Machine learning powered task prioritization assistant",
        "ACCELERATOR",
        "1.0.0",
        "TaskFlow AI Lab",
        "Uses advanced ML algorithms to suggest optimal task ordering...",
        "https://api.dicebear.com/7.x/shapes/svg?seed=ai",
        []
    )
    
    create_marketplace_item(
        store,
        "Slack Integration",
        "Connect TaskFlow with Slack for real-time notifications",
        "INTEGRATION",
        "3.1.0",
        "Integration Partners",
        "Get instant Slack notifications for task updates, comments, and mentions...",
        "https://api.dicebear.com/7.x/shapes/svg?seed=slack",
        []
    )
    
    create_marketplace_item(
        store,
        "Risk Assessment Matrix",
        "Visual risk assessment and mitigation planning tool",
        "TEMPLATE",
        "1.5.2",
        "Risk Management Pro",
        "Identify, assess, and track project risks with this comprehensive matrix...",
        "https://api.dicebear.com/7.x/shapes/svg?seed=risk",
        []
    )