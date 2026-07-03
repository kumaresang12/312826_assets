import uuid
from datetime import datetime
from typing import Any, Optional


def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    step_ids: list[str] = None,
    statuses: list[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    user_tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]

    if statuses:
        user_tasks = [t for t in user_tasks if t.get("status") in statuses]

    if step_ids:
        user_tasks = [t for t in user_tasks if t.get("step_id") in step_ids]

    enriched_tasks = []
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"), {})
        project = store["projects"].get(step.get("project_id"), {})
        client = store["clients"].get(project.get("client_id"), {})

        if project_ids and project.get("id") not in project_ids:
            continue
        if client_ids and client.get("id") not in client_ids:
            continue

        if search:
            search_lower = search.lower()
            match = (
                search_lower in client.get("name", "").lower()
                or search_lower in project.get("name", "").lower()
                or search_lower in step.get("name", "").lower()
            )
            if not match:
                continue

        enriched_tasks.append(
            {
                "task": task,
                "step": step,
                "project": project,
                "client": client,
            }
        )

    client_map = {}
    for item in enriched_tasks:
        client_id = item["client"].get("id")
        if client_id not in client_map:
            client_map[client_id] = {
                "id": client_id,
                "name": item["client"].get("name", ""),
                "projects": {},
            }

        project_id = item["project"].get("id")
        if project_id not in client_map[client_id]["projects"]:
            client_map[client_id]["projects"][project_id] = {
                "id": project_id,
                "name": item["project"].get("name", ""),
                "tasks": [],
                "steps": set(),
            }

        client_map[client_id]["projects"][project_id]["tasks"].append(
            {
                "id": item["task"].get("id"),
                "name": item["task"].get("name"),
                "step_name": item["step"].get("name", ""),
                "status": item["task"].get("status"),
                "can_mark_completed": item["task"].get("status") != "Completed",
            }
        )
        client_map[client_id]["projects"][project_id]["steps"].add(item["step"].get("id"))

    clients_list = []
    for client_id, client_data in client_map.items():
        projects_list = []
        total_tasks = 0
        for proj_id, proj_data in client_data["projects"].items():
            task_count = len(proj_data["tasks"])
            total_tasks += task_count
            projects_list.append(
                {
                    "id": proj_id,
                    "name": proj_data["name"],
                    "step_count": len(proj_data["steps"]),
                    "task_count": task_count,
                    "tasks": proj_data["tasks"],
                }
            )
        clients_list.append(
            {
                "id": client_id,
                "name": client_data["name"],
                "project_count": len(projects_list),
                "task_count": total_tasks,
                "projects": projects_list,
            }
        )

    clients_list.sort(key=lambda c: c["name"])
    total_clients = len(clients_list)
    total_tasks_count = sum(c["task_count"] for c in clients_list)

    start = (page - 1) * page_size
    paginated_clients = clients_list[start : start + page_size]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks_count,
        "total_clients": total_clients,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        },
    }


def get_worklist_flat(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    step_ids: list[str] = None,
    statuses: list[str] = None,
    sort_by: str = "client",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    user_tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]

    if statuses:
        user_tasks = [t for t in user_tasks if t.get("status") in statuses]

    if step_ids:
        user_tasks = [t for t in user_tasks if t.get("step_id") in step_ids]

    flat_tasks = []
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"), {})
        project = store["projects"].get(step.get("project_id"), {})
        client = store["clients"].get(project.get("client_id"), {})

        if project_ids and project.get("id") not in project_ids:
            continue
        if client_ids and client.get("id") not in client_ids:
            continue

        if search:
            search_lower = search.lower()
            match = (
                search_lower in client.get("name", "").lower()
                or search_lower in project.get("name", "").lower()
                or search_lower in step.get("name", "").lower()
            )
            if not match:
                continue

        flat_tasks.append(
            {
                "id": task.get("id"),
                "task_name": task.get("name"),
                "client_id": client.get("id"),
                "client_name": client.get("name", ""),
                "project_id": project.get("id"),
                "project_name": project.get("name", ""),
                "step_id": step.get("id"),
                "step_name": step.get("name", ""),
                "status": task.get("status"),
                "can_mark_completed": task.get("status") != "Completed",
            }
        )

    sort_field_map = {
        "client": "client_name",
        "project": "project_name",
        "step": "step_name",
        "task": "task_name",
        "status": "status",
    }
    sort_field = sort_field_map.get(sort_by, "client_name")
    reverse = order == "desc"
    flat_tasks.sort(key=lambda t: t.get(sort_field, "").lower(), reverse=reverse)

    total = len(flat_tasks)
    start = (page - 1) * page_size
    paginated = flat_tasks[start : start + page_size]

    return {
        "tasks": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["tasks"].values())
    user_tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]

    clients_set = {}
    projects_set = {}
    steps_set = {}

    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"), {})
        project = store["projects"].get(step.get("project_id"), {})
        client = store["clients"].get(project.get("client_id"), {})

        if client.get("id"):
            clients_set[client["id"]] = client.get("name", "")
        if project.get("id"):
            projects_set[project["id"]] = project.get("name", "")
        if step.get("id"):
            steps_set[step["id"]] = step.get("name", "")

    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_set.items()],
        "steps": [{"id": k, "name": v} for k, v in steps_set.items()],
        "statuses": ["Review", "Completed", "Input Required", "Approval"],
    }


