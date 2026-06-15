import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    StepCreate, StepUpdate,
    TaskCreate, TaskUpdate,
    ChatCreate,
    FavoriteCreate
)
from src.database import get_store


# ==================== HELPER FUNCTIONS ====================

def _now() -> datetime:
    return datetime.utcnow()


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else ""


def _get_step_name(store: dict[str, Any], step_id: str) -> str:
    step = store["steps"].get(step_id)
    return step["name"] if step else ""


def _get_user_name(store: dict[str, Any], user_id: str) -> str:
    user = store["users"].get(user_id)
    return user["full_name"] if user else ""


def _count_projects_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p["client_id"] == client_id)


def _count_tasks_for_client(store: dict[str, Any], client_id: str) -> int:
    count = 0
    for project in store["projects"].values():
        if project["client_id"] == client_id:
            for step in store["steps"].values():
                if step["project_id"] == project["id"]:
                    count += sum(1 for t in store["tasks"].values() if t["step_id"] == step["id"])
    return count


def _count_steps_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for s in store["steps"].values() if s["project_id"] == project_id)


def _count_tasks_for_project(store: dict[str, Any], project_id: str) -> int:
    count = 0
    for step in store["steps"].values():
        if step["project_id"] == project_id:
            count += sum(1 for t in store["tasks"].values() if t["step_id"] == step["id"])
    return count


def _count_tasks_for_step(store: dict[str, Any], step_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t["step_id"] == step_id)


def _get_project_id_for_step(store: dict[str, Any], step_id: str) -> str:
    step = store["steps"].get(step_id)
    return step["project_id"] if step else ""


def _get_client_id_for_project(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["client_id"] if project else ""


def _is_task_overdue(task: dict) -> bool:
    if task.get("status") == "completed":
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step_id = task.get("step_id", "")
    project_id = _get_project_id_for_step(store, step_id)
    client_id = _get_client_id_for_project(store, project_id)
    
    enriched = dict(task)
    enriched["step_name"] = _get_step_name(store, step_id)
    enriched["project_id"] = project_id
    enriched["project_name"] = _get_project_name(store, project_id)
    enriched["client_id"] = client_id
    enriched["client_name"] = _get_client_name(store, client_id)
    enriched["assignee_name"] = _get_user_name(store, task.get("assignee_id", "")) if task.get("assignee_id") else None
    enriched["is_overdue"] = _is_task_overdue(task)
    return enriched


def _paginate(items: list, page: int, page_size: int) -> tuple[list, dict]:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    pagination = {
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }
    return paginated, pagination


def _create_activity(store: dict[str, Any], action: str, entity_type: str, 
                     entity_id: str, entity_name: str, actor_id: str, details: dict = None) -> dict:
    activity_id = str(uuid.uuid4())
    activity = {
        "id": activity_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "actor_id": actor_id,
        "actor_name": _get_user_name(store, actor_id),
        "details": details,
        "created_at": _now()
    }
    store["activities"][activity_id] = activity
    return activity


# ==================== CLIENTS ====================

def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    result = dict(record)
    result["project_count"] = 0
    result["task_count"] = 0
    return result


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, 
                page_size: int = 10, sort_by: str = None, order: str = "asc") -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    sort_field = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)
    
    paginated, pagination = _paginate(items, page, page_size)
    
    enriched = []
    for item in paginated:
        enriched_item = dict(item)
        enriched_item["project_count"] = _count_projects_for_client(store, item["id"])
        enriched_item["task_count"] = _count_tasks_for_client(store, item["id"])
        enriched.append(enriched_item)
    
    return {"items": enriched, "pagination": pagination}


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    result = dict(record)
    result["project_count"] = _count_projects_for_client(store, client_id)
    result["task_count"] = _count_tasks_for_client(store, client_id)
    return result


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    result = dict(record)
    result["project_count"] = _count_projects_for_client(store, client_id)
    result["task_count"] = _count_tasks_for_client(store, client_id)
    return result


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    
    project_ids = [p["id"] for p in store["projects"].values() if p["client_id"] == client_id]
    for project_id in project_ids:
        delete_project(store, project_id)
    
    del store["clients"][client_id]
    return True


# ==================== PROJECTS ====================

