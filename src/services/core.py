import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple, List

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    StepCreate, StepUpdate,
    TaskCreate, TaskUpdate,
    CommentCreate, CommentUpdate,
    UserCreate, UserUpdate,
    ChatCreate, ChatUpdate, ChatMessageCreate,
    FavoriteCreate, TemplateApply,
)

# Simulated current user ID (would come from auth in production)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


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
    return _enrich_client(store, record)


def get_clients(store: dict[str, Any], search: str = None, status: str = None,
                sort_by: str = "name", order: str = "asc",
                page: int = 1, page_size: int = 10) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = (order == "desc")
    if sort_by == "project_count":
        items.sort(key=lambda i: _count_projects_for_client(store, i["id"]), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_client(store, c) for c in paginated]
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    return _enrich_client(store, record)


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_client(store, record)


def delete_client(store: dict[str, Any], client_id: str) -> Tuple[bool, Optional[str]]:
    if client_id not in store["clients"]:
        return False, "not_found"
    if _count_projects_for_client(store, client_id) > 0:
        return False, "has_projects"
    del store["clients"][client_id]
    return True, None


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    client_id = client["id"]
    project_count = _count_projects_for_client(store, client_id)
    task_count = _count_tasks_for_client(store, client_id)
    return {**client, "project_count": project_count, "task_count": task_count}


def _count_projects_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)


def _count_tasks_for_client(store: dict[str, Any], client_id: str) -> int:
    count = 0
    for project in store["projects"].values():
        if project.get("client_id") == client_id:
            for step in store["steps"].values():
                if step.get("project_id") == project["id"]:
                    count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return count


# ==================== PROJECTS ====================
def create_project(store: dict[str, Any], data: ProjectCreate) -> Tuple[Optional[dict], Optional[str]]:
    if data.client_id not in store["clients"]:
        return None, "client_not_found"
    if data.owner_id and data.owner_id not in store["users"]:
        return None, "owner_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record), None


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "name", order: str = "asc",
                 page: int = 1, page_size: int = 10) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = (order == "desc")
    if sort_by == "task_count":
        items.sort(key=lambda i: _count_tasks_for_project(store, i["id"]), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_project(store, p) for p in paginated]
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["projects"].get(project_id)
    if not record:
        return None, "not_found"
    updates = data.model_dump(exclude_unset=True)
    if "owner_id" in updates and updates["owner_id"] and updates["owner_id"] not in store["users"]:
        return None, "owner_not_found"
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record), None


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for step_id in step_ids:
        delete_step(store, step_id)
    del store["projects"][project_id]
    return True


def search_projects(store: dict[str, Any], q: str, limit: int = 10) -> List[dict]:
    q_lower = q.lower()
    results = []
    for project in store["projects"].values():
        if q_lower in project.get("name", "").lower():
            client = store["clients"].get(project.get("client_id"), {})
            results.append({
                "id": project["id"],
                "name": project["name"],
                "client_name": client.get("name", ""),
                "color": project.get("color", "#6366F1")
            })
            if len(results) >= limit:
                break
    return results


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"), {})
    owner = store["users"].get(project.get("owner_id"), {}) if project.get("owner_id") else {}
    step_count = sum(1 for s in store["steps"].values() if s.get("project_id") == project["id"])
    task_count = _count_tasks_for_project(store, project["id"])
    return {
        **project,
        "client_name": client.get("name", ""),
        "owner_name": owner.get("name") if owner else None,
        "step_count": step_count,
        "task_count": task_count
    }


def _count_tasks_for_project(store: dict[str, Any], project_id: str) -> int:
    count = 0
    for step in store["steps"].values():
        if step.get("project_id") == project_id:
            count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return count


# ==================== STEPS ====================
def create_step(store: dict[str, Any], data: StepCreate) -> Tuple[Optional[dict], Optional[str]]:
    if data.project_id not in store["projects"]:
        return None, "project_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    order_index = data.order_index
    if order_index == 0:
        existing = [s.get("order_index", 0) for s in store["steps"].values() if s.get("project_id") == data.project_id]
        order_index = max(existing, default=-1) + 1
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return _enrich_step(store, record), None


def get_steps(store: dict[str, Any], project_id: str = None, search: str = None,
              sort_by: str = "order_index", order: str = "asc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["steps"].values())
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_step(store, s) for s in paginated]
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    return _enrich_step(store, record)