def get_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    step = store["steps"].get(task.get("step_id"), {})
    project = store["projects"].get(step.get("project_id"), {})
    client = store["clients"].get(project.get("client_id"), {})

    return {
        "id": task.get("id"),
        "name": task.get("name"),
        "status": task.get("status"),
        "step_id": step.get("id", ""),
        "step_name": step.get("name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("name", ""),
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
        "assigned_user_id": task.get("assigned_user_id"),
        "can_mark_completed": task.get("status") != "Completed",
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at"),
    }


def update_task_status(
    store: dict[str, Any], task_id: str, user_id: str, status: str
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    task["status"] = status
    task["updated_at"] = datetime.utcnow()

    _add_activity(
        store,
        description=f"Task '{task.get('name')}' status changed to {status}",
        entity_type="task",
        entity_id=task_id,
    )

    return get_task(store, task_id, user_id)


def get_clients(
    store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20
) -> dict:
    clients = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]

    for client in clients:
        projects = [p for p in store["projects"].values() if p.get("client_id") == client["id"]]
        client["project_count"] = len(projects)
        task_count = 0
        for project in projects:
            steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
            for step in steps:
                tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
                task_count += len(tasks)
        client["task_count"] = task_count

    clients.sort(key=lambda c: c.get("name", ""))
    total = len(clients)
    start = (page - 1) * page_size
    paginated = clients[start : start + page_size]

    return {
        "clients": [
            {
                "id": c["id"],
                "name": c["name"],
                "project_count": c["project_count"],
                "task_count": c["task_count"],
            }
            for c in paginated
        ],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None

    projects = [p for p in store["projects"].values() if p.get("client_id") == client_id]
    project_summaries = []
    total_tasks = 0

    for project in projects:
        steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
        step_count = len(steps)
        task_count = 0
        for step in steps:
            tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
            task_count += len(tasks)
        total_tasks += task_count

        project_summaries.append(
            {
                "id": project["id"],
                "name": project["name"],
                "client_id": client_id,
                "client_name": client["name"],
                "step_count": step_count,
                "task_count": task_count,
            }
        )

    return {
        "id": client["id"],
        "name": client["name"],
        "project_count": len(projects),
        "task_count": total_tasks,
        "projects": project_summaries,
        "created_at": client.get("created_at"),
        "updated_at": client.get("updated_at"),
    }


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    projects = list(store["projects"].values())

    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]

    project_summaries = []
    for project in projects:
        client = store["clients"].get(project.get("client_id"), {})
        steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
        task_count = 0
        for step in steps:
            tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
            task_count += len(tasks)

        project_summaries.append(
            {
                "id": project["id"],
                "name": project["name"],
                "client_id": project.get("client_id"),
                "client_name": client.get("name", ""),
                "step_count": len(steps),
                "task_count": task_count,
            }
        )

    project_summaries.sort(key=lambda p: p.get("name", ""))
    total = len(project_summaries)
    start = (page - 1) * page_size
    paginated = project_summaries[start : start + page_size]

    return {
        "projects": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project.get("client_id"), {})
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]

    step_summaries = []
    total_tasks = 0
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
        task_count = len(tasks)
        total_tasks += task_count
        step_summaries.append(
            {
                "id": step["id"],
                "name": step["name"],
                "phase_name": step.get("phase_name"),
                "task_count": task_count,
            }
        )

    return {
        "id": project["id"],
        "name": project["name"],
        "client_id": project.get("client_id"),
        "client_name": client.get("name", ""),
        "step_count": len(steps),
        "task_count": total_tasks,
        "steps": step_summaries,
        "created_at": project.get("created_at"),
        "updated_at": project.get("updated_at"),
    }


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = list(store["tasks"].values())
    user_tasks = [t for t in tasks if t.get("assigned_user_id") == user_id]

    total_tasks = len(user_tasks)
    tasks_by_status = {
        "review": 0,
        "completed": 0,
        "input_required": 0,
        "approval": 0,
    }

    status_map = {
        "Review": "review",
        "Completed": "completed",
        "Input Required": "input_required",
        "Approval": "approval",
    }

    for task in user_tasks:
        status = task.get("status")
        key = status_map.get(status)
        if key:
            tasks_by_status[key] += 1

    client_task_counts = {}
    for task in user_tasks:
        step = store["steps"].get(task.get("step_id"), {})
        project = store["projects"].get(step.get("project_id"), {})
        client = store["clients"].get(project.get("client_id"), {})
        client_name = client.get("name", "Unknown")
        client_task_counts[client_name] = client_task_counts.get(client_name, 0) + 1

    tasks_by_client = [
        {"client_name": name, "task_count": count}
        for name, count in client_task_counts.items()
    ]
    tasks_by_client.sort(key=lambda x: x["task_count"], reverse=True)

    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a.get("timestamp", ""), reverse=True)
    recent_activity = activities[:10]

    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_client": tasks_by_client,
        "recent_activity": recent_activity,
    }