def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    result = dict(record)
    result["client_name"] = _get_client_name(store, data.client_id)
    result["step_count"] = 0
    result["task_count"] = 0
    return result


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, page: int = 1, page_size: int = 10,
                 sort_by: str = None, order: str = "asc") -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    sort_field = sort_by or "created_at"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)
    
    paginated, pagination = _paginate(items, page, page_size)
    
    enriched = []
    for item in paginated:
        enriched_item = dict(item)
        enriched_item["client_name"] = _get_client_name(store, item["client_id"])
        enriched_item["step_count"] = _count_steps_for_project(store, item["id"])
        enriched_item["task_count"] = _count_tasks_for_project(store, item["id"])
        enriched.append(enriched_item)
    
    return {"items": enriched, "pagination": pagination}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    result = dict(record)
    result["client_name"] = _get_client_name(store, record["client_id"])
    result["step_count"] = _count_steps_for_project(store, project_id)
    result["task_count"] = _count_tasks_for_project(store, project_id)
    return result


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    result = dict(record)
    result["client_name"] = _get_client_name(store, record["client_id"])
    result["step_count"] = _count_steps_for_project(store, project_id)
    result["task_count"] = _count_tasks_for_project(store, project_id)
    return result


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    step_ids = [s["id"] for s in store["steps"].values() if s["project_id"] == project_id]
    for step_id in step_ids:
        delete_step(store, step_id)
    
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["status"] = "archived"
    record["updated_at"] = _now()
    result = dict(record)
    result["client_name"] = _get_client_name(store, record["client_id"])
    result["step_count"] = _count_steps_for_project(store, project_id)
    result["task_count"] = _count_tasks_for_project(store, project_id)
    return result


# ==================== STEPS ====================

