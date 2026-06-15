import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClientCreate,
    ProjectCreate,
    ProjectUpdate,
    TaskStatusUpdate,
    ChatCreate,
    MessageCreate,
)
from src.database import get_store

# Constants for mock user
MOCK_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def create_client(store: dict[str, Any], data: ClientCreate) -> dict:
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
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    items.sort(key=lambda i: i.get("name", "").lower())

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_project(store: dict[str, Any], data: ProjectCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)
    client_name = client["name"] if client else ""

    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client_name,
        "status": "active",
        "is_favorite": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    tasks = list(store["tasks"].values())
    project_tasks = [t for t in tasks if t.get("project_id") == project["id"]]
    task_count = len(project_tasks)
    completed_task_count = len([t for t in project_tasks if t.get("status") == "completed"])

    return {
        **project,
        "task_count": task_count,
        "completed_task_count": completed_task_count,
    }


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    is_favorite: bool = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("client_name", "").lower()
        ]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]

    # Sort
    sort_field = sort_by
    if sort_by == "popularity":
        sort_field = "updated_at"
    reverse = order == "desc"

    def sort_key(i):
        val = i.get(sort_field)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val).lower()

    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    enriched = [_enrich_project(store, p) for p in paginated]

    return {
        "items": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()

    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    # Cascade delete steps
    steps_to_delete = [s_id for s_id, s in store["steps"].items() if s.get("project_id") == project_id]
    for step_id in steps_to_delete:
        del store["steps"][step_id]

    # Cascade delete tasks
    tasks_to_delete = [t_id for t_id, t in store["tasks"].items() if t.get("project_id") == project_id]
    for task_id in tasks_to_delete:
        del store["tasks"][task_id]

    del store["projects"][project_id]
    return True


def toggle_project_favorite(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    project["is_favorite"] = not project.get("is_favorite", False)
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def archive_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    project["status"] = "archived"
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def _enrich_task(store: dict[str, Any], task: dict) -> Optional[dict]:
    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id"))

    if not project or not step:
        return None

    client = store["clients"].get(project.get("client_id"))

    return {
        **task,
        "client_id": project.get("client_id", ""),
        "client_name": client.get("name", "") if client else "",
        "project_name": project.get("name", ""),
        "step_name": step.get("name", ""),
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    items = []
    for task in store["tasks"].values():
        if task.get("assigned_to") != MOCK_USER_ID:
            continue
        enriched = _enrich_task(store, task)
        if enriched:
            items.append(enriched)

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]

    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]

    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"

    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val
        return str(val).lower()

    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    task_types: list[str] = None,
    clients_per_page: int = 10,
    page: int = 1,
) -> dict:
    items = []
    for task in store["tasks"].values():
        if task.get("assigned_to") != MOCK_USER_ID:
            continue
        enriched = _enrich_task(store, task)
        if enriched:
            items.append(enriched)

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("client_name", "").lower()
            or search_lower in i.get("project_name", "").lower()
            or search_lower in i.get("step_name", "").lower()
            or search_lower in i.get("task_type", "").lower()
        ]

    if client_ids:
        items = [i for i in items if i.get("client_id") in client_ids]

    if project_ids:
        items = [i for i in items if i.get("project_id") in project_ids]

    if task_types:
        items = [i for i in items if i.get("task_type") in task_types]

    # Group by client
    clients_dict: dict[str, dict] = {}
    for task in items:
        client_id = task.get("client_id")
        if client_id not in clients_dict:
            clients_dict[client_id] = {
                "client_id": client_id,
                "client_name": task.get("client_name", ""),
                "projects": {},
            }

        project_id = task.get("project_id")
        if project_id not in clients_dict[client_id]["projects"]:
            clients_dict[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task.get("project_name", ""),
                "tasks": [],
                "steps": set(),
            }

        clients_dict[client_id]["projects"][project_id]["tasks"].append(
            {
                "step_name": task.get("step_name"),
                "task_type": task.get("task_type"),
                "status": task.get("status"),
                "task_id": task.get("id"),
            }
        )
        clients_dict[client_id]["projects"][project_id]["steps"].add(task.get("step_id"))

    # Build final structure
    client_groups = []
    for client_data in clients_dict.values():
        project_groups = []
        for proj_data in client_data["projects"].values():
            project_groups.append(
                {
                    "project_id": proj_data["project_id"],
                    "project_name": proj_data["project_name"],
                    "step_count": len(proj_data["steps"]),
                    "task_count": len(proj_data["tasks"]),
                    "tasks": proj_data["tasks"],
                }
            )

        client_groups.append(
            {
                "client_id": client_data["client_id"],
                "client_name": client_data["client_name"],
                "project_count": len(project_groups),
                "task_count": sum(p["task_count"] for p in project_groups),
                "projects": project_groups,
            }
        )

    client_groups.sort(key=lambda c: c.get("client_name", "").lower())

    total_clients = len(client_groups)
    total_tasks = len(items)
    start = (page - 1) * clients_per_page
    paginated_clients = client_groups[start : start + clients_per_page]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": clients_per_page,
            "total_items": total_clients,
            "total_pages": (total_clients + clients_per_page - 1) // clients_per_page if total_clients > 0 else 0,
        },
    }


