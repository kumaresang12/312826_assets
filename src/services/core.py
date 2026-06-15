import uuid
import io
import csv
from datetime import datetime
from typing import Any, Optional, List
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    StepCreate, StepUpdate,
    TaskCreate, TaskUpdate,
    UserCreate, UserUpdate,
    ChatCreate,
)
from src.database import get_store


# ============== CLIENT ==============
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
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_client(store, c) for c in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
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


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    # Cascade delete projects, steps, tasks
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
            for step in store["steps"].values():
                if step.get("project_id") == project["id"]:
                    task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return {**client, "project_count": project_count, "task_count": task_count}


# ============== PROJECT ==============
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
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
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_project(store, p) for p in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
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
    for sid in step_ids:
        delete_step(store, sid)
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
    client = store["clients"].get(project.get("client_id"), {})
    client_name = client.get("name", "")
    step_count = sum(1 for s in store["steps"].values() if s.get("project_id") == project["id"])
    task_count = 0
    for step in store["steps"].values():
        if step.get("project_id") == project["id"]:
            task_count += sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return {**project, "client_name": client_name, "step_count": step_count, "task_count": task_count}


# ============== STEP ==============
def create_step(store: dict[str, Any], data: StepCreate) -> Optional[dict]:
    if data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    order_index = data.order_index if data.order_index is not None else len(
        [s for s in store["steps"].values() if s.get("project_id") == data.project_id]
    )
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return _enrich_step(store, record)


def get_steps(store: dict[str, Any], project_id: str = None, search: str = None,
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["steps"].values())
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda i: (i.get("order_index", 0), i.get("created_at") or datetime.min))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_step(store, s) for s in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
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
        if field != "project_id":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_step(store, record)


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    task_ids = [t["id"] for t in store["tasks"].values() if t.get("step_id") == step_id]
    for tid in task_ids:
        delete_task(store, tid)
    del store["steps"][step_id]
    return True


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    project = store["projects"].get(step.get("project_id"), {})
    project_name = project.get("name", "")
    task_count = sum(1 for t in store["tasks"].values() if t.get("step_id") == step["id"])
    return {**step, "project_name": project_name, "task_count": task_count}


# ============== TASK ==============
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    step = store["steps"].get(data.step_id)
    if not step:
        return None
    project = store["projects"].get(step.get("project_id"), {})
    client_id = project.get("client_id", "")
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "project_id": step.get("project_id"),
        "client_id": client_id,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    if data.assignee_id:
        _create_notification(store, data.assignee_id, "task_assigned", "New Task Assigned",
                             f"You have been assigned a new task", "task", record_id)
    return _enrich_task(store, record)


