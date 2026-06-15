import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    TaskCreateRequest,
    TaskUpdateRequest,
    BulkAssignRequest,
    ClientCreateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest,
    ChatMessageRequest,
)

# Current user ID (simulated)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _get_current_user_id() -> str:
    return CURRENT_USER_ID


# ============ USER FUNCTIONS ============

def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "name": "Current User",
        "email": "current.user@example.com",
        "role": "member",
        "avatar_url": None,
        "created_at": datetime.utcnow(),
    }


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["users"].values())

    if project_id:
        member_user_ids = {
            m["user_id"]
            for m in store["project_members"].values()
            if m["project_id"] == project_id
        }
        items = [u for u in items if u["id"] in member_user_ids]

    if search:
        search_lower = search.lower()
        items = [
            u for u in items
            if search_lower in u.get("name", "").lower() or search_lower in u.get("email", "").lower()
        ]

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
        },
    }


# ============ CLIENT FUNCTIONS ============

def create_client(store: dict[str, Any], data: ClientCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return {**record, "project_count": 0}


def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]

    items.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    result_items = []
    for c in paginated:
        project_count = sum(1 for p in store["projects"].values() if p["client_id"] == c["id"])
        result_items.append({**c, "project_count": project_count})

    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


# ============ PROJECT FUNCTIONS ============

def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    owner_id = _get_current_user_id()

    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "owner_id": owner_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record

    member_id = str(uuid.uuid4())
    store["project_members"][member_id] = {
        "id": member_id,
        "project_id": record_id,
        "user_id": owner_id,
        "role": "owner",
        "created_at": now,
    }

    return {
        **record,
        "client_name": client["name"],
        "task_count": 0,
        "member_count": 1,
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project["client_id"], {})
    task_count = sum(1 for t in store["tasks"].values() if t["project_id"] == project_id)
    member_count = sum(1 for m in store["project_members"].values() if m["project_id"] == project_id)

    return {
        **project,
        "client_name": client.get("name", ""),
        "task_count": task_count,
        "member_count": member_count,
    }


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["projects"].values())

    if client_id:
        items = [p for p in items if p["client_id"] == client_id]

    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]

    items.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    result_items = []
    for p in paginated:
        client = store["clients"].get(p["client_id"], {})
        task_count = sum(1 for t in store["tasks"].values() if t["project_id"] == p["id"])
        member_count = sum(1 for m in store["project_members"].values() if m["project_id"] == p["id"])
        result_items.append({
            **p,
            "client_name": client.get("name", ""),
            "task_count": task_count,
            "member_count": member_count,
        })

    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()

    client = store["clients"].get(project["client_id"], {})
    task_count = sum(1 for t in store["tasks"].values() if t["project_id"] == project_id)
    member_count = sum(1 for m in store["project_members"].values() if m["project_id"] == project_id)

    return {
        **project,
        "client_name": client.get("name", ""),
        "task_count": task_count,
        "member_count": member_count,
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    del store["projects"][project_id]

    to_delete_members = [m_id for m_id, m in store["project_members"].items() if m["project_id"] == project_id]
    for m_id in to_delete_members:
        del store["project_members"][m_id]

    task_ids_to_delete = [t_id for t_id, t in store["tasks"].items() if t["project_id"] == project_id]
    for t_id in task_ids_to_delete:
        del store["tasks"][t_id]
        assignment_ids = [a_id for a_id, a in store["task_assignments"].items() if a["task_id"] == t_id]
        for a_id in assignment_ids:
            del store["task_assignments"][a_id]

    return True


# ============ TASK FUNCTIONS ============

def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    project = store["projects"].get(task["project_id"], {})
    client = store["clients"].get(project.get("client_id", ""), {})

    assignee_ids = [
        a["user_id"] for a in store["task_assignments"].values() if a["task_id"] == task["id"]
    ]
    assignees = []
    for uid in assignee_ids:
        user = store["users"].get(uid)
        if user:
            assignees.append({
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "avatar_url": user.get("avatar_url"),
                "role": user.get("role"),
            })

    return {
        **task,
        "project_name": project.get("name", ""),
        "client_id": project.get("client_id", ""),
        "client_name": client.get("name", ""),
        "assignees": assignees,
    }


def create_task(store: dict[str, Any], data: TaskCreateRequest) -> Optional[dict]:
    project = store["projects"].get(data.project_id)
    if not project:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "project_id": data.project_id,
        "step_name": data.step_name,
        "task_type": data.task_type,
        "priority": data.priority,
        "status": "pending",
        "due_date": data.due_date,
        "created_by": _get_current_user_id(),
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record

    if data.assignee_ids:
        for user_id in data.assignee_ids:
            if user_id in store["users"]:
                assignment_id = str(uuid.uuid4())
                store["task_assignments"][assignment_id] = {
                    "id": assignment_id,
                    "task_id": record_id,
                    "user_id": user_id,
                    "assigned_at": now,
                }
                _create_notification(
                    store,
                    user_id=user_id,
                    notif_type="task_assigned",
                    title="New Task Assigned",
                    message=f"You have been assigned to task: {data.title}",
                    link_url=f"/tasks/{record_id}",
                )

    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    task_types: List[str] = None,
    status: str = None,
    view: str = "flat",
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["tasks"].values())

    project_client_map = {}
    for p in store["projects"].values():
        project_client_map[p["id"]] = p.get("client_id", "")

    if client_ids:
        items = [t for t in items if project_client_map.get(t["project_id"]) in client_ids]

    if project_ids:
        items = [t for t in items if t["project_id"] in project_ids]

    if task_types:
        items = [t for t in items if t.get("task_type") in task_types]

    if status:
        items = [t for t in items if t.get("status") == status]

    if search:
        search_lower = search.lower()
        filtered = []
        for t in items:
            project = store["projects"].get(t["project_id"], {})
            client = store["clients"].get(project.get("client_id", ""), {})
            if (
                search_lower in t.get("step_name", "").lower()
                or search_lower in project.get("name", "").lower()
                or search_lower in client.get("name", "").lower()
            ):
                filtered.append(t)
        items = filtered

    def sort_key(t):
        if sort_by == "client_name":
            project = store["projects"].get(t["project_id"], {})
            client = store["clients"].get(project.get("client_id", ""), {})
            return client.get("name", "").lower()
        elif sort_by == "project_name":
            project = store["projects"].get(t["project_id"], {})
            return project.get("name", "").lower()
        else:
            val = t.get(sort_by)
            if val is None:
                return ""
            if isinstance(val, datetime):
                return val
            if isinstance(val, date):
                return val
            return str(val).lower()

    reverse = order == "desc"
    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_task(store, t) for t in paginated]

    grouped = None
    if view == "grouped":
        grouped = _build_grouped_tasks(store, items)

    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
        "grouped": grouped,
    }