def create_step(store: dict[str, Any], data: StepCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    
    existing_steps = [s for s in store["steps"].values() if s["project_id"] == data.project_id]
    max_order = max([s.get("order_index", 0) for s in existing_steps], default=-1)
    order_index = data.order_index if data.order_index > 0 else max_order + 1
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    result = dict(record)
    result["project_name"] = _get_project_name(store, data.project_id)
    result["task_count"] = 0
    return result


def get_steps(store: dict[str, Any], search: str = None, project_id: str = None,
              page: int = 1, page_size: int = 10, sort_by: str = None, order: str = "asc") -> dict:
    items = list(store["steps"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    
    sort_field = sort_by or "order_index"
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_field) or 0, reverse=reverse)
    
    paginated, pagination = _paginate(items, page, page_size)
    
    enriched = []
    for item in paginated:
        enriched_item = dict(item)
        enriched_item["project_name"] = _get_project_name(store, item["project_id"])
        enriched_item["task_count"] = _count_tasks_for_step(store, item["id"])
        enriched.append(enriched_item)
    
    return {"items": enriched, "pagination": pagination}


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    result = dict(record)
    result["project_name"] = _get_project_name(store, record["project_id"])
    result["task_count"] = _count_tasks_for_step(store, step_id)
    return result


def update_step(store: dict[str, Any], step_id: str, data: StepUpdate) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    result = dict(record)
    result["project_name"] = _get_project_name(store, record["project_id"])
    result["task_count"] = _count_tasks_for_step(store, step_id)
    return result


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    
    task_ids = [t["id"] for t in store["tasks"].values() if t["step_id"] == step_id]
    for task_id in task_ids:
        delete_task(store, task_id)
    
    del store["steps"][step_id]
    return True


# ==================== TASKS ====================

def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    current_user = get_current_user(store)
    _create_activity(store, "created", "task", record_id, data.title, current_user["id"])
    
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], search: str = None, client_id: str = None,
              project_id: str = None, step_id: str = None, status: str = None,
              assignee_id: str = None, priority: str = None,
              due_date_from: date = None, due_date_to: date = None,
              tag: str = None, page: int = 1, page_size: int = 10,
              sort_by: str = None, order: str = "asc") -> dict:
    items = list(store["tasks"].values())
    
    enriched_items = [_enrich_task(store, t) for t in items]
    
    if search:
        search_lower = search.lower()
        enriched_items = [i for i in enriched_items if 
                         search_lower in i.get("title", "").lower() or
                         search_lower in (i.get("description") or "").lower()]
    
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") == client_id]
    
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") == project_id]
    
    if step_id:
        enriched_items = [i for i in enriched_items if i.get("step_id") == step_id]
    
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    
    if assignee_id:
        enriched_items = [i for i in enriched_items if i.get("assignee_id") == assignee_id]
    
    if priority:
        enriched_items = [i for i in enriched_items if i.get("priority") == priority]
    
    if due_date_from:
        enriched_items = [i for i in enriched_items if i.get("due_date") and 
                         (i["due_date"] if isinstance(i["due_date"], date) else date.fromisoformat(i["due_date"])) >= due_date_from]
    
    if due_date_to:
        enriched_items = [i for i in enriched_items if i.get("due_date") and
                         (i["due_date"] if isinstance(i["due_date"], date) else date.fromisoformat(i["due_date"])) <= due_date_to]
    
    if tag:
        enriched_items = [i for i in enriched_items if tag in i.get("tags", [])]
    
    sort_field = sort_by or "created_at"
    reverse = (order == "desc")
    enriched_items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)
    
    paginated, pagination = _paginate(enriched_items, page, page_size)
    
    return {"items": paginated, "pagination": pagination}


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_id: str = None,
                      project_id: str = None, status: str = None, clients_per_page: int = 10) -> dict:
    tasks = list(store["tasks"].values())
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [t for t in enriched_tasks if 
                         search_lower in t.get("title", "").lower() or
                         search_lower in (t.get("description") or "").lower()]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") == client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") == project_id]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") == status]
    
    client_map = {}
    for task in enriched_tasks:
        cid = task["client_id"]
        pid = task["project_id"]
        
        if cid not in client_map:
            client_map[cid] = {
                "id": cid,
                "name": task["client_name"],
                "project_count": 0,
                "task_count": 0,
                "is_expanded": False,
                "projects": {}
            }
        
        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {
                "id": pid,
                "name": task["project_name"],
                "step_count": _count_steps_for_project(store, pid),
                "task_count": 0,
                "is_expanded": False,
                "tasks": []
            }
        
        client_map[cid]["projects"][pid]["tasks"].append(task)
        client_map[cid]["projects"][pid]["task_count"] += 1
        client_map[cid]["task_count"] += 1
    
    clients = []
    for cid, client_data in client_map.items():
        client_data["project_count"] = len(client_data["projects"])
        client_data["projects"] = list(client_data["projects"].values())
        clients.append(client_data)
    
    clients.sort(key=lambda c: c["name"])
    clients = clients[:clients_per_page]
    
    return {
        "clients": clients,
        "total_tasks": len(enriched_tasks),
        "total_clients": len(client_map)
    }


