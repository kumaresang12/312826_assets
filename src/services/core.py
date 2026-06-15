import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    StepCreate, StepUpdate,
    TaskCreate, TaskUpdate,
    ChatCreate,
)


# Helper functions
def _compute_client_counts(store: dict[str, Any], client_id: str) -> dict:
    projects = [p for p in store["projects"].values() if p["client_id"] == client_id]
    project_ids = [p["id"] for p in projects]
    steps = [s for s in store["steps"].values() if s["project_id"] in project_ids]
    step_ids = [s["id"] for s in steps]
    task_count = sum(1 for t in store["tasks"].values() if t["step_id"] in step_ids)
    return {"project_count": len(projects), "task_count": task_count}


def _compute_project_counts(store: dict[str, Any], project_id: str) -> dict:
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    step_ids = [s["id"] for s in steps]
    task_count = sum(1 for t in store["tasks"].values() if t["step_id"] in step_ids)
    return {"step_count": len(steps), "task_count": task_count}


def _compute_step_task_count(store: dict[str, Any], step_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t["step_id"] == step_id)


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else ""


def _get_step_info(store: dict[str, Any], step_id: str) -> dict:
    step = store["steps"].get(step_id)
    if not step:
        return {"step_name": "", "project_id": "", "project_name": "", "client_id": "", "client_name": ""}
    project = store["projects"].get(step["project_id"], {})
    client = store["clients"].get(project.get("client_id", ""), {})
    return {
        "step_name": step["name"],
        "project_id": project.get("id", ""),
        "project_name": project.get("name", ""),
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
    }


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> Optional[str]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    return user["name"] if user else None


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step_info = _get_step_info(store, task["step_id"])
    assignee_name = _get_user_name(store, task.get("assignee_id"))
    return {**task, **step_info, "assignee_name": assignee_name}