def get_tasks(store: dict[str, Any], search: str = None,
              client_id: List[str] = None, project_id: List[str] = None,
              task_type: List[str] = None, status: str = None,
              assignee_id: str = None, sort_by: str = "created_at",
              order: str = "desc", page: int = 1, page_size: int = 10) -> dict:
    items = list(store["tasks"].values())
    if search:
        search_lower = search.lower()
        filtered = []
        for task in items:
            step = store["steps"].get(task.get("step_id"), {})
            project = store["projects"].get(task.get("project_id"), {})
            client = store["clients"].get(task.get("client_id"), {})
            text = f"{step.get('name', '')} {project.get('name', '')} {client.get('name', '')}".lower()
            if search_lower in text:
                filtered.append(task)
        items = filtered
    if client_id:
        items = [i for i in items if i.get("client_id") in client_id]
    if project_id:
        items = [i for i in items if i.get("project_id") in project_id]
    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]

    def sort_key(i):
        if sort_by == "client_name":
            client = store["clients"].get(i.get("client_id"), {})
            return client.get("name", "")
        elif sort_by == "project_name":
            project = store["projects"].get(i.get("project_id"), {})
            return project.get("name", "")
        else:
            val = i.get(sort_by)
            if val is None:
                return datetime.min if sort_by in ["created_at", "updated_at"] else ""
            return val

    items.sort(key=sort_key, reverse=(order == "desc"))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_task(store, t) for t in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def get_tasks_grouped(store: dict[str, Any], search: str = None,
                      client_id: List[str] = None, project_id: List[str] = None,
                      task_type: List[str] = None, assignee_id: str = None,
                      clients_per_page: int = 10) -> dict:
    tasks = list(store["tasks"].values())
    if search:
        search_lower = search.lower()
        filtered = []
        for task in tasks:
            step = store["steps"].get(task.get("step_id"), {})
            project = store["projects"].get(task.get("project_id"), {})
            client = store["clients"].get(task.get("client_id"), {})
            text = f"{step.get('name', '')} {project.get('name', '')} {client.get('name', '')}".lower()
            if search_lower in text:
                filtered.append(task)
        tasks = filtered
    if client_id:
        tasks = [t for t in tasks if t.get("client_id") in client_id]
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") in project_id]
    if task_type:
        tasks = [t for t in tasks if t.get("task_type") in task_type]
    if assignee_id:
        tasks = [t for t in tasks if t.get("assignee_id") == assignee_id]

    client_map = {}
    for task in tasks:
        cid = task.get("client_id")
        if cid not in client_map:
            client_map[cid] = {"projects": {}}
        pid = task.get("project_id")
        if pid not in client_map[cid]["projects"]:
            client_map[cid]["projects"][pid] = {"steps": {}}
        sid = task.get("step_id")
        if sid not in client_map[cid]["projects"][pid]["steps"]:
            client_map[cid]["projects"][pid]["steps"][sid] = []
        client_map[cid]["projects"][pid]["steps"][sid].append(task)

    clients_result = []
    for cid, cdata in list(client_map.items())[:clients_per_page]:
        client = store["clients"].get(cid, {})
        projects_list = []
        client_task_count = 0
        for pid, pdata in cdata["projects"].items():
            project = store["projects"].get(pid, {})
            steps_list = []
            project_task_count = 0
            for sid, task_list in pdata["steps"].items():
                step = store["steps"].get(sid, {})
                enriched_tasks = [_enrich_task(store, t) for t in task_list]
                steps_list.append({
                    "step_id": sid,
                    "step_name": step.get("name", ""),
                    "tasks": enriched_tasks
                })
                project_task_count += len(enriched_tasks)
            projects_list.append({
                "project_id": pid,
                "project_name": project.get("name", ""),
                "step_count": len(steps_list),
                "task_count": project_task_count,
                "steps": steps_list
            })
            client_task_count += project_task_count
        clients_result.append({
            "client_id": cid,
            "client_name": client.get("name", ""),
            "project_count": len(projects_list),
            "task_count": client_task_count,
            "projects": projects_list
        })
    return {
        "clients": clients_result,
        "total_tasks": len(tasks),
        "total_clients": len(client_map)
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "step_id":
            record[field] = value
    if data.status == "completed" and record.get("completed_at") is None:
        record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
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
    record["status"] = "completed"
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    if record.get("assignee_id"):
        _create_notification(store, record["assignee_id"], "task_completed", "Task Completed",
                             "A task has been completed", "task", task_id)
    return _enrich_task(store, record)


def assign_task(store: dict[str, Any], task_id: str, assignee_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    if assignee_id not in store["users"]:
        return None
    record["assignee_id"] = assignee_id
    record["updated_at"] = datetime.utcnow()
    _create_notification(store, assignee_id, "task_assigned", "Task Assigned",
                         "You have been assigned a task", "task", task_id)
    return _enrich_task(store, record)


def export_tasks(store: dict[str, Any], format: str = "csv", client_id: str = None,
                 project_id: str = None, status: str = None) -> Any:
    tasks = list(store["tasks"].values())
    if client_id:
        tasks = [t for t in tasks if t.get("client_id") == client_id]
    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    if status:
        tasks = [t for t in tasks if t.get("status") == status]
    enriched = [_enrich_task(store, t) for t in tasks]
    if format == "json":
        return enriched
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "task_type", "status", "client_name", "project_name", "step_name",
                     "assignee_name", "description", "created_at", "completed_at"])
    for task in enriched:
        writer.writerow([
            task.get("id", ""),
            task.get("task_type", ""),
            task.get("status", ""),
            task.get("client_name", ""),
            task.get("project_name", ""),
            task.get("step_name", ""),
            task.get("assignee_name", ""),
            task.get("description", ""),
            str(task.get("created_at", "")),
            str(task.get("completed_at", "") or "")
        ])
    return output.getvalue()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task.get("step_id"), {})
    project = store["projects"].get(task.get("project_id"), {})
    client = store["clients"].get(task.get("client_id"), {})
    user = store["users"].get(task.get("assignee_id"), {}) if task.get("assignee_id") else {}
    return {
        **task,
        "step_name": step.get("name", ""),
        "project_name": project.get("name", ""),
        "client_name": client.get("name", ""),
        "assignee_name": user.get("name") if user else None
    }