def get_task_detail(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    result = _enrich_task(store, record)
    
    activities = [a for a in store["activities"].values() 
                  if a.get("entity_id") == task_id and a.get("entity_type") == "task"]
    activities.sort(key=lambda a: a["created_at"], reverse=True)
    result["activity"] = activities[:10]
    
    comments = [c for c in store["comments"].values() if c.get("task_id") == task_id]
    for comment in comments:
        comment["user_name"] = _get_user_name(store, comment.get("user_id", ""))
        user = store["users"].get(comment.get("user_id", ""))
        comment["user_avatar_url"] = user.get("avatar_url") if user else None
    comments.sort(key=lambda c: c["created_at"], reverse=True)
    result["comments"] = comments
    
    attachments = [a for a in store["attachments"].values() if a.get("task_id") == task_id]
    for attachment in attachments:
        attachment["uploaded_by_name"] = _get_user_name(store, attachment.get("uploaded_by_id", ""))
    result["attachments"] = attachments
    
    return result


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    
    current_user = get_current_user(store)
    
    if data.status and data.status != old_status:
        _create_activity(store, "status_changed", "task", task_id, record["title"], 
                        current_user["id"], {"old_status": old_status, "new_status": data.status})
    else:
        _create_activity(store, "updated", "task", task_id, record["title"], current_user["id"])
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    
    comment_ids = [c["id"] for c in store["comments"].values() if c.get("task_id") == task_id]
    for cid in comment_ids:
        del store["comments"][cid]
    
    attachment_ids = [a["id"] for a in store["attachments"].values() if a.get("task_id") == task_id]
    for aid in attachment_ids:
        del store["attachments"][aid]
    
    del store["tasks"][task_id]
    return True


def complete_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    record["status"] = "completed"
    record["updated_at"] = _now()
    
    current_user = get_current_user(store)
    _create_activity(store, "completed", "task", task_id, record["title"], 
                    current_user["id"], {"old_status": old_status})
    
    return _enrich_task(store, record)


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    record["status"] = status
    record["updated_at"] = _now()
    
    current_user = get_current_user(store)
    _create_activity(store, "status_changed", "task", task_id, record["title"],
                    current_user["id"], {"old_status": old_status, "new_status": status})
    
    return _enrich_task(store, record)


def bulk_update_task_status(store: dict[str, Any], task_ids: List[str], status: str) -> dict:
    updated_tasks = []
    current_user = get_current_user(store)
    
    for task_id in task_ids[:100]:
        record = store["tasks"].get(task_id)
        if record:
            old_status = record.get("status")
            record["status"] = status
            record["updated_at"] = _now()
            _create_activity(store, "status_changed", "task", task_id, record["title"],
                            current_user["id"], {"old_status": old_status, "new_status": status})
            updated_tasks.append(_enrich_task(store, record))
    
    return {"updated_count": len(updated_tasks), "tasks": updated_tasks}


def export_tasks(store: dict[str, Any], format: str = "csv", client_id: str = None,
                 project_id: str = None, status: str = None) -> Any:
    tasks = list(store["tasks"].values())
    enriched_tasks = [_enrich_task(store, t) for t in tasks]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") == client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") == project_id]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") == status]
    
    if format == "json":
        return enriched_tasks
    
    headers = ["id", "title", "description", "status", "priority", "due_date", 
               "client_name", "project_name", "step_name", "assignee_name", "created_at"]
    rows = [",".join(headers)]
    
    for task in enriched_tasks:
        row = []
        for h in headers:
            val = task.get(h, "")
            if val is None:
                val = ""
            elif isinstance(val, (datetime, date)):
                val = val.isoformat()
            val = str(val).replace('"', '""')
            if "," in val or '"' in val:
                val = f'"{val}"'
            row.append(val)
        rows.append(",".join(row))
    
    return "\n".join(rows)


# ==================== USERS ====================

def get_users(store: dict[str, Any], search: str = None, role: str = None,
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("full_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    items.sort(key=lambda i: i.get("full_name", ""))
    paginated, pagination = _paginate(items, page, page_size)
    
    return {"items": paginated, "pagination": pagination}


def get_current_user(store: dict[str, Any]) -> dict:
    users = list(store["users"].values())
    if users:
        return users[0]
    
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": "current@example.com",
        "full_name": "Current User",
        "avatar_url": None,
        "role": "admin",
        "job_title": "Developer",
        "created_at": _now()
    }
    store["users"][user_id] = user
    return user


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# ==================== CHATS ====================

def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    current_user = get_current_user(store)
    
    record = {
        "id": record_id,
        "user_id": current_user["id"],
        **data.model_dump(),
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    
    result = dict(record)
    result["project_name"] = _get_project_name(store, data.project_id) if data.project_id else None
    result["message_count"] = 0
    return result


def get_chats(store: dict[str, Any], search: str = None, is_archived: bool = False,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["chats"].values())
    
    items = [i for i in items if i.get("is_archived", False) == is_archived]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at"), reverse=True)
    paginated, pagination = _paginate(items, page, page_size)
    
    enriched = []
    for item in paginated:
        enriched_item = dict(item)
        enriched_item["project_name"] = _get_project_name(store, item.get("project_id")) if item.get("project_id") else None
        enriched_item["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == item["id"])
        enriched.append(enriched_item)
    
    return {"items": enriched, "pagination": pagination}


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    
    result = dict(record)
    result["project_name"] = _get_project_name(store, record.get("project_id")) if record.get("project_id") else None
    
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m["created_at"])
    result["messages"] = messages
    result["message_count"] = len(messages)
    
    return result


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    
    message_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in message_ids:
        del store["chat_messages"][mid]
    
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    
    record["is_archived"] = True
    record["updated_at"] = _now()
    
    result = dict(record)
    result["project_name"] = _get_project_name(store, record.get("project_id")) if record.get("project_id") else None
    result["message_count"] = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)
    return result


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> dict:
    user_msg_id = str(uuid.uuid4())
    now = _now()
    
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now
    }
    store["chat_messages"][user_msg_id] = user_message
    
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = now
        chat["updated_at"] = now
    
    assistant_msg_id = str(uuid.uuid4())
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I received your message: '{content}'. How can I help you further?",
        "created_at": _now()
    }
    store["chat_messages"][assistant_msg_id] = assistant_message
    
    if chat:
        chat["last_message_at"] = assistant_message["created_at"]
    
    return user_message