def update_step(store: dict[str, Any], step_id: str, data: StepUpdate) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_step(store, record)


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
    for task_id in task_ids:
        delete_task(store, task_id)
    del store["steps"][step_id]
    return True


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    project = store["projects"].get(step.get("project_id"), {})
    task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return {
        **step,
        "project_name": project.get("name", ""),
        "task_count": task_count
    }


# ==================== TASKS ====================
def create_task(store: dict[str, Any], data: TaskCreate) -> Tuple[Optional[dict], Optional[str]]:
    step = store["steps"].get(data.step_id)
    if not step:
        return None, "step_not_found"
    if data.assigned_to and data.assigned_to not in store["users"]:
        return None, "assignee_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_by": CURRENT_USER_ID,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    _create_activity_log(store, record_id, "created", CURRENT_USER_ID)
    return _enrich_task(store, record), None


def get_tasks(store: dict[str, Any], search: str = None, client_id: str = None,
              project_id: str = None, step_id: str = None, status: str = None,
              assigned_to: str = None, priority: str = None, view: str = "flat",
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    enriched_items = [_enrich_task(store, t) for t in items]
    if search:
        search_lower = search.lower()
        enriched_items = [i for i in enriched_items if
                         search_lower in i.get("client_name", "").lower() or
                         search_lower in i.get("project_name", "").lower() or
                         search_lower in i.get("step_name", "").lower() or
                         search_lower in i.get("title", "").lower()]
    if client_id:
        enriched_items = [i for i in enriched_items if i.get("client_id") == client_id]
    if project_id:
        enriched_items = [i for i in enriched_items if i.get("project_id") == project_id]
    if step_id:
        enriched_items = [i for i in enriched_items if i.get("step_id") == step_id]
    if status:
        enriched_items = [i for i in enriched_items if i.get("status") == status]
    if assigned_to:
        enriched_items = [i for i in enriched_items if i.get("assigned_to") == assigned_to]
    if priority:
        enriched_items = [i for i in enriched_items if i.get("priority") == priority]
    reverse = (order == "desc")
    enriched_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_tasks_grouped(store: dict[str, Any], search: str = None, client_id: str = None,
                      project_id: str = None, status: str = None,
                      clients_per_page: int = 10) -> dict:
    tasks = list(store["tasks"].values())
    enriched = [_enrich_task(store, t) for t in tasks]
    if search:
        search_lower = search.lower()
        enriched = [i for i in enriched if
                   search_lower in i.get("client_name", "").lower() or
                   search_lower in i.get("project_name", "").lower() or
                   search_lower in i.get("step_name", "").lower()]
    if client_id:
        enriched = [i for i in enriched if i.get("client_id") == client_id]
    if project_id:
        enriched = [i for i in enriched if i.get("project_id") == project_id]
    if status:
        enriched = [i for i in enriched if i.get("status") == status]
    client_groups = {}
    for task in enriched:
        cid = task.get("client_id")
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {}
            }
        pid = task.get("project_id")
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "steps": {}
            }
        sid = task.get("step_id")
        if sid not in client_groups[cid]["projects"][pid]["steps"]:
            client_groups[cid]["projects"][pid]["steps"][sid] = {
                "step_id": sid,
                "step_name": task.get("step_name", ""),
                "tasks": []
            }
        client_groups[cid]["projects"][pid]["steps"][sid]["tasks"].append({
            "id": task["id"],
            "title": task["title"],
            "status": task["status"]
        })
    clients_list = []
    for cg in list(client_groups.values())[:clients_per_page]:
        projects_list = []
        for pg in cg["projects"].values():
            steps_list = list(pg["steps"].values())
            projects_list.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(steps_list),
                "task_count": sum(len(s["tasks"]) for s in steps_list),
                "steps": steps_list
            })
        clients_list.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list
        })
    return {
        "total_tasks": len(enriched),
        "total_clients": len(client_groups),
        "clients": clients_list
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store["tasks"].get(task_id)
    if not record:
        return None, "not_found"
    updates = data.model_dump(exclude_unset=True)
    if "step_id" in updates and updates["step_id"] not in store["steps"]:
        return None, "step_not_found"
    if "assigned_to" in updates and updates["assigned_to"] and updates["assigned_to"] not in store["users"]:
        return None, "assignee_not_found"
    old_status = record.get("status")
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    if "status" in updates and updates["status"] != old_status:
        _create_activity_log(store, task_id, "status_changed", CURRENT_USER_ID,
                            {"old_status": old_status, "new_status": updates["status"]})
    return _enrich_task(store, record), None


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    store["comments"] = {k: v for k, v in store["comments"].items() if v.get("task_id") != task_id}
    store["attachments"] = {k: v for k, v in store["attachments"].items() if v.get("task_id") != task_id}
    store["task_watchers"] = {k: v for k, v in store["task_watchers"].items() if v.get("task_id") != task_id}
    store["activity_logs"] = {k: v for k, v in store["activity_logs"].items() if v.get("task_id") != task_id}
    del store["tasks"][task_id]
    return True


def complete_task(store: dict[str, Any], task_id: str) -> Tuple[Optional[dict], Optional[str]]:
    record = store["tasks"].get(task_id)
    if not record:
        return None, "not_found"
    if record.get("status") == "completed":
        return None, "already_completed"
    record["status"] = "completed"
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    _create_activity_log(store, task_id, "completed", CURRENT_USER_ID)
    return _enrich_task(store, record), None


def assign_task(store: dict[str, Any], task_id: str, assigned_to: str) -> Tuple[Optional[dict], Optional[str]]:
    record = store["tasks"].get(task_id)
    if not record:
        return None, "not_found"
    if assigned_to not in store["users"]:
        return None, "user_not_found"
    record["assigned_to"] = assigned_to
    record["updated_at"] = datetime.utcnow()
    _create_activity_log(store, task_id, "assigned", CURRENT_USER_ID, {"assigned_to": assigned_to})
    _create_notification(store, assigned_to, "task_assigned", "Task Assigned",
                        f"You have been assigned to task: {record['title']}", "task", task_id)
    return _enrich_task(store, record), None


def export_tasks(store: dict[str, Any], client_id: str = None, project_id: str = None, status: str = None) -> List[dict]:
    tasks = list(store["tasks"].values())
    enriched = [_enrich_task(store, t) for t in tasks]
    if client_id:
        enriched = [i for i in enriched if i.get("client_id") == client_id]
    if project_id:
        enriched = [i for i in enriched if i.get("project_id") == project_id]
    if status:
        enriched = [i for i in enriched if i.get("status") == status]
    export_data = []
    for t in enriched:
        export_data.append({
            "id": t["id"],
            "title": t["title"],
            "status": t["status"],
            "priority": t["priority"],
            "client_name": t.get("client_name", ""),
            "project_name": t.get("project_name", ""),
            "step_name": t.get("step_name", ""),
            "assigned_to_name": t.get("assigned_to_name", ""),
            "due_date": str(t.get("due_date", "")) if t.get("due_date") else "",
            "created_at": str(t.get("created_at", ""))
        })
    return export_data


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id"), {})
    project = store["projects"].get(step.get("project_id"), {})
    client = store["clients"].get(project.get("client_id"), {})
    created_by_user = store["users"].get(task.get("created_by"), {})
    assigned_to_user = store["users"].get(task.get("assigned_to"), {}) if task.get("assigned_to") else {}
    comment_count = sum(1 for c in store["comments"].values()
                       if c.get("task_id") == task["id"] and not c.get("is_deleted"))
    attachment_count = sum(1 for a in store["attachments"].values() if a.get("task_id") == task["id"])
    is_watching = any(w.get("task_id") == task["id"] and w.get("user_id") == CURRENT_USER_ID
                     for w in store["task_watchers"].values())
    return {
        **task,
        "step_name": step.get("name", ""),
        "project_id": step.get("project_id", ""),
        "project_name": project.get("name", ""),
        "client_id": project.get("client_id", ""),
        "client_name": client.get("name", ""),
        "created_by_name": created_by_user.get("name", ""),
        "assigned_to_name": assigned_to_user.get("name") if assigned_to_user else None,
        "comment_count": comment_count,
        "attachment_count": attachment_count,
        "is_watching": is_watching
    }


# ==================== TASK WATCHERS ====================
def watch_task(store: dict[str, Any], task_id: str) -> Tuple[Optional[dict], Optional[str]]:
    if task_id not in store["tasks"]:
        return None, "not_found"
    existing = [w for w in store["task_watchers"].values()
               if w.get("task_id") == task_id and w.get("user_id") == CURRENT_USER_ID]
    if existing:
        return None, "already_watching"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": CURRENT_USER_ID,
        "created_at": now
    }
    store["task_watchers"][record_id] = record
    return record, None


