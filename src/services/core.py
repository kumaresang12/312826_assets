import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ClientCreateRequest,
    ClientUpdateRequest,
    ProjectCreateRequest,
    ProjectUpdateRequest,
    FavoriteCreateRequest,
)


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else "Unknown"


def _get_project_info(store: dict[str, Any], project_id: str) -> tuple[str, str, str]:
    project = store["projects"].get(project_id)
    if not project:
        return "Unknown", "", ""
    client_name = _get_client_name(store, project["client_id"])
    return project["name"], project["client_id"], client_name


def _get_journey_info(store: dict[str, Any], journey_id: str) -> tuple[str, str]:
    journey = store["journeys"].get(journey_id)
    if not journey:
        return "Unknown", ""
    return journey["name"], journey["project_id"]


def _get_step_info(store: dict[str, Any], step_id: str) -> tuple[str, str]:
    step = store["steps"].get(step_id)
    if not step:
        return "Unknown", ""
    return step["name"], step["journey_id"]


def _count_projects_for_client(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p["client_id"] == client_id)


def _count_journeys_for_project(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for j in store["journeys"].values() if j["project_id"] == project_id)


def _count_steps_for_journey(store: dict[str, Any], journey_id: str) -> int:
    return sum(1 for s in store["steps"].values() if s["journey_id"] == journey_id)


def _count_tasks_for_project(store: dict[str, Any], project_id: str) -> int:
    journey_ids = {j["id"] for j in store["journeys"].values() if j["project_id"] == project_id}
    step_ids = {s["id"] for s in store["steps"].values() if s["journey_id"] in journey_ids}
    return sum(1 for t in store["tasks"].values() if t["step_id"] in step_ids)


