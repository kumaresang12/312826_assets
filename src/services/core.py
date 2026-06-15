import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import (
    ClientCreate, ClientUpdate,
    ProjectCreate, ProjectUpdate,
    ChatCreate,
)
from src.database import get_store

# Default user ID for demo
DEFAULT_USER_ID = "11111111-1111-1111-1111-111111111111"


# Helper functions
def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else "Unknown Client"


def _get_project_name(store: dict[str, Any], project_id: str) -> str:
    project = store["projects"].get(project_id)
    return project["name"] if project else "Unknown Project"


def _get_step_name(store: dict[str, Any], step_id: str) -> str:
    step = store["steps"].get(step_id)
    return step["name"] if step else "Unknown Step"


def _count_projects_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p.get("client_id") == client_id)


def _count_steps_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for s in store["steps"].values() if s.get("project_id") == project_id)


def _count_tasks_for_project(store: dict[str, Any], project_id: str, user_id: str) -> int:
    return sum(1 for t in store["worklist_tasks"].values()
               if t.get("project_id") == project_id and t.get("assigned_to_user_id") == user_id)


def _count_tasks_for_step(store: dict[str, Any], step_id: str) -> int:
    return sum(1 for t in store["worklist_tasks"].values() if t.get("step_id") == step_id)


def _is_favorite(store: dict[str, Any], project_id: str, user_id: str) -> bool:
    for fav in store["user_favorites"].values():
        if fav.get("project_id") == project_id and fav.get("user_id") == user_id:
            return True
    return False


def _count_messages_for_chat(store: dict[str, Any], chat_id: str) -> int:
    return sum(1 for m in store["chat_messages"].values() if m.get("chat_id") == chat_id)


def _get_last_message_at(store: dict[str, Any], chat_id: str) -> Optional[datetime]:
    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    if not messages:
        return None
    return max(m["created_at"] for m in messages)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "client_name": _get_client_name(store, task.get("client_id", "")),
        "project_name": _get_project_name(store, task.get("project_id", "")),
        "step_name": _get_step_name(store, task.get("step_id", "")),
    }