def _build_grouped_tasks(store: dict[str, Any], tasks: List[dict]) -> dict:
    client_map = {}

    for t in tasks:
        project = store["projects"].get(t["project_id"], {})
        client_id = project.get("client_id", "")
        client = store["clients"].get(client_id, {})

        if client_id not in client_map:
            client_map[client_id] = {
                "client_id": client_id,
                "client_name": client.get("name", ""),
                "projects": {},
            }

        project_id = t["project_id"]
        if project_id not in client_map[client_id]["projects"]:
            client_map[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": project.get("name", ""),
                "steps": set(),
                "tasks": [],
            }

        client_map[client_id]["projects"][project_id]["steps"].add(t.get("step_name", ""))
        client_map[client_id]["projects"][project_id]["tasks"].append(_enrich_task(store, t))

    clients_result = []
    for cid, cdata in client_map.items():
        projects_result = []
        for pid, pdata in cdata["projects"].items():
            projects_result.append({
                "project_id": pid,
                "project_name": pdata["project_name"],
                "step_count": len(pdata["steps"]),
                "task_count": len(pdata["tasks"]),
                "tasks": pdata["tasks"],
            })
        clients_result.append({
            "client_id": cid,
            "client_name": cdata["client_name"],
            "project_count": len(projects_result),
            "task_count": sum(p["task_count"] for p in projects_result),
            "projects": projects_result,
        })

    return {"clients": clients_result}


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    updates = data.model_dump(exclude_unset=True)

    if "status" in updates and updates["status"] == "completed" and task["status"] != "completed":
        updates["completed_at"] = datetime.utcnow()

    for field, value in updates.items():
        task[field] = value
    task["updated_at"] = datetime.utcnow()

    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False

    del store["tasks"][task_id]

    assignment_ids = [a_id for a_id, a in store["task_assignments"].items() if a["task_id"] == task_id]
    for a_id in assignment_ids:
        del store["task_assignments"][a_id]

    return True