def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 20,
    user_id: str = None,
) -> dict:
    items = list(store["marketplace_items"].values())

    if category:
        items = [i for i in items if i.get("category") == category]

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    user_favorites = [
        f
        for f in store["favorites"].values()
        if f.get("user_id") == user_id and f.get("entity_type") == "marketplace_item"
    ]
    favorited_ids = {f.get("entity_id") for f in user_favorites}

    item_summaries = [
        {
            "id": i["id"],
            "name": i["name"],
            "description": i["description"],
            "category": i["category"],
            "is_favorited": i["id"] in favorited_ids,
        }
        for i in items
    ]

    item_summaries.sort(key=lambda i: i.get("name", ""))
    total = len(item_summaries)
    start = (page - 1) * page_size
    paginated = item_summaries[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_marketplace_item(
    store: dict[str, Any], item_id: str, user_id: str
) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    user_favorites = [
        f
        for f in store["favorites"].values()
        if f.get("user_id") == user_id
        and f.get("entity_type") == "marketplace_item"
        and f.get("entity_id") == item_id
    ]
    is_favorited = len(user_favorites) > 0

    return {
        "id": item["id"],
        "name": item["name"],
        "description": item["description"],
        "category": item["category"],
        "full_description": item.get("full_description", ""),
        "features": item.get("features", []),
        "is_favorited": is_favorited,
        "created_at": item.get("created_at"),
        "updated_at": item.get("updated_at"),
    }


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    entity_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = [f for f in store["favorites"].values() if f.get("user_id") == user_id]

    if entity_type:
        favorites = [f for f in favorites if f.get("entity_type") == entity_type]

    favorite_responses = []
    for fav in favorites:
        entity_name = ""
        etype = fav.get("entity_type")
        eid = fav.get("entity_id")

        if etype == "client":
            entity = store["clients"].get(eid, {})
            entity_name = entity.get("name", "")
        elif etype == "project":
            entity = store["projects"].get(eid, {})
            entity_name = entity.get("name", "")
        elif etype == "marketplace_item":
            entity = store["marketplace_items"].get(eid, {})
            entity_name = entity.get("name", "")

        favorite_responses.append(
            {
                "id": fav["id"],
                "entity_type": etype,
                "entity_id": eid,
                "entity_name": entity_name,
                "created_at": fav.get("created_at"),
            }
        )

    favorite_responses.sort(key=lambda f: f.get("created_at", ""), reverse=True)
    total = len(favorite_responses)
    start = (page - 1) * page_size
    paginated = favorite_responses[start : start + page_size]

    return {
        "favorites": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def add_favorite(
    store: dict[str, Any], user_id: str, entity_type: str, entity_id: str
) -> dict:
    existing = [
        f
        for f in store["favorites"].values()
        if f.get("user_id") == user_id
        and f.get("entity_type") == entity_type
        and f.get("entity_id") == entity_id
    ]
    if existing:
        return {"error": "already_exists"}

    entity_name = ""
    if entity_type == "client":
        entity = store["clients"].get(entity_id)
        if not entity:
            return {"error": "entity_not_found"}
        entity_name = entity.get("name", "")
    elif entity_type == "project":
        entity = store["projects"].get(entity_id)
        if not entity:
            return {"error": "entity_not_found"}
        entity_name = entity.get("name", "")
    elif entity_type == "marketplace_item":
        entity = store["marketplace_items"].get(entity_id)
        if not entity:
            return {"error": "entity_not_found"}
        entity_name = entity.get("name", "")
    else:
        return {"error": "entity_not_found"}

    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite

    return {
        "id": fav_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": now,
    }


def remove_favorite(store: dict[str, Any], favorite_id: str, user_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "avatar_url": user.get("avatar_url"),
    }


def get_chats(
    store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 10
) -> dict:
    chats = [
        c
        for c in store["chats"].values()
        if c.get("user_id") == user_id and not c.get("is_archived", False)
    ]
    chats.sort(key=lambda c: c.get("updated_at", ""), reverse=True)

    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start : start + page_size]

    return {
        "chats": [
            {
                "id": c["id"],
                "title": c["title"],
                "is_archived": c.get("is_archived", False),
                "created_at": c.get("created_at"),
                "updated_at": c.get("updated_at"),
            }
            for c in paginated
        ],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_archived_chats(
    store: dict[str, Any], user_id: str, page: int = 1, page_size: int = 10
) -> dict:
    chats = [
        c
        for c in store["chats"].values()
        if c.get("user_id") == user_id and c.get("is_archived", False)
    ]
    chats.sort(key=lambda c: c.get("updated_at", ""), reverse=True)

    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start : start + page_size]

    return {
        "chats": [
            {
                "id": c["id"],
                "title": c["title"],
                "is_archived": c.get("is_archived", False),
                "created_at": c.get("created_at"),
                "updated_at": c.get("updated_at"),
            }
            for c in paginated
        ],
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_chat(
    store: dict[str, Any], user_id: str, title: str, project_id: str = None
) -> dict:
    if project_id and project_id not in store["projects"]:
        return {"error": "project_not_found"}

    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()
    chat = {
        "id": chat_id,
        "user_id": user_id,
        "title": title,
        "project_id": project_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = chat

    return {
        "id": chat_id,
        "title": title,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }


def get_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    messages = [m for m in store["chat_messages"].values() if m.get("chat_id") == chat_id]
    messages.sort(key=lambda m: m.get("created_at", ""))

    return {
        "id": chat["id"],
        "title": chat["title"],
        "is_archived": chat.get("is_archived", False),
        "messages": [
            {
                "id": m["id"],
                "role": m["role"],
                "content": m["content"],
                "created_at": m.get("created_at"),
            }
            for m in messages
        ],
        "created_at": chat.get("created_at"),
        "updated_at": chat.get("updated_at"),
    }


def delete_chat(store: dict[str, Any], chat_id: str, user_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return False

    messages_to_delete = [
        m_id for m_id, m in store["chat_messages"].items() if m.get("chat_id") == chat_id
    ]
    for m_id in messages_to_delete:
        del store["chat_messages"][m_id]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, user_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat.get("user_id") != user_id:
        return None

    chat["is_archived"] = True
    chat["updated_at"] = datetime.utcnow()

    return {
        "id": chat["id"],
        "title": chat["title"],
        "is_archived": chat["is_archived"],
        "created_at": chat.get("created_at"),
        "updated_at": chat.get("updated_at"),
    }


def _add_activity(
    store: dict[str, Any], description: str, entity_type: str, entity_id: str
) -> None:
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    activity = {
        "id": activity_id,
        "description": description,
        "timestamp": now,
        "entity_type": entity_type,
        "entity_id": entity_id,
    }
    store["activities"][activity_id] = activity


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store.get("users"):
        return

    now = datetime.utcnow()

    user_id = "user-001"
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())

    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Industries",
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Tech Solutions Inc",
        "created_at": now,
        "updated_at": now,
    }

    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Financial Audit 2024",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Tax Compliance Review",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Risk Assessment",
        "client_id": client2_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "IT Infrastructure Audit",
        "client_id": client3_id,
        "created_at": now,
        "updated_at": now,
    }

    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Planning",
        "phase_name": "Phase 1",
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Fieldwork",
        "phase_name": "Phase 2",
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Document Review",
        "phase_name": "Phase 1",
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Risk Identification",
        "phase_name": "Assessment",
        "project_id": project3_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Security Review",
        "phase_name": "Technical",
        "project_id": project4_id,
        "created_at": now,
        "updated_at": now,
    }

    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    task6_id = str(uuid.uuid4())

    store["tasks"][task1_id] = {
        "id": task1_id,
        "name": "Review engagement letter",
        "status": "Review",
        "step_id": step1_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "name": "Prepare audit timeline",
        "status": "Input Required",
        "step_id": step1_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "name": "Test internal controls",
        "status": "Approval",
        "step_id": step2_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "name": "Verify tax documents",
        "status": "Completed",
        "step_id": step3_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "name": "Identify key risks",
        "status": "Review",
        "step_id": step4_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task6_id] = {
        "id": task6_id,
        "name": "Assess firewall configuration",
        "status": "Input Required",
        "step_id": step5_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now,
    }

    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Financial Statement Template",
        "description": "Comprehensive template for financial statement preparation",
        "full_description": "A complete set of templates for preparing financial statements including balance sheet, income statement, and cash flow statement. Includes built-in validation and formatting.",
        "category": "Templates",
        "features": ["Auto-formatting", "Built-in validation", "Multiple formats"],
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Risk Assessment Accelerator",
        "description": "Speed up risk assessment with pre-built frameworks",
        "full_description": "Accelerate your risk assessment process with industry-standard frameworks and automated scoring. Includes COSO and ISO 31000 frameworks.",
        "category": "Accelerators",
        "features": ["COSO framework", "ISO 31000", "Automated scoring"],
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Compliance Management Solution",
        "description": "End-to-end compliance tracking and management",
        "full_description": "Complete solution for managing compliance requirements across multiple jurisdictions. Track deadlines, manage documentation, and generate reports.",
        "category": "Solutions",
        "features": ["Multi-jurisdiction", "Deadline tracking", "Report generation"],
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Data Analytics Toolkit",
        "description": "Advanced analytics tools for audit procedures",
        "full_description": "Powerful analytics toolkit for performing audit data analytics. Includes anomaly detection, trend analysis, and visualization capabilities.",
        "category": "Tools",
        "features": ["Anomaly detection", "Trend analysis", "Visualization"],
        "created_at": now,
        "updated_at": now,
    }

    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Help with audit procedures",
        "project_id": project1_id,
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }

    msg1_id = str(uuid.uuid4())
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "What are the key steps for testing internal controls?",
        "created_at": now,
    }
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "The key steps for testing internal controls include: 1) Understanding the control environment, 2) Identifying key controls, 3) Designing test procedures, 4) Performing walkthroughs, 5) Testing operating effectiveness.",
        "created_at": now,
    }

    _add_activity(
        store,
        description="Task 'Review engagement letter' was assigned",
        entity_type="task",
        entity_id=task1_id,
    )
    _add_activity(
        store,
        description="Project 'Financial Audit 2024' was created",
        entity_type="project",
        entity_id=project1_id,
    )
    _add_activity(
        store,
        description="Task 'Verify tax documents' was completed",
        entity_type="task",
        entity_id=task4_id,
    )