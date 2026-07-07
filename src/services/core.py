import uuid
from datetime import datetime
from typing import Any, Optional


def _now() -> datetime:
    return datetime.utcnow()


def _get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store["steps"].get(step_id)


def _get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    return store["projects"].get(project_id)


def _get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    return store["clients"].get(client_id)


def _get_user_tasks(store: dict[str, Any], user_id: str) -> list[dict]:
    return [t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id]


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    step = _get_step(store, task["step_id"])
    project = _get_project(store, step["project_id"]) if step else None
    client = _get_client(store, project["client_id"]) if project else None
    return {
        **task,
        "step_name": step["name"] if step else "",
        "project_id": project["id"] if project else "",
        "project_name": project["name"] if project else "",
        "client_id": client["id"] if client else "",
        "client_name": client["name"] if client else "",
        "can_complete": task["status"] != "Completed",
    }


def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_ids: list[str] = None,
    project_ids: list[str] = None,
    statuses: list[str] = None,
    view: str = "hierarchical",
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = _get_user_tasks(store, user_id)
    enriched = [_enrich_task(store, t) for t in tasks]

    # Filter out completed tasks in hierarchical view by default
    if view == "hierarchical":
        enriched = [t for t in enriched if t["status"] != "Completed"]

    if search:
        search_lower = search.lower()
        enriched = [
            t for t in enriched
            if search_lower in t["client_name"].lower()
            or search_lower in t["project_name"].lower()
            or search_lower in t["step_name"].lower()
        ]

    if client_ids:
        enriched = [t for t in enriched if t["client_id"] in client_ids]

    if project_ids:
        enriched = [t for t in enriched if t["project_id"] in project_ids]

    if statuses:
        enriched = [t for t in enriched if t["status"] in statuses]

    # Build hierarchical structure
    clients_map: dict[str, dict] = {}
    for task in enriched:
        client_id = task["client_id"]
        project_id = task["project_id"]

        if client_id not in clients_map:
            clients_map[client_id] = {
                "id": client_id,
                "name": task["client_name"],
                "projects": {},
            }

        if project_id not in clients_map[client_id]["projects"]:
            step = _get_step(store, task["step_id"])
            clients_map[client_id]["projects"][project_id] = {
                "id": project_id,
                "name": task["project_name"],
                "steps": set(),
                "tasks": [],
            }

        clients_map[client_id]["projects"][project_id]["steps"].add(task["step_name"])
        clients_map[client_id]["projects"][project_id]["tasks"].append({
            "id": task["id"],
            "name": task["name"],
            "step_name": task["step_name"],
            "status": task["status"],
            "can_complete": task["can_complete"],
        })

    # Convert to list format
    clients_list = []
    for client_data in clients_map.values():
        projects_list = []
        total_client_tasks = 0
        for proj_data in client_data["projects"].values():
            projects_list.append({
                "id": proj_data["id"],
                "name": proj_data["name"],
                "step_count": len(proj_data["steps"]),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"],
            })
            total_client_tasks += len(proj_data["tasks"])

        clients_list.append({
            "id": client_data["id"],
            "name": client_data["name"],
            "project_count": len(projects_list),
            "task_count": total_client_tasks,
            "projects": projects_list,
        })

    # Sort clients
    reverse = order == "desc"
    if sort_by == "client_name":
        clients_list.sort(key=lambda c: c["name"].lower(), reverse=reverse)

    total_clients = len(clients_list)
    total_tasks = sum(c["task_count"] for c in clients_list)

    # Paginate clients
    start = (page - 1) * page_size
    paginated_clients = clients_list[start:start + page_size]

    return {
        "clients": paginated_clients,
        "total_tasks": total_tasks,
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
    statuses: list[str] = None,
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = _get_user_tasks(store, user_id)
    enriched = [_enrich_task(store, t) for t in tasks]

    if search:
        search_lower = search.lower()
        enriched = [
            t for t in enriched
            if search_lower in t["client_name"].lower()
            or search_lower in t["project_name"].lower()
            or search_lower in t["step_name"].lower()
        ]

    if client_ids:
        enriched = [t for t in enriched if t["client_id"] in client_ids]

    if project_ids:
        enriched = [t for t in enriched if t["project_id"] in project_ids]

    if statuses:
        enriched = [t for t in enriched if t["status"] in statuses]

    # Sort
    reverse = order == "desc"
    sort_key_map = {
        "client_name": lambda t: t["client_name"].lower(),
        "project_name": lambda t: t["project_name"].lower(),
        "step_name": lambda t: t["step_name"].lower(),
        "task_name": lambda t: t["name"].lower(),
        "status": lambda t: t["status"],
    }
    key_func = sort_key_map.get(sort_by, sort_key_map["client_name"])
    enriched.sort(key=key_func, reverse=reverse)

    total_tasks = len(enriched)
    unique_clients = set(t["client_id"] for t in enriched)

    # Paginate
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]

    flat_tasks = [
        {
            "id": t["id"],
            "task_name": t["name"],
            "step_name": t["step_name"],
            "project_name": t["project_name"],
            "client_name": t["client_name"],
            "client_id": t["client_id"],
            "project_id": t["project_id"],
            "step_id": t["step_id"],
            "status": t["status"],
            "can_complete": t["can_complete"],
        }
        for t in paginated
    ]

    return {
        "tasks": flat_tasks,
        "total_tasks": total_tasks,
        "total_clients": len(unique_clients),
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_tasks,
            "total_pages": (total_tasks + page_size - 1) // page_size if total_tasks > 0 else 0,
        },
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    step = _get_step(store, task["step_id"])
    project = _get_project(store, step["project_id"]) if step else None
    client = _get_client(store, project["client_id"]) if project else None

    return {
        "id": task["id"],
        "name": task["name"],
        "step": {"id": step["id"], "name": step["name"]} if step else None,
        "project": {"id": project["id"], "name": project["name"]} if project else None,
        "client": {"id": client["id"], "name": client["name"]} if client else None,
        "status": task["status"],
        "assigned_user_id": task["assigned_user_id"],
        "can_complete": task["status"] != "Completed",
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def mark_task_completed(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    if task["assigned_user_id"] != user_id:
        return {"error": "not_assigned"}

    if task["status"] == "Completed":
        return {"error": "already_completed"}

    if task["status"] not in ["Review", "Approval", "Input Required"]:
        return {"error": "already_completed"}

    task["status"] = "Completed"
    task["updated_at"] = _now()

    # Create activity
    activity_id = str(uuid.uuid4())
    store["activities"][activity_id] = {
        "id": activity_id,
        "user_id": user_id,
        "type": "task_completed",
        "description": f"Completed task: {task['name']}",
        "reference_id": task_id,
        "timestamp": _now(),
    }

    return task


def get_clients(store: dict[str, Any], user_id: str, search: str = None) -> list[dict]:
    tasks = _get_user_tasks(store, user_id)

    client_stats: dict[str, dict] = {}
    for task in tasks:
        step = _get_step(store, task["step_id"])
        if not step:
            continue
        project = _get_project(store, step["project_id"])
        if not project:
            continue
        client = _get_client(store, project["client_id"])
        if not client:
            continue

        if client["id"] not in client_stats:
            client_stats[client["id"]] = {
                "id": client["id"],
                "name": client["name"],
                "projects": set(),
                "task_count": 0,
                "created_at": client.get("created_at"),
                "updated_at": client.get("updated_at"),
            }

        client_stats[client["id"]]["projects"].add(project["id"])
        client_stats[client["id"]]["task_count"] += 1

    clients = [
        {
            **c,
            "project_count": len(c["projects"]),
        }
        for c in client_stats.values()
    ]

    # Remove set from response
    for c in clients:
        del c["projects"]

    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c["name"].lower()]

    clients.sort(key=lambda c: c["name"].lower())
    return clients


def get_projects(
    store: dict[str, Any],
    user_id: str,
    client_id: str = None,
    search: str = None,
) -> list[dict]:
    tasks = _get_user_tasks(store, user_id)

    project_stats: dict[str, dict] = {}
    for task in tasks:
        step = _get_step(store, task["step_id"])
        if not step:
            continue
        project = _get_project(store, step["project_id"])
        if not project:
            continue

        if client_id and project["client_id"] != client_id:
            continue

        if project["id"] not in project_stats:
            project_stats[project["id"]] = {
                "id": project["id"],
                "name": project["name"],
                "client_id": project["client_id"],
                "steps": set(),
                "task_count": 0,
                "created_at": project.get("created_at"),
                "updated_at": project.get("updated_at"),
            }

        project_stats[project["id"]]["steps"].add(step["id"])
        project_stats[project["id"]]["task_count"] += 1

    projects = [
        {
            **p,
            "step_count": len(p["steps"]),
        }
        for p in project_stats.values()
    ]

    for p in projects:
        del p["steps"]

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]

    projects.sort(key=lambda p: p["name"].lower())
    return projects


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_dashboard(store: dict[str, Any], user_id: str) -> dict:
    tasks = _get_user_tasks(store, user_id)
    enriched = [_enrich_task(store, t) for t in tasks]

    total_tasks = len(enriched)

    # Tasks by status
    status_counts: dict[str, int] = {}
    for task in enriched:
        status = task["status"]
        status_counts[status] = status_counts.get(status, 0) + 1

    tasks_by_status = [
        {"status": status, "count": count}
        for status, count in status_counts.items()
    ]

    # Tasks by client
    client_counts: dict[str, dict] = {}
    for task in enriched:
        client_id = task["client_id"]
        if client_id not in client_counts:
            client_counts[client_id] = {
                "client_id": client_id,
                "client_name": task["client_name"],
                "count": 0,
            }
        client_counts[client_id]["count"] += 1

    tasks_by_client = list(client_counts.values())

    # Recent activity
    activities = [
        a for a in store["activities"].values()
        if a.get("user_id") == user_id
    ]
    activities.sort(key=lambda a: a["timestamp"], reverse=True)
    recent_activity = activities[:10]

    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_client": tasks_by_client,
        "recent_activity": recent_activity,
    }


