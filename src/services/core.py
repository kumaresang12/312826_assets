import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
import csv
import io

from src.schemas import (
    ClientCreate,
    ClientUpdate,
    ProjectCreate,
    ProjectUpdate,
    StepCreate,
    StepUpdate,
    TaskCreate,
    TaskUpdate,
    ChatCreate,
    ChatUpdate,
    MessageCreate,
    FavoriteCreate,
)
from src.database import get_store


# Constants for current user (simulated)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> str:
    if not user_id:
        return ""
    user = store["users"].get(user_id)
    return user["full_name"] if user else ""


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else ""


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else ""


def _get_step_name(store: dict[str, Any], step_id: str) -> str:
    step = store["steps"].get(step_id)
    return step["name"] if step else ""


def _get_client_id_for_project(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["client_id"] if project else ""


def _count_projects_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p["client_id"] == client_id)


def _count_tasks_for_client(store: dict[str, Any], client_id: str) -> int:
    count = 0
    for task in store["tasks"].values():
        if task.get("is_deleted"):
            continue
        project = store["projects"].get(task["project_id"])
        if project and project["client_id"] == client_id:
            count += 1
    return count


def _count_steps_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for s in store["steps"].values() if s["project_id"] == project_id)


def _count_tasks_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(
        1 for t in store["tasks"].values()
        if t["project_id"] == project_id and not t.get("is_deleted")
    )


def _count_tasks_for_step(store: dict[str, Any], step_id: str) -> int:
    return sum(
        1 for t in store["tasks"].values()
        if t["step_id"] == step_id and not t.get("is_deleted")
    )


def _count_messages_for_chat(store: dict[str, Any], chat_id: str) -> int:
    return sum(1 for m in store["messages"].values() if m["chat_id"] == chat_id)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    project = store["projects"].get(task["project_id"], {})
    client_id = project.get("client_id", "")
    return {
        **task,
        "client_id": client_id,
        "client_name": _get_client_name(store, client_id),
        "project_name": _get_project_name(store, task["project_id"]),
        "step_name": _get_step_name(store, task["step_id"]),
        "assignee_name": _get_user_name(store, task.get("assignee_id")),
    }


def _enrich_client(store: dict[str, Any], client: dict) -> dict:
    return {
        **client,
        "project_count": _count_projects_for_client(store, client["id"]),
        "task_count": _count_tasks_for_client(store, client["id"]),
    }


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "step_count": _count_steps_for_project(store, project["id"]),
        "task_count": _count_tasks_for_project(store, project["id"]),
    }


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    return {
        **step,
        "task_count": _count_tasks_for_step(store, step["id"]),
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project_name = _get_project_name(store, chat["project_id"])
    return {
        **chat,
        "project_name": project_name,
        "message_count": _count_messages_for_chat(store, chat["id"]),
    }


# Client functions
def create_client(store: dict[str, Any], data: ClientCreate) -> Optional[dict]:
    name_lower = data.name.lower()
    for c in store["clients"].values():
        if c["name"].lower() == name_lower:
            return None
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


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower()]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    enriched = [_enrich_client(store, c) for c in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return _enrich_client(store, client)


def update_client(
    store: dict[str, Any], client_id: str, data: ClientUpdate
) -> Optional[Any]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for c in store["clients"].values():
            if c["id"] != client_id and c["name"].lower() == name_lower:
                return "duplicate_name"
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_client(store, record)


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
        "status": "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower()]
    if client_id:
        items = [i for i in items if i["client_id"] == client_id]
    if status:
        items = [i for i in items if i["status"] == status]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    enriched = [_enrich_project(store, p) for p in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    steps = [
        _enrich_step(store, s)
        for s in store["steps"].values()
        if s["project_id"] == project_id
    ]
    steps.sort(key=lambda s: s.get("order_index", 0))
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "steps": steps,
    }


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdate
) -> Optional[dict]:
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
    step_ids = [s["id"] for s in store["steps"].values() if s["project_id"] == project_id]
    for sid in step_ids:
        delete_step(store, sid)
    task_ids = [t["id"] for t in store["tasks"].values() if t["project_id"] == project_id]
    for tid in task_ids:
        del store["tasks"][tid]
    chat_ids = [c["id"] for c in store["chats"].values() if c.get("project_id") == project_id]
    for cid in chat_ids:
        store["chats"][cid]["project_id"] = None
    del store["projects"][project_id]
    return True


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    record["status"] = "ARCHIVED"
    record["updated_at"] = datetime.utcnow()
    return _enrich_project(store, record)