def unwatch_task(store: dict[str, Any], task_id: str) -> Tuple[bool, Optional[str]]:
    watcher = None
    for w_id, w in store["task_watchers"].items():
        if w.get("task_id") == task_id and w.get("user_id") == CURRENT_USER_ID:
            watcher = w_id
            break
    if not watcher:
        return False, "not_found"
    del store["task_watchers"][watcher]
    return True, None


# ==================== COMMENTS ====================
def create_comment(store: dict[str, Any], task_id: str, data: CommentCreate) -> Tuple[Optional[dict], Optional[str]]:
    if task_id not in store["tasks"]:
        return None, "task_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_id": task_id,
        "author_id": CURRENT_USER_ID,
        "text": data.text,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now
    }
    store["comments"][record_id] = record
    _create_activity_log(store, task_id, "commented", CURRENT_USER_ID)
    return _enrich_comment(store, record), None


def get_comments(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> Tuple[Optional[dict], Optional[str]]:
    if task_id not in store["tasks"]:
        return None, "task_not_found"
    comments = [c for c in store["comments"].values()
               if c.get("task_id") == task_id and not c.get("is_deleted")]
    comments.sort(key=lambda c: c.get("created_at") or datetime.min)
    total = len(comments)
    start = (page - 1) * page_size
    paginated = comments[start:start + page_size]
    enriched = [_enrich_comment(store, c) for c in paginated]
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }, None