# ==================== MARKETPLACE ====================

def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          is_featured: bool = None, page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("description", "").lower()]
    
    if category:
        items = [i for i in items if i.get("category") == category]
    
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    
    items.sort(key=lambda i: (not i.get("is_featured", False), i.get("name", "")))
    paginated, pagination = _paginate(items, page, page_size)
    
    return {"items": paginated, "pagination": pagination}


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ==================== FAVORITES ====================

def get_favorites(store: dict[str, Any], entity_type: str = None, 
                  page: int = 1, page_size: int = 20) -> dict:
    current_user = get_current_user(store)
    items = [f for f in store["favorites"].values() if f.get("user_id") == current_user["id"]]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    for item in items:
        entity_name = ""
        if item["entity_type"] == "project":
            proj = store["projects"].get(item["entity_id"])
            entity_name = proj["name"] if proj else ""
        elif item["entity_type"] == "chat":
            chat = store["chats"].get(item["entity_id"])
            entity_name = chat["title"] if chat else ""
        elif item["entity_type"] == "marketplace_item":
            mp = store["marketplace_items"].get(item["entity_id"])
            entity_name = mp["name"] if mp else ""
        item["entity_name"] = entity_name
    
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    paginated, pagination = _paginate(items, page, page_size)
    
    return {"items": paginated, "pagination": pagination}


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> dict:
    current_user = get_current_user(store)
    
    existing = [f for f in store["favorites"].values() 
                if f["user_id"] == current_user["id"] and 
                   f["entity_type"] == data.entity_type and 
                   f["entity_id"] == data.entity_id]
    if existing:
        return existing[0]
    
    record_id = str(uuid.uuid4())
    now = _now()
    
    record = {
        "id": record_id,
        "user_id": current_user["id"],
        **data.model_dump(),
        "created_at": now
    }
    store["favorites"][record_id] = record
    
    entity_name = ""
    if data.entity_type == "project":
        proj = store["projects"].get(data.entity_id)
        entity_name = proj["name"] if proj else ""
    elif data.entity_type == "chat":
        chat = store["chats"].get(data.entity_id)
        entity_name = chat["title"] if chat else ""
    elif data.entity_type == "marketplace_item":
        mp = store["marketplace_items"].get(data.entity_id)
        entity_name = mp["name"] if mp else ""
    record["entity_name"] = entity_name
    
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ==================== DASHBOARD ====================

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    today = date.today()
    week_end = today + timedelta(days=7)
    
    total_tasks = len(tasks)
    
    by_status = {"review": 0, "approval": 0, "input_required": 0, "completed": 0}
    tasks_overdue = 0
    tasks_due_today = 0
    tasks_due_this_week = 0
    
    for task in tasks:
        status = task.get("status", "")
        if status in by_status:
            by_status[status] += 1
        
        due_date = task.get("due_date")
        if due_date:
            if isinstance(due_date, str):
                due_date = date.fromisoformat(due_date)
            
            if due_date < today and task.get("status") != "completed":
                tasks_overdue += 1
            
            if due_date == today:
                tasks_due_today += 1
            
            if today <= due_date <= week_end:
                tasks_due_this_week += 1
    
    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    total_clients = len(store["clients"])
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": by_status,
        "tasks_overdue": tasks_overdue,
        "tasks_due_today": tasks_due_today,
        "tasks_due_this_week": tasks_due_this_week,
        "active_projects": active_projects,
        "total_clients": total_clients
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> List[dict]:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a["created_at"], reverse=True)
    return activities[:limit]