# Step functions
def create_step(store: dict[str, Any], data: StepCreate) -> Optional[dict]:
    if data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    order_index = data.order_index
    if order_index == 0:
        existing = [s for s in store["steps"].values() if s["project_id"] == data.project_id]
        if existing:
            order_index = max(s.get("order_index", 0) for s in existing) + 1
    record = {
        "id": record_id,
        **data.model_dump(),
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return _enrich_step(store, record)


def get_steps(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["steps"].values())
    if project_id:
        items = [i for i in items if i["project_id"] == project_id]
    items.sort(key=lambda i: i.get("order_index", 0))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    enriched = [_enrich_step(store, s) for s in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    return _enrich_step(store, step)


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
    task_ids = [t["id"] for t in store["tasks"].values() if t["step_id"] == step_id]
    for tid in task_ids:
        del store["tasks"][tid]
    del store["steps"][step_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    if data.project_id not in store["projects"]:
        return None
    step = store["steps"].get(data.step_id)
    if not step or step["project_id"] != data.project_id:
        return None
    if data.assignee_id and data.assignee_id not in store["users"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "OPEN",
        "completed_at": None,
        "is_deleted": False,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    if data.assignee_id:
        _create_assignment_history(
            store,
            task_id=record_id,
            previous_assignee_id=None,
            new_assignee_id=data.assignee_id,
            changed_by_id=CURRENT_USER_ID,
        )
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    project_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    view: str = "flat",
) -> dict:
    items = [t for t in store["tasks"].values() if not t.get("is_deleted")]
    if search:
        search_lower = search.lower()
        filtered = []
        for t in items:
            project = store["projects"].get(t["project_id"], {})
            client = store["clients"].get(project.get("client_id", ""), {})
            step = store["steps"].get(t["step_id"], {})
            if (
                search_lower in client.get("name", "").lower()
                or search_lower in project.get("name", "").lower()
                or search_lower in step.get("name", "").lower()
                or search_lower in t.get("title", "").lower()
            ):
                filtered.append(t)
        items = filtered
    if client_id:
        filtered = []
        for t in items:
            project = store["projects"].get(t["project_id"], {})
            if project.get("client_id") == client_id:
                filtered.append(t)
        items = filtered
    if project_id:
        items = [i for i in items if i["project_id"] == project_id]
    if task_type:
        items = [i for i in items if i["task_type"] == task_type]
    if status:
        items = [i for i in items if i["status"] == status]
    if priority:
        items = [i for i in items if i["priority"] == priority]

    def sort_key(t):
        if sort_by == "client_name":
            project = store["projects"].get(t["project_id"], {})
            client = store["clients"].get(project.get("client_id", ""), {})
            return client.get("name", "") or ""
        elif sort_by == "project_name":
            return _get_project_name(store, t["project_id"]) or ""
        elif sort_by == "step_name":
            return _get_step_name(store, t["step_id"]) or ""
        elif sort_by == "due_date":
            dd = t.get("due_date")
            if dd is None:
                return date.max if order == "asc" else date.min
            return dd
        else:
            return t.get(sort_by) or ""

    reverse = order == "desc"
    items.sort(key=sort_key, reverse=reverse)
    total = len(items)
    client_ids = set()
    for t in items:
        project = store["projects"].get(t["project_id"], {})
        cid = project.get("client_id")
        if cid:
            client_ids.add(cid)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    enriched = [_enrich_task(store, t) for t in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
        "summary": {"total_tasks": total, "total_clients": len(client_ids)},
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("is_deleted"):
        return None
    return _enrich_task(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record or record.get("is_deleted"):
        return None
    update_data = data.model_dump(exclude_unset=True)
    old_assignee = record.get("assignee_id")
    new_assignee = update_data.get("assignee_id")
    if new_assignee and new_assignee not in store["users"]:
        new_assignee = None
        if "assignee_id" in update_data:
            del update_data["assignee_id"]
    for field, value in update_data.items():
        if field not in ("project_id", "step_id"):
            record[field] = value
    if update_data.get("status") == "COMPLETED" and not record.get("completed_at"):
        record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    if "assignee_id" in update_data and new_assignee != old_assignee:
        _create_assignment_history(
            store,
            task_id=task_id,
            previous_assignee_id=old_assignee,
            new_assignee_id=new_assignee,
            changed_by_id=CURRENT_USER_ID,
        )
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    record = store["tasks"].get(task_id)
    if not record:
        return False
    record["is_deleted"] = True
    record["updated_at"] = datetime.utcnow()
    return True


def complete_task(store: dict[str, Any], task_id: str) -> Optional[Any]:
    record = store["tasks"].get(task_id)
    if not record or record.get("is_deleted"):
        return None
    if record["status"] in ("COMPLETED", "CLOSED"):
        return "already_completed"
    record["status"] = "COMPLETED"
    record["completed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return _enrich_task(store, record)


def _create_assignment_history(
    store: dict[str, Any],
    task_id: str,
    previous_assignee_id: Optional[str],
    new_assignee_id: Optional[str],
    changed_by_id: str,
    reason: Optional[str] = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "task_id": task_id,
        "previous_assignee_id": previous_assignee_id,
        "previous_assignee_name": _get_user_name(store, previous_assignee_id),
        "new_assignee_id": new_assignee_id,
        "new_assignee_name": _get_user_name(store, new_assignee_id),
        "changed_by_id": changed_by_id,
        "changed_by_name": _get_user_name(store, changed_by_id),
        "reason": reason,
        "created_at": now,
    }
    store["assignment_history"][record_id] = record
    return record


def get_task_assignment_history(store: dict[str, Any], task_id: str) -> dict:
    items = [h for h in store["assignment_history"].values() if h["task_id"] == task_id]
    items.sort(key=lambda h: h.get("created_at") or datetime.min, reverse=True)
    return {"items": items}


def export_tasks(store: dict[str, Any], format: str = "csv"):
    from fastapi.responses import PlainTextResponse, JSONResponse

    items = [t for t in store["tasks"].values() if not t.get("is_deleted")]
    enriched = [_enrich_task(store, t) for t in items]
    if format == "json":
        return JSONResponse(content=enriched)
    output = io.StringIO()
    if enriched:
        fieldnames = list(enriched[0].keys())
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        for row in enriched:
            clean_row = {}
            for k, v in row.items():
                if isinstance(v, datetime):
                    clean_row[k] = v.isoformat()
                elif isinstance(v, date):
                    clean_row[k] = v.isoformat()
                else:
                    clean_row[k] = v
            writer.writerow(clean_row)
    return PlainTextResponse(content=output.getvalue(), media_type="text/csv")


# Marketplace functions
def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i["name"].lower()
            or search_lower in (i.get("description") or "").lower()
        ]
    if category:
        items = [i for i in items if i["category"] == category]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Favorite functions
def get_favorites(
    store: dict[str, Any],
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [f for f in store["favorites"].values() if f["user_id"] == CURRENT_USER_ID]
    if item_type:
        items = [i for i in items if i["item_type"] == item_type]

    def get_item_name(fav):
        if fav["item_type"] == "PROJECT":
            p = store["projects"].get(fav["item_id"])
            return p["name"] if p else ""
        elif fav["item_type"] == "CHAT":
            c = store["chats"].get(fav["item_id"])
            return c["title"] if c else ""
        elif fav["item_type"] == "MARKETPLACE_ITEM":
            m = store["marketplace_items"].get(fav["item_id"])
            return m["name"] if m else ""
        return ""

    enriched = [{**f, "item_name": get_item_name(f)} for f in items]
    enriched.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start: start + page_size]
    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreate) -> Optional[dict]:
    if data.item_type == "PROJECT":
        if data.item_id not in store["projects"]:
            return None
    elif data.item_type == "CHAT":
        if data.item_id not in store["chats"]:
            return None
    elif data.item_type == "MARKETPLACE_ITEM":
        if data.item_id not in store["marketplace_items"]:
            return None
    for f in store["favorites"].values():
        if (
            f["user_id"] == CURRENT_USER_ID
            and f["item_type"] == data.item_type
            and f["item_id"] == data.item_id
        ):
            return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        **data.model_dump(),
        "created_at": now,
    }
    store["favorites"][record_id] = record

    def get_item_name(fav):
        if fav["item_type"] == "PROJECT":
            p = store["projects"].get(fav["item_id"])
            return p["name"] if p else ""
        elif fav["item_type"] == "CHAT":
            c = store["chats"].get(fav["item_id"])
            return c["title"] if c else ""
        elif fav["item_type"] == "MARKETPLACE_ITEM":
            m = store["marketplace_items"].get(fav["item_id"])
            return m["name"] if m else ""
        return ""

    return {**record, "item_name": get_item_name(record)}


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav["user_id"] != CURRENT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def create_chat(store: dict[str, Any], data: ChatCreate) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": CURRENT_USER_ID,
        "project_id": data.project_id,
        "title": data.title or "New Chat",
        "agent_type": data.agent_type,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return _enrich_chat(store, record)


def get_chats(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_archived: bool = False,
    project_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = [c for c in store["chats"].values() if c["user_id"] == CURRENT_USER_ID]
    items = [i for i in items if i.get("is_archived", False) == is_archived]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["title"].lower()]
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    items.sort(key=lambda i: i.get("updated_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    enriched = [_enrich_chat(store, c) for c in paginated]
    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size else 0,
        },
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None
    return _enrich_chat(store, chat)


def get_chat_detail(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None
    messages = [m for m in store["messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)
    project_name = None
    if chat.get("project_id"):
        project_name = _get_project_name(store, chat["project_id"])
    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdate) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record or record["user_id"] != CURRENT_USER_ID:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, record)


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return False
    msg_ids = [m["id"] for m in store["messages"].values() if m["chat_id"] == chat_id]
    for mid in msg_ids:
        del store["messages"][mid]
    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    record = store["chats"].get(chat_id)
    if not record or record["user_id"] != CURRENT_USER_ID:
        return None
    record["is_archived"] = True
    record["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, record)


def send_message(
    store: dict[str, Any], chat_id: str, data: MessageCreate
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": "USER",
        "content": data.content,
        "created_at": now,
    }
    store["messages"][record_id] = record
    chat["last_message_at"] = now
    chat["updated_at"] = now
    assistant_id = str(uuid.uuid4())
    assistant_now = datetime.utcnow()
    assistant_record = {
        "id": assistant_id,
        "chat_id": chat_id,
        "role": "ASSISTANT",
        "content": f"I received your message: '{data.content[:50]}...' How can I help you further?",
        "created_at": assistant_now,
    }
    store["messages"][assistant_id] = assistant_record
    chat["last_message_at"] = assistant_now
    chat["updated_at"] = assistant_now
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = [t for t in store["tasks"].values() if not t.get("is_deleted")]
    total_tasks = len(tasks)
    open_tasks = sum(1 for t in tasks if t["status"] == "OPEN")
    in_progress_tasks = sum(1 for t in tasks if t["status"] == "IN_PROGRESS")
    completed_tasks = sum(1 for t in tasks if t["status"] == "COMPLETED")
    today = date.today()
    overdue_tasks = sum(
        1
        for t in tasks
        if t.get("due_date")
        and t["due_date"] < today
        and t["status"] not in ("COMPLETED", "CLOSED")
    )
    projects = list(store["projects"].values())
    total_projects = len(projects)
    active_projects = sum(1 for p in projects if p["status"] == "ACTIVE")
    total_clients = len(store["clients"])
    chats = [c for c in store["chats"].values() if c["user_id"] == CURRENT_USER_ID]
    chats.sort(key=lambda c: c.get("updated_at") or datetime.min, reverse=True)
    recent_chats = [_enrich_chat(store, c) for c in chats[:5]]
    return {
        "total_tasks": total_tasks,
        "open_tasks": open_tasks,
        "in_progress_tasks": in_progress_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "recent_chats": recent_chats,
    }


# User functions
def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "email": "current.user@example.com",
        "full_name": "Current User",
        "job_title": "Developer",
        "avatar_url": None,
        "role": "ADMIN",
        "created_at": datetime.utcnow(),
    }


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
) -> dict:
    items = list(store["users"].values())
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i["full_name"].lower()
            or search_lower in i["email"].lower()
        ]
    if role:
        items = [i for i in items if i["role"] == role]
    return {"items": items}


# Seed data
def seed_data() -> None:
    store = get_store()
    if store["users"]:
        return
    now = datetime.utcnow()
    users = [
        {
            "id": CURRENT_USER_ID,
            "email": "admin@reinvention.ai",
            "full_name": "Alex Johnson",
            "job_title": "Project Manager",
            "avatar_url": None,
            "role": "ADMIN",
            "created_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "email": "sarah.smith@reinvention.ai",
            "full_name": "Sarah Smith",
            "job_title": "Senior Developer",
            "avatar_url": None,
            "role": "ASSIGNEE",
            "created_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "email": "mike.wilson@reinvention.ai",
            "full_name": "Mike Wilson",
            "job_title": "Designer",
            "avatar_url": None,
            "role": "ASSIGNEE",
            "created_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "email": "emma.davis@reinvention.ai",
            "full_name": "Emma Davis",
            "job_title": "QA Engineer",
            "avatar_url": None,
            "role": "VIEWER",
            "created_at": now,
        },
    ]
    for u in users:
        store["users"][u["id"]] = u
    clients_data = [
        {"name": "Acme Corporation", "description": "Global technology solutions provider"},
        {"name": "TechStart Inc", "description": "Innovative startup accelerator"},
        {"name": "GlobalBank Financial", "description": "International banking services"},
    ]
    client_ids = []
    for cd in clients_data:
        cid = str(uuid.uuid4())
        store["clients"][cid] = {
            "id": cid,
            **cd,
            "created_at": now,
            "updated_at": now,
        }
        client_ids.append(cid)
    projects_data = [
        {
            "client_id": client_ids[0],
            "name": "Website Redesign",
            "description": "Complete overhaul of corporate website",
            "status": "ACTIVE",
        },
        {
            "client_id": client_ids[0],
            "name": "Mobile App Development",
            "description": "Native iOS and Android applications",
            "status": "ACTIVE",
        },
        {
            "client_id": client_ids[1],
            "name": "AI Integration Platform",
            "description": "Machine learning pipeline implementation",
            "status": "ACTIVE",
        },
        {
            "client_id": client_ids[2],
            "name": "Security Audit",
            "description": "Comprehensive security assessment",
            "status": "ON_HOLD",
        },
    ]
    project_ids = []
    for pd in projects_data:
        pid = str(uuid.uuid4())
        store["projects"][pid] = {
            "id": pid,
            **pd,
            "created_at": now,
            "updated_at": now,
        }
        project_ids.append(pid)
    steps_data = [
        {"project_id": project_ids[0], "name": "Discovery", "description": "Requirements gathering", "order_index": 0},
        {"project_id": project_ids[0], "name": "Design", "description": "UI/UX design phase", "order_index": 1},
        {"project_id": project_ids[0], "name": "Development", "description": "Frontend and backend implementation", "order_index": 2},
        {"project_id": project_ids[0], "name": "Testing", "description": "QA and UAT", "order_index": 3},
        {"project_id": project_ids[1], "name": "Planning", "description": "Architecture planning", "order_index": 0},
        {"project_id": project_ids[1], "name": "Implementation", "description": "Core development", "order_index": 1},
        {"project_id": project_ids[2], "name": "Research", "description": "ML model research", "order_index": 0},
        {"project_id": project_ids[2], "name": "Training", "description": "Model training", "order_index": 1},
        {"project_id": project_ids[3], "name": "Assessment", "description": "Vulnerability assessment", "order_index": 0},
    ]
    step_ids = []
    for sd in steps_data:
        sid = str(uuid.uuid4())
        store["steps"][sid] = {
            "id": sid,
            **sd,
            "created_at": now,
            "updated_at": now,
        }
        step_ids.append(sid)
    user_ids = list(store["users"].keys())
    tasks_data = [
        {
            "project_id": project_ids[0],
            "step_id": step_ids[0],
            "task_type": "REVIEW",
            "title": "Review stakeholder requirements",
            "description": "Analyze and document all stakeholder requirements",
            "status": "OPEN",
            "priority": "HIGH",
            "assignee_id": user_ids[1],
            "due_date": (date.today() + timedelta(days=7)),
        },
        {
            "project_id": project_ids[0],
            "step_id": step_ids[1],
            "task_type": "APPROVAL",
            "title": "Approve wireframe designs",
            "description": "Review and approve the initial wireframe designs",
            "status": "IN_PROGRESS",
            "priority": "MEDIUM",
            "assignee_id": user_ids[0],
            "due_date": (date.today() + timedelta(days=3)),
        },
        {
            "project_id": project_ids[0],
            "step_id": step_ids[2],
            "task_type": "INPUT_REQUIRED",
            "title": "Provide API specifications",
            "description": "Document all required API endpoints",
            "status": "OPEN",
            "priority": "URGENT",
            "assignee_id": user_ids[2],
            "due_date": (date.today() - timedelta(days=1)),
        },
        {
            "project_id": project_ids[1],
            "step_id": step_ids[4],
            "task_type": "REVIEW",
            "title": "Review architecture proposal",
            "description": "Evaluate the proposed system architecture",
            "status": "COMPLETED",
            "priority": "HIGH",
            "assignee_id": user_ids[1],
            "due_date": (date.today() - timedelta(days=5)),
            "completed_at": now - timedelta(days=2),
        },
        {
            "project_id": project_ids[2],
            "step_id": step_ids[6],
            "task_type": "INPUT_REQUIRED",
            "title": "Provide training data samples",
            "description": "Collect and prepare sample training data",
            "status": "OPEN",
            "priority": "MEDIUM",
            "assignee_id": user_ids[3],
            "due_date": (date.today() + timedelta(days=14)),
        },
    ]
    for td in tasks_data:
        tid = str(uuid.uuid4())
        store["tasks"][tid] = {
            "id": tid,
            **td,
            "is_deleted": False,
            "completed_at": td.get("completed_at"),
            "created_at": now,
            "updated_at": now,
        }
        if td.get("assignee_id"):
            _create_assignment_history(
                store,
                task_id=tid,
                previous_assignee_id=None,
                new_assignee_id=td["assignee_id"],
                changed_by_id=CURRENT_USER_ID,
            )
    marketplace_data = [
        {
            "name": "AI Document Analyzer",
            "description": "Automatically extract and categorize information from documents using AI",
            "category": "AI_STARTER",
            "icon_url": None,
            "is_featured": True,
            "usage_count": 1250,
        },
        {
            "name": "Project Kickoff Template",
            "description": "Comprehensive template for starting new projects",
            "category": "TEMPLATE",
            "icon_url": None,
            "is_featured": True,
            "usage_count": 890,
        },
        {
            "name": "Code Review Assistant",
            "description": "AI-powered code review suggestions and best practices",
            "category": "TOOL",
            "icon_url": None,
            "is_featured": False,
            "usage_count": 567,
        },
        {
            "name": "Slack Integration",
            "description": "Connect your worklist with Slack for real-time notifications",
            "category": "INTEGRATION",
            "icon_url": None,
            "is_featured": True,
            "usage_count": 2100,
        },
        {
            "name": "Meeting Notes Generator",
            "description": "Automatically generate meeting notes from transcripts",
            "category": "AI_STARTER",
            "icon_url": None,
            "is_featured": False,
            "usage_count": 445,
        },
    ]
    for md in marketplace_data:
        mid = str(uuid.uuid4())
        store["marketplace_items"][mid] = {
            "id": mid,
            **md,
            "created_at": now,
            "updated_at": now,
        }
    chats_data = [
        {
            "user_id": CURRENT_USER_ID,
            "project_id": project_ids[0],
            "title": "Website Redesign Discussion",
            "agent_type": "REINVENT",
            "is_archived": False,
        },
        {
            "user_id": CURRENT_USER_ID,
            "project_id": None,
            "title": "General AI Assistant",
            "agent_type": "AUTO",
            "is_archived": False,
        },
        {
            "user_id": CURRENT_USER_ID,
            "project_id": project_ids[2],
            "title": "ML Model Analysis",
            "agent_type": "ANALYZE",
            "is_archived": True,
        },
    ]
    chat_ids = []
    for cd in chats_data:
        cid = str(uuid.uuid4())
        store["chats"][cid] = {
            "id": cid,
            **cd,
            "last_message_at": now - timedelta(hours=2),
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(hours=2),
        }
        chat_ids.append(cid)
    messages_data = [
        {"chat_id": chat_ids[0], "role": "USER", "content": "What's the best approach for the homepage redesign?"},
        {"chat_id": chat_ids[0], "role": "ASSISTANT", "content": "Based on current trends and your brand guidelines, I recommend a clean, minimalist design with a focus on user engagement."},
        {"chat_id": chat_ids[1], "role": "USER", "content": "Help me prioritize my tasks for today"},
        {"chat_id": chat_ids[1], "role": "ASSISTANT", "content": "Looking at your current workload, I suggest focusing on the urgent API specifications task first, followed by the wireframe approval."},
    ]
    for md in messages_data:
        mid = str(uuid.uuid4())
        store["messages"][mid] = {
            "id": mid,
            **md,
            "created_at": now - timedelta(hours=1),
        }