def _filter_valid_tasks(store: dict[str, Any], tasks: list[dict]) -> list[dict]:
    """Filter out tasks where client, project, or step has been deleted."""
    valid = []
    for t in tasks:
        if (t.get("client_id") in store["clients"] and
            t.get("project_id") in store["projects"] and
            t.get("step_id") in store["steps"]):
            valid.append(t)
    return valid


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Client functions
def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "project_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = _count_projects_for_client(store, client_id)
    return client


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    for item in items:
        item["project_count"] = _count_projects_for_client(store, item["id"])

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "clients": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdate) -> Optional[dict]:
    record = store["clients"].get(client_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["project_count"] = _count_projects_for_client(store, client_id)
    return record


def delete_client(store: dict[str, Any], client_id: str) -> bool:
    if client_id not in store["clients"]:
        return False

    # Cascade delete projects
    project_ids = [p["id"] for p in store["projects"].values() if p.get("client_id") == client_id]
    for pid in project_ids:
        delete_project(store, pid)

    # Delete tasks referencing this client
    task_ids = [t["id"] for t in store["worklist_tasks"].values() if t.get("client_id") == client_id]
    for tid in task_ids:
        del store["worklist_tasks"][tid]

    del store["clients"][client_id]
    return True


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": _get_client_name(store, data.client_id),
        "status": data.status or "active",
        "is_favorite": False,
        "step_count": 0,
        "task_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return record


def get_project(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("order_index", 0))

    for step in steps:
        step["task_count"] = _count_tasks_for_step(store, step["id"])

    return {
        **project,
        "client_name": _get_client_name(store, project.get("client_id", "")),
        "is_favorite": _is_favorite(store, project_id, user_id),
        "steps": steps,
    }


def get_projects(store: dict[str, Any], user_id: str, search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    # Enrich with computed fields
    for item in items:
        item["client_name"] = _get_client_name(store, item.get("client_id", ""))
        item["step_count"] = _count_steps_for_project(store, item["id"])
        item["task_count"] = _count_tasks_for_project(store, item["id"], user_id)
        item["is_favorite"] = _is_favorite(store, item["id"], user_id)

    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate, user_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["client_name"] = _get_client_name(store, record.get("client_id", ""))
    record["step_count"] = _count_steps_for_project(store, project_id)
    record["task_count"] = _count_tasks_for_project(store, project_id, user_id)
    record["is_favorite"] = _is_favorite(store, project_id, user_id)
    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete steps
    step_ids = [s["id"] for s in store["steps"].values() if s.get("project_id") == project_id]
    for sid in step_ids:
        del store["steps"][sid]

    # Delete tasks
    task_ids = [t["id"] for t in store["worklist_tasks"].values() if t.get("project_id") == project_id]
    for tid in task_ids:
        del store["worklist_tasks"][tid]

    # Delete favorites
    fav_ids = [f["id"] for f in store["user_favorites"].values() if f.get("project_id") == project_id]
    for fid in fav_ids:
        del store["user_favorites"][fid]

    # Update chats to remove project reference
    for chat in store["chats"].values():
        if chat.get("project_id") == project_id:
            chat["project_id"] = None
            chat["project_name"] = None

    del store["projects"][project_id]
    return True


def add_project_to_favorites(store: dict[str, Any], project_id: str, user_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    # Check if already favorite
    for fav in store["user_favorites"].values():
        if fav.get("project_id") == project_id and fav.get("user_id") == user_id:
            project["is_favorite"] = True
            project["client_name"] = _get_client_name(store, project.get("client_id", ""))
            project["step_count"] = _count_steps_for_project(store, project_id)
            project["task_count"] = _count_tasks_for_project(store, project_id, user_id)
            return project

    # Create favorite
    fav_id = str(uuid.uuid4())
    store["user_favorites"][fav_id] = {
        "id": fav_id,
        "user_id": user_id,
        "project_id": project_id,
        "created_at": datetime.utcnow(),
    }

    project["is_favorite"] = True
    project["client_name"] = _get_client_name(store, project.get("client_id", ""))
    project["step_count"] = _count_steps_for_project(store, project_id)
    project["task_count"] = _count_tasks_for_project(store, project_id, user_id)
    return project


def remove_project_from_favorites(store: dict[str, Any], project_id: str, user_id: str) -> None:
    fav_ids = [f["id"] for f in store["user_favorites"].values()
               if f.get("project_id") == project_id and f.get("user_id") == user_id]
    for fid in fav_ids:
        del store["user_favorites"][fid]


def get_favorites(store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 20) -> dict:
    fav_project_ids = {f["project_id"] for f in store["user_favorites"].values() if f.get("user_id") == user_id}

    items = [p for p in store["projects"].values() if p["id"] in fav_project_ids]

    for item in items:
        item["client_name"] = _get_client_name(store, item.get("client_id", ""))
        item["step_count"] = _count_steps_for_project(store, item["id"])
        item["task_count"] = _count_tasks_for_project(store, item["id"], user_id)
        item["is_favorite"] = True

    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


# Worklist Task functions
def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: list[str] = None, project_ids: list[str] = None,
                       task_types: list[str] = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]
    items = _filter_valid_tasks(store, items)

    # Enrich tasks
    items = [_enrich_task(store, t) for t in items]

    # Search
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]

    # Filters
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    if status:
        items = [t for t in items if t.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by in ["client_name", "project_name", "step_name", "task_type"]:
        items.sort(key=lambda t: str(t.get(sort_by, "")).lower(), reverse=reverse)
    else:
        items.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "tasks": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                               client_ids: list[str] = None, project_ids: list[str] = None,
                               task_types: list[str] = None, status: str = None,
                               clients_per_page: int = 10, page: int = 1) -> dict:
    items = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]
    items = _filter_valid_tasks(store, items)
    items = [_enrich_task(store, t) for t in items]

    # Search
    if search:
        search_lower = search.lower()
        items = [t for t in items if (
            search_lower in str(t.get("client_name", "")).lower() or
            search_lower in str(t.get("project_name", "")).lower() or
            search_lower in str(t.get("step_name", "")).lower() or
            search_lower in str(t.get("task_type", "")).lower()
        )]

    # Filters
    if client_ids:
        items = [t for t in items if t.get("client_id") in client_ids]
    if project_ids:
        items = [t for t in items if t.get("project_id") in project_ids]
    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]
    if status:
        items = [t for t in items if t.get("status") == status]

    # Group by client
    client_groups = {}
    for task in items:
        cid = task.get("client_id")
        if cid not in client_groups:
            client_groups[cid] = {
                "client_id": cid,
                "client_name": task.get("client_name", ""),
                "projects": {},
            }
        pid = task.get("project_id")
        if pid not in client_groups[cid]["projects"]:
            client_groups[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task.get("project_name", ""),
                "tasks": [],
            }
        client_groups[cid]["projects"][pid]["tasks"].append(task)

    # Convert to list format
    client_list = []
    for cg in client_groups.values():
        projects_list = []
        for pg in cg["projects"].values():
            step_ids = set(t.get("step_id") for t in pg["tasks"])
            projects_list.append({
                "project_id": pg["project_id"],
                "project_name": pg["project_name"],
                "step_count": len(step_ids),
                "task_count": len(pg["tasks"]),
                "tasks": pg["tasks"],
            })
        client_list.append({
            "client_id": cg["client_id"],
            "client_name": cg["client_name"],
            "project_count": len(projects_list),
            "task_count": sum(p["task_count"] for p in projects_list),
            "projects": projects_list,
        })

    client_list.sort(key=lambda c: c["client_name"].lower())

    total_clients = len(client_list)
    total_tasks = sum(c["task_count"] for c in client_list)
    start = (page - 1) * clients_per_page
    paginated = client_list[start:start + clients_per_page]

    return {
        "clients": paginated,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        }
    }