def get_marketplace_items(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i["name"].lower()
            or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i["category"] == category]

    # Check favorites
    user_favorites = {
        f["item_id"]
        for f in store["favorites"].values()
        if f["user_id"] == user_id and f["item_type"] == "marketplace_item"
    }

    enriched = [
        {**i, "is_favorite": i["id"] in user_favorites}
        for i in items
    ]

    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = [
        f for f in store["favorites"].values()
        if f["user_id"] == user_id
    ]

    if item_type:
        favorites = [f for f in favorites if f["item_type"] == item_type]

    # Resolve item names
    enriched = []
    for fav in favorites:
        item_name = ""
        if fav["item_type"] == "project":
            project = store["projects"].get(fav["item_id"])
            item_name = project["name"] if project else "Unknown Project"
        elif fav["item_type"] == "marketplace_item":
            item = store["marketplace_items"].get(fav["item_id"])
            item_name = item["name"] if item else "Unknown Item"
        elif fav["item_type"] == "chat":
            chat = store["chats"].get(fav["item_id"])
            item_name = chat["title"] if chat else "Unknown Chat"

        enriched.append({
            "id": fav["id"],
            "item_id": fav["item_id"],
            "item_type": fav["item_type"],
            "item_name": item_name,
            "created_at": fav["created_at"],
        })

    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]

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
    store: dict[str, Any],
    user_id: str,
    item_id: str,
    item_type: str,
) -> Optional[dict]:
    # Validate item exists
    item_name = ""
    if item_type == "project":
        item = store["projects"].get(item_id)
        if not item:
            return None
        item_name = item["name"]
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        if not item:
            return None
        item_name = item["name"]
    elif item_type == "chat":
        item = store["chats"].get(item_id)
        if not item:
            return None
        item_name = item["title"]
    else:
        return None

    # Check for duplicate
    for fav in store["favorites"].values():
        if (fav["user_id"] == user_id and
            fav["item_id"] == item_id and
            fav["item_type"] == item_type):
            return {"error": "already_favorited"}

    fav_id = str(uuid.uuid4())
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "item_id": item_id,
        "item_type": item_type,
        "item_name": item_name,
        "created_at": _now(),
    }
    store["favorites"][fav_id] = favorite
    return favorite


