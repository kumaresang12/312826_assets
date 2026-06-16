"""Core business logic using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    StepCreate, StepUpdate,
    TaskCreate, TaskUpdate,
    CommentCreate,
    UserUpdate,
    FavoriteCreate,
    ChatCreate, ChatUpdate, ChatMessageCreate,
    UseTemplateRequest,
)
from src.database import get_store


# ============ HELPER FUNCTIONS ============

def _get_current_user_id() -> str:
    """Get current user ID (mock implementation)."""
    store = get_store()
    users = list(store.get("users", {}).values())
    if users:
        return users[0]["id"]
    return "system"


def _get_user_name(store: dict, user_id: Optional[str]) -> str:
    """Get user name by ID."""
    if not user_id:
        return ""
    user = store["users"].get(user_id)
    return user["name"] if user else ""


def _create_activity_log(store: dict, task_id: Optional[str], action_type: str, metadata: Optional[dict] = None) -> dict:
    """Create an activity log entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    actor_id = _get_current_user_id()
    record = {
        "id": record_id,
        "task_id": task_id,
        "action_type": action_type,
        "actor_id": actor_id,
        "actor_name": _get_user_name(store, actor_id),
        "metadata": metadata,
        "timestamp": now,
    }
    store["activity_logs"][record_id] = record
    return record