# ==================== NOTIFICATIONS ====================

def get_notifications(store: dict[str, Any], is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    current_user = get_current_user(store)
    items = [n for n in store["notifications"].values() if n.get("user_id") == current_user["id"]]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    unread_count = sum(1 for n in store["notifications"].values() 
                       if n.get("user_id") == current_user["id"] and not n.get("is_read", False))
    
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    paginated, pagination = _paginate(items, page, page_size)
    
    return {"items": paginated, "pagination": pagination, "unread_count": unread_count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    current_user = get_current_user(store)
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == current_user["id"] and not notification.get("is_read", False):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# ==================== FILTER OPTIONS ====================

def get_filter_options(store: dict[str, Any]) -> dict:
    clients = [{"id": c["id"], "name": c["name"]} for c in store["clients"].values()]
    clients.sort(key=lambda c: c["name"])
    
    projects = [{"id": p["id"], "name": p["name"], "client_id": p["client_id"]} 
                for p in store["projects"].values()]
    projects.sort(key=lambda p: p["name"])
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": ["review", "approval", "input_required"],
        "statuses": ["review", "approval", "input_required", "completed"]
    }


# ==================== SEED DATA ====================

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    
    store["users"][user1_id] = {
        "id": user1_id,
        "email": "john.smith@example.com",
        "full_name": "John Smith",
        "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=john",
        "role": "admin",
        "job_title": "Senior Project Manager",
        "created_at": now
    }
    
    store["users"][user2_id] = {
        "id": user2_id,
        "email": "sarah.johnson@example.com",
        "full_name": "Sarah Johnson",
        "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=sarah",
        "role": "manager",
        "job_title": "Team Lead",
        "created_at": now
    }
    
    store["users"][user3_id] = {
        "id": user3_id,
        "email": "mike.wilson@example.com",
        "full_name": "Mike Wilson",
        "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=mike",
        "role": "member",
        "job_title": "Software Developer",
        "created_at": now
    }
    
    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Leading technology solutions provider",
        "logo_url": "https://api.dicebear.com/7.x/initials/svg?seed=AC",
        "created_at": now,
        "updated_at": now
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Industries",
        "description": "Manufacturing and logistics company",
        "logo_url": "https://api.dicebear.com/7.x/initials/svg?seed=GI",
        "created_at": now,
        "updated_at": now
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "TechStart Inc",
        "description": "Innovative startup in fintech space",
        "logo_url": "https://api.dicebear.com/7.x/initials/svg?seed=TS",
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
        "client_id": client1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of corporate website with modern design",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "client_id": client1_id,
        "name": "Mobile App Development",
        "description": "Native iOS and Android applications",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "client_id": client2_id,
        "name": "Supply Chain Optimization",
        "description": "Streamlining logistics and inventory management",
        "status": "active",
        "created_at": now,
        "updated_at": now
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "client_id": client3_id,
        "name": "Payment Gateway Integration",
        "description": "Secure payment processing system implementation",
        "status": "completed",
        "created_at": now,
        "updated_at": now
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "project_id": project1_id,
        "name": "Discovery & Planning",
        "description": "Initial research and project planning phase",
        "order_index": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "project_id": project1_id,
        "name": "Design Phase",
        "description": "UI/UX design and prototyping",
        "order_index": 1,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "project_id": project1_id,
        "name": "Development",
        "description": "Frontend and backend development",
        "order_index": 2,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "project_id": project2_id,
        "name": "Requirements Gathering",
        "description": "Define app features and specifications",
        "order_index": 0,
        "created_at": now,
        "updated_at": now
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "project_id": project3_id,
        "name": "Analysis",
        "description": "Current system analysis and improvement identification",
        "order_index": 0,
        "created_at": now,
        "updated_at": now
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "title": "Review project requirements document",
        "description": "Analyze and approve the initial requirements documentation",
        "status": "review",
        "priority": "high",
        "due_date": date.today() + timedelta(days=2),
        "assignee_id": user1_id,
        "tags": ["documentation", "priority"],
        "created_at": now,
        "updated_at": now
    }
    
    store["tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "title": "Approve homepage wireframes",
        "description": "Review and provide feedback on the homepage design mockups",
        "status": "approval",
        "priority": "medium",
        "due_date": date.today() + timedelta(days=5),
        "assignee_id": user2_id,
        "tags": ["design", "wireframes"],
        "created_at": now,
        "updated_at": now
    }
    
    store["tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "title": "Provide API endpoint specifications",
        "description": "Client needs to provide detailed API requirements for integration",
        "status": "input_required",
        "priority": "urgent",
        "due_date": date.today() - timedelta(days=1),
        "assignee_id": user3_id,
        "tags": ["technical", "api"],
        "created_at": now,
        "updated_at": now
    }
    
    store["tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step4_id,
        "title": "Sign off on app feature list",
        "description": "Final approval needed for mobile app feature prioritization",
        "status": "review",
        "priority": "high",
        "due_date": date.today() + timedelta(days=3),
        "assignee_id": user1_id,
        "tags": ["mobile", "features"],
        "created_at": now,
        "updated_at": now
    }
    
    store["tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step5_id,
        "title": "Complete inventory audit",
        "description": "Provide current inventory data for analysis",
        "status": "completed",
        "priority": "low",
        "due_date": date.today() - timedelta(days=5),
        "assignee_id": user2_id,
        "tags": ["inventory", "data"],
        "created_at": now,
        "updated_at": now
    }
    
    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Document Analysis Agent",
        "description": "AI-powered agent that analyzes and extracts insights from documents",
        "category": "agent",
        "icon_url": "https://api.dicebear.com/7.x/bottts/svg?seed=doc",
        "is_featured": True,
        "usage_count": 1250,
        "tags": ["ai", "documents", "analysis"],
        "created_at": now
    }
    
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Kickoff Template",
        "description": "Comprehensive template for starting new client projects",
        "category": "template",
        "icon_url": "https://api.dicebear.com/7.x/bottts/svg?seed=template",
        "is_featured": True,
        "usage_count": 890,
        "tags": ["project", "template", "kickoff"],
        "created_at": now
    }
    
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Workflow Accelerator",
        "description": "Automate repetitive workflow tasks and approvals",
        "category": "accelerator",
        "icon_url": "https://api.dicebear.com/7.x/bottts/svg?seed=workflow",
        "is_featured": False,
        "usage_count": 456,
        "tags": ["automation", "workflow", "efficiency"],
        "created_at": now
    }
    
    # Create chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())
    
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user1_id,
        "project_id": project1_id,
        "title": "Website Redesign Discussion",
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now
    }
    
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "user_id": user1_id,
        "project_id": None,
        "title": "General Questions",
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now
    }
    
    # Create chat messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What's the timeline for the website redesign project?",
        "created_at": now
    }
    
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Based on the project plan, the website redesign is scheduled to complete in 12 weeks. The current phase is Discovery & Planning.",
        "created_at": now
    }
    
    # Create notifications
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user1_id,
        "title": "Task Assigned",
        "message": "You have been assigned to review project requirements document",
        "type": "task_assigned",
        "entity_type": "task",
        "entity_id": task1_id,
        "is_read": False,
        "created_at": now
    }
    
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user1_id,
        "title": "Task Overdue",
        "message": "API endpoint specifications task is overdue",
        "type": "reminder",
        "entity_type": "task",
        "entity_id": task3_id,
        "is_read": False,
        "created_at": now
    }
    
    # Create activities
    act1_id = str(uuid.uuid4())
    act2_id = str(uuid.uuid4())
    
    store["activities"][act1_id] = {
        "id": act1_id,
        "action": "created",
        "entity_type": "task",
        "entity_id": task1_id,
        "entity_name": "Review project requirements document",
        "actor_id": user1_id,
        "actor_name": "John Smith",
        "details": None,
        "created_at": now
    }
    
    store["activities"][act2_id] = {
        "id": act2_id,
        "action": "completed",
        "entity_type": "task",
        "entity_id": task5_id,
        "entity_name": "Complete inventory audit",
        "actor_id": user2_id,
        "actor_name": "Sarah Johnson",
        "details": {"old_status": "review"},
        "created_at": now
    }