def _paginate(items: list, page: int, page_size: int) -> tuple:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    pagination = {
        "page": page,
        "page_size": page_size,
        "total_items": total,
        "total_pages": total_pages,
    }
    return paginated, pagination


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
    return {**record, "project_count": 0, "task_count": 0}


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 10) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    enriched = []
    for item in items:
        counts = _compute_client_counts(store, item["id"])
        enriched.append({**item, **counts})
    paginated, pagination = _paginate(enriched, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    counts = _compute_client_counts(store, client_id)
    return {**record, **counts}


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    counts = _compute_client_counts(store, client_id)
    return {**record, **counts}


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False
    project_ids = [p["id"] for p in store["projects"].values() if p["client_id"] == client_id]
    for pid in project_ids:
        delete_project(store, pid)
    del store["clients"][client_id]
    return True


# Project functions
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
    client_name = _get_client_name(store, data.client_id)
    return {**record, "client_name": client_name, "step_count": 0, "task_count": 0}


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    is_favorite: bool = None,
    is_archived: bool = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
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
    enriched = []
    for item in items:
        counts = _compute_project_counts(store, item["id"])
        client_name = _get_client_name(store, item["client_id"])
        enriched.append({**item, **counts, "client_name": client_name})
    paginated, pagination = _paginate(enriched, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    counts = _compute_project_counts(store, project_id)
    client_name = _get_client_name(store, record["client_id"])
    return {**record, **counts, "client_name": client_name}


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    counts = _compute_project_counts(store, project_id)
    client_name = _get_client_name(store, record["client_id"])
    return {**record, **counts, "client_name": client_name}


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    step_ids = [s["id"] for s in store["steps"].values() if s["project_id"] == project_id]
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
    counts = _compute_project_counts(store, project_id)
    client_name = _get_client_name(store, record["client_id"])
    return {**record, **counts, "client_name": client_name}


def toggle_project_archive(store: dict[str, Any], project_id: str, is_archived: bool) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["is_archived"] = is_archived
    record["updated_at"] = datetime.utcnow()
    counts = _compute_project_counts(store, project_id)
    client_name = _get_client_name(store, record["client_id"])
    return {**record, **counts, "client_name": client_name}


# Step functions
def create_step(store: dict[str, Any], data: StepCreate) -> Optional[dict]:
    if data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    order_index = data.order_index
    if order_index == 0:
        existing_steps = [s for s in store["steps"].values() if s["project_id"] == data.project_id]
        order_index = len(existing_steps)
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    project_name = _get_project_name(store, data.project_id)
    return {**record, "project_name": project_name, "task_count": 0}


def get_steps(
    store: dict[str, Any],
    project_id: str = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["steps"].values())
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    items.sort(key=lambda i: i.get("order_index", 0))
    enriched = []
    for item in items:
        task_count = _compute_step_task_count(store, item["id"])
        project_name = _get_project_name(store, item["project_id"])
        enriched.append({**item, "project_name": project_name, "task_count": task_count})
    paginated, pagination = _paginate(enriched, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    task_count = _compute_step_task_count(store, step_id)
    project_name = _get_project_name(store, record["project_id"])
    return {**record, "project_name": project_name, "task_count": task_count}


def update_step(store: dict[str, Any], step_id: str, data: StepUpdate) -> Optional[dict]:
    record = store["steps"].get(step_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    task_count = _compute_step_task_count(store, step_id)
    project_name = _get_project_name(store, record["project_id"])
    return {**record, "project_name": project_name, "task_count": task_count}


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    task_ids = [t["id"] for t in store["tasks"].values() if t["step_id"] == step_id]
    for tid in task_ids:
        del store["tasks"][tid]
    del store["steps"][step_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    if data.step_id not in store["steps"]:
        return None
    if data.assignee_id and data.assignee_id not in store["users"]:
        return None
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
    if data.assignee_id:
        _create_task_assigned_notification(store, record_id, data.assignee_id)
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    step_id: str = None,
    assignee_id: str = None,
    task_type: str = None,
    status: str = None,
    sort_by: str = None,
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    enriched = [_enrich_task(store, t) for t in items]
    if search:
        search_lower = search.lower()
        enriched = [
            i for i in enriched
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
        ]
    if client_id:
        enriched = [i for i in enriched if i.get("client_id") == client_id]
    if project_id:
        enriched = [i for i in enriched if i.get("project_id") == project_id]
    if step_id:
        enriched = [i for i in enriched if i.get("step_id") == step_id]
    if assignee_id:
        enriched = [i for i in enriched if i.get("assignee_id") == assignee_id]
    if task_type:
        enriched = [i for i in enriched if i.get("task_type") == task_type]
    if status:
        enriched = [i for i in enriched if i.get("status") == status]
    if sort_by:
        reverse = order == "desc"
        enriched.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    else:
        enriched.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    paginated, pagination = _paginate(enriched, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: str = None,
    assignee_id: str = None,
    clients_per_page: int = 10,
) -> dict:
    items = list(store["tasks"].values())
    enriched = [_enrich_task(store, t) for t in items]
    if search:
        search_lower = search.lower()
        enriched = [
            i for i in enriched
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
        ]
    if client_id:
        enriched = [i for i in enriched if i.get("client_id") == client_id]
    if project_id:
        enriched = [i for i in enriched if i.get("project_id") == project_id]
    if task_type:
        enriched = [i for i in enriched if i.get("task_type") == task_type]
    if assignee_id:
        enriched = [i for i in enriched if i.get("assignee_id") == assignee_id]
    client_groups = {}
    for task in enriched:
        cid = task.get("client_id", "")
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {},
            }
        pid = task.get("project_id", "")
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "tasks": [],
            }
        client_groups[cid]["projects"][pid]["tasks"].append(task)
    clients_list = []
    for cg in list(client_groups.values())[:clients_per_page]:
        projects_list = []
        total_client_tasks = 0
        for pg in cg["projects"].values():
            step_ids = set(t.get("step_id") for t in pg["tasks"])
            projects_list.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(step_ids),
                "task_count": len(pg["tasks"]),
                "tasks": pg["tasks"],
            })
            total_client_tasks += len(pg["tasks"])
        clients_list.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects_list),
            "task_count": total_client_tasks,
            "projects": projects_list,
        })
    return {
        "clients": clients_list,
        "total_tasks": len(enriched),
        "total_clients": len(client_groups),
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
    old_status = record.get("status")
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    if data.status == "completed" and old_status != "completed":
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
        _create_task_completed_notification(store, task_id, record["assignee_id"])
    return _enrich_task(store, record)


def assign_task(store: dict[str, Any], task_id: str, assignee_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    if assignee_id not in store["users"]:
        return None
    record["assignee_id"] = assignee_id
    record["updated_at"] = datetime.utcnow()
    _create_task_assigned_notification(store, task_id, assignee_id)
    return _enrich_task(store, record)


# User functions
def get_users(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 10) -> dict:
    items = list(store["users"].values())
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    paginated, pagination = _paginate(items, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_current_user(store: dict[str, Any]) -> dict:
    for user in store["users"].values():
        if user.get("email") == "matthew.hogger@company.com":
            return user
    return list(store["users"].values())[0] if store["users"] else {}


# Notification functions
def _create_notification(
    store: dict[str, Any],
    user_id: str,
    notif_type: str,
    title: str,
    message: str,
    reference_type: str = None,
    reference_id: str = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notif_type,
        "title": title,
        "message": message,
        "reference_type": reference_type,
        "reference_id": reference_id,
        "is_read": False,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def _create_task_assigned_notification(store: dict[str, Any], task_id: str, user_id: str) -> None:
    task = store["tasks"].get(task_id)
    if not task:
        return
    enriched = _enrich_task(store, task)
    title = "Task Assigned"
    message = f"You have been assigned to task '{enriched.get('task_type')}' in project '{enriched.get('project_name')}'"
    _create_notification(store, user_id, "task_assigned", title, message, "task", task_id)


def _create_task_completed_notification(store: dict[str, Any], task_id: str, user_id: str) -> None:
    task = store["tasks"].get(task_id)
    if not task:
        return
    enriched = _enrich_task(store, task)
    title = "Task Completed"
    message = f"Task '{enriched.get('task_type')}' in project '{enriched.get('project_name')}' has been completed"
    _create_notification(store, user_id, "task_completed", title, message, "task", task_id)


def get_notifications(
    store: dict[str, Any],
    user_id: str,
    is_read: bool = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    paginated, pagination = _paginate(items, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_notification_count(store: dict[str, Any], user_id: str) -> int:
    return sum(
        1 for n in store["notifications"].values()
        if n["user_id"] == user_id and not n.get("is_read")
    )


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> int:
    count = 0
    for n in store["notifications"].values():
        if n["user_id"] == user_id and not n.get("is_read"):
            n["is_read"] = True
            count += 1
    return count


# Chat functions
def create_chat(store: dict[str, Any], data: ChatCreate, user_id: str) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "user_id": user_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return {**record, "message_count": 0}


def get_chats(
    store: dict[str, Any],
    user_id: str,
    is_archived: bool = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [c for c in store["chats"].values() if c["user_id"] == user_id]
    if is_archived is not None:
        items = [i for i in items if i.get("is_archived") == is_archived]
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    enriched = []
    for item in items:
        msg_count = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == item["id"])
        enriched.append({**item, "message_count": msg_count})
    paginated, pagination = _paginate(enriched, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    return {**record, "messages": messages}


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]
    del store["chats"][chat_id]
    return True


def toggle_chat_archive(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record:
        return None
    record["is_archived"] = is_archived
    record["updated_at"] = datetime.utcnow()
    msg_count = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id)
    return {**record, "message_count": msg_count}


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None
    now = datetime.utcnow()
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg
    assistant_msg_id = str(uuid.uuid4())
    assistant_content = f"Thank you for your message. I received: '{content[:50]}{'...' if len(content) > 50 else ''}'. How can I help you further?"
    assistant_msg = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_content,
        "created_at": datetime.utcnow(),
    }
    store["chat_messages"][assistant_msg_id] = assistant_msg
    chat["last_message_at"] = datetime.utcnow()
    chat["updated_at"] = datetime.utcnow()
    return {"user_message": user_msg, "assistant_message": assistant_msg}


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")
    today = date.today()
    tasks_due_today = sum(
        1 for t in tasks
        if t.get("due_date") and t["due_date"] == today and t.get("status") == "pending"
    )
    tasks_overdue = sum(
        1 for t in tasks
        if t.get("due_date") and t["due_date"] < today and t.get("status") == "pending"
    )
    total_projects = len(store["projects"])
    active_projects = sum(1 for p in store["projects"].values() if not p.get("is_archived"))
    total_clients = len(store["clients"])
    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        tt = t.get("task_type")
        if tt in tasks_by_type:
            tasks_by_type[tt] += 1
    recent = sorted(tasks, key=lambda t: t.get("updated_at") or datetime.min, reverse=True)[:5]
    recent_activity = [_enrich_task(store, t) for t in recent]
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_due_today": tasks_due_today,
        "tasks_overdue": tasks_overdue,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
        "recent_activity": recent_activity,
    }


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    items.sort(key=lambda i: (not i.get("is_featured", False), -i.get("usage_count", 0)))
    paginated, pagination = _paginate(items, page, page_size)
    return {"items": paginated, "pagination": pagination}


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Seed data function
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    if store["users"]:
        return
    now = datetime.utcnow()
    users_data = [
        {"name": "Matthew Hogger", "email": "matthew.hogger@company.com", "role": "Project Manager"},
        {"name": "Sarah Chen", "email": "sarah.chen@company.com", "role": "Senior Developer"},
        {"name": "James Wilson", "email": "james.wilson@company.com", "role": "Business Analyst"},
        {"name": "Emily Davis", "email": "emily.davis@company.com", "role": "UX Designer"},
    ]
    for u in users_data:
        uid = str(uuid.uuid4())
        store["users"][uid] = {"id": uid, **u, "avatar_url": None, "created_at": now}
    user_ids = list(store["users"].keys())
    clients_data = [
        {"name": "Acme Corporation", "description": "Global technology solutions provider"},
        {"name": "TechStart Inc", "description": "Innovative startup focused on AI solutions"},
        {"name": "Global Finance Ltd", "description": "International financial services firm"},
    ]
    client_ids = []
    for c in clients_data:
        cid = str(uuid.uuid4())
        store["clients"][cid] = {"id": cid, **c, "created_at": now, "updated_at": now}
        client_ids.append(cid)
    projects_data = [
        {"name": "Digital Transformation Initiative", "description": "Enterprise-wide digital transformation project", "client_id": client_ids[0]},
        {"name": "Mobile App Development", "description": "Native mobile application for customer engagement", "client_id": client_ids[0]},
        {"name": "AI Chatbot Implementation", "description": "Customer service chatbot using NLP", "client_id": client_ids[1]},
        {"name": "Financial Dashboard", "description": "Real-time financial analytics dashboard", "client_id": client_ids[2]},
    ]
    project_ids = []
    for p in projects_data:
        pid = str(uuid.uuid4())
        store["projects"][pid] = {
            "id": pid, **p, "is_favorite": False, "is_archived": False,
            "created_at": now, "updated_at": now
        }
        project_ids.append(pid)
    store["projects"][project_ids[0]]["is_favorite"] = True
    steps_data = [
        {"name": "Requirements Gathering", "description": "Collect and document requirements", "project_id": project_ids[0], "order_index": 0},
        {"name": "Design Phase", "description": "Create system design documents", "project_id": project_ids[0], "order_index": 1},
        {"name": "Development", "description": "Build the solution", "project_id": project_ids[0], "order_index": 2},
        {"name": "UI/UX Design", "description": "Mobile app interface design", "project_id": project_ids[1], "order_index": 0},
        {"name": "Backend Development", "description": "API and server development", "project_id": project_ids[1], "order_index": 1},
        {"name": "NLP Model Training", "description": "Train and tune NLP models", "project_id": project_ids[2], "order_index": 0},
        {"name": "Data Integration", "description": "Connect financial data sources", "project_id": project_ids[3], "order_index": 0},
    ]
    step_ids = []
    for s in steps_data:
        sid = str(uuid.uuid4())
        store["steps"][sid] = {"id": sid, **s, "created_at": now, "updated_at": now}
        step_ids.append(sid)
    tasks_data = [
        {"task_type": "Review", "step_id": step_ids[0], "assignee_id": user_ids[0], "description": "Review initial requirements document", "due_date": date.today() + timedelta(days=3)},
        {"task_type": "Approval", "step_id": step_ids[0], "assignee_id": user_ids[2], "description": "Approve stakeholder requirements", "due_date": date.today() + timedelta(days=5)},
        {"task_type": "Input Required", "step_id": step_ids[1], "assignee_id": user_ids[1], "description": "Provide technical specifications", "due_date": date.today() + timedelta(days=7)},
        {"task_type": "Review", "step_id": step_ids[2], "assignee_id": user_ids[1], "description": "Code review for authentication module", "due_date": date.today() - timedelta(days=1)},
        {"task_type": "Review", "step_id": step_ids[3], "assignee_id": user_ids[3], "description": "Review wireframes", "due_date": date.today()},
        {"task_type": "Approval", "step_id": step_ids[4], "assignee_id": user_ids[0], "description": "Approve API design", "due_date": date.today() + timedelta(days=10)},
        {"task_type": "Input Required", "step_id": step_ids[5], "assignee_id": user_ids[1], "description": "Select training dataset", "due_date": date.today() + timedelta(days=14)},
        {"task_type": "Review", "step_id": step_ids[6], "assignee_id": user_ids[2], "description": "Review data schema", "due_date": date.today() + timedelta(days=4)},
    ]
    for t in tasks_data:
        tid = str(uuid.uuid4())
        store["tasks"][tid] = {
            "id": tid, **t, "status": "pending", "completed_at": None,
            "created_at": now, "updated_at": now
        }
    task_to_complete = list(store["tasks"].keys())[3]
    store["tasks"][task_to_complete]["status"] = "completed"
    store["tasks"][task_to_complete]["completed_at"] = now
    marketplace_data = [
        {"name": "Document Analyzer", "description": "AI-powered document analysis and extraction tool", "category": "ai_tool", "is_featured": True, "usage_count": 1250},
        {"name": "Project Template - Agile", "description": "Pre-configured agile project template with sprints", "category": "template", "is_featured": True, "usage_count": 890},
        {"name": "Quick Start Accelerator", "description": "Rapid project setup with best practices", "category": "accelerator", "is_featured": False, "usage_count": 456},
        {"name": "Slack Integration", "description": "Connect your workspace with Slack notifications", "category": "integration", "is_featured": False, "usage_count": 2100},
        {"name": "Smart Scheduler", "description": "AI-based task scheduling and optimization", "category": "ai_tool", "is_featured": False, "usage_count": 780},
    ]
    for m in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {"id": mid, **m, "icon_url": None, "created_at": now}
    nid = str(uuid.uuid4())
    store["notifications"][nid] = {
        "id": nid,
        "user_id": user_ids[0],
        "type": "task_assigned",
        "title": "New Task Assigned",
        "message": "You have been assigned to review initial requirements document",
        "reference_type": "task",
        "reference_id": list(store["tasks"].keys())[0],
        "is_read": False,
        "created_at": now,
    }