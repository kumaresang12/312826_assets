import uuid
from datetime import datetime
from typing import Any, Optional, List, Union

from src.database import get_store
from src.schemas import AddFavoriteRequest


def _get_task_context(store: dict[str, Any], task: dict) -> dict:
    """Get full context for a task including step, project, client info."""
    step = store["steps"].get(task["step_id"], {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    return {
        "step_name": step.get("step_name", ""),
        "phase_description": step.get("phase_description"),
        "project_id": project.get("id", ""),
        "project_name": project.get("project_name", ""),
        "client_id": client.get("id", ""),
        "client_name": client.get("client_name", ""),
    }


def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None,
    sort_by: str = "client_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    items = []
    for task in tasks:
        ctx = _get_task_context(store, task)
        items.append(
            {
                "task_id": task["id"],
                "task_name": task["task_name"],
                "status": task["status"],
                "step_id": task["step_id"],
                "step_name": ctx["step_name"],
                "project_id": ctx["project_id"],
                "project_name": ctx["project_name"],
                "client_id": ctx["client_id"],
                "client_name": ctx["client_name"],
                "created_at": task.get("created_at"),
                "updated_at": task.get("updated_at"),
            }
        )

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i["client_name"].lower()
            or search_lower in i["project_name"].lower()
            or search_lower in i["step_name"].lower()
        ]

    if client_ids:
        items = [i for i in items if i["client_id"] in client_ids]
    if project_ids:
        items = [i for i in items if i["project_id"] in project_ids]
    if statuses:
        items = [i for i in items if i["status"] in statuses]

    unique_clients = set(i["client_id"] for i in items)

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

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
        "summary": {"total_tasks": total, "total_clients": len(unique_clients)},
    }


def get_worklist_hierarchical(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None,
    clients_per_page: int = 10,
) -> dict:
    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    enriched_tasks = []
    for task in tasks:
        ctx = _get_task_context(store, task)
        enriched_tasks.append(
            {
                "task_id": task["id"],
                "task_name": task["task_name"],
                "status": task["status"],
                "step_id": task["step_id"],
                "step_name": ctx["step_name"],
                "project_id": ctx["project_id"],
                "project_name": ctx["project_name"],
                "client_id": ctx["client_id"],
                "client_name": ctx["client_name"],
            }
        )

    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t
            for t in enriched_tasks
            if search_lower in t["client_name"].lower()
            or search_lower in t["project_name"].lower()
            or search_lower in t["step_name"].lower()
        ]

    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t["client_id"] in client_ids]
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t["project_id"] in project_ids]
    if statuses:
        enriched_tasks = [t for t in enriched_tasks if t["status"] in statuses]

    clients_dict: dict[str, dict] = {}
    for task in enriched_tasks:
        cid = task["client_id"]
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": task["client_name"],
                "projects": {},
            }

        pid = task["project_id"]
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": task["project_name"],
                "steps": {},
            }

        sid = task["step_id"]
        if sid not in clients_dict[cid]["projects"][pid]["steps"]:
            clients_dict[cid]["projects"][pid]["steps"][sid] = {
                "step_id": sid,
                "step_name": task["step_name"],
                "tasks": [],
            }

        clients_dict[cid]["projects"][pid]["steps"][sid]["tasks"].append(
            {
                "task_id": task["task_id"],
                "task_name": task["task_name"],
                "status": task["status"],
            }
        )

    clients_list = []
    for client_data in clients_dict.values():
        projects_list = []
        total_client_tasks = 0
        for proj_data in client_data["projects"].values():
            steps_list = list(proj_data["steps"].values())
            proj_task_count = sum(len(s["tasks"]) for s in steps_list)
            total_client_tasks += proj_task_count
            projects_list.append(
                {
                    "project_id": proj_data["project_id"],
                    "project_name": proj_data["project_name"],
                    "step_count": len(steps_list),
                    "task_count": proj_task_count,
                    "steps": steps_list,
                }
            )
        clients_list.append(
            {
                "client_id": client_data["client_id"],
                "client_name": client_data["client_name"],
                "project_count": len(projects_list),
                "task_count": total_client_tasks,
                "projects": projects_list,
            }
        )

    clients_list.sort(key=lambda c: c["client_name"])
    clients_list = clients_list[:clients_per_page]

    total_tasks = len(enriched_tasks)

    return {
        "clients": clients_list,
        "summary": {"total_tasks": total_tasks, "total_clients": len(clients_dict)},
    }


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    client_ids = set()
    project_ids = set()
    for task in tasks:
        ctx = _get_task_context(store, task)
        client_ids.add(ctx["client_id"])
        project_ids.add(ctx["project_id"])

    clients = [
        {"id": c["id"], "name": c["client_name"]}
        for c in store["clients"].values()
        if c["id"] in client_ids
    ]

    projects = []
    for p in store["projects"].values():
        if p["id"] in project_ids:
            projects.append(
                {"id": p["id"], "name": p["project_name"], "client_id": p["client_id"]}
            )

    statuses = [
        {"value": "review", "label": "Review"},
        {"value": "approval", "label": "Approval"},
        {"value": "input_required", "label": "Input Required"},
        {"value": "completed", "label": "Completed"},
    ]

    return {"clients": clients, "projects": projects, "statuses": statuses}