def get_comment(store: dict[str, Any], task_id: str, comment_id: str) -> Tuple[Optional[dict], Optional[str]]:
    comment = store["comments"].get(comment_id)
    if not comment or comment.get("task_id") != task_id or comment.get("is_deleted"):
        return None, "not_found"
    return _enrich_comment(store, comment), None


def update_comment(store: dict[str, Any], task_id: str, comment_id: str, data: CommentUpdate) -> Tuple[Optional[dict], Optional[str]]:
    comment = store["comments"].get(comment_id)
    if not comment or comment.get("task_id") != task_id or comment.get("is_deleted"):
        return None, "not_found"
    comment["text"] = data.text
    comment["updated_at"] = datetime.utcnow()
    return _enrich_comment(store, comment), None


def delete_comment(store: dict[str, Any], task_id: str, comment_id: str) -> Tuple[bool, Optional[str]]:
    comment = store["comments"].get(comment_id)
    if not comment or comment.get("task_id") != task_id:
        return False, "not_found"
    comment["is_deleted"] = True
    comment["updated_at"] = datetime.utcnow()
    return True, None


def _enrich_comment(store: dict[str, Any], comment: dict) -> dict:
    author = store["users"].get(comment.get("author_id"), {})
    return {
        **comment,
        "author_name": author.get("name", ""),
        "author_avatar_url": author.get("avatar_url")
    }


# ==================== ATTACHMENTS ====================
def get_attachments(store: dict[str, Any], task_id: str) -> Tuple[Optional[List[dict]], Optional[str]]:
    if task_id not in store["tasks"]:
        return None, "task_not_found"
    attachments = [a for a in store["attachments"].values() if a.get("task_id") == task_id]
    enriched = [_enrich_attachment(store, a) for a in attachments]
    return enriched, None


def upload_attachment(store: dict[str, Any], task_id: str, file) -> Tuple[Optional[dict], Optional[str]]:
    if task_id not in store["tasks"]:
        return None, "task_not_found"
    existing_count = sum(1 for a in store["attachments"].values() if a.get("task_id") == task_id)
    if existing_count >= 10:
        return None, "too_many_attachments"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_id": task_id,
        "file_name": file.filename,
        "file_path": f"/uploads/{record_id}/{file.filename}",
        "file_size": 0,
        "mime_type": file.content_type or "application/octet-stream",
        "uploaded_by": CURRENT_USER_ID,
        "created_at": now
    }
    store["attachments"][record_id] = record
    _create_activity_log(store, task_id, "attachment_added", CURRENT_USER_ID, {"file_name": file.filename})
    return _enrich_attachment(store, record), None