def complete_task(store: dict[str, Any], task_id: str):
    task = store["tasks"].get(task_id)
    if not task:
        return None

    if task["status"] == "completed":
        return "already_completed"

    task["status"] = "completed"
    task["completed_at"] = datetime.utcnow()
    task["updated_at"] = datetime.utcnow()

    _create_notification(
        store,
        user_id=task["created_by"],
        notif_type="task_completed",
        title="Task Completed",
        message=f"Task '{task['title']}' has been completed",
        link_url=f"/tasks/{task_id}",
    )

    return _enrich_task(store, task)


def bulk_assign_tasks(store: dict[str, Any], data: BulkAssignRequest) -> dict:
    assigned_count = 0
    updated_tasks = []

    for task_id in data.task_ids:
        task = store["tasks"].get(task_id)
        if not task:
            continue

        for user_id in data.user_ids:
            if user_id not in store["users"]:
                continue

            existing = any(
                a["task_id"] == task_id and a["user_id"] == user_id
                for a in store["task_assignments"].values()
            )
            if not existing:
                assignment_id = str(uuid.uuid4())
                store["task_assignments"][assignment_id] = {
                    "id": assignment_id,
                    "task_id": task_id,
                    "user_id": user_id,
                    "assigned_at": datetime.utcnow(),
                }
                assigned_count += 1

                _create_notification(
                    store,
                    user_id=user_id,
                    notif_type="task_assigned",
                    title="New Task Assigned",
                    message=f"You have been assigned to task: {task['title']}",
                    link_url=f"/tasks/{task_id}",
                )

        updated_tasks.append(_enrich_task(store, task))

    return {
        "assigned_count": assigned_count,
        "tasks": updated_tasks,
    }


# ============ DASHBOARD FUNCTIONS ============

def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    projects = list(store["projects"].values())

    pending_tasks = sum(1 for t in tasks if t.get("status") == "pending")

    today = date.today()
    completed_tasks_today = sum(
        1 for t in tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )

    total_projects = len(projects)

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in tasks:
        task_type = t.get("task_type")
        if task_type in tasks_by_type:
            tasks_by_type[task_type] += 1

    recent_activity = []
    all_items = []

    for t in tasks:
        all_items.append({
            "type": "task_created",
            "description": f"Task '{t['title']}' was created",
            "timestamp": t["created_at"],
        })
        if t.get("completed_at"):
            all_items.append({
                "type": "task_completed",
                "description": f"Task '{t['title']}' was completed",
                "timestamp": t["completed_at"],
            })

    for p in projects:
        all_items.append({
            "type": "project_created",
            "description": f"Project '{p['name']}' was created",
            "timestamp": p["created_at"],
        })

    all_items.sort(key=lambda x: x["timestamp"], reverse=True)
    recent_activity = all_items[:10]

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "total_projects": total_projects,
        "tasks_by_type": tasks_by_type,
        "recent_activity": recent_activity,
    }


# ============ MARKETPLACE FUNCTIONS ============

def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if category:
        items = [i for i in items if i.get("category") == category]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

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
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# ============ FAVORITE FUNCTIONS ============

def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    user_id = _get_current_user_id()
    items = [f for f in store["favorites"].values() if f["user_id"] == user_id]

    if item_type:
        items = [f for f in items if f["item_type"] == item_type]

    items.sort(key=lambda f: f.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    result_items = []
    for f in paginated:
        item_name = ""
        if f["item_type"] == "project":
            proj = store["projects"].get(f["item_id"])
            item_name = proj["name"] if proj else ""
        elif f["item_type"] == "chat":
            chat = store["chats"].get(f["item_id"])
            item_name = chat["title"] if chat else ""
        elif f["item_type"] == "marketplace_item":
            mi = store["marketplace_items"].get(f["item_id"])
            item_name = mi["name"] if mi else ""

        result_items.append({**f, "item_name": item_name})

    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest):
    user_id = _get_current_user_id()

    item_exists = False
    item_name = ""
    if data.item_type == "project":
        proj = store["projects"].get(data.item_id)
        if proj:
            item_exists = True
            item_name = proj["name"]
    elif data.item_type == "chat":
        chat = store["chats"].get(data.item_id)
        if chat:
            item_exists = True
            item_name = chat["title"]
    elif data.item_type == "marketplace_item":
        mi = store["marketplace_items"].get(data.item_id)
        if mi:
            item_exists = True
            item_name = mi["name"]

    if not item_exists:
        return None

    existing = any(
        f["user_id"] == user_id and f["item_type"] == data.item_type and f["item_id"] == data.item_id
        for f in store["favorites"].values()
    )
    if existing:
        return "duplicate"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record

    return {**record, "item_name": item_name}


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