def get_task(
    store: dict[str, Any], task_id: str, user_id: str
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    ctx = _get_task_context(store, task)
    return {
        "id": task["id"],
        "task_name": task["task_name"],
        "status": task["status"],
        "step_id": task["step_id"],
        "step_name": ctx["step_name"],
        "phase_description": ctx["phase_description"],
        "project_id": ctx["project_id"],
        "project_name": ctx["project_name"],
        "client_id": ctx["client_id"],
        "client_name": ctx["client_name"],
        "assigned_user_id": task["assigned_user_id"],
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at"),
    }


def mark_task_completed(
    store: dict[str, Any], task_id: str, user_id: str
) -> Union[dict, str, None]:
    task = store["tasks"].get(task_id)
    if not task or task.get("assigned_user_id") != user_id:
        return None

    if task["status"] == "completed":
        return "already_completed"

    previous_status = task["status"]
    task["status"] = "completed"
    task["updated_at"] = datetime.utcnow()

    activity_id = str(uuid.uuid4())
    ctx = _get_task_context(store, task)
    store["activities"][activity_id] = {
        "id": activity_id,
        "user_id": user_id,
        "activity_type": "completed",
        "task_id": task_id,
        "task_name": task["task_name"],
        "project_name": ctx["project_name"],
        "client_name": ctx["client_name"],
        "previous_status": previous_status,
        "new_status": "completed",
        "timestamp": datetime.utcnow(),
    }

    return get_task(store, task_id, user_id)


def get_clients(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    client_task_counts: dict[str, int] = {}
    client_project_ids: dict[str, set] = {}

    for task in tasks:
        ctx = _get_task_context(store, task)
        cid = ctx["client_id"]
        pid = ctx["project_id"]
        if cid:
            client_task_counts[cid] = client_task_counts.get(cid, 0) + 1
            if cid not in client_project_ids:
                client_project_ids[cid] = set()
            client_project_ids[cid].add(pid)

    items = []
    for client in store["clients"].values():
        if client["id"] in client_task_counts:
            items.append(
                {
                    "id": client["id"],
                    "client_name": client["client_name"],
                    "project_count": len(client_project_ids.get(client["id"], set())),
                    "task_count": client_task_counts.get(client["id"], 0),
                }
            )

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["client_name"].lower()]

    items.sort(key=lambda i: i["client_name"])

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


def get_client(
    store: dict[str, Any], client_id: str, user_id: str
) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None

    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    user_project_ids = set()
    task_count = 0
    for task in tasks:
        ctx = _get_task_context(store, task)
        if ctx["client_id"] == client_id:
            user_project_ids.add(ctx["project_id"])
            task_count += 1

    if task_count == 0:
        return None

    projects = []
    for project in store["projects"].values():
        if project["id"] in user_project_ids:
            step_ids = set()
            proj_task_count = 0
            for task in tasks:
                step = store["steps"].get(task["step_id"], {})
                if step.get("project_id") == project["id"]:
                    step_ids.add(task["step_id"])
                    proj_task_count += 1
            projects.append(
                {
                    "id": project["id"],
                    "project_name": project["project_name"],
                    "client_id": client_id,
                    "client_name": client["client_name"],
                    "step_count": len(step_ids),
                    "task_count": proj_task_count,
                }
            )

    return {
        "id": client["id"],
        "client_name": client["client_name"],
        "project_count": len(projects),
        "task_count": task_count,
        "projects": projects,
        "created_at": client.get("created_at"),
        "updated_at": client.get("updated_at"),
    }


def get_projects(
    store: dict[str, Any],
    user_id: str,
    client_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    project_task_counts: dict[str, int] = {}
    project_step_ids: dict[str, set] = {}

    for task in tasks:
        ctx = _get_task_context(store, task)
        pid = ctx["project_id"]
        if pid:
            project_task_counts[pid] = project_task_counts.get(pid, 0) + 1
            if pid not in project_step_ids:
                project_step_ids[pid] = set()
            project_step_ids[pid].add(task["step_id"])

    items = []
    for project in store["projects"].values():
        if project["id"] in project_task_counts:
            client = store["clients"].get(project["client_id"], {})
            items.append(
                {
                    "id": project["id"],
                    "project_name": project["project_name"],
                    "client_id": project["client_id"],
                    "client_name": client.get("client_name", ""),
                    "step_count": len(project_step_ids.get(project["id"], set())),
                    "task_count": project_task_counts.get(project["id"], 0),
                }
            )

    if client_id:
        items = [i for i in items if i["client_id"] == client_id]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["project_name"].lower()]

    items.sort(key=lambda i: i["project_name"])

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


def get_project(
    store: dict[str, Any], project_id: str, user_id: str
) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project["client_id"], {})

    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    step_task_counts: dict[str, int] = {}
    user_step_ids = set()
    task_count = 0

    for task in tasks:
        step = store["steps"].get(task["step_id"], {})
        if step.get("project_id") == project_id:
            sid = task["step_id"]
            step_task_counts[sid] = step_task_counts.get(sid, 0) + 1
            user_step_ids.add(sid)
            task_count += 1

    if task_count == 0:
        return None

    steps = []
    for step in store["steps"].values():
        if step["id"] in user_step_ids:
            steps.append(
                {
                    "id": step["id"],
                    "step_name": step["step_name"],
                    "phase_description": step.get("phase_description"),
                    "task_count": step_task_counts.get(step["id"], 0),
                }
            )

    return {
        "id": project["id"],
        "project_name": project["project_name"],
        "client_id": project["client_id"],
        "client_name": client.get("client_name", ""),
        "step_count": len(steps),
        "task_count": task_count,
        "steps": steps,
        "created_at": project.get("created_at"),
        "updated_at": project.get("updated_at"),
    }