def delete_attachment(store: dict[str, Any], task_id: str, attachment_id: str) -> Tuple[bool, Optional[str]]:
    attachment = store["attachments"].get(attachment_id)
    if not attachment or attachment.get("task_id") != task_id:
        return False, "not_found"
    del store["attachments"][attachment_id]
    return True, None


def _enrich_attachment(store: dict[str, Any], attachment: dict) -> dict:
    uploader = store["users"].get(attachment.get("uploaded_by"), {})
    return {
        **attachment,
        "uploaded_by_name": uploader.get("name", "")
    }


# ==================== ACTIVITY LOGS ====================
def _create_activity_log(store: dict[str, Any], task_id: str, action_type: str,
                         actor_id: str, metadata: dict = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_id": task_id,
        "action_type": action_type,
        "actor_id": actor_id,
        "metadata": metadata,
        "timestamp": now
    }
    store["activity_logs"][record_id] = record
    return record


def get_task_activity(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> Tuple[Optional[dict], Optional[str]]:
    if task_id not in store["tasks"]:
        return None, "task_not_found"
    logs = [l for l in store["activity_logs"].values() if l.get("task_id") == task_id]
    logs.sort(key=lambda l: l.get("timestamp") or datetime.min, reverse=True)
    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start:start + page_size]
    enriched = [_enrich_activity_log(store, l) for l in paginated]
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }, None


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> List[dict]:
    logs = list(store["activity_logs"].values())
    logs.sort(key=lambda l: l.get("timestamp") or datetime.min, reverse=True)
    return [_enrich_activity_log(store, l) for l in logs[:limit]]


def _enrich_activity_log(store: dict[str, Any], log: dict) -> dict:
    task = store["tasks"].get(log.get("task_id"), {})
    actor = store["users"].get(log.get("actor_id"), {})
    return {
        **log,
        "task_title": task.get("title", ""),
        "actor_name": actor.get("name", "")
    }


# ==================== USERS ====================
def create_user(store: dict[str, Any], data: UserCreate) -> Tuple[Optional[dict], Optional[str]]:
    for user in store["users"].values():
        if user.get("email") == data.email:
            return None, "email_exists"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    store["users"][record_id] = record
    return record, None


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              sort_by: str = "name", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()]
    if role:
        items = [i for i in items if i.get("role") == role]
    reverse = (order == "desc")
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> Tuple[bool, Optional[str]]:
    if user_id not in store["users"]:
        return False, "not_found"
    has_tasks = any(t.get("assigned_to") == user_id for t in store["tasks"].values())
    if has_tasks:
        return False, "has_tasks"
    del store["users"][user_id]
    return True, None


def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    now = datetime.utcnow()
    return {
        "id": CURRENT_USER_ID,
        "email": "current@example.com",
        "name": "Current User",
        "role": "admin",
        "title": None,
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }


def update_current_user(store: dict[str, Any], data: UserUpdate) -> dict:
    return update_user(store, CURRENT_USER_ID, data) or get_current_user(store)


# ==================== DASHBOARD ====================
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    total = len(tasks)
    review = sum(1 for t in tasks if t.get("status") == "review")
    approval = sum(1 for t in tasks if t.get("status") == "approval")
    input_required = sum(1 for t in tasks if t.get("status") == "input_required")
    completed = sum(1 for t in tasks if t.get("status") == "completed")
    today = date.today()
    week_ago = today - timedelta(days=7)
    completed_this_week = sum(1 for t in tasks
                             if t.get("status") == "completed" and t.get("completed_at")
                             and t["completed_at"].date() >= week_ago)
    overdue = sum(1 for t in tasks
                 if t.get("due_date") and t.get("status") != "completed"
                 and t["due_date"] < today)
    return {
        "total_tasks": total,
        "tasks_pending_review": review,
        "tasks_pending_approval": approval,
        "tasks_input_required": input_required,
        "tasks_completed": completed,
        "tasks_completed_this_week": completed_this_week,
        "total_projects": len(store["projects"]),
        "total_clients": len(store["clients"]),
        "overdue_tasks": overdue
    }