# ============ CHAT FUNCTIONS ============

def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> Optional[dict]:
    if data.project_id:
        if data.project_id not in store["projects"]:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")
    if not title:
        title = "New Chat"

    record = {
        "id": record_id,
        "user_id": _get_current_user_id(),
        "title": title,
        "project_id": data.project_id,
        "archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record

    if data.initial_message:
        _add_chat_message(store, record_id, "user", data.initial_message)
        ai_response = f"Thank you for your message. I've received: '{data.initial_message[:100]}...'"
        _add_chat_message(store, record_id, "assistant", ai_response)

    return _enrich_chat(store, record)


def _add_chat_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    msg_id = str(uuid.uuid4())
    now = datetime.utcnow()
    msg = {
        "id": msg_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][msg_id] = msg

    chat = store["chats"].get(chat_id)
    if chat:
        chat["updated_at"] = now

    return msg


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project["name"]

    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat["id"]]
    message_count = len(messages)
    last_message_at = None
    if messages:
        last_message_at = max(m["created_at"] for m in messages)

    return {
        **chat,
        "project_name": project_name,
        "message_count": message_count,
        "last_message_at": last_message_at,
    }


def get_chats(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [c for c in store["chats"].values() if c["user_id"] == user_id]

    items = [c for c in items if c.get("archived", False) == archived]

    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]

    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("title", "").lower()]

    items.sort(key=lambda c: c.get("updated_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_chat(store, c) for c in paginated]

    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        if project:
            project_name = project["name"]

    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m["created_at"])

    return {
        "id": chat["id"],
        "title": chat["title"],
        "project_id": chat.get("project_id"),
        "project_name": project_name,
        "archived": chat.get("archived", False),
        "messages": messages,
        "created_at": chat["created_at"],
    }


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False

    del store["chats"][chat_id]

    msg_ids = [m_id for m_id, m in store["chat_messages"].items() if m["chat_id"] == chat_id]
    for m_id in msg_ids:
        del store["chat_messages"][m_id]

    return True


def archive_chat(store: dict[str, Any], chat_id: str, archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    chat["archived"] = archived
    chat["updated_at"] = datetime.utcnow()

    return _enrich_chat(store, chat)


def send_chat_message(store: dict[str, Any], chat_id: str, data: ChatMessageRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    user_msg = _add_chat_message(store, chat_id, "user", data.content)

    ai_response = f"Based on your message about '{data.content[:50]}...', here is my analysis using the {data.agent_type} approach."
    assistant_msg = _add_chat_message(store, chat_id, "assistant", ai_response)

    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


# ============ NOTIFICATION FUNCTIONS ============

def _create_notification(
    store: dict[str, Any],
    user_id: str,
    notif_type: str,
    title: str,
    message: str,
    link_url: str = None,
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notif_type,
        "title": title,
        "message": message,
        "is_read": False,
        "link_url": link_url,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notifications(
    store: dict[str, Any],
    unread_only: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_id = _get_current_user_id()
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]

    unread_count = sum(1 for n in items if not n.get("is_read", False))

    if unread_only:
        items = [n for n in items if not n.get("is_read", False)]

    items.sort(key=lambda n: n.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "unread_count": unread_count,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notif = store["notifications"].get(notification_id)
    if not notif:
        return None
    notif["is_read"] = True
    return notif


def mark_all_notifications_read(store: dict[str, Any]) -> int:
    user_id = _get_current_user_id()
    count = 0
    for n in store["notifications"].values():
        if n["user_id"] == user_id and not n.get("is_read", False):
            n["is_read"] = True
            count += 1
    return count


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return

    now = datetime.utcnow()

    # Create users
    users = [
        {
            "id": CURRENT_USER_ID,
            "email": "john.smith@example.com",
            "name": "John Smith",
            "password_hash": "hashed",
            "avatar_url": None,
            "role": "admin",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "email": "jane.doe@example.com",
            "name": "Jane Doe",
            "password_hash": "hashed",
            "avatar_url": None,
            "role": "member",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "email": "bob.wilson@example.com",
            "name": "Bob Wilson",
            "password_hash": "hashed",
            "avatar_url": None,
            "role": "member",
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "email": "alice.johnson@example.com",
            "name": "Alice Johnson",
            "password_hash": "hashed",
            "avatar_url": None,
            "role": "viewer",
            "created_at": now,
            "updated_at": now,
        },
    ]
    for u in users:
        store["users"][u["id"]] = u

    # Create clients
    clients = [
        {
            "id": str(uuid.uuid4()),
            "name": "Acme Corporation",
            "description": "Global technology solutions provider",
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=30),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "TechStart Inc",
            "description": "Innovative startup in fintech space",
            "created_at": now - timedelta(days=25),
            "updated_at": now - timedelta(days=25),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Global Retail Co",
            "description": "International retail chain",
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=20),
        },
    ]
    for c in clients:
        store["clients"][c["id"]] = c

    # Create projects
    projects = [
        {
            "id": str(uuid.uuid4()),
            "name": "Website Redesign",
            "description": "Complete overhaul of corporate website",
            "client_id": clients[0]["id"],
            "owner_id": CURRENT_USER_ID,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=5),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Mobile App Development",
            "description": "iOS and Android application",
            "client_id": clients[0]["id"],
            "owner_id": CURRENT_USER_ID,
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=3),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Payment Gateway Integration",
            "description": "Integrate new payment processing system",
            "client_id": clients[1]["id"],
            "owner_id": users[1]["id"],
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=2),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "E-commerce Platform",
            "description": "Build online shopping platform",
            "client_id": clients[2]["id"],
            "owner_id": CURRENT_USER_ID,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=1),
        },
    ]
    for p in projects:
        store["projects"][p["id"]] = p
        member_id = str(uuid.uuid4())
        store["project_members"][member_id] = {
            "id": member_id,
            "project_id": p["id"],
            "user_id": p["owner_id"],
            "role": "owner",
            "created_at": p["created_at"],
        }

    # Add additional project members
    for i, u in enumerate(users[1:], 1):
        member_id = str(uuid.uuid4())
        store["project_members"][member_id] = {
            "id": member_id,
            "project_id": projects[0]["id"],
            "user_id": u["id"],
            "role": "member",
            "created_at": now - timedelta(days=15),
        }

    # Create tasks
    tasks = [
        {
            "id": str(uuid.uuid4()),
            "title": "Review homepage mockups",
            "description": "Review and provide feedback on the new homepage design mockups",
            "project_id": projects[0]["id"],
            "step_name": "Design Phase",
            "task_type": "Review",
            "priority": "high",
            "status": "pending",
            "due_date": (now + timedelta(days=3)).date(),
            "created_by": CURRENT_USER_ID,
            "completed_at": None,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=5),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Approve budget proposal",
            "description": "Review and approve the project budget for Q2",
            "project_id": projects[0]["id"],
            "step_name": "Planning Phase",
            "task_type": "Approval",
            "priority": "high",
            "status": "pending",
            "due_date": (now + timedelta(days=1)).date(),
            "created_by": users[1]["id"],
            "completed_at": None,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Provide API specifications",
            "description": "Document the required API endpoints for mobile app",
            "project_id": projects[1]["id"],
            "step_name": "Technical Specification",
            "task_type": "Input Required",
            "priority": "medium",
            "status": "pending",
            "due_date": (now + timedelta(days=7)).date(),
            "created_by": CURRENT_USER_ID,
            "completed_at": None,
            "created_at": now - timedelta(days=4),
            "updated_at": now - timedelta(days=4),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Review security audit report",
            "description": "Review the security audit findings and recommendations",
            "project_id": projects[2]["id"],
            "step_name": "Security Review",
            "task_type": "Review",
            "priority": "high",
            "status": "completed",
            "due_date": (now - timedelta(days=2)).date(),
            "created_by": users[1]["id"],
            "completed_at": now - timedelta(days=1),
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(days=1),
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Approve vendor selection",
            "description": "Final approval for hosting vendor selection",
            "project_id": projects[3]["id"],
            "step_name": "Vendor Selection",
            "task_type": "Approval",
            "priority": "medium",
            "status": "pending",
            "due_date": (now + timedelta(days=5)).date(),
            "created_by": CURRENT_USER_ID,
            "completed_at": None,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2),
        },
    ]
    for t in tasks:
        store["tasks"][t["id"]] = t

    # Create task assignments
    for i, t in enumerate(tasks):
        assignment_id = str(uuid.uuid4())
        assignee = users[i % len(users)]
        store["task_assignments"][assignment_id] = {
            "id": assignment_id,
            "task_id": t["id"],
            "user_id": assignee["id"],
            "assigned_at": t["created_at"],
        }

    # Create marketplace items
    marketplace_items = [
        {
            "id": str(uuid.uuid4()),
            "name": "AI Document Analyzer",
            "description": "Automatically analyze and extract insights from documents",
            "category": "ai_starter",
            "icon_url": None,
            "is_featured": True,
            "usage_count": 1250,
            "created_at": now - timedelta(days=60),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Project Dashboard Template",
            "description": "Pre-built dashboard template for project management",
            "category": "template",
            "icon_url": None,
            "is_featured": True,
            "usage_count": 890,
            "created_at": now - timedelta(days=45),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Code Review Assistant",
            "description": "AI-powered code review and suggestions tool",
            "category": "tool",
            "icon_url": None,
            "is_featured": False,
            "usage_count": 567,
            "created_at": now - timedelta(days=30),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Slack Integration",
            "description": "Connect your workspace with Slack notifications",
            "category": "integration",
            "icon_url": None,
            "is_featured": True,
            "usage_count": 2100,
            "created_at": now - timedelta(days=90),
        },
    ]
    for mi in marketplace_items:
        store["marketplace_items"][mi["id"]] = mi

    # Create chats
    chats = [
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "title": "Project Planning Discussion",
            "project_id": projects[0]["id"],
            "archived": False,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(hours=2),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "title": "Technical Architecture Review",
            "project_id": projects[1]["id"],
            "archived": False,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(hours=5),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "title": "Old Discussion",
            "project_id": None,
            "archived": True,
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=25),
        },
    ]
    for ch in chats:
        store["chats"][ch["id"]] = ch

    # Create chat messages
    chat_messages = [
        {
            "id": str(uuid.uuid4()),
            "chat_id": chats[0]["id"],
            "role": "user",
            "content": "Can you help me plan the project timeline?",
            "created_at": now - timedelta(hours=3),
        },
        {
            "id": str(uuid.uuid4()),
            "chat_id": chats[0]["id"],
            "role": "assistant",
            "content": "Of course! Let me help you create a comprehensive project timeline. First, let's identify the key milestones.",
            "created_at": now - timedelta(hours=3) + timedelta(seconds=30),
        },
        {
            "id": str(uuid.uuid4()),
            "chat_id": chats[1]["id"],
            "role": "user",
            "content": "What architecture pattern should we use for the mobile app?",
            "created_at": now - timedelta(hours=6),
        },
        {
            "id": str(uuid.uuid4()),
            "chat_id": chats[1]["id"],
            "role": "assistant",
            "content": "For a mobile app with your requirements, I recommend using MVVM (Model-View-ViewModel) pattern.",
            "created_at": now - timedelta(hours=6) + timedelta(seconds=45),
        },
    ]
    for msg in chat_messages:
        store["chat_messages"][msg["id"]] = msg

    # Create notifications
    notifications = [
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "type": "task_assigned",
            "title": "New Task Assigned",
            "message": "You have been assigned to 'Review homepage mockups'",
            "is_read": False,
            "link_url": f"/tasks/{tasks[0]['id']}",
            "created_at": now - timedelta(hours=1),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "type": "project_update",
            "title": "Project Updated",
            "message": "Website Redesign project has been updated",
            "is_read": False,
            "link_url": f"/projects/{projects[0]['id']}",
            "created_at": now - timedelta(hours=3),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "type": "task_completed",
            "title": "Task Completed",
            "message": "Review security audit report has been completed",
            "is_read": True,
            "link_url": f"/tasks/{tasks[3]['id']}",
            "created_at": now - timedelta(days=1),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "type": "system",
            "title": "Welcome to Worklist",
            "message": "Welcome! Get started by exploring your tasks and projects.",
            "is_read": True,
            "link_url": None,
            "created_at": now - timedelta(days=30),
        },
    ]
    for n in notifications:
        store["notifications"][n["id"]] = n

    # Create favorites
    favorites = [
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "item_type": "project",
            "item_id": projects[0]["id"],
            "created_at": now - timedelta(days=10),
        },
        {
            "id": str(uuid.uuid4()),
            "user_id": CURRENT_USER_ID,
            "item_type": "marketplace_item",
            "item_id": marketplace_items[0]["id"],
            "created_at": now - timedelta(days=5),
        },
    ]
    for f in favorites:
        store["favorites"][f["id"]] = f