def remove_favorite(store: dict[str, Any], user_id: str, item_id: str) -> bool:
    to_delete = None
    for fav_id, fav in store["favorites"].items():
        if fav["user_id"] == user_id and fav["item_id"] == item_id:
            to_delete = fav_id
            break

    if to_delete:
        del store["favorites"][to_delete]
        return True
    return False


def get_projects_list(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    projects = list(store["projects"].values())

    if client_id:
        projects = [p for p in projects if p["client_id"] == client_id]

    if status:
        projects = [p for p in projects if p.get("status") == status]

    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]

    # Enrich with client name and task counts
    enriched = []
    for project in projects:
        client = _get_client(store, project["client_id"])
        client_name = client["name"] if client else "Unknown"

        # Count tasks
        project_tasks = [
            t for t in store["tasks"].values()
            if _get_step(store, t["step_id"])
            and _get_step(store, t["step_id"])["project_id"] == project["id"]
        ]
        task_count = len(project_tasks)
        completed_count = len([t for t in project_tasks if t["status"] == "Completed"])

        enriched.append({
            "id": project["id"],
            "name": project["name"],
            "client_id": project["client_id"],
            "client_name": client_name,
            "status": project.get("status", "Active"),
            "task_count": task_count,
            "completed_task_count": completed_count,
            "created_at": project.get("created_at"),
        })

    total = len(enriched)
    start = (page - 1) * page_size
    paginated = enriched[start:start + page_size]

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

    client = _get_client(store, project["client_id"])

    # Get steps with tasks
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    steps.sort(key=lambda s: s.get("order", 0))

    steps_with_tasks = []
    for step in steps:
        step_tasks = [
            t for t in store["tasks"].values()
            if t["step_id"] == step["id"]
        ]
        tasks_list = [
            {
                "id": t["id"],
                "name": t["name"],
                "step_name": step["name"],
                "status": t["status"],
                "can_complete": t["status"] != "Completed",
            }
            for t in step_tasks
        ]
        steps_with_tasks.append({
            "id": step["id"],
            "name": step["name"],
            "tasks": tasks_list,
        })

    return {
        "id": project["id"],
        "name": project["name"],
        "client": {"id": client["id"], "name": client["name"]} if client else None,
        "status": project.get("status", "Active"),
        "description": project.get("description"),
        "steps": steps_with_tasks,
        "created_at": project.get("created_at"),
        "updated_at": project.get("updated_at"),
    }