def _create_notification(store: dict, user_id: str, notif_type: str, title: str, message: str, resource_type: Optional[str] = None, resource_id: Optional[str] = None) -> dict:
    """Create a notification."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notif_type,
        "title": title,
        "message": message,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "is_read": False,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


# ============ CLIENT FUNCTIONS ============

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "project_count": 0,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_clients(store: dict[str, Any], search: str = None, status: str = None, sort_by: str = "created_at", order: str = "asc", page: int = 1, page_size: int = 10) -> dict:
    items = list(store["clients"].values())
    
    # Compute counts
    for item in items:
        project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == item["id"])
        task_count = 0
        for p in store["projects"].values():
            if p.get("client_id") == item["id"]:
                for s in store["steps"].values():
                    if s.get("project_id") == p["id"]:
                        task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == s["id"])
        item["project_count"] = project_count
        item["task_count"] = task_count
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    project_count = sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)
    task_count = 0
    for p in store["projects"].values():
        if p.get("client_id") == client_id:
            for s in store["steps"].values():
                if s.get("project_id") == p["id"]:
                    task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == s["id"])
    
    client["project_count"] = project_count
    client["task_count"] = task_count
    return client


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_client(store, client_id)


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    store["clients"][client_id]["status"] = "archived"
    store["clients"][client_id]["updated_at"] = datetime.utcnow()
    # Cascade to projects
    for p in store["projects"].values():
        if p.get("client_id") == client_id:
            p["status"] = "archived"
            p["updated_at"] = datetime.utcnow()
    return True


# ============ PROJECT FUNCTIONS ============

def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    record = {
        "id": record_id,
        **data.model_dump(),
        "client_name": client["name"] if client else "",
        "step_count": 0,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None, status: str = None, sort_by: str = "created_at", order: str = "asc", page: int = 1, page_size: int = 10) -> dict:
    items = list(store["projects"].values())
    
    # Compute counts and client_name
    for item in items:
        client = store["clients"].get(item.get("client_id"))
        item["client_name"] = client["name"] if client else ""
        step_count = sum(1 for s in store["steps"].values() if s.get("project_id") == item["id"])
        task_count = 0
        for s in store["steps"].values():
            if s.get("project_id") == item["id"]:
                task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == s["id"])
        item["step_count"] = step_count
        item["task_count"] = task_count
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id"))
    project["client_name"] = client["name"] if client else ""
    step_count = sum(1 for s in store["steps"].values() if s.get("project_id") == project_id)
    task_count = 0
    for s in store["steps"].values():
        if s.get("project_id") == project_id:
            task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == s["id"])
    project["step_count"] = step_count
    project["task_count"] = task_count
    return project


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_project(store, project_id)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    store["projects"][project_id]["status"] = "archived"
    store["projects"][project_id]["updated_at"] = datetime.utcnow()
    return True


def search_projects(store: dict[str, Any], q: str) -> List[dict]:
    items = list(store["projects"].values())
    q_lower = q.lower()
    matches = [i for i in items if q_lower in str(i.get("name", "")).lower()]
    results = []
    for item in matches[:10]:
        client = store["clients"].get(item.get("client_id"))
        results.append({
            "id": item["id"],
            "name": item["name"],
            "client_name": client["name"] if client else "",
        })
    return results


# ============ STEP FUNCTIONS ============

def create_step(store: dict[str, Any], data: StepCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project = store["projects"].get(data.project_id)
    
    # Auto-assign order if not provided
    order = data.order
    if order == 0:
        existing_orders = [s.get("order", 0) for s in store["steps"].values() if s.get("project_id") == data.project_id]
        order = max(existing_orders) + 1 if existing_orders else 0
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "order": order,
        "project_name": project["name"] if project else "",
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return record


def get_steps(store: dict[str, Any], search: str = None, project_id: str = None, status: str = None, page: int = 1, page_size: int = 10) -> dict:
    items = list(store["steps"].values())
    
    for item in items:
        project = store["projects"].get(item.get("project_id"))
        item["project_name"] = project["name"] if project else ""
        task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") == item["id"])
        item["task_count"] = task_count
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("order", 0))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    
    project = store["projects"].get(step.get("project_id"))
    step["project_name"] = project["name"] if project else ""
    task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") == step_id)
    step["task_count"] = task_count
    return step


def update_step(store: dict[str, Any], step_id: str, data: StepUpdate) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return get_step(store, step_id)


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    del store["steps"][step_id]
    # Delete associated tasks
    task_ids_to_delete = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
    for task_id in task_ids_to_delete:
        delete_task(store, task_id)
    return True


# ============ TASK FUNCTIONS ============

def _enrich_task(store: dict, task: dict) -> dict:
    """Add denormalized fields to task."""
    step = store["steps"].get(task.get("step_id"))
    project = store["projects"].get(step.get("project_id")) if step else None
    client = store["clients"].get(project.get("client_id")) if project else None
    assignee = store["users"].get(task.get("assigned_to")) if task.get("assigned_to") else None
    
    task["step_name"] = step["name"] if step else ""
    task["project_id"] = project["id"] if project else ""
    task["project_name"] = project["name"] if project else ""
    task["client_id"] = client["id"] if client else ""
    task["client_name"] = client["name"] if client else ""
    task["assignee_name"] = assignee["name"] if assignee else None
    return task


def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    created_by = _get_current_user_id()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_by": created_by,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    _create_activity_log(store, record_id, "created")
    
    # Notification if assigned
    if data.assigned_to:
        task = _enrich_task(store, record.copy())
        _create_notification(
            store, data.assigned_to, "task_assigned",
            "Task Assigned", f"You have been assigned to: {task['title']}",
            "task", record_id
        )
    
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], search: str = None, client_id: str = None, project_id: str = None, step_id: str = None, assigned_to: str = None, status: str = None, priority: str = None, due_date_from: str = None, due_date_to: str = None, sort_by: str = "created_at", order: str = "asc", view: str = "flat", page: int = 1, page_size: int = 10) -> dict:
    items = [_enrich_task(store, t.copy()) for t in store["tasks"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("project_name", "")).lower() or
            search_lower in str(i.get("step_name", "")).lower()
        )]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if step_id:
        items = [i for i in items if i.get("step_id") == step_id]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if due_date_from:
        from_date = date.fromisoformat(due_date_from)
        items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
    
    if due_date_to:
        to_date = date.fromisoformat(due_date_to)
        items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_id: str = None, project_id: str = None, status: str = None, assigned_to: str = None, clients_per_page: int = 10) -> dict:
    items = [_enrich_task(store, t.copy()) for t in store["tasks"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("title", "")).lower() or
            search_lower in str(i.get("client_name", "")).lower() or
            search_lower in str(i.get("project_name", "")).lower()
        )]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Group by client -> project
    client_groups = {}
    for task in items:
        cid = task.get("client_id", "")
        pid = task.get("project_id", "")
        
        if cid not in client_groups:
            client_groups[cid] = {
                "id": cid,
                "name": task.get("client_name", ""),
                "projects": {},
            }
        
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "id": pid,
                "name": task.get("project_name", ""),
                "tasks": [],
            }
        
        client_groups[cid]["projects"][pid]["tasks"].append({
            "id": task["id"],
            "step_name": task.get("step_name", ""),
            "task_name": task.get("title", ""),
            "status": task.get("status", ""),
        })
    
    # Format response
    clients = []
    for cid, cdata in list(client_groups.items())[:clients_per_page]:
        projects = []
        total_tasks = 0
        for pid, pdata in cdata["projects"].items():
            step_count = len(set(t["step_name"] for t in pdata["tasks"]))
            projects.append({
                "id": pid,
                "name": pdata["name"],
                "step_count": step_count,
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
            total_tasks += len(pdata["tasks"])
        
        clients.append({
            "id": cid,
            "name": cdata["name"],
            "project_count": len(projects),
            "task_count": total_tasks,
            "projects": projects,
        })
    
    return {
        "clients": clients,
        "total_tasks": len(items),
        "total_clients": len(client_groups),
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    task = _enrich_task(store, task.copy())
    
    creator = store["users"].get(task.get("created_by"))
    task["creator_name"] = creator["name"] if creator else ""
    
    # Get comments
    comments = [c for c in store["comments"].values() if c.get("task_id") == task_id and not c.get("is_deleted")]
    for c in comments:
        author = store["users"].get(c.get("author_id"))
        c["author_name"] = author["name"] if author else ""
        c["author_avatar"] = author.get("avatar_url") if author else None
    comments.sort(key=lambda x: x.get("created_at", datetime.min))
    task["comments"] = comments
    
    # Get attachments
    attachments = [a for a in store["attachments"].values() if a.get("task_id") == task_id]
    for a in attachments:
        uploader = store["users"].get(a.get("uploaded_by"))
        a["uploader_name"] = uploader["name"] if uploader else ""
    task["attachments"] = attachments
    
    # Get activity logs
    logs = [l for l in store["activity_logs"].values() if l.get("task_id") == task_id]
    for l in logs:
        actor = store["users"].get(l.get("actor_id"))
        l["actor_name"] = actor["name"] if actor else ""
    logs.sort(key=lambda x: x.get("timestamp", datetime.min), reverse=True)
    task["activity_logs"] = logs
    
    return task


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    old_assigned = record.get("assigned_to")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Log activity
    if data.status and data.status != old_status:
        _create_activity_log(store, task_id, "status_changed", {"old_status": old_status, "new_status": data.status})
    else:
        _create_activity_log(store, task_id, "updated")
    
    # Notification on assignment change
    if data.assigned_to and data.assigned_to != old_assigned:
        task = _enrich_task(store, record.copy())
        _create_notification(
            store, data.assigned_to, "task_assigned",
            "Task Assigned", f"You have been assigned to: {task['title']}",
            "task", task_id
        )
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    
    # Delete comments
    comment_ids = [c["id"] for c in store["comments"].values() if c.get("task_id") == task_id]
    for cid in comment_ids:
        del store["comments"][cid]
    
    # Delete attachments
    att_ids = [a["id"] for a in store["attachments"].values() if a.get("task_id") == task_id]
    for aid in att_ids:
        del store["attachments"][aid]
    
    # Delete activity logs
    log_ids = [l["id"] for l in store["activity_logs"].values() if l.get("task_id") == task_id]
    for lid in log_ids:
        del store["activity_logs"][lid]
    
    return True


def complete_task(store: dict[str, Any], task_id: str):
    record = store["tasks"].get(task_id)
    if not record:
        return None
    if record.get("status") == "completed":
        return "already_completed"
    
    record["status"] = "completed"
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    _create_activity_log(store, task_id, "completed")
    
    return _enrich_task(store, record)


def reopen_task(store: dict[str, Any], task_id: str):
    record = store["tasks"].get(task_id)
    if not record:
        return None
    if record.get("status") != "completed":
        return "not_completed"
    
    record["status"] = "review"
    record["completed_at"] = None
    record["updated_at"] = datetime.utcnow()
    
    _create_activity_log(store, task_id, "reopened")
    
    return _enrich_task(store, record)


def assign_task(store: dict[str, Any], task_id: str, assigned_to: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_assigned = record.get("assigned_to")
    record["assigned_to"] = assigned_to
    record["updated_at"] = datetime.utcnow()
    
    _create_activity_log(store, task_id, "assigned", {"old_assignee": old_assigned, "new_assignee": assigned_to})
    
    task = _enrich_task(store, record)
    _create_notification(
        store, assigned_to, "task_assigned",
        "Task Assigned", f"You have been assigned to: {task['title']}",
        "task", task_id
    )
    
    return task


def export_tasks(store: dict[str, Any], format: str = "csv", client_id: str = None, project_id: str = None, status: str = None):
    items = [_enrich_task(store, t.copy()) for t in store["tasks"].values()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if format == "json":
        return items
    
    # CSV format
    headers = ["id", "title", "status", "priority", "client_name", "project_name", "step_name", "assigned_to", "due_date", "created_at"]
    lines = [",".join(headers)]
    for item in items:
        row = [
            str(item.get("id", "")),
            str(item.get("title", "")).replace(",", ";"),
            str(item.get("status", "")),
            str(item.get("priority", "")),
            str(item.get("client_name", "")).replace(",", ";"),
            str(item.get("project_name", "")).replace(",", ";"),
            str(item.get("step_name", "")).replace(",", ";"),
            str(item.get("assignee_name", "") or "").replace(",", ";"),
            str(item.get("due_date", "") or ""),
            str(item.get("created_at", "")),
        ]
        lines.append(",".join(row))
    return "\n".join(lines)


# ============ COMMENT FUNCTIONS ============

def get_task_comments(store: dict[str, Any], task_id: str) -> List[dict]:
    comments = [c for c in store["comments"].values() if c.get("task_id") == task_id and not c.get("is_deleted")]
    for c in comments:
        author = store["users"].get(c.get("author_id"))
        c["author_name"] = author["name"] if author else ""
        c["author_avatar"] = author.get("avatar_url") if author else None
    comments.sort(key=lambda x: x.get("created_at", datetime.min))
    return comments


def create_task_comment(store: dict[str, Any], task_id: str, data: CommentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    author_id = _get_current_user_id()
    author = store["users"].get(author_id)
    
    record = {
        "id": record_id,
        "task_id": task_id,
        "author_id": author_id,
        "author_name": author["name"] if author else "",
        "author_avatar": author.get("avatar_url") if author else None,
        "text": data.text,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["comments"][record_id] = record
    
    _create_activity_log(store, task_id, "commented")
    
    return record


# ============ ATTACHMENT FUNCTIONS ============

def get_task_attachments(store: dict[str, Any], task_id: str) -> List[dict]:
    attachments = [a for a in store["attachments"].values() if a.get("task_id") == task_id]
    for a in attachments:
        uploader = store["users"].get(a.get("uploaded_by"))
        a["uploader_name"] = uploader["name"] if uploader else ""
    return attachments


def upload_task_attachment(store: dict[str, Any], task_id: str, file_name: str, content: bytes, mime_type: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    uploaded_by = _get_current_user_id()
    uploader = store["users"].get(uploaded_by)
    
    record = {
        "id": record_id,
        "task_id": task_id,
        "file_name": file_name,
        "file_path": f"/uploads/{record_id}/{file_name}",
        "file_size": len(content),
        "mime_type": mime_type or "application/octet-stream",
        "uploaded_by": uploaded_by,
        "uploader_name": uploader["name"] if uploader else "",
        "created_at": now,
    }
    store["attachments"][record_id] = record
    
    _create_activity_log(store, task_id, "attachment_added", {"file_name": file_name})
    
    return record


def delete_attachment(store: dict[str, Any], attachment_id: str) -> bool:
    if attachment_id not in store["attachments"]:
        return False
    del store["attachments"][attachment_id]
    return True


# ============ USER FUNCTIONS ============

def get_users(store: dict[str, Any], search: str = None, role: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [u for u in store["users"].values() if u.get("is_active", True)]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("email", "")).lower()
        )]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    items.sort(key=lambda i: i.get("name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_current_user(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    user = store["users"].get(user_id)
    if user:
        return user
    # Return first active user if exists
    for u in store["users"].values():
        if u.get("is_active", True):
            return u
    # Fallback
    return {
        "id": "system",
        "email": "system@example.com",
        "name": "System User",
        "role": "admin",
        "title": None,
        "avatar_url": None,
        "is_active": True,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    today = date.today()
    
    total_tasks = len(tasks)
    tasks_pending_review = sum(1 for t in tasks if t.get("status") == "review")
    tasks_pending_approval = sum(1 for t in tasks if t.get("status") == "approval")
    tasks_input_required = sum(1 for t in tasks if t.get("status") == "input_required")
    
    tasks_completed_today = sum(
        1 for t in tasks 
        if t.get("status") == "completed" and t.get("completed_at") and t["completed_at"].date() == today
    )
    
    tasks_overdue = sum(
        1 for t in tasks 
        if t.get("due_date") and t["due_date"] < today and t.get("status") != "completed"
    )
    
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    active_clients = sum(1 for c in store["clients"].values() if c.get("status") == "active")
    
    return {
        "total_tasks": total_tasks,
        "tasks_pending_review": tasks_pending_review,
        "tasks_pending_approval": tasks_pending_approval,
        "tasks_input_required": tasks_input_required,
        "tasks_completed_today": tasks_completed_today,
        "tasks_overdue": tasks_overdue,
        "active_projects": active_projects,
        "active_clients": active_clients,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> List[dict]:
    logs = list(store["activity_logs"].values())
    for l in logs:
        actor = store["users"].get(l.get("actor_id"))
        l["actor_name"] = actor["name"] if actor else ""
    logs.sort(key=lambda x: x.get("timestamp", datetime.min), reverse=True)
    return logs[:limit]


# ============ MARKETPLACE FUNCTIONS ============

def get_marketplace_templates(store: dict[str, Any], search: str = None, category: str = None, page: int = 1, page_size: int = 12) -> dict:
    items = list(store["templates"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort by featured first, then usage count
    items.sort(key=lambda i: (-int(i.get("is_featured", False)), -i.get("usage_count", 0)))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_marketplace_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["templates"].get(template_id)


def use_marketplace_template(store: dict[str, Any], template_id: str, data: UseTemplateRequest) -> dict:
    template = store["templates"].get(template_id)
    if not template:
        return None
    
    template["usage_count"] = template.get("usage_count", 0) + 1
    
    category = template.get("category", "project")
    
    if category == "project" and data.client_id:
        from src.schemas import ProjectCreate
        project_data = ProjectCreate(
            name=data.name,
            client_id=data.client_id,
            description=template.get("description"),
        )
        project = create_project(store, project_data)
        return {
            "resource_type": "project",
            "resource_id": project["id"],
            "name": project["name"],
        }
    elif category == "task" and data.project_id:
        # Get first step of project or create one
        project = store["projects"].get(data.project_id)
        if project:
            steps = [s for s in store["steps"].values() if s.get("project_id") == data.project_id]
            if steps:
                step_id = steps[0]["id"]
            else:
                from src.schemas import StepCreate
                step_data = StepCreate(name="Default Step", project_id=data.project_id)
                step = create_step(store, step_data)
                step_id = step["id"]
            
            from src.schemas import TaskCreate
            task_data = TaskCreate(
                title=data.name,
                step_id=step_id,
                description=template.get("description"),
                status="input_required",
            )
            task = create_task(store, task_data)
            return {
                "resource_type": "task",
                "resource_id": task["id"],
                "name": task["title"],
            }
    
    # Default workflow creation
    return {
        "resource_type": "workflow",
        "resource_id": str(uuid.uuid4()),
        "name": data.name,
    }


# ============ FAVORITE FUNCTIONS ============

def get_favorites(store: dict[str, Any], type: str = None) -> List[dict]:
    user_id = _get_current_user_id()
    items = [f for f in store["favorites"].values() if f.get("user_id") == user_id]
    
    if type and type != "all":
        items = [i for i in items if i.get("resource_type") == type]
    
    # Get resource names
    for item in items:
        resource_type = item.get("resource_type")
        resource_id = item.get("resource_id")
        if resource_type == "project":
            resource = store["projects"].get(resource_id)
            item["resource_name"] = resource["name"] if resource else ""
        elif resource_type == "task":
            resource = store["tasks"].get(resource_id)
            item["resource_name"] = resource["title"] if resource else ""
        elif resource_type == "template":
            resource = store["templates"].get(resource_id)
            item["resource_name"] = resource["name"] if resource else ""
        else:
            item["resource_name"] = ""
    
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    return items


def add_favorite(store: dict[str, Any], data: FavoriteCreate):
    user_id = _get_current_user_id()
    
    # Check if already favorited
    for f in store["favorites"].values():
        if (f.get("user_id") == user_id and 
            f.get("resource_type") == data.resource_type and 
            f.get("resource_id") == data.resource_id):
            return "already_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get resource name
    resource_name = ""
    if data.resource_type == "project":
        resource = store["projects"].get(data.resource_id)
        resource_name = resource["name"] if resource else ""
    elif data.resource_type == "task":
        resource = store["tasks"].get(data.resource_id)
        resource_name = resource["title"] if resource else ""
    elif data.resource_type == "template":
        resource = store["templates"].get(data.resource_id)
        resource_name = resource["name"] if resource else ""
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "resource_type": data.resource_type,
        "resource_id": data.resource_id,
        "resource_name": resource_name,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ CHAT FUNCTIONS ============

def get_chats(store: dict[str, Any], search: str = None, archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    user_id = _get_current_user_id()
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]
    
    if not archived:
        items = [i for i in items if not i.get("is_archived", False)]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Compute message counts
    for item in items:
        message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == item["id"])
        item["message_count"] = message_count
    
    items.sort(key=lambda x: x.get("updated_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_id = _get_current_user_id()
    
    record = {
        "id": record_id,
        "title": data.title or "New Chat",
        "user_id": user_id,
        "agent_type": data.agent_type,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    
    # Get messages
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda x: x.get("created_at", datetime.min))
    
    result = chat.copy()
    result["messages"] = messages
    return result


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Add message count
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    record["message_count"] = message_count
    return record


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    
    # Delete messages
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    record["is_archived"] = True
    record["updated_at"] = datetime.utcnow()
    
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    record["message_count"] = message_count
    return record


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> dict:
    now = datetime.utcnow()
    
    # Create user message
    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message
    
    # Create assistant response (mock AI response)
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I understand you said: '{data.content}'. How can I help you further with your tasks and projects?",
        "created_at": now + timedelta(seconds=1),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    # Update chat
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = now
        chat["updated_at"] = now
    
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# ============ NOTIFICATION FUNCTIONS ============

def get_notifications(store: dict[str, Any], unread_only: bool = False, page: int = 1, page_size: int = 20) -> dict:
    user_id = _get_current_user_id()
    items = [n for n in store["notifications"].values() if n.get("user_id") == user_id]
    
    unread_count = sum(1 for i in items if not i.get("is_read", False))
    
    if unread_only:
        items = [i for i in items if not i.get("is_read", False)]
    
    items.sort(key=lambda x: x.get("created_at", datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
        "unread_count": unread_count,
    }


def get_notification_count(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    unread_count = sum(
        1 for n in store["notifications"].values() 
        if n.get("user_id") == user_id and not n.get("is_read", False)
    )
    return {"unread_count": unread_count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    user_id = _get_current_user_id()
    updated_count = 0
    for n in store["notifications"].values():
        if n.get("user_id") == user_id and not n.get("is_read", False):
            n["is_read"] = True
            updated_count += 1
    return {"updated_count": updated_count}


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store.get("users"):
        return  # Already seeded
    
    now = datetime.utcnow()
    today = date.today()
    
    # Create users
    users = [
        {"id": str(uuid.uuid4()), "email": "john.doe@acme.com", "name": "John Doe", "role": "admin", "title": "Project Director", "avatar_url": None, "is_active": True, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "email": "jane.smith@acme.com", "name": "Jane Smith", "role": "project_manager", "title": "Senior PM", "avatar_url": None, "is_active": True, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "email": "bob.wilson@acme.com", "name": "Bob Wilson", "role": "team_member", "title": "Developer", "avatar_url": None, "is_active": True, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "email": "alice.johnson@techcorp.com", "name": "Alice Johnson", "role": "client", "title": "Product Owner", "avatar_url": None, "is_active": True, "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "email": "charlie.brown@startup.io", "name": "Charlie Brown", "role": "stakeholder", "title": "CEO", "avatar_url": None, "is_active": True, "created_at": now, "updated_at": now},
    ]
    for u in users:
        store["users"][u["id"]] = u
    
    user_ids = [u["id"] for u in users]
    
    # Create clients
    clients = [
        {"id": str(uuid.uuid4()), "name": "TechCorp Industries", "status": "active", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Global Finance Group", "status": "active", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Healthcare Solutions Inc", "status": "active", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Startup Ventures", "status": "inactive", "created_at": now, "updated_at": now},
    ]
    for c in clients:
        store["clients"][c["id"]] = c
    
    client_ids = [c["id"] for c in clients]
    
    # Create projects
    projects = [
        {"id": str(uuid.uuid4()), "name": "ERP System Migration", "description": "Migrate legacy ERP to cloud-based solution", "client_id": client_ids[0], "color": "#6366F1", "status": "active", "owner_id": user_ids[1], "due_date": today + timedelta(days=90), "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Mobile Banking App", "description": "Develop new mobile banking application", "client_id": client_ids[1], "color": "#10B981", "status": "active", "owner_id": user_ids[1], "due_date": today + timedelta(days=60), "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Patient Portal Redesign", "description": "Redesign patient self-service portal", "client_id": client_ids[2], "color": "#F59E0B", "status": "active", "owner_id": user_ids[0], "due_date": today + timedelta(days=45), "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Data Analytics Platform", "description": "Build analytics dashboard", "client_id": client_ids[0], "color": "#EF4444", "status": "on_hold", "owner_id": user_ids[1], "due_date": today + timedelta(days=120), "created_at": now, "updated_at": now},
    ]
    for p in projects:
        store["projects"][p["id"]] = p
    
    project_ids = [p["id"] for p in projects]
    
    # Create steps
    steps = [
        {"id": str(uuid.uuid4()), "name": "Requirements Gathering", "description": "Collect and document requirements", "project_id": project_ids[0], "order": 0, "status": "completed", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Design Phase", "description": "System design and architecture", "project_id": project_ids[0], "order": 1, "status": "in_progress", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Development", "description": "Implementation phase", "project_id": project_ids[0], "order": 2, "status": "pending", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "UI/UX Design", "description": "Design user interface", "project_id": project_ids[1], "order": 0, "status": "in_progress", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Backend Development", "description": "API and database development", "project_id": project_ids[1], "order": 1, "status": "pending", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "User Research", "description": "Conduct user interviews", "project_id": project_ids[2], "order": 0, "status": "completed", "created_at": now, "updated_at": now},
        {"id": str(uuid.uuid4()), "name": "Prototype", "description": "Create interactive prototype", "project_id": project_ids[2], "order": 1, "status": "in_progress", "created_at": now, "updated_at": now},
    ]
    for s in steps:
        store["steps"][s["id"]] = s
    
    step_ids = [s["id"] for s in steps]
    
    # Create tasks
    tasks = [
        {"id": str(uuid.uuid4()), "title": "Review system requirements document", "description": "Review and approve the SRD", "step_id": step_ids[0], "status": "completed", "priority": "high", "assigned_to": user_ids[0], "created_by": user_ids[1], "due_date": today - timedelta(days=5), "completed_at": now - timedelta(days=2), "created_at": now - timedelta(days=10), "updated_at": now - timedelta(days=2)},
        {"id": str(uuid.uuid4()), "title": "Approve architecture design", "description": "Review and approve system architecture", "step_id": step_ids[1], "status": "approval", "priority": "high", "assigned_to": user_ids[0], "created_by": user_ids[1], "due_date": today + timedelta(days=3), "completed_at": None, "created_at": now - timedelta(days=5), "updated_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "title": "Provide database schema feedback", "description": "Review proposed database schema", "step_id": step_ids[1], "status": "input_required", "priority": "medium", "assigned_to": user_ids[3], "created_by": user_ids[2], "due_date": today + timedelta(days=5), "completed_at": None, "created_at": now - timedelta(days=3), "updated_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "title": "Review mobile app wireframes", "description": "Approve wireframe designs", "step_id": step_ids[3], "status": "review", "priority": "high", "assigned_to": user_ids[3], "created_by": user_ids[1], "due_date": today + timedelta(days=2), "completed_at": None, "created_at": now - timedelta(days=4), "updated_at": now},
        {"id": str(uuid.uuid4()), "title": "Confirm API specifications", "description": "Review and confirm API contracts", "step_id": step_ids[4], "status": "input_required", "priority": "urgent", "assigned_to": user_ids[0], "created_by": user_ids[2], "due_date": today - timedelta(days=1), "completed_at": None, "created_at": now - timedelta(days=7), "updated_at": now - timedelta(days=2)},
        {"id": str(uuid.uuid4()), "title": "Validate user research findings", "description": "Review research summary and insights", "step_id": step_ids[5], "status": "completed", "priority": "medium", "assigned_to": user_ids[4], "created_by": user_ids[1], "due_date": today - timedelta(days=3), "completed_at": now - timedelta(days=1), "created_at": now - timedelta(days=8), "updated_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "title": "Review prototype navigation flow", "description": "Approve navigation and user flow", "step_id": step_ids[6], "status": "approval", "priority": "medium", "assigned_to": user_ids[4], "created_by": user_ids[1], "due_date": today + timedelta(days=7), "completed_at": None, "created_at": now - timedelta(days=2), "updated_at": now},
    ]
    for t in tasks:
        store["tasks"][t["id"]] = t
    
    task_ids = [t["id"] for t in tasks]
    
    # Create comments
    comments = [
        {"id": str(uuid.uuid4()), "task_id": task_ids[1], "author_id": user_ids[1], "text": "Please review the updated architecture diagram in the shared folder.", "is_deleted": False, "created_at": now - timedelta(hours=5), "updated_at": now - timedelta(hours=5)},
        {"id": str(uuid.uuid4()), "task_id": task_ids[1], "author_id": user_ids[0], "text": "Looks good overall. I have a few questions about the security layer.", "is_deleted": False, "created_at": now - timedelta(hours=3), "updated_at": now - timedelta(hours=3)},
        {"id": str(uuid.uuid4()), "task_id": task_ids[3], "author_id": user_ids[3], "text": "The wireframes look great! Just need clarification on the dashboard layout.", "is_deleted": False, "created_at": now - timedelta(hours=2), "updated_at": now - timedelta(hours=2)},
    ]
    for c in comments:
        store["comments"][c["id"]] = c
    
    # Create activity logs
    activity_logs = [
        {"id": str(uuid.uuid4()), "task_id": task_ids[0], "action_type": "created", "actor_id": user_ids[1], "metadata": None, "timestamp": now - timedelta(days=10)},
        {"id": str(uuid.uuid4()), "task_id": task_ids[0], "action_type": "completed", "actor_id": user_ids[0], "metadata": None, "timestamp": now - timedelta(days=2)},
        {"id": str(uuid.uuid4()), "task_id": task_ids[1], "action_type": "created", "actor_id": user_ids[1], "metadata": None, "timestamp": now - timedelta(days=5)},
        {"id": str(uuid.uuid4()), "task_id": task_ids[1], "action_type": "commented", "actor_id": user_ids[1], "metadata": None, "timestamp": now - timedelta(hours=5)},
        {"id": str(uuid.uuid4()), "task_id": task_ids[3], "action_type": "assigned", "actor_id": user_ids[1], "metadata": {"new_assignee": user_ids[3]}, "timestamp": now - timedelta(days=4)},
    ]
    for a in activity_logs:
        store["activity_logs"][a["id"]] = a
    
    # Create templates
    templates = [
        {"id": str(uuid.uuid4()), "name": "Standard Project Template", "description": "A basic project template with common phases", "category": "project", "icon": "folder", "usage_count": 15, "is_featured": True, "configuration": {"phases": ["Planning", "Execution", "Review", "Closure"]}, "created_at": now - timedelta(days=30)},
        {"id": str(uuid.uuid4()), "name": "Agile Sprint Template", "description": "Two-week sprint planning template", "category": "workflow", "icon": "refresh", "usage_count": 23, "is_featured": True, "configuration": {"duration": 14, "ceremonies": ["Planning", "Daily Standup", "Review", "Retrospective"]}, "created_at": now - timedelta(days=25)},
        {"id": str(uuid.uuid4()), "name": "Client Review Task", "description": "Standard client review and approval task", "category": "task", "icon": "check-circle", "usage_count": 42, "is_featured": False, "configuration": {"default_status": "review", "default_priority": "medium"}, "created_at": now - timedelta(days=20)},
        {"id": str(uuid.uuid4()), "name": "Integration Setup", "description": "Template for setting up third-party integrations", "category": "integration", "icon": "plug", "usage_count": 8, "is_featured": False, "configuration": {"steps": ["API Configuration", "Authentication", "Testing", "Deployment"]}, "created_at": now - timedelta(days=15)},
    ]
    for t in templates:
        store["templates"][t["id"]] = t
    
    # Create notifications
    notifications = [
        {"id": str(uuid.uuid4()), "user_id": user_ids[0], "type": "task_assigned", "title": "New Task Assigned", "message": "You have been assigned to: Approve architecture design", "resource_type": "task", "resource_id": task_ids[1], "is_read": False, "created_at": now - timedelta(hours=3)},
        {"id": str(uuid.uuid4()), "user_id": user_ids[0], "type": "due_date_reminder", "title": "Task Due Soon", "message": "Task 'Confirm API specifications' is overdue", "resource_type": "task", "resource_id": task_ids[4], "is_read": False, "created_at": now - timedelta(hours=1)},
        {"id": str(uuid.uuid4()), "user_id": user_ids[0], "type": "comment_added", "title": "New Comment", "message": "Jane Smith commented on 'Approve architecture design'", "resource_type": "task", "resource_id": task_ids[1], "is_read": True, "created_at": now - timedelta(hours=5)},
    ]
    for n in notifications:
        store["notifications"][n["id"]] = n