def _build_task_response(store: dict[str, Any], task: dict) -> dict:
    step_name, journey_id = _get_step_info(store, task["step_id"])
    journey_name, project_id = _get_journey_info(store, journey_id) if journey_id else ("", "")
    project_name, client_id, client_name = _get_project_info(store, project_id) if project_id else ("", "", "")
    
    return {
        "id": task["id"],
        "client_id": client_id,
        "client_name": client_name,
        "project_id": project_id,
        "project_name": project_name,
        "journey_id": journey_id or None,
        "journey_name": journey_name or None,
        "step_id": task["step_id"],
        "step_name": step_name,
        "task_type": task["task_type"],
        "status": task["status"],
        "assigned_at": task["assigned_at"],
        "completed_at": task.get("completed_at"),
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def get_worklist_tasks(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: list[str] = None,
    project_id: list[str] = None,
    task_type: list[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    enriched_tasks = []
    for task in tasks:
        step_name, journey_id = _get_step_info(store, task["step_id"])
        if not journey_id:
            continue
        journey_name, proj_id = _get_journey_info(store, journey_id)
        if not proj_id:
            continue
        project_name, cli_id, client_name = _get_project_info(store, proj_id)
        if not cli_id:
            continue
        
        enriched = {
            **task,
            "step_name": step_name,
            "journey_id": journey_id,
            "journey_name": journey_name,
            "project_id": proj_id,
            "project_name": project_name,
            "client_id": cli_id,
            "client_name": client_name,
        }
        enriched_tasks.append(enriched)
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if search_lower in t["client_name"].lower()
            or search_lower in t["project_name"].lower()
            or search_lower in t["step_name"].lower()
            or search_lower in t["task_type"].lower()
        ]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t["client_id"] in client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t["project_id"] in project_id]
    
    if task_type:
        enriched_tasks = [t for t in enriched_tasks if t["task_type"] in task_type]
    
    if status:
        enriched_tasks = [t for t in enriched_tasks if t["status"] == status]
    
    sort_key = sort_by if sort_by in ["client_name", "project_name", "step_name", "task_type", "assigned_at"] else "assigned_at"
    reverse = order == "desc"
    enriched_tasks.sort(key=lambda t: t.get(sort_key) or "", reverse=reverse)
    
    total = len(enriched_tasks)
    start = (page - 1) * page_size
    paginated = enriched_tasks[start:start + page_size]
    
    items = [_build_task_response(store, t) for t in paginated]
    
    return {
        "items": items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_worklist_tasks_grouped(
    store: dict[str, Any],
    user_id: str,
    search: str = None,
    client_id: list[str] = None,
    project_id: list[str] = None,
    task_type: list[str] = None,
    clients_per_page: int = 10,
) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    enriched_tasks = []
    for task in tasks:
        step_name, journey_id = _get_step_info(store, task["step_id"])
        if not journey_id:
            continue
        journey_name, proj_id = _get_journey_info(store, journey_id)
        if not proj_id:
            continue
        project_name, cli_id, client_name = _get_project_info(store, proj_id)
        if not cli_id:
            continue
        
        enriched = {
            **task,
            "step_name": step_name,
            "journey_id": journey_id,
            "journey_name": journey_name,
            "project_id": proj_id,
            "project_name": project_name,
            "client_id": cli_id,
            "client_name": client_name,
        }
        enriched_tasks.append(enriched)
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if search_lower in t["client_name"].lower()
            or search_lower in t["project_name"].lower()
            or search_lower in t["step_name"].lower()
            or search_lower in t["task_type"].lower()
        ]
    
    if client_id:
        enriched_tasks = [t for t in enriched_tasks if t["client_id"] in client_id]
    
    if project_id:
        enriched_tasks = [t for t in enriched_tasks if t["project_id"] in project_id]
    
    if task_type:
        enriched_tasks = [t for t in enriched_tasks if t["task_type"] in task_type]
    
    clients_dict = {}
    for task in enriched_tasks:
        cli_id = task["client_id"]
        if cli_id not in clients_dict:
            clients_dict[cli_id] = {
                "client_id": cli_id,
                "client_name": task["client_name"],
                "projects": {},
            }
        
        proj_id = task["project_id"]
        if proj_id not in clients_dict[cli_id]["projects"]:
            clients_dict[cli_id]["projects"][proj_id] = {
                "project_id": proj_id,
                "project_name": task["project_name"],
                "tasks": [],
                "step_ids": set(),
            }
        
        clients_dict[cli_id]["projects"][proj_id]["tasks"].append({
            "id": task["id"],
            "step_id": task["step_id"],
            "step_name": task["step_name"],
            "task_type": task["task_type"],
            "status": task["status"],
            "assigned_at": task["assigned_at"],
        })
        clients_dict[cli_id]["projects"][proj_id]["step_ids"].add(task["step_id"])
    
    grouped_clients = []
    for cli_id, cli_data in list(clients_dict.items())[:clients_per_page]:
        projects = []
        total_client_tasks = 0
        for proj_id, proj_data in cli_data["projects"].items():
            task_count = len(proj_data["tasks"])
            total_client_tasks += task_count
            projects.append({
                "project_id": proj_id,
                "project_name": proj_data["project_name"],
                "step_count": len(proj_data["step_ids"]),
                "task_count": task_count,
                "tasks": proj_data["tasks"],
            })
        
        grouped_clients.append({
            "client_id": cli_id,
            "client_name": cli_data["client_name"],
            "project_count": len(projects),
            "task_count": total_client_tasks,
            "projects": projects,
        })
    
    return {
        "clients": grouped_clients,
        "total_tasks": len(enriched_tasks),
        "total_clients": len(clients_dict),
    }


def get_worklist_task(store: dict[str, Any], user_id: str, task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task["assigned_user_id"] != user_id:
        return None
    return _build_task_response(store, task)


def update_task_status(store: dict[str, Any], user_id: str, task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task["assigned_user_id"] != user_id:
        return None
    
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    
    if status == "completed":
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    
    return _build_task_response(store, task)


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    client_ids = set()
    project_ids = set()
    task_types = set()
    
    for task in tasks:
        step_name, journey_id = _get_step_info(store, task["step_id"])
        if not journey_id:
            continue
        journey_name, proj_id = _get_journey_info(store, journey_id)
        if not proj_id:
            continue
        project_name, cli_id, client_name = _get_project_info(store, proj_id)
        if not cli_id:
            continue
        
        client_ids.add(cli_id)
        project_ids.add(proj_id)
        task_types.add(task["task_type"])
    
    clients = [
        {"id": cli_id, "name": _get_client_name(store, cli_id)}
        for cli_id in client_ids
    ]
    
    projects = []
    for proj_id in project_ids:
        project = store["projects"].get(proj_id)
        if project:
            projects.append({"id": proj_id, "name": project["name"]})
    
    return {
        "clients": clients,
        "projects": projects,
        "task_types": list(task_types),
    }


def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower()]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for client in paginated:
        result_items.append({
            **client,
            "project_count": _count_projects_for_client(store, client["id"]),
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


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return {
        **client,
        "project_count": _count_projects_for_client(store, client_id),
    }


def create_client(store: dict[str, Any], data: ClientCreateRequest) -> Optional[dict]:
    for existing in store["clients"].values():
        if existing["name"].lower() == data.name.lower():
            return None
    
    now = datetime.utcnow()
    client_id = str(uuid.uuid4())
    client = {
        "id": client_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client_id] = client
    return {**client, "project_count": 0}


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        client[field] = value
    client["updated_at"] = datetime.utcnow()
    
    return {
        **client,
        "project_count": _count_projects_for_client(store, client_id),
    }


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    
    if _count_projects_for_client(store, client_id) > 0:
        return "has_projects"
    
    del store["clients"][client_id]
    return "deleted"


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower()]
    
    if client_id:
        items = [i for i in items if i["client_id"] == client_id]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    sort_key = sort_by if sort_by in ["name", "created_at", "updated_at"] else "created_at"
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for project in paginated:
        client_name = _get_client_name(store, project["client_id"])
        result_items.append({
            **project,
            "client_name": client_name,
            "journey_count": _count_journeys_for_project(store, project["id"]),
            "task_count": _count_tasks_for_project(store, project["id"]),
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


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client_name = _get_client_name(store, project["client_id"])
    journeys = [
        {
            "id": j["id"],
            "name": j["name"],
            "step_count": _count_steps_for_journey(store, j["id"]),
        }
        for j in store["journeys"].values()
        if j["project_id"] == project_id
    ]
    
    return {
        **project,
        "client_name": client_name,
        "journeys": journeys,
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    now = datetime.utcnow()
    project_id = str(uuid.uuid4())
    project = {
        "id": project_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    
    client_name = _get_client_name(store, data.client_id)
    return {
        **project,
        "client_name": client_name,
        "journey_count": 0,
        "task_count": 0,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    
    client_name = _get_client_name(store, project["client_id"])
    return {
        **project,
        "client_name": client_name,
        "journey_count": _count_journeys_for_project(store, project_id),
        "task_count": _count_tasks_for_project(store, project_id),
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    
    journey_ids = [j["id"] for j in store["journeys"].values() if j["project_id"] == project_id]
    step_ids = [s["id"] for s in store["steps"].values() if s["journey_id"] in journey_ids]
    task_ids = [t["id"] for t in store["tasks"].values() if t["step_id"] in step_ids]
    
    for task_id in task_ids:
        del store["tasks"][task_id]
    for step_id in step_ids:
        del store["steps"][step_id]
    for journey_id in journey_ids:
        del store["journeys"][journey_id]
    del store["projects"][project_id]
    
    return True


def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    
    pending_tasks = sum(1 for t in tasks if t["status"] == "pending")
    
    today = datetime.utcnow().date()
    week_ago = today - timedelta(days=7)
    
    completed_today = sum(
        1 for t in tasks
        if t["status"] == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    
    completed_week = sum(
        1 for t in tasks
        if t["status"] == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() >= week_ago
    )
    
    project_ids = set()
    for task in tasks:
        step_name, journey_id = _get_step_info(store, task["step_id"])
        if journey_id:
            journey_name, proj_id = _get_journey_info(store, journey_id)
            if proj_id:
                project = store["projects"].get(proj_id)
                if project and project["status"] == "active":
                    project_ids.add(proj_id)
    
    tasks_by_type = {"review": 0, "approval": 0, "input_required": 0}
    for task in tasks:
        if task["status"] == "pending":
            tasks_by_type[task["task_type"]] = tasks_by_type.get(task["task_type"], 0) + 1
    
    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "completed_tasks_week": completed_week,
        "active_projects": len(project_ids),
        "clients_count": len(store["clients"]),
        "tasks_by_type": tasks_by_type,
    }


def get_recent_tasks(store: dict[str, Any], user_id: str, limit: int = 5) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assigned_user_id"] == user_id]
    tasks.sort(key=lambda t: t.get("assigned_at") or "", reverse=True)
    
    recent = tasks[:limit]
    items = [_build_task_response(store, t) for t in recent]
    
    return {"items": items}


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [f for f in store["favorites"].values() if f["user_id"] == user_id]
    
    if item_type:
        items = [f for f in items if f["item_type"] == item_type]
    
    items.sort(key=lambda f: f.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for fav in paginated:
        item_name = ""
        client_name = None
        project_name = None
        
        if fav["item_type"] == "project":
            project = store["projects"].get(fav["item_id"])
            if project:
                item_name = project["name"]
                client_name = _get_client_name(store, project["client_id"])
        elif fav["item_type"] == "journey":
            journey = store["journeys"].get(fav["item_id"])
            if journey:
                item_name = journey["name"]
                project = store["projects"].get(journey["project_id"])
                if project:
                    project_name = project["name"]
                    client_name = _get_client_name(store, project["client_id"])
        elif fav["item_type"] == "step":
            step = store["steps"].get(fav["item_id"])
            if step:
                item_name = step["name"]
                journey = store["journeys"].get(step["journey_id"])
                if journey:
                    project = store["projects"].get(journey["project_id"])
                    if project:
                        project_name = project["name"]
                        client_name = _get_client_name(store, project["client_id"])
        
        result_items.append({
            "id": fav["id"],
            "item_type": fav["item_type"],
            "item_id": fav["item_id"],
            "item_name": item_name,
            "client_name": client_name,
            "project_name": project_name,
            "created_at": fav["created_at"],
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


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest):
    item_exists = False
    if data.item_type == "project":
        item_exists = data.item_id in store["projects"]
    elif data.item_type == "journey":
        item_exists = data.item_id in store["journeys"]
    elif data.item_type == "step":
        item_exists = data.item_id in store["steps"]
    
    if not item_exists:
        return "not_found"
    
    for fav in store["favorites"].values():
        if (
            fav["user_id"] == user_id
            and fav["item_type"] == data.item_type
            and fav["item_id"] == data.item_id
        ):
            return "duplicate"
    
    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    item_name = ""
    client_name = None
    project_name = None
    
    if data.item_type == "project":
        project = store["projects"].get(data.item_id)
        if project:
            item_name = project["name"]
            client_name = _get_client_name(store, project["client_id"])
    elif data.item_type == "journey":
        journey = store["journeys"].get(data.item_id)
        if journey:
            item_name = journey["name"]
            project = store["projects"].get(journey["project_id"])
            if project:
                project_name = project["name"]
                client_name = _get_client_name(store, project["client_id"])
    elif data.item_type == "step":
        step = store["steps"].get(data.item_id)
        if step:
            item_name = step["name"]
            journey = store["journeys"].get(step["journey_id"])
            if journey:
                project = store["projects"].get(journey["project_id"])
                if project:
                    project_name = project["name"]
                    client_name = _get_client_name(store, project["client_id"])
    
    favorite = {
        "id": fav_id,
        "user_id": user_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite
    
    return {
        "id": fav_id,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "client_name": client_name,
        "project_name": project_name,
        "created_at": now,
    }


def remove_favorite(store: dict[str, Any], user_id: str, favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav["user_id"] != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i["name"].lower()
            or search_lower in i.get("short_description", "").lower()
        ]
    
    if category:
        items = [i for i in items if i["category"] == category]
    
    if sort_by == "popularity":
        sort_key = "popularity_score"
    elif sort_by == "name":
        sort_key = "name"
    else:
        sort_key = "created_at"
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_key) or "", reverse=reverse)
    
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


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["clients"]:
        return
    
    now = datetime.utcnow()
    default_user_id = "00000000-0000-0000-0000-000000000001"
    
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
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=30),
    }
    
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Finance Inc",
        "description": "Leading financial services company",
        "industry": "Finance",
        "logo_url": None,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "HealthCare Plus",
        "description": "Healthcare management solutions",
        "industry": "Healthcare",
        "logo_url": None,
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
        "client_id": client1_id,
        "name": "Digital Transformation Initiative",
        "description": "Enterprise-wide digital transformation project",
        "status": "active",
        "created_at": now - timedelta(days=80),
        "updated_at": now - timedelta(days=5),
    }
    
    store["projects"][project2_id] = {
        "id": project2_id,
        "client_id": client1_id,
        "name": "Cloud Migration",
        "description": "Migration of legacy systems to cloud infrastructure",
        "status": "active",
        "created_at": now - timedelta(days=50),
        "updated_at": now - timedelta(days=3),
    }
    
    store["projects"][project3_id] = {
        "id": project3_id,
        "client_id": client2_id,
        "name": "Risk Assessment Platform",
        "description": "AI-powered risk assessment solution",
        "status": "active",
        "created_at": now - timedelta(days=40),
        "updated_at": now - timedelta(days=2),
    }
    
    store["projects"][project4_id] = {
        "id": project4_id,
        "client_id": client3_id,
        "name": "Patient Portal Redesign",
        "description": "Modern patient engagement portal",
        "status": "on_hold",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=7),
    }
    
    # Create journeys
    journey1_id = str(uuid.uuid4())
    journey2_id = str(uuid.uuid4())
    journey3_id = str(uuid.uuid4())
    
    store["journeys"][journey1_id] = {
        "id": journey1_id,
        "project_id": project1_id,
        "name": "Discovery Phase",
        "description": "Initial discovery and requirements gathering",
        "order_index": 0,
        "created_at": now - timedelta(days=75),
        "updated_at": now - timedelta(days=10),
    }
    
    store["journeys"][journey2_id] = {
        "id": journey2_id,
        "project_id": project1_id,
        "name": "Implementation Phase",
        "description": "Core implementation activities",
        "order_index": 1,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    
    store["journeys"][journey3_id] = {
        "id": journey3_id,
        "project_id": project3_id,
        "name": "Data Integration",
        "description": "Data source integration and validation",
        "order_index": 0,
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create steps
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "journey_id": journey1_id,
        "name": "Stakeholder Interviews",
        "description": "Conduct interviews with key stakeholders",
        "order_index": 0,
        "created_at": now - timedelta(days=70),
        "updated_at": now - timedelta(days=15),
    }
    
    store["steps"][step2_id] = {
        "id": step2_id,
        "journey_id": journey1_id,
        "name": "Requirements Documentation",
        "description": "Document functional and technical requirements",
        "order_index": 1,
        "created_at": now - timedelta(days=65),
        "updated_at": now - timedelta(days=10),
    }
    
    store["steps"][step3_id] = {
        "id": step3_id,
        "journey_id": journey2_id,
        "name": "Architecture Design",
        "description": "Design system architecture",
        "order_index": 0,
        "created_at": now - timedelta(days=55),
        "updated_at": now - timedelta(days=5),
    }
    
    store["steps"][step4_id] = {
        "id": step4_id,
        "journey_id": journey2_id,
        "name": "Development Sprint 1",
        "description": "First development sprint",
        "order_index": 1,
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }
    
    store["steps"][step5_id] = {
        "id": step5_id,
        "journey_id": journey3_id,
        "name": "Data Source Mapping",
        "description": "Map and validate data sources",
        "order_index": 0,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "assigned_user_id": default_user_id,
        "task_type": "review",
        "status": "pending",
        "assigned_at": now - timedelta(days=5),
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    store["tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step2_id,
        "assigned_user_id": default_user_id,
        "task_type": "approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=3),
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    store["tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step3_id,
        "assigned_user_id": default_user_id,
        "task_type": "input_required",
        "status": "pending",
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    store["tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step4_id,
        "assigned_user_id": default_user_id,
        "task_type": "review",
        "status": "completed",
        "assigned_at": now - timedelta(days=10),
        "completed_at": now,
        "created_at": now - timedelta(days=10),
        "updated_at": now,
    }
    
    store["tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step5_id,
        "assigned_user_id": default_user_id,
        "task_type": "approval",
        "status": "pending",
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "AI Document Analyzer",
        "category": "ai_starter",
        "short_description": "Automatically analyze and extract insights from documents",
        "full_description": "A powerful AI-driven tool that processes documents, extracts key information, and provides actionable insights. Supports PDF, Word, and image formats.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/ai-doc-analyzer",
        "popularity_score": 95,
        "features": ["OCR Support", "Multi-language", "Entity Extraction", "Summary Generation"],
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=10),
    }
    
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "category": "template",
        "short_description": "Pre-built project management dashboard with KPIs",
        "full_description": "A comprehensive dashboard template featuring real-time KPIs, progress tracking, resource allocation views, and customizable widgets.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/project-dashboard",
        "popularity_score": 87,
        "features": ["Real-time Updates", "Customizable Widgets", "Export to PDF", "Team Views"],
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=5),
    }
    
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Workflow Accelerator",
        "category": "accelerator",
        "short_description": "Speed up common workflow patterns by 10x",
        "full_description": "Pre-configured workflow patterns for common business processes including approvals, reviews, and handoffs. Reduces implementation time significantly.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/workflow-accelerator",
        "popularity_score": 78,
        "features": ["Pre-built Workflows", "Approval Chains", "Notifications", "Audit Trail"],
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=15),
    }
    
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Salesforce Connector",
        "category": "integration",
        "short_description": "Bi-directional sync with Salesforce CRM",
        "full_description": "Seamlessly integrate with Salesforce to sync contacts, opportunities, and custom objects. Supports real-time and batch synchronization.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/salesforce-connector",
        "popularity_score": 92,
        "features": ["Real-time Sync", "Custom Object Support", "Field Mapping", "Error Handling"],
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=3),
    }