def get_chats(
    store: dict[str, Any],
    user_id: str,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    chats = [
        c for c in store["chats"].values()
        if c["user_id"] == user_id and not c.get("is_archived", False)
    ]

    # Sort by last_message_at desc
    chats.sort(
        key=lambda c: c.get("last_message_at") or c["created_at"],
        reverse=True,
    )

    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start:start + page_size]

    return {
        "chats": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_chat(
    store: dict[str, Any],
    user_id: str,
    title: str,
    project_id: str = None,
) -> Optional[dict]:
    if project_id and project_id not in store["projects"]:
        return {"error": "invalid_project"}

    chat_id = str(uuid.uuid4())
    chat = {
        "id": chat_id,
        "title": title,
        "user_id": user_id,
        "project_id": project_id,
        "is_archived": False,
        "last_message_at": None,
        "created_at": _now(),
        "updated_at": _now(),
    }
    store["chats"][chat_id] = chat
    return chat


def get_archives(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    archives = []

    # Get archived projects
    if item_type is None or item_type == "project":
        archived_projects = [
            p for p in store["projects"].values()
            if p.get("is_archived", False)
        ]
        for p in archived_projects:
            archives.append({
                "id": p["id"],
                "type": "project",
                "name": p["name"],
                "archived_at": p.get("updated_at", p.get("created_at")),
            })

    # Get archived chats
    if item_type is None or item_type == "chat":
        archived_chats = [
            c for c in store["chats"].values()
            if c["user_id"] == user_id and c.get("is_archived", False)
        ]
        for c in archived_chats:
            archives.append({
                "id": c["id"],
                "type": "chat",
                "name": c["title"],
                "archived_at": c.get("updated_at", c.get("created_at")),
            })

    # Sort by archived_at desc
    archives.sort(key=lambda a: a["archived_at"], reverse=True)

    total = len(archives)
    start = (page - 1) * page_size
    paginated = archives[start:start + page_size]

    return {
        "archives": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()
    if store["users"]:
        return

    now = _now()

    # Create users
    store["users"]["user-001"] = {
        "id": "user-001",
        "name": "John Smith",
        "email": "john.smith@company.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"]["user-002"] = {
        "id": "user-002",
        "name": "Sarah Johnson",
        "email": "sarah.johnson@company.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    # Create clients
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
        "name": "Tech Innovations Inc",
        "created_at": now,
        "updated_at": now,
    }

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "ERP Implementation",
        "client_id": client1_id,
        "status": "Active",
        "description": "Enterprise resource planning system implementation",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Cloud Migration",
        "client_id": client1_id,
        "status": "Active",
        "description": "Migrate on-premise infrastructure to cloud",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Data Analytics Platform",
        "client_id": client2_id,
        "status": "Active",
        "description": "Build comprehensive data analytics solution",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Mobile App Development",
        "client_id": client3_id,
        "status": "On Hold",
        "description": "Customer-facing mobile application",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }

    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    step6_id = str(uuid.uuid4())

    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Requirements Analysis",
        "project_id": project1_id,
        "order": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "System Design",
        "project_id": project1_id,
        "order": 2,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Infrastructure Setup",
        "project_id": project2_id,
        "order": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Data Migration",
        "project_id": project2_id,
        "order": 2,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Dashboard Development",
        "project_id": project3_id,
        "order": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step6_id] = {
        "id": step6_id,
        "name": "UI/UX Design",
        "project_id": project4_id,
        "order": 1,
        "created_at": now,
        "updated_at": now,
    }

    # Create tasks
    task_ids = [str(uuid.uuid4()) for _ in range(12)]

    tasks_data = [
        {"name": "Review business requirements document", "step_id": step1_id, "status": "Review"},
        {"name": "Validate stakeholder inputs", "step_id": step1_id, "status": "Input Required"},
        {"name": "Approve technical architecture", "step_id": step2_id, "status": "Approval"},
        {"name": "Review database schema", "step_id": step2_id, "status": "Review"},
        {"name": "Configure VPC settings", "step_id": step3_id, "status": "Input Required"},
        {"name": "Review security policies", "step_id": step3_id, "status": "Review"},
        {"name": "Validate data mapping rules", "step_id": step4_id, "status": "Approval"},
        {"name": "Approve migration plan", "step_id": step4_id, "status": "Completed"},
        {"name": "Review KPI definitions", "step_id": step5_id, "status": "Review"},
        {"name": "Approve dashboard mockups", "step_id": step5_id, "status": "Approval"},
        {"name": "Review wireframes", "step_id": step6_id, "status": "Review"},
        {"name": "Approve color scheme", "step_id": step6_id, "status": "Input Required"},
    ]

    for i, task_data in enumerate(tasks_data):
        store["tasks"][task_ids[i]] = {
            "id": task_ids[i],
            "name": task_data["name"],
            "step_id": task_data["step_id"],
            "status": task_data["status"],
            "assigned_user_id": "user-001",
            "created_at": now,
            "updated_at": now,
        }

    # Create marketplace items
    mp_ids = [str(uuid.uuid4()) for _ in range(6)]

    marketplace_data = [
        {"name": "Project Charter Template", "description": "Comprehensive project charter template for enterprise projects", "category": "Template"},
        {"name": "Risk Assessment Framework", "description": "Industry-standard risk assessment accelerator", "category": "Accelerator"},
        {"name": "Data Quality Validator", "description": "Automated data quality checking tool", "category": "Tool"},
        {"name": "Salesforce Connector", "description": "Pre-built integration with Salesforce CRM", "category": "Integration"},
        {"name": "Agile Sprint Template", "description": "Sprint planning and tracking template", "category": "Template"},
        {"name": "Cost Estimator", "description": "AI-powered project cost estimation tool", "category": "Tool"},
    ]

    for i, mp_data in enumerate(marketplace_data):
        store["marketplace_items"][mp_ids[i]] = {
            "id": mp_ids[i],
            "name": mp_data["name"],
            "description": mp_data["description"],
            "category": mp_data["category"],
            "icon_url": None,
            "created_at": now,
            "updated_at": now,
        }

    # Create sample chats
    chat1_id = str(uuid.uuid4())
    chat2_id = str(uuid.uuid4())

    store["chats"][chat1_id] = {
        "id": chat1_id,
        "title": "ERP Requirements Discussion",
        "user_id": "user-001",
        "project_id": project1_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat2_id] = {
        "id": chat2_id,
        "title": "Cloud Architecture Planning",
        "user_id": "user-001",
        "project_id": project2_id,
        "is_archived": False,
        "last_message_at": now,
        "created_at": now,
        "updated_at": now,
    }

    # Create sample activities
    activity_ids = [str(uuid.uuid4()) for _ in range(5)]

    activities_data = [
        {"type": "task_assigned", "description": "You were assigned: Review business requirements document"},
        {"type": "task_assigned", "description": "You were assigned: Configure VPC settings"},
        {"type": "project_updated", "description": "ERP Implementation project was updated"},
        {"type": "task_completed", "description": "Completed task: Approve migration plan"},
        {"type": "task_assigned", "description": "You were assigned: Review KPI definitions"},
    ]

    for i, act_data in enumerate(activities_data):
        store["activities"][activity_ids[i]] = {
            "id": activity_ids[i],
            "user_id": "user-001",
            "type": act_data["type"],
            "description": act_data["description"],
            "reference_id": None,
            "timestamp": now,
        }

    # Create sample favorite
    fav_id = str(uuid.uuid4())
    store["favorites"][fav_id] = {
        "id": fav_id,
        "user_id": "user-001",
        "item_id": project1_id,
        "item_type": "project",
        "created_at": now,
    }