def get_worklist_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None
    return _enrich_task(store, task)


def update_worklist_task_status(store: dict[str, Any], task_id: str, user_id: str, status: str) -> Optional[dict]:
    task = store["worklist_tasks"].get(task_id)
    if not task or task.get("assigned_to_user_id") != user_id:
        return None

    task["status"] = status
    task["updated_at"] = datetime.utcnow()

    if status == "completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None

    return _enrich_task(store, task)


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]
    tasks = _filter_valid_tasks(store, tasks)

    client_ids = set()
    project_ids = set()
    task_types = set()

    for task in tasks:
        client_ids.add(task.get("client_id"))
        project_ids.add(task.get("project_id"))
        task_types.add(task.get("task_type"))

    clients = [{"id": cid, "name": _get_client_name(store, cid)} for cid in client_ids if cid]
    clients.sort(key=lambda c: c["name"].lower())

    projects = []
    for pid in project_ids:
        if pid:
            proj = store["projects"].get(pid)
            if proj:
                projects.append({
                    "id": pid,
                    "name": proj.get("name", ""),
                    "client_id": proj.get("client_id", ""),
                })
    projects.sort(key=lambda p: p["name"].lower())

    return {
        "clients": clients,
        "projects": projects,
        "task_types": list(task_types),
    }


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]
    tasks = _filter_valid_tasks(store, tasks)

    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")
    completed_tasks = sum(1 for t in tasks if t.get("status") == "completed")

    review_count = sum(1 for t in tasks if t.get("task_type") == "Review")
    approval_count = sum(1 for t in tasks if t.get("task_type") == "Approval")
    input_required_count = sum(1 for t in tasks if t.get("task_type") == "Input Required")

    active_projects = sum(1 for p in store["projects"].values() if p.get("status") == "active")
    total_clients = len(store["clients"])

    # Recent activity - tasks assigned in last 7 days
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_activity_count = sum(1 for t in tasks if t.get("assigned_at") and t["assigned_at"] >= seven_days_ago)

    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "tasks_by_type": {
            "review": review_count,
            "approval": approval_count,
            "input_required": input_required_count,
        },
        "active_projects": active_projects,
        "total_clients": total_clients,
        "recent_activity_count": recent_activity_count,
    }