def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if user:
        return {
            "id": user["id"],
            "user_name": user["user_name"],
            "role": user["role"],
            "avatar_url": user.get("avatar_url"),
            "email": user.get("email"),
        }
    return {
        "id": user_id,
        "user_name": "Matthew Hogger",
        "role": "Solution Architect",
        "avatar_url": None,
        "email": "matthew.hogger@example.com",
    }


def get_dashboard_stats(store: dict[str, Any], user_id: str) -> dict:
    tasks = [
        t for t in store["tasks"].values() if t.get("assigned_user_id") == user_id
    ]

    total = len(tasks)

    by_status = {"review": 0, "approval": 0, "input_required": 0, "completed": 0}
    for task in tasks:
        status = task.get("status")
        if status in by_status:
            by_status[status] += 1

    client_counts: dict[str, dict] = {}
    for task in tasks:
        ctx = _get_task_context(store, task)
        cid = ctx["client_id"]
        cname = ctx["client_name"]
        if cid not in client_counts:
            client_counts[cid] = {"client_id": cid, "client_name": cname, "task_count": 0}
        client_counts[cid]["task_count"] += 1

    by_client = list(client_counts.values())

    completed = by_status["completed"]
    completion_rate = (completed / total * 100) if total > 0 else 0.0

    return {
        "total_tasks": total,
        "tasks_by_status": by_status,
        "tasks_by_client": by_client,
        "completion_rate": round(completion_rate, 2),
        "overdue_tasks": 0,
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = [
        a for a in store["activities"].values() if a.get("user_id") == user_id
    ]

    activities.sort(key=lambda a: a.get("timestamp", datetime.min), reverse=True)

    return {"activities": activities[:limit]}


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = [
        f for f in store["favorites"].values() if f.get("user_id") == user_id
    ]

    if item_type:
        favorites = [f for f in favorites if f.get("item_type") == item_type]

    favorites.sort(key=lambda f: f.get("created_at", datetime.min), reverse=True)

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


def add_favorite(
    store: dict[str, Any], user_id: str, data: AddFavoriteRequest
) -> Union[dict, str]:
    item_type = data.item_type
    item_id = data.item_id

    item_name = ""
    client_name = None

    if item_type == "client":
        client = store["clients"].get(item_id)
        if not client:
            return "item_not_found"
        item_name = client["client_name"]
    elif item_type == "project":
        project = store["projects"].get(item_id)
        if not project:
            return "item_not_found"
        item_name = project["project_name"]
        client = store["clients"].get(project["client_id"], {})
        client_name = client.get("client_name")
    elif item_type == "task":
        task = store["tasks"].get(item_id)
        if not task:
            return "item_not_found"
        item_name = task["task_name"]
        ctx = _get_task_context(store, task)
        client_name = ctx["client_name"]

    for fav in store["favorites"].values():
        if (
            fav.get("user_id") == user_id
            and fav.get("item_type") == item_type
            and fav.get("item_id") == item_id
        ):
            return "already_favorited"

    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "item_type": item_type,
        "item_id": item_id,
        "item_name": item_name,
        "client_name": client_name,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite

    return favorite


def remove_favorite(
    store: dict[str, Any], favorite_id: str, user_id: str
) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


def get_marketplace_items(
    store: dict[str, Any],
    category: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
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

    sort_field = sort_by
    if sort_by == "popularity":
        sort_field = "popularity_score"

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_field) or 0, reverse=reverse)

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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return

    now = datetime.utcnow()

    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "user_name": "Matthew Hogger",
        "email": "matthew.hogger@example.com",
        "role": "Solution Architect",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }

    clients_data = [
        {"id": "c1000000-0000-0000-0000-000000000001", "client_name": "Acme Corporation"},
        {"id": "c1000000-0000-0000-0000-000000000002", "client_name": "Global Industries"},
        {"id": "c1000000-0000-0000-0000-000000000003", "client_name": "Tech Innovations"},
    ]
    for c in clients_data:
        store["clients"][c["id"]] = {**c, "created_at": now, "updated_at": now}

    projects_data = [
        {"id": "p1000000-0000-0000-0000-000000000001", "project_name": "ERP Implementation", "client_id": "c1000000-0000-0000-0000-000000000001"},
        {"id": "p1000000-0000-0000-0000-000000000002", "project_name": "Cloud Migration", "client_id": "c1000000-0000-0000-0000-000000000001"},
        {"id": "p1000000-0000-0000-0000-000000000003", "project_name": "Data Analytics Platform", "client_id": "c1000000-0000-0000-0000-000000000002"},
        {"id": "p1000000-0000-0000-0000-000000000004", "project_name": "Mobile App Development", "client_id": "c1000000-0000-0000-0000-000000000003"},
    ]
    for p in projects_data:
        store["projects"][p["id"]] = {**p, "created_at": now, "updated_at": now}

    steps_data = [
        {"id": "s1000000-0000-0000-0000-000000000001", "step_name": "Requirements Gathering", "project_id": "p1000000-0000-0000-0000-000000000001", "phase_description": "Initial phase for gathering requirements"},
        {"id": "s1000000-0000-0000-0000-000000000002", "step_name": "System Design", "project_id": "p1000000-0000-0000-0000-000000000001", "phase_description": "Design the system architecture"},
        {"id": "s1000000-0000-0000-0000-000000000003", "step_name": "Infrastructure Setup", "project_id": "p1000000-0000-0000-0000-000000000002", "phase_description": "Set up cloud infrastructure"},
        {"id": "s1000000-0000-0000-0000-000000000004", "step_name": "Data Modeling", "project_id": "p1000000-0000-0000-0000-000000000003", "phase_description": "Create data models"},
        {"id": "s1000000-0000-0000-0000-000000000005", "step_name": "UI/UX Design", "project_id": "p1000000-0000-0000-0000-000000000004", "phase_description": "Design user interface"},
        {"id": "s1000000-0000-0000-0000-000000000006", "step_name": "Backend Development", "project_id": "p1000000-0000-0000-0000-000000000004", "phase_description": "Develop backend services"},
    ]
    for s in steps_data:
        store["steps"][s["id"]] = {**s, "created_at": now, "updated_at": now}

    tasks_data = [
        {"id": "t1000000-0000-0000-0000-000000000001", "task_name": "Review business requirements document", "step_id": "s1000000-0000-0000-0000-000000000001", "assigned_user_id": user_id, "status": "review"},
        {"id": "t1000000-0000-0000-0000-000000000002", "task_name": "Approve stakeholder signoff", "step_id": "s1000000-0000-0000-0000-000000000001", "assigned_user_id": user_id, "status": "approval"},
        {"id": "t1000000-0000-0000-0000-000000000003", "task_name": "Complete technical specifications", "step_id": "s1000000-0000-0000-0000-000000000002", "assigned_user_id": user_id, "status": "input_required"},
        {"id": "t1000000-0000-0000-0000-000000000004", "task_name": "Review architecture diagram", "step_id": "s1000000-0000-0000-0000-000000000002", "assigned_user_id": user_id, "status": "review"},
        {"id": "t1000000-0000-0000-0000-000000000005", "task_name": "Configure AWS VPC", "step_id": "s1000000-0000-0000-0000-000000000003", "assigned_user_id": user_id, "status": "completed"},
        {"id": "t1000000-0000-0000-0000-000000000006", "task_name": "Set up Kubernetes cluster", "step_id": "s1000000-0000-0000-0000-000000000003", "assigned_user_id": user_id, "status": "input_required"},
        {"id": "t1000000-0000-0000-0000-000000000007", "task_name": "Review data schema", "step_id": "s1000000-0000-0000-0000-000000000004", "assigned_user_id": user_id, "status": "review"},
        {"id": "t1000000-0000-0000-0000-000000000008", "task_name": "Approve ETL pipeline design", "step_id": "s1000000-0000-0000-0000-000000000004", "assigned_user_id": user_id, "status": "approval"},
        {"id": "t1000000-0000-0000-0000-000000000009", "task_name": "Review wireframes", "step_id": "s1000000-0000-0000-0000-000000000005", "assigned_user_id": user_id, "status": "review"},
        {"id": "t1000000-0000-0000-0000-000000000010", "task_name": "Approve API contracts", "step_id": "s1000000-0000-0000-0000-000000000006", "assigned_user_id": user_id, "status": "approval"},
    ]
    for t in tasks_data:
        store["tasks"][t["id"]] = {**t, "created_at": now, "updated_at": now}

    marketplace_items_data = [
        {"id": "m1000000-0000-0000-0000-000000000001", "name": "Project Kickoff Template", "category": "template", "description": "Standard template for project kickoff documentation", "detailed_description": "Comprehensive template including project charter, stakeholder analysis, and initial timeline.", "icon_url": None, "popularity_score": 150, "version": "2.1.0", "author": "Internal Tools Team", "tags": ["project", "kickoff", "documentation"]},
        {"id": "m1000000-0000-0000-0000-000000000002", "name": "Data Migration Accelerator", "category": "accelerator", "description": "Speeds up data migration between systems", "detailed_description": "Pre-built scripts and validation tools for common data migration scenarios.", "icon_url": None, "popularity_score": 230, "version": "3.0.0", "author": "Data Engineering Team", "tags": ["data", "migration", "ETL"]},
        {"id": "m1000000-0000-0000-0000-000000000003", "name": "Code Quality Scanner", "category": "tool", "description": "Automated code quality and security scanning", "detailed_description": "Integrates with CI/CD pipelines to scan for code quality issues and security vulnerabilities.", "icon_url": None, "popularity_score": 180, "version": "1.5.2", "author": "DevOps Team", "tags": ["code", "quality", "security"]},
        {"id": "m1000000-0000-0000-0000-000000000004", "name": "Salesforce Connector", "category": "connector", "description": "Pre-built integration with Salesforce CRM", "detailed_description": "Enables seamless data synchronization between internal systems and Salesforce.", "icon_url": None, "popularity_score": 95, "version": "4.2.1", "author": "Integration Team", "tags": ["salesforce", "CRM", "integration"]},
        {"id": "m1000000-0000-0000-0000-000000000005", "name": "Sprint Planning Template", "category": "template", "description": "Agile sprint planning documentation template", "detailed_description": "Includes user story templates, sprint backlog format, and velocity tracking.", "icon_url": None, "popularity_score": 120, "version": "1.0.0", "author": "Agile CoE", "tags": ["agile", "sprint", "planning"]},
    ]
    for m in marketplace_items_data:
        store["marketplace_items"][m["id"]] = {**m, "created_at": now, "updated_at": now}