def update_task_status(store: dict[str, Any], task_id: str, data: TaskStatusUpdate) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    task["status"] = data.status
    task["updated_at"] = datetime.utcnow()

    if data.status == "completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None

    return _enrich_task(store, task)


def get_dashboard_summary(store: dict[str, Any]) -> dict:
    tasks = []
    for task in store["tasks"].values():
        if task.get("assigned_to") != MOCK_USER_ID:
            continue
        enriched = _enrich_task(store, task)
        if enriched:
            tasks.append(enriched)

    pending_tasks = len([t for t in tasks if t.get("status") == "pending"])

    today = date.today()
    completed_tasks_today = len(
        [
            t
            for t in tasks
            if t.get("status") == "completed"
            and t.get("completed_at")
            and t["completed_at"].date() == today
        ]
    )

    projects = list(store["projects"].values())
    active_projects = len([p for p in projects if p.get("status") == "active"])

    total_clients = len(store["clients"])

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for task in tasks:
        task_type = task.get("task_type")
        if task_type in tasks_by_type:
            tasks_by_type[task_type] += 1

    recent_tasks = sorted(tasks, key=lambda t: t.get("assigned_at", datetime.min), reverse=True)[:5]

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_tasks_today,
        "active_projects": active_projects,
        "total_clients": total_clients,
        "tasks_by_type": tasks_by_type,
        "recent_tasks": recent_tasks,
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    is_favorite: bool = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    if is_favorite is not None:
        items = [i for i in items if i.get("is_favorite") == is_favorite]

    sort_field = sort_by
    if sort_by == "popularity":
        sort_field = "popularity_score"
    reverse = order == "desc"

    def sort_key(i):
        val = i.get(sort_field)
        if val is None:
            return 0 if sort_field == "popularity_score" else ""
        if isinstance(val, datetime):
            return val
        if isinstance(val, int):
            return val
        return str(val).lower()

    items.sort(key=sort_key, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def toggle_marketplace_item_favorite(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    item["is_favorite"] = not item.get("is_favorite", False)
    item["updated_at"] = datetime.utcnow()
    return item


def get_favorites(
    store: dict[str, Any],
    type: str = "all",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = []

    if type in ("all", "project"):
        for project in store["projects"].values():
            if project.get("is_favorite"):
                favorites.append(
                    {
                        "id": project["id"],
                        "type": "project",
                        "name": project.get("name", ""),
                        "description": project.get("description"),
                        "favorited_at": project.get("updated_at", datetime.utcnow()),
                    }
                )

    if type in ("all", "marketplace_item"):
        for item in store["marketplace_items"].values():
            if item.get("is_favorite"):
                favorites.append(
                    {
                        "id": item["id"],
                        "type": "marketplace_item",
                        "name": item.get("name", ""),
                        "description": item.get("description"),
                        "favorited_at": item.get("updated_at", datetime.utcnow()),
                    }
                )

    favorites.sort(key=lambda f: f.get("favorited_at", datetime.min), reverse=True)

    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def _enrich_chat(store: dict[str, Any], chat: dict) -> dict:
    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat["id"]]
    message_count = len(messages)
    return {**chat, "message_count": message_count}


def get_chats(
    store: dict[str, Any],
    project_id: str = None,
    is_archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store["chats"].values() if c.get("user_id") == MOCK_USER_ID]

    if project_id:
        items = [c for c in items if c.get("project_id") == project_id]

    items = [c for c in items if c.get("is_archived", False) == is_archived]

    items.sort(key=lambda c: c.get("updated_at", datetime.min), reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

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


def create_chat(store: dict[str, Any], data: ChatCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    title = data.title if data.title else f"New Chat {now.strftime('%Y-%m-%d %H:%M')}"

    record = {
        "id": record_id,
        "title": title,
        "project_id": data.project_id,
        "user_id": MOCK_USER_ID,
        "is_archived": False,
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    return _enrich_chat(store, record)


def get_chat_with_messages(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    messages = [m for m in store["messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at", datetime.min))

    return {"chat": _enrich_chat(store, chat), "messages": messages}


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False

    # Delete messages
    messages_to_delete = [m_id for m_id, m in store["messages"].items() if m.get("chat_id") == chat_id]
    for msg_id in messages_to_delete:
        del store["messages"][msg_id]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()
    return _enrich_chat(store, chat)


def send_message(store: dict[str, Any], chat_id: str, data: MessageCreate) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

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
    store["messages"][user_msg_id] = user_message

    # Create AI response
    assistant_msg_id = str(uuid.uuid4())
    ai_response_content = f"This is a simulated AI response to: '{data.content[:50]}...'" if len(data.content) > 50 else f"This is a simulated AI response to: '{data.content}'"

    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response_content,
        "created_at": now + timedelta(seconds=1),
    }
    store["messages"][assistant_msg_id] = assistant_message

    # Update chat
    chat["last_message_at"] = now
    chat["updated_at"] = now

    return {"user_message": user_message, "assistant_message": assistant_message}


def get_filter_options(store: dict[str, Any]) -> dict:
    tasks = []
    for task in store["tasks"].values():
        if task.get("assigned_to") != MOCK_USER_ID:
            continue
        enriched = _enrich_task(store, task)
        if enriched:
            tasks.append(enriched)

    client_ids = set()
    project_ids = set()
    task_types = set()

    clients_list = []
    projects_list = []

    for task in tasks:
        c_id = task.get("client_id")
        if c_id and c_id not in client_ids:
            client_ids.add(c_id)
            clients_list.append({"id": c_id, "name": task.get("client_name", "")})

        p_id = task.get("project_id")
        if p_id and p_id not in project_ids:
            project_ids.add(p_id)
            projects_list.append({"id": p_id, "name": task.get("project_name", "")})

        t_type = task.get("task_type")
        if t_type:
            task_types.add(t_type)

    clients_list.sort(key=lambda x: x.get("name", "").lower())
    projects_list.sort(key=lambda x: x.get("name", "").lower())

    return {
        "clients": clients_list,
        "projects": projects_list,
        "task_types": list(task_types),
    }


def get_user_profile(store: dict[str, Any]) -> dict:
    user = store["users"].get(MOCK_USER_ID)
    if user:
        return user

    return {
        "id": MOCK_USER_ID,
        "name": "Demo User",
        "email": "demo@example.com",
        "role": "Project Manager",
        "avatar_url": None,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store.get("clients"):
        return

    now = datetime.utcnow()

    # Create users
    user = {
        "id": MOCK_USER_ID,
        "name": "Sarah Johnson",
        "email": "sarah.johnson@acmecorp.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][MOCK_USER_ID] = user

    # Create clients
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    clients_data = [
        {"id": client1_id, "name": "TechCorp Industries", "description": "Leading technology solutions provider"},
        {"id": client2_id, "name": "Global Finance Ltd", "description": "International financial services company"},
        {"id": client3_id, "name": "Healthcare Plus", "description": "Modern healthcare technology firm"},
    ]

    for c in clients_data:
        store["clients"][c["id"]] = {**c, "created_at": now, "updated_at": now}

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    projects_data = [
        {
            "id": project1_id,
            "name": "Cloud Migration Initiative",
            "description": "Migrating legacy systems to cloud infrastructure",
            "client_id": client1_id,
            "client_name": "TechCorp Industries",
            "status": "active",
            "is_favorite": True,
        },
        {
            "id": project2_id,
            "name": "Mobile Banking App Redesign",
            "description": "Complete UX overhaul of mobile banking application",
            "client_id": client2_id,
            "client_name": "Global Finance Ltd",
            "status": "active",
            "is_favorite": False,
        },
        {
            "id": project3_id,
            "name": "Patient Portal Enhancement",
            "description": "Improving patient portal user experience and features",
            "client_id": client3_id,
            "client_name": "Healthcare Plus",
            "status": "active",
            "is_favorite": True,
        },
        {
            "id": project4_id,
            "name": "Data Analytics Dashboard",
            "description": "Building real-time analytics dashboard",
            "client_id": client1_id,
            "client_name": "TechCorp Industries",
            "status": "completed",
            "is_favorite": False,
        },
    ]

    for p in projects_data:
        store["projects"][p["id"]] = {**p, "created_at": now - timedelta(days=30), "updated_at": now}

    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    step6_id = str(uuid.uuid4())

    steps_data = [
        {"id": step1_id, "name": "Requirements Analysis", "project_id": project1_id, "order_index": 0},
        {"id": step2_id, "name": "Architecture Design", "project_id": project1_id, "order_index": 1},
        {"id": step3_id, "name": "User Research", "project_id": project2_id, "order_index": 0},
        {"id": step4_id, "name": "Wireframe Review", "project_id": project2_id, "order_index": 1},
        {"id": step5_id, "name": "Feature Specification", "project_id": project3_id, "order_index": 0},
        {"id": step6_id, "name": "Security Audit", "project_id": project3_id, "order_index": 1},
    ]

    for s in steps_data:
        store["steps"][s["id"]] = {**s, "created_at": now - timedelta(days=20), "updated_at": now}

    # Create tasks
    tasks_data = [
        {
            "project_id": project1_id,
            "step_id": step1_id,
            "task_type": "Review",
            "status": "pending",
            "assigned_at": now - timedelta(days=2),
        },
        {
            "project_id": project1_id,
            "step_id": step2_id,
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(days=1),
        },
        {
            "project_id": project2_id,
            "step_id": step3_id,
            "task_type": "Input Required",
            "status": "pending",
            "assigned_at": now - timedelta(hours=12),
        },
        {
            "project_id": project2_id,
            "step_id": step4_id,
            "task_type": "Review",
            "status": "completed",
            "assigned_at": now - timedelta(days=5),
            "completed_at": now,
        },
        {
            "project_id": project3_id,
            "step_id": step5_id,
            "task_type": "Approval",
            "status": "pending",
            "assigned_at": now - timedelta(hours=6),
        },
        {
            "project_id": project3_id,
            "step_id": step6_id,
            "task_type": "Review",
            "status": "pending",
            "assigned_at": now - timedelta(hours=3),
        },
    ]

    for t in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            **t,
            "assigned_to": MOCK_USER_ID,
            "created_at": t["assigned_at"],
            "updated_at": now,
        }

    # Create marketplace items
    marketplace_data = [
        {
            "name": "AI Document Analyzer",
            "description": "Automatically extract and analyze key information from documents using advanced AI",
            "category": "ai_starter",
            "icon_url": None,
            "popularity_score": 150,
            "is_favorite": True,
            "tags": ["ai", "documents", "automation"],
        },
        {
            "name": "Project Timeline Template",
            "description": "Pre-built project timeline template with milestones and dependencies",
            "category": "template",
            "icon_url": None,
            "popularity_score": 120,
            "is_favorite": False,
            "tags": ["planning", "timeline", "template"],
        },
        {
            "name": "Slack Integration",
            "description": "Connect your workspace with Slack for real-time notifications",
            "category": "integration",
            "icon_url": None,
            "popularity_score": 200,
            "is_favorite": True,
            "tags": ["slack", "notifications", "communication"],
        },
        {
            "name": "Report Generator",
            "description": "Generate comprehensive project reports with one click",
            "category": "tool",
            "icon_url": None,
            "popularity_score": 95,
            "is_favorite": False,
            "tags": ["reports", "automation", "analytics"],
        },
        {
            "name": "Smart Task Prioritizer",
            "description": "AI-powered task prioritization based on deadlines and dependencies",
            "category": "ai_starter",
            "icon_url": None,
            "popularity_score": 175,
            "is_favorite": False,
            "tags": ["ai", "tasks", "prioritization"],
        },
    ]

    for m in marketplace_data:
        item_id = str(uuid.uuid4())
        store["marketplace_items"][item_id] = {
            "id": item_id,
            **m,
            "created_at": now - timedelta(days=60),
            "updated_at": now,
        }

    # Create sample chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    chats_data = [
        {
            "id": chat1_id,
            "title": "Cloud Migration Planning",
            "project_id": project1_id,
            "user_id": MOCK_USER_ID,
            "is_archived": False,
            "last_message_at": now - timedelta(hours=2),
        },
        {
            "id": chat2_id,
            "title": "General Questions",
            "project_id": None,
            "user_id": MOCK_USER_ID,
            "is_archived": False,
            "last_message_at": now - timedelta(days=1),
        },
    ]

    for c in chats_data:
        store["chats"][c["id"]] = {**c, "created_at": now - timedelta(days=7), "updated_at": now}

    # Create sample messages
    messages_data = [
        {
            "chat_id": chat1_id,
            "role": "user",
            "content": "What are the key considerations for cloud migration?",
            "created_at": now - timedelta(hours=3),
        },
        {
            "chat_id": chat1_id,
            "role": "assistant",
            "content": "Key considerations include: 1) Security requirements, 2) Data migration strategy, 3) Application compatibility, 4) Cost analysis, and 5) Training needs.",
            "created_at": now - timedelta(hours=3) + timedelta(seconds=5),
        },
        {
            "chat_id": chat2_id,
            "role": "user",
            "content": "How do I create a new project?",
            "created_at": now - timedelta(days=1),
        },
        {
            "chat_id": chat2_id,
            "role": "assistant",
            "content": "To create a new project, navigate to the Projects section and click the 'New Project' button. Fill in the project details and select the client.",
            "created_at": now - timedelta(days=1) + timedelta(seconds=3),
        },
    ]

    for m in messages_data:
        msg_id = str(uuid.uuid4())
        store["messages"][msg_id] = {"id": msg_id, **m}