def get_recent_tasks(store: dict[str, Any], user_id: str, limit: int = 5) -> dict:
    tasks = [t for t in store["worklist_tasks"].values() if t.get("assigned_to_user_id") == user_id]
    tasks = _filter_valid_tasks(store, tasks)
    tasks = [_enrich_task(store, t) for t in tasks]
    tasks.sort(key=lambda t: t.get("assigned_at") or datetime.min, reverse=True)
    return {"tasks": tasks[:limit]}


# Marketplace functions
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          sort_by: str = "popularity", order: str = "desc",
                          page: int = 1, page_size: int = 12) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("name", "")).lower() or
            search_lower in str(i.get("description", "")).lower()
        )]

    if category:
        items = [i for i in items if i.get("category") == category]

    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=reverse)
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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Chat functions
def get_chats(store: dict[str, Any], user_id: str, project_id: str = None, archived: bool = False,
              page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == user_id]

    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]

    items = [c for c in items if c.get("is_archived", False) == archived]

    # Enrich with computed fields
    for item in items:
        item["message_count"] = _count_messages_for_chat(store, item["id"])
        item["last_message_at"] = _get_last_message_at(store, item["id"])
        if item.get("project_id"):
            item["project_name"] = _get_project_name(store, item["project_id"])
        else:
            item["project_name"] = None

    items.sort(key=lambda c: c.get("updated_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "chats": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at") or datetime.min)

    project_name = None
    if chat.get("project_id"):
        project_name = _get_project_name(store, chat["project_id"])

    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def create_chat(store: dict[str, Any], data: ChatCreate, user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    project_name = None
    if data.project_id:
        project_name = _get_project_name(store, data.project_id)

    record = {
        "id": record_id,
        "title": data.title or "New Chat",
        "project_id": data.project_id,
        "project_name": project_name,
        "user_id": user_id,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return record


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    # Delete messages
    msg_ids = [m["id"] for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    for mid in msg_ids:
        del store["chat_messages"][mid]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    chat["message_count"] = _count_messages_for_chat(store, chat_id)
    chat["last_message_at"] = _get_last_message_at(store, chat_id)

    if chat.get("project_id"):
        chat["project_name"] = _get_project_name(store, chat["project_id"])

    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, user_id: str, content: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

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

    # Create AI response (simulated)
    assistant_msg_id = str(uuid.uuid4())
    assistant_content = f"Thank you for your message. I understand you said: '{content[:100]}{'...' if len(content) > 100 else ''}'. How can I help you further with your worklist tasks?"
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_content,
        "created_at": now,
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    # Update chat
    chat["updated_at"] = now
    chat["last_message_at"] = now

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store.get("users"):
        return

    now = datetime.utcnow()

    # Create default user
    store["users"][DEFAULT_USER_ID] = {
        "id": DEFAULT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
    }

    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "logo_url": None,
        "project_count": 0,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }

    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Financial Services",
        "description": "International banking and investment firm",
        "industry": "Finance",
        "logo_url": None,
        "project_count": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }

    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthCare Plus",
        "description": "Healthcare management solutions",
        "industry": "Healthcare",
        "logo_url": None,
        "project_count": 0,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=10),
    }

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Digital Transformation Initiative",
        "description": "Complete digital overhaul of legacy systems",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "is_favorite": False,
        "step_count": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }

    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Cloud Migration Project",
        "description": "Migrate on-premise infrastructure to AWS",
        "client_id": client1_id,
        "client_name": "Acme Corporation",
        "status": "active",
        "is_favorite": False,
        "step_count": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }

    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Regulatory Compliance Update",
        "description": "Update systems for new financial regulations",
        "client_id": client2_id,
        "client_name": "Global Financial Services",
        "status": "active",
        "is_favorite": False,
        "step_count": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=1),
    }

    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Patient Portal Enhancement",
        "description": "Improve patient-facing digital services",
        "client_id": client3_id,
        "client_name": "HealthCare Plus",
        "status": "on_hold",
        "is_favorite": False,
        "step_count": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=7),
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
        "order_index": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=40),
    }

    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Architecture Design",
        "project_id": project1_id,
        "order_index": 1,
        "task_count": 0,
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=30),
    }

    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Infrastructure Setup",
        "project_id": project2_id,
        "order_index": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=28),
        "updated_at": now - timedelta(days=15),
    }

    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Compliance Assessment",
        "project_id": project3_id,
        "order_index": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=20),
    }

    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "UI/UX Design Review",
        "project_id": project4_id,
        "order_index": 0,
        "task_count": 0,
        "created_at": now - timedelta(days=18),
        "updated_at": now - timedelta(days=10),
    }

    # Create worklist tasks
    task_data = [
        (client1_id, project1_id, step1_id, "Review", "pending", 3),
        (client1_id, project1_id, step2_id, "Approval", "pending", 5),
        (client1_id, project2_id, step3_id, "Input Required", "pending", 2),
        (client2_id, project3_id, step4_id, "Review", "pending", 1),
        (client2_id, project3_id, step4_id, "Approval", "completed", 10),
        (client3_id, project4_id, step5_id, "Input Required", "pending", 4),
    ]

    for cid, pid, sid, ttype, status, days_ago in task_data:
        task_id = str(uuid.uuid4())
        assigned_at = now - timedelta(days=days_ago)
        completed_at = assigned_at + timedelta(days=1) if status == "completed" else None

        store["worklist_tasks"][task_id] = {
            "id": task_id,
            "client_id": cid,
            "project_id": pid,
            "step_id": sid,
            "task_type": ttype,
            "status": status,
            "assigned_to_user_id": DEFAULT_USER_ID,
            "assigned_at": assigned_at,
            "completed_at": completed_at,
            "created_at": assigned_at,
            "updated_at": assigned_at if status == "pending" else completed_at,
        }

    # Create user favorite
    fav_id = str(uuid.uuid4())
    store["user_favorites"][fav_id] = {
        "id": fav_id,
        "user_id": DEFAULT_USER_ID,
        "project_id": project1_id,
        "created_at": now - timedelta(days=10),
    }

    # Create marketplace items
    marketplace_data = [
        ("AI Document Analyzer", "Automatically analyze and extract data from documents using advanced AI", "ai_starter", ["OCR processing", "Entity extraction", "Multi-language support"], 850),
        ("Project Template Pro", "Comprehensive project management template with predefined workflows", "template", ["Gantt charts", "Resource planning", "Budget tracking"], 720),
        ("Data Integration Accelerator", "Speed up data integration with pre-built connectors", "accelerator", ["REST API connectors", "Database adapters", "ETL pipelines"], 640),
        ("Salesforce Integration Kit", "Seamless integration with Salesforce CRM", "integration", ["Real-time sync", "Custom object mapping", "Automated workflows"], 580),
        ("AI Chatbot Starter", "Build intelligent chatbots with natural language processing", "ai_starter", ["NLP engine", "Multi-channel support", "Analytics dashboard"], 490),
    ]

    for name, desc, category, features, popularity in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            "name": name,
            "description": desc,
            "category": category,
            "icon_url": None,
            "features": features,
            "popularity_score": popularity,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=5),
        }

    # Create sample chat
    chat_id = str(uuid.uuid4())
    store["chats"][chat_id] = {
        "id": chat_id,
        "title": "Project Planning Discussion",
        "project_id": project1_id,
        "user_id": DEFAULT_USER_ID,
        "is_archived": False,
        "message_count": 0,
        "last_message_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }

    # Add sample messages
    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())

    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat_id,
        "role": "user",
        "content": "What are the key milestones for the Digital Transformation project?",
        "created_at": now - timedelta(days=5),
    }

    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": "The Digital Transformation project has several key milestones: 1) Requirements completion by end of month, 2) Architecture approval in 2 weeks, 3) MVP delivery in 3 months. Would you like more details on any specific milestone?",
        "created_at": now - timedelta(days=5),
    }