# ==================== TEMPLATES ====================
def get_templates(store: dict[str, Any], search: str = None, category: str = None,
                  sort_by: str = "popularity", order: str = "desc",
                  page: int = 1, page_size: int = 12) -> dict:
    items = list(store["templates"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_template(store: dict[str, Any], template_id: str) -> Optional[dict]:
    return store["templates"].get(template_id)


def apply_template(store: dict[str, Any], template_id: str, data: TemplateApply) -> Tuple[Optional[dict], Optional[str]]:
    template = store["templates"].get(template_id)
    if not template:
        return None, "template_not_found"
    if data.client_id not in store["clients"]:
        return None, "client_not_found"
    from src.schemas import ProjectCreate
    project_data = ProjectCreate(
        name=data.project_name,
        client_id=data.client_id,
        description=template.get("description"),
        color="#6366F1",
        status="active"
    )
    project, _ = create_project(store, project_data)
    template["popularity"] = template.get("popularity", 0) + 1
    return project, None


# ==================== FAVORITES ====================
def get_favorites(store: dict[str, Any], item_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f.get("user_id") == CURRENT_USER_ID]
    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_favorite(store, f) for f in paginated]
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Tuple[Optional[dict], Optional[str]]:
    collection = f"{data.item_type}s"
    if data.item_id not in store.get(collection, {}):
        return None, "item_not_found"
    existing = [f for f in store["favorites"].values()
               if f.get("user_id") == CURRENT_USER_ID
               and f.get("item_type") == data.item_type
               and f.get("item_id") == data.item_id]
    if existing:
        return None, "duplicate"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now
    }
    store["favorites"][record_id] = record
    return _enrich_favorite(store, record), None


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def _enrich_favorite(store: dict[str, Any], favorite: dict) -> dict:
    item_type = favorite.get("item_type")
    item_id = favorite.get("item_id")
    collection = f"{item_type}s"
    item = store.get(collection, {}).get(item_id, {})
    return {
        **favorite,
        "item_name": item.get("name") or item.get("title", "")
    }


# ==================== CHATS ====================
def get_chats(store: dict[str, Any], search: str = None, is_archived: bool = False,
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == CURRENT_USER_ID]
    items = [c for c in items if c.get("is_archived", False) == is_archived]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_chat(store, c) for c in paginated]
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "user_id": CURRENT_USER_ID,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["chats"][record_id] = record
    return _enrich_chat(store, record)


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    return _enrich_chat(store, record)


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, record)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    store["chat_messages"] = {k: v for k, v in store["chat_messages"].items() if v.get("chat_id") != chat_id}
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    record["is_archived"] = True
    record["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, record)


def get_chat_messages(store: dict[str, Any], chat_id: str, page: int = 1, page_size: int = 50) -> Tuple[Optional[dict], Optional[str]]:
    if chat_id not in store["chats"]:
        return None, "chat_not_found"
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    total = len(messages)
    start = (page - 1) * page_size
    paginated = messages[start:start + page_size]
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }, None


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageCreate) -> Tuple[Optional[dict], Optional[str]]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None, "chat_not_found"
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": "user",
        "content": data.content,
        "created_at": now
    }
    store["chat_messages"][record_id] = record
    chat["last_message_at"] = now
    chat["updated_at"] = now
    return record, None


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    message_count = sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat["id"])
    return {
        **chat,
        "message_count": message_count
    }


# ==================== NOTIFICATIONS ====================
def _create_notification(store: dict[str, Any], user_id: str, notif_type: str,
                         title: str, message: str, ref_type: str = None, ref_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notif_type,
        "title": title,
        "message": message,
        "reference_type": ref_type,
        "reference_id": ref_id,
        "is_read": False,
        "created_at": now
    }
    store["notifications"][record_id] = record
    return record