# ============== USER ==============
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              page: int = 1, page_size: int = 10) -> dict:
    items = list(store["users"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()
                 or search_lower in i.get("email", "").lower()]
    if role:
        items = [i for i in items if i.get("role") == role]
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
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "email":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def get_current_user(store: dict[str, Any]) -> dict:
    users = list(store["users"].values())
    if users:
        return users[0]
    return {
        "id": "demo-user",
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Admin",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }


# ============== NOTIFICATION ==============
def _create_notification(store: dict[str, Any], user_id: str, type: str, title: str,
                         message: str, reference_type: str = None, reference_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": type,
        "title": title,
        "message": message,
        "is_read": False,
        "reference_type": reference_type,
        "reference_id": reference_id,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notifications(store: dict[str, Any], is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    current_user = get_current_user(store)
    items = [n for n in store["notifications"].values() if n.get("user_id") == current_user["id"]]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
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
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def get_notification_count(store: dict[str, Any]) -> dict:
    current_user = get_current_user(store)
    count = sum(1 for n in store["notifications"].values()
                if n.get("user_id") == current_user["id"] and not n.get("is_read"))
    return {"unread_count": count}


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
        if notification.get("user_id") == current_user["id"] and not notification.get("is_read"):
            notification["is_read"] = True
            count += 1
    return {"updated_count": count}


# ============== CHAT ==============
def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    current_user = get_current_user(store)
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "user_id": current_user["id"],
        "project_id": data.project_id,
        "is_archived": False,
        "last_message_at": now if data.initial_message else None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    if data.initial_message:
        _create_chat_message(store, record_id, "user", data.initial_message)
        _create_chat_message(store, record_id, "assistant", "Hello! How can I help you today?")
    return record


def get_chats(store: dict[str, Any], is_archived: bool = False, search: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    current_user = get_current_user(store)
    items = [c for c in store["chats"].values() if c.get("user_id") == current_user["id"]]
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    return {**record, "messages": messages}


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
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


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    user_message = _create_chat_message(store, chat_id, "user", content)
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    _create_chat_message(store, chat_id, "assistant", f"I received your message: {content[:50]}...")
    return user_message


def _create_chat_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    return record


# ============== DASHBOARD ==============
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())
    clients = list(store["clients"].values())
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if not p.get("is_archived"))
    total_clients = len(clients)
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in tasks:
        tt = task.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    recent_tasks = sorted(tasks, key=lambda t: t.get("created_at") or datetime.min, reverse=True)[:5]
    enriched_recent = [_enrich_task(store, t) for t in recent_tasks]
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
        "recent_tasks": enriched_recent
    }


# ============== MARKETPLACE ==============
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          is_featured: bool = None, page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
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
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============== SEED DATA ==============
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["clients"]:
        return

    # Users
    user1 = create_user(store, UserCreate(name="Sarah Johnson", email="sarah.johnson@company.com", role="Project Manager"))
    user2 = create_user(store, UserCreate(name="Michael Chen", email="michael.chen@company.com", role="Developer"))
    user3 = create_user(store, UserCreate(name="Emily Davis", email="emily.davis@company.com", role="Designer"))

    # Clients
    client1_data = create_client(store, ClientCreate(name="Acme Corporation", description="Global technology company"))
    client2_data = create_client(store, ClientCreate(name="TechStart Inc", description="Innovative startup focused on AI"))
    client3_data = create_client(store, ClientCreate(name="Global Finance Ltd", description="International financial services"))

    # Projects
    proj1 = create_project(store, ProjectCreate(name="Website Redesign", description="Complete overhaul of corporate website", client_id=client1_data["id"]))
    proj2 = create_project(store, ProjectCreate(name="Mobile App Development", description="iOS and Android app", client_id=client1_data["id"]))
    proj3 = create_project(store, ProjectCreate(name="AI Platform Launch", description="Machine learning platform", client_id=client2_data["id"]))
    proj4 = create_project(store, ProjectCreate(name="Security Audit", description="Comprehensive security review", client_id=client3_data["id"]))

    # Steps
    step1 = create_step(store, StepCreate(name="Requirements Gathering", description="Collect and document requirements", project_id=proj1["id"], order_index=0))
    step2 = create_step(store, StepCreate(name="Design Phase", description="Create mockups and wireframes", project_id=proj1["id"], order_index=1))
    step3 = create_step(store, StepCreate(name="Development", description="Build the application", project_id=proj1["id"], order_index=2))
    step4 = create_step(store, StepCreate(name="Sprint Planning", description="Plan development sprints", project_id=proj2["id"], order_index=0))
    step5 = create_step(store, StepCreate(name="Model Training", description="Train ML models", project_id=proj3["id"], order_index=0))
    step6 = create_step(store, StepCreate(name="Vulnerability Assessment", description="Identify security gaps", project_id=proj4["id"], order_index=0))

    # Tasks
    create_task(store, TaskCreate(task_type="Review", step_id=step1["id"], assignee_id=user1["id"], description="Review client requirements document"))
    create_task(store, TaskCreate(task_type="Approval", step_id=step2["id"], assignee_id=user3["id"], description="Approve final design mockups"))
    create_task(store, TaskCreate(task_type="Input Required", step_id=step3["id"], assignee_id=user2["id"], description="Provide technical specifications"))
    create_task(store, TaskCreate(task_type="Review", step_id=step4["id"], assignee_id=user1["id"], description="Review sprint backlog"))
    create_task(store, TaskCreate(task_type="Approval", step_id=step5["id"], assignee_id=user2["id"], description="Approve model accuracy results"))
    create_task(store, TaskCreate(task_type="Review", step_id=step6["id"], assignee_id=user1["id"], description="Review vulnerability report"))

    # Marketplace Items
    now = datetime.utcnow()
    store["marketplace_items"][str(uuid.uuid4())] = {
        "id": str(uuid.uuid4()),
        "name": "Document Analyzer",
        "description": "AI-powered document analysis and extraction tool",
        "category": "ai_starter",
        "icon_url": None,
        "is_featured": True,
        "tags": ["AI", "Documents", "Extraction"],
        "created_at": now,
        "updated_at": now
    }
    store["marketplace_items"][str(uuid.uuid4())] = {
        "id": str(uuid.uuid4()),
        "name": "Project Template Pack",
        "description": "Collection of project management templates",
        "category": "template",
        "icon_url": None,
        "is_featured": True,
        "tags": ["Templates", "Project Management"],
        "created_at": now,
        "updated_at": now
    }
    store["marketplace_items"][str(uuid.uuid4())] = {
        "id": str(uuid.uuid4()),
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack notifications",
        "category": "integration",
        "icon_url": None,
        "is_featured": False,
        "tags": ["Slack", "Notifications", "Integration"],
        "created_at": now,
        "updated_at": now
    }
    store["marketplace_items"][str(uuid.uuid4())] = {
        "id": str(uuid.uuid4()),
        "name": "Time Tracker",
        "description": "Track time spent on tasks and projects",
        "category": "tool",
        "icon_url": None,
        "is_featured": False,
        "tags": ["Time", "Productivity", "Tracking"],
        "created_at": now,
        "updated_at": now
    }