def get_notifications(store: dict[str, Any], is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n.get("user_id") == CURRENT_USER_ID]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_notification_count(store: dict[str, Any]) -> dict:
    count = sum(1 for n in store["notifications"].values()
               if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read"))
    return {"unread_count": count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    for n in store["notifications"].values():
        if n.get("user_id") == CURRENT_USER_ID and not n.get("is_read"):
            n["is_read"] = True
            count += 1
    return {"marked_count": count}


# ==================== SEED DATA ====================
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    if store["users"]:
        return
    now = datetime.utcnow()
    today = date.today()

    # Create users
    users_data = [
        {"id": CURRENT_USER_ID, "email": "admin@aireworklist.com", "name": "Alex Admin", "role": "admin", "title": "System Administrator"},
        {"id": str(uuid.uuid4()), "email": "sarah.pm@aireworklist.com", "name": "Sarah Miller", "role": "project_manager", "title": "Senior Project Manager"},
        {"id": str(uuid.uuid4()), "email": "john.dev@aireworklist.com", "name": "John Chen", "role": "team_member", "title": "Senior Developer"},
        {"id": str(uuid.uuid4()), "email": "emily.design@aireworklist.com", "name": "Emily Rodriguez", "role": "team_member", "title": "UX Designer"},
        {"id": str(uuid.uuid4()), "email": "client@acme.com", "name": "Robert Acme", "role": "client", "title": "Product Owner"},
    ]
    for u in users_data:
        store["users"][u["id"]] = {**u, "is_active": True, "avatar_url": None, "created_at": now, "updated_at": now}

    user_ids = list(store["users"].keys())
    pm_id = user_ids[1]
    dev_id = user_ids[2]
    designer_id = user_ids[3]

    # Create clients
    clients_data = [
        {"name": "Acme Corporation", "status": "active"},
        {"name": "TechStart Inc.", "status": "active"},
        {"name": "Global Finance Ltd.", "status": "active"},
        {"name": "Healthcare Plus", "status": "inactive"},
    ]
    client_ids = []
    for c in clients_data:
        cid = str(uuid.uuid4())
        client_ids.append(cid)
        store["clients"][cid] = {"id": cid, **c, "logo_url": None, "created_at": now, "updated_at": now}

    # Create projects
    projects_data = [
        {"name": "Website Redesign", "description": "Complete overhaul of corporate website", "client_id": client_ids[0], "owner_id": pm_id, "status": "active", "color": "#6366F1"},
        {"name": "Mobile App Development", "description": "iOS and Android app for customer portal", "client_id": client_ids[0], "owner_id": pm_id, "status": "active", "color": "#10B981"},
        {"name": "Data Migration", "description": "Legacy system data migration to cloud", "client_id": client_ids[1], "owner_id": pm_id, "status": "on_hold", "color": "#F59E0B"},
        {"name": "Security Audit", "description": "Annual security compliance audit", "client_id": client_ids[2], "owner_id": pm_id, "status": "active", "color": "#EF4444"},
    ]
    project_ids = []
    for p in projects_data:
        pid = str(uuid.uuid4())
        project_ids.append(pid)
        store["projects"][pid] = {"id": pid, **p, "created_at": now, "updated_at": now}

    # Create steps
    steps_data = [
        {"name": "Discovery", "project_id": project_ids[0], "order_index": 0, "description": "Initial research and requirements gathering"},
        {"name": "Design", "project_id": project_ids[0], "order_index": 1, "description": "UI/UX design phase"},
        {"name": "Development", "project_id": project_ids[0], "order_index": 2, "description": "Frontend and backend development"},
        {"name": "Testing", "project_id": project_ids[0], "order_index": 3, "description": "QA and user acceptance testing"},
        {"name": "Planning", "project_id": project_ids[1], "order_index": 0, "description": "App architecture planning"},
        {"name": "UI Design", "project_id": project_ids[1], "order_index": 1, "description": "Mobile UI design"},
        {"name": "Implementation", "project_id": project_ids[1], "order_index": 2, "description": "App development"},
    ]
    step_ids = []
    for s in steps_data:
        sid = str(uuid.uuid4())
        step_ids.append(sid)
        store["steps"][sid] = {"id": sid, **s, "created_at": now, "updated_at": now}

    # Create tasks
    tasks_data = [
        {"title": "Stakeholder interviews", "step_id": step_ids[0], "status": "completed", "priority": "high", "assigned_to": pm_id, "due_date": today - timedelta(days=5), "completed_at": now - timedelta(days=2)},
        {"title": "Competitor analysis", "step_id": step_ids[0], "status": "completed", "priority": "medium", "assigned_to": designer_id, "due_date": today - timedelta(days=3), "completed_at": now - timedelta(days=1)},
        {"title": "Create wireframes", "step_id": step_ids[1], "status": "review", "priority": "high", "assigned_to": designer_id, "due_date": today + timedelta(days=3)},
        {"title": "Design system setup", "step_id": step_ids[1], "status": "input_required", "priority": "medium", "assigned_to": designer_id, "due_date": today + timedelta(days=5)},
        {"title": "Homepage development", "step_id": step_ids[2], "status": "approval", "priority": "high", "assigned_to": dev_id, "due_date": today + timedelta(days=10)},
        {"title": "API integration", "step_id": step_ids[2], "status": "input_required", "priority": "critical", "assigned_to": dev_id, "due_date": today + timedelta(days=7)},
        {"title": "Unit tests", "step_id": step_ids[3], "status": "input_required", "priority": "medium", "assigned_to": dev_id, "due_date": today + timedelta(days=14)},
        {"title": "Define app features", "step_id": step_ids[4], "status": "review", "priority": "high", "assigned_to": pm_id, "due_date": today + timedelta(days=2)},
        {"title": "Create app mockups", "step_id": step_ids[5], "status": "input_required", "priority": "high", "assigned_to": designer_id, "due_date": today + timedelta(days=8)},
        {"title": "Setup development environment", "step_id": step_ids[6], "status": "completed", "priority": "medium", "assigned_to": dev_id, "due_date": today - timedelta(days=1), "completed_at": now - timedelta(hours=5)},
    ]
    for t in tasks_data:
        tid = str(uuid.uuid4())
        task = {
            "id": tid,
            "title": t["title"],
            "description": f"Task description for: {t['title']}",
            "status": t["status"],
            "priority": t["priority"],
            "task_type": None,
            "step_id": t["step_id"],
            "created_by": CURRENT_USER_ID,
            "assigned_to": t.get("assigned_to"),
            "start_date": None,
            "due_date": t.get("due_date"),
            "estimated_hours": 8.0,
            "tags": ["phase1"],
            "completed_at": t.get("completed_at"),
            "created_at": now - timedelta(days=10),
            "updated_at": now
        }
        store["tasks"][tid] = task
        _create_activity_log(store, tid, "created", CURRENT_USER_ID)

    # Create templates
    templates_data = [
        {"name": "Agile Sprint Template", "description": "Standard 2-week sprint workflow", "category": "workflow", "popularity": 150, "steps_count": 5, "tasks_count": 20},
        {"name": "Website Launch Checklist", "description": "Complete checklist for launching websites", "category": "project", "popularity": 120, "steps_count": 8, "tasks_count": 35},
        {"name": "Bug Triage Process", "description": "Standard bug triage and resolution workflow", "category": "task", "popularity": 95, "steps_count": 4, "tasks_count": 12},
        {"name": "Client Onboarding", "description": "New client onboarding process", "category": "workflow", "popularity": 80, "steps_count": 6, "tasks_count": 25},
    ]
    for t in templates_data:
        tid = str(uuid.uuid4())
        store["templates"][tid] = {"id": tid, **t, "icon_url": None, "template_data": {}, "created_at": now}

    # Create sample notifications
    notifs_data = [
        {"type": "task_assigned", "title": "New Task Assigned", "message": "You have been assigned to 'Create wireframes'"},
        {"type": "comment_added", "title": "New Comment", "message": "Sarah commented on 'Homepage development'"},
        {"type": "due_date_reminder", "title": "Task Due Soon", "message": "Task 'API integration' is due in 2 days"},
    ]
    for n in notifs_data:
        nid = str(uuid.uuid4())
        store["notifications"][nid] = {
            "id": nid,
            "user_id": CURRENT_USER_ID,
            "type": n["type"],
            "title": n["title"],
            "message": n["message"],
            "reference_type": "task",
            "reference_id": None,
            "is_read": False,
            "created_at": now - timedelta(hours=2)
        }

    # Create sample chat
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "title": "Project Discussion",
        "user_id": CURRENT_USER_ID,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now - timedelta(days=1),
        "updated_at": now
    }
    msg_id = str(uuid.uuid4())
    store["chat_messages"][msg_id] = {
        "id": msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "Can you help me plan the next sprint?",
        "created_at": now - timedelta(hours=1)
    }
    msg_id2 = str(uuid.uuid4())
    store["chat_messages"][msg_id2] = {
        "id": msg_id2,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "Of course! Let's start by reviewing the backlog items and prioritizing them based on business value.",
        "created_at": now
    }