import uuid
from datetime import datetime
from typing import Any, Optional, List
from src.database import get_store

CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "name": "John Doe",
        "role": "Senior Consultant",
        "email": "john.doe@example.com",
        "avatar_url": None,
    }


def _get_client_with_counts(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    projects = [p for p in store["projects"].values() if p["client_id"] == client_id]
    project_ids = [p["id"] for p in projects]
    task_count = sum(
        1 for t in store["tasks"].values()
        if _get_project_for_task(store, t["step_id"]) in project_ids
    )
    return {
        **client,
        "project_count": len(projects),
        "task_count": task_count,
    }


def _get_project_for_task(store: dict[str, Any], step_id: str) -> Optional[str]:
    step = store["steps"].get(step_id)
    return step["project_id"] if step else None


def _get_client_for_project(store: dict[str, Any], project_id: str) -> Optional[str]:
    project = store["projects"].get(project_id)
    return project["client_id"] if project else None


def get_clients(store: dict[str, Any], search: Optional[str] = None) -> List[dict]:
    clients = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c["name"].lower()]
    result = []
    for client in clients:
        client_data = _get_client_with_counts(store, client["id"])
        if client_data:
            result.append(client_data)
    return result


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client_data = _get_client_with_counts(store, client_id)
    if not client_data:
        return None
    projects = get_projects(store, client_id=client_id)
    return {
        **client_data,
        "projects": projects,
    }


def _get_project_with_counts(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    client = store["clients"].get(project["client_id"])
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    step_ids = [s["id"] for s in steps]
    task_count = sum(1 for t in store["tasks"].values() if t["step_id"] in step_ids)
    return {
        **project,
        "client_name": client["name"] if client else "",
        "step_count": len(steps),
        "task_count": task_count,
    }


def get_projects(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_id: Optional[str] = None,
) -> List[dict]:
    projects = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p["name"].lower()]
    if client_id:
        projects = [p for p in projects if p["client_id"] == client_id]
    result = []
    for project in projects:
        project_data = _get_project_with_counts(store, project["id"])
        if project_data:
            result.append(project_data)
    return result


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project_data = _get_project_with_counts(store, project_id)
    if not project_data:
        return None
    steps = get_steps_with_tasks(store, project_id=project_id)
    return {
        **project_data,
        "steps": steps,
    }


def _get_step_with_counts(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    project = store["projects"].get(step["project_id"])
    task_count = sum(1 for t in store["tasks"].values() if t["step_id"] == step_id)
    return {
        **step,
        "project_name": project["name"] if project else "",
        "task_count": task_count,
    }


def get_steps(
    store: dict[str, Any],
    search: Optional[str] = None,
    project_id: Optional[str] = None,
) -> List[dict]:
    steps = list(store["steps"].values())
    if search:
        search_lower = search.lower()
        steps = [s for s in steps if search_lower in s["name"].lower()]
    if project_id:
        steps = [s for s in steps if s["project_id"] == project_id]
    result = []
    for step in steps:
        step_data = _get_step_with_counts(store, step["id"])
        if step_data:
            result.append(step_data)
    return result


def get_steps_with_tasks(
    store: dict[str, Any],
    project_id: Optional[str] = None,
) -> List[dict]:
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id] if project_id else list(store["steps"].values())
    result = []
    for step in steps:
        tasks = [_build_task_response(store, t) for t in store["tasks"].values() if t["step_id"] == step["id"]]
        result.append({
            "id": step["id"],
            "name": step["name"],
            "phase_description": step.get("phase_description"),
            "project_id": step["project_id"],
            "task_count": len(tasks),
            "tasks": tasks,
        })
    return result


def _build_task_response(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task["step_id"], {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    can_complete = task["status"] in ["Review", "Input Required"]
    return {
        "id": task["id"],
        "name": task["name"],
        "step_id": task["step_id"],
        "step_name": step.get("name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("name", ""),
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
        "status": task["status"],
        "assigned_user_id": task["assigned_user_id"],
        "can_complete": can_complete,
        "created_at": task.get("created_at"),
        "updated_at": task.get("updated_at"),
    }


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    step_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if search_lower in t["name"].lower()]
    if step_id:
        tasks = [t for t in tasks if t["step_id"] == step_id]
    if status:
        tasks = [t for t in tasks if t["status"] == status]
    tasks.sort(key=lambda t: t.get("created_at") or datetime.min, reverse=True)
    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start:start + page_size]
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


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    response = _build_task_response(store, task)
    user = get_current_user(store)
    response["description"] = task.get("description")
    response["assigned_user"] = user
    return response


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    task["status"] = status
    task["updated_at"] = datetime.utcnow()
    return _build_task_response(store, task)


def complete_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    if task["status"] not in ["Review", "Input Required"]:
        return {"error": "Task cannot be marked as completed from current status"}
    task["status"] = "Completed"
    task["updated_at"] = datetime.utcnow()
    return _build_task_response(store, task)


def get_worklist(
    store: dict[str, Any],
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    step_ids: Optional[List[str]] = None,
    statuses: Optional[List[str]] = None,
    view: str = "hierarchical",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    tasks = list(store["tasks"].values())
    filtered_tasks = []
    for task in tasks:
        task_response = _build_task_response(store, task)
        if search:
            search_lower = search.lower()
            if not (
                search_lower in task_response["client_name"].lower()
                or search_lower in task_response["project_name"].lower()
                or search_lower in task_response["step_name"].lower()
            ):
                continue
        if client_ids and task_response["client_id"] not in client_ids:
            continue
        if project_ids and task_response["project_id"] not in project_ids:
            continue
        if step_ids and task_response["step_id"] not in step_ids:
            continue
        if statuses and task_response["status"] not in statuses:
            continue
        filtered_tasks.append(task_response)
    summary = _compute_summary(store, filtered_tasks)
    if view == "flat":
        total = len(filtered_tasks)
        start = (page - 1) * page_size
        paginated_tasks = filtered_tasks[start:start + page_size]
        return {
            "items": [],
            "flat_items": paginated_tasks,
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total,
                "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
            },
            "summary": summary,
        }
    client_map = {}
    for task in filtered_tasks:
        client_id = task["client_id"]
        project_id = task["project_id"]
        step_id = task["step_id"]
        if client_id not in client_map:
            client_map[client_id] = {"projects": {}}
        if project_id not in client_map[client_id]["projects"]:
            client_map[client_id]["projects"][project_id] = {"steps": {}}
        if step_id not in client_map[client_id]["projects"][project_id]["steps"]:
            client_map[client_id]["projects"][project_id]["steps"][step_id] = []
        client_map[client_id]["projects"][project_id]["steps"][step_id].append(task)
    items = []
    for client_id, client_data in client_map.items():
        client = store["clients"].get(client_id, {})
        projects_list = []
        for project_id, project_data in client_data["projects"].items():
            project = store["projects"].get(project_id, {})
            steps_list = []
            for step_id, step_tasks in project_data["steps"].items():
                step = store["steps"].get(step_id, {})
                steps_list.append({
                    "id": step.get("id", step_id),
                    "name": step.get("name", ""),
                    "phase_description": step.get("phase_description"),
                    "project_id": project_id,
                    "task_count": len(step_tasks),
                    "tasks": step_tasks,
                })
            project_task_count = sum(len(s["tasks"]) for s in steps_list)
            projects_list.append({
                "project": {
                    "id": project.get("id", project_id),
                    "name": project.get("name", ""),
                    "client_id": client_id,
                    "client_name": client.get("name", ""),
                    "step_count": len(steps_list),
                    "task_count": project_task_count,
                    "created_at": project.get("created_at"),
                    "updated_at": project.get("updated_at"),
                },
                "steps": steps_list,
                "is_expanded": False,
            })
        client_task_count = sum(p["project"]["task_count"] for p in projects_list)
        items.append({
            "client": {
                "id": client.get("id", client_id),
                "name": client.get("name", ""),
                "project_count": len(projects_list),
                "task_count": client_task_count,
                "created_at": client.get("created_at"),
                "updated_at": client.get("updated_at"),
            },
            "projects": projects_list,
            "is_expanded": len(items) == 0,
        })
    total_clients = len(items)
    start = (page - 1) * page_size
    paginated_items = items[start:start + page_size]
    return {
        "items": paginated_items,
        "flat_items": None,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": (total_clients + page_size - 1) // page_size if total_clients > 0 else 0,
        },
        "summary": summary,
    }


def _compute_summary(store: dict[str, Any], tasks: List[dict]) -> dict:
    client_ids = set(t["client_id"] for t in tasks)
    project_ids = set(t["project_id"] for t in tasks)
    tasks_by_status = {"Review": 0, "Completed": 0, "Input Required": 0, "Approval": 0}
    for task in tasks:
        status = task["status"]
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    return {
        "total_tasks": len(tasks),
        "total_clients": len(client_ids),
        "total_projects": len(project_ids),
        "tasks_by_status": tasks_by_status,
    }


def get_worklist_summary(store: dict[str, Any]) -> dict:
    tasks = [_build_task_response(store, t) for t in store["tasks"].values()]
    return _compute_summary(store, tasks)


def export_worklist(
    store: dict[str, Any],
    format: str = "csv",
    client_id: Optional[str] = None,
    status: Optional[str] = None,
) -> Any:
    tasks = list(store["tasks"].values())
    filtered_tasks = []
    for task in tasks:
        task_response = _build_task_response(store, task)
        if client_id and task_response["client_id"] != client_id:
            continue
        if status and task_response["status"] != status:
            continue
        filtered_tasks.append({
            "task_name": task_response["name"],
            "step_name": task_response["step_name"],
            "project_name": task_response["project_name"],
            "client_name": task_response["client_name"],
            "status": task_response["status"],
        })
    if format == "json":
        return filtered_tasks
    lines = ["task_name,step_name,project_name,client_name,status"]
    for item in filtered_tasks:
        line = f'"{item["task_name"]}","{item["step_name"]}","{item["project_name"]}","{item["client_name"]}","{item["status"]}"'
        lines.append(line)
    return "\n".join(lines)


def get_filter_options(store: dict[str, Any]) -> dict:
    clients = [{"id": c["id"], "name": c["name"]} for c in store["clients"].values()]
    projects = [
        {"id": p["id"], "name": p["name"], "client_id": p["client_id"]}
        for p in store["projects"].values()
    ]
    steps = [
        {"id": s["id"], "name": s["name"], "project_id": s["project_id"]}
        for s in store["steps"].values()
    ]
    statuses = ["Review", "Completed", "Input Required", "Approval"]
    return {
        "clients": clients,
        "projects": projects,
        "steps": steps,
        "statuses": statuses,
    }


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = [_build_task_response(store, t) for t in store["tasks"].values()]
    total_tasks = len(tasks)
    client_ids = set(t["client_id"] for t in tasks)
    project_ids = set(t["project_id"] for t in tasks)
    tasks_by_status = {"Review": 0, "Completed": 0, "Input Required": 0, "Approval": 0}
    for task in tasks:
        status = task["status"]
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    client_task_counts = {}
    for task in tasks:
        client_name = task["client_name"]
        client_task_counts[client_name] = client_task_counts.get(client_name, 0) + 1
    tasks_by_client = [
        {"client_name": name, "task_count": count}
        for name, count in client_task_counts.items()
    ]
    completion_rate = 0.0
    if total_tasks > 0:
        completion_rate = round((tasks_by_status["Completed"] / total_tasks) * 100, 2)
    return {
        "total_tasks": total_tasks,
        "total_clients": len(client_ids),
        "total_projects": len(project_ids),
        "tasks_by_status": tasks_by_status,
        "tasks_by_client": tasks_by_client,
        "completion_rate": completion_rate,
    }


def get_recent_tasks(store: dict[str, Any], limit: int = 5) -> List[dict]:
    tasks = list(store["tasks"].values())
    tasks.sort(key=lambda t: t.get("updated_at") or datetime.min, reverse=True)
    recent = tasks[:limit]
    return [_build_task_response(store, t) for t in recent]


def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = 1,
    page_size: int = 12,
) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i["name"].lower() or search_lower in i.get("description", "").lower()]
    if category:
        items = [i for i in items if i["category"] == category]
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    favorites = store["favorites"].values()
    favorited_ids = set(f["item_id"] for f in favorites if f["item_type"] == "marketplace_item")
    result_items = []
    for item in paginated:
        result_items.append({
            "id": item["id"],
            "name": item["name"],
            "category": item["category"],
            "description": item["description"],
            "icon_url": item.get("icon_url"),
            "is_favorited": item["id"] in favorited_ids,
            "created_at": item.get("created_at"),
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


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None
    favorites = store["favorites"].values()
    favorited_ids = set(f["item_id"] for f in favorites if f["item_type"] == "marketplace_item")
    return {
        "id": item["id"],
        "name": item["name"],
        "category": item["category"],
        "description": item["description"],
        "long_description": item.get("long_description"),
        "icon_url": item.get("icon_url"),
        "documentation_url": item.get("documentation_url"),
        "is_favorited": item["id"] in favorited_ids,
        "created_at": item.get("created_at"),
        "updated_at": item.get("updated_at"),
    }


def get_favorites(store: dict[str, Any], item_type: Optional[str] = None) -> List[dict]:
    favorites = list(store["favorites"].values())
    if item_type:
        favorites = [f for f in favorites if f["item_type"] == item_type]
    result = []
    for fav in favorites:
        item_name = _get_favorite_item_name(store, fav["item_type"], fav["item_id"])
        result.append({
            "id": fav["id"],
            "item_type": fav["item_type"],
            "item_id": fav["item_id"],
            "item_name": item_name,
            "created_at": fav.get("created_at"),
        })
    return result


def _get_favorite_item_name(store: dict[str, Any], item_type: str, item_id: str) -> str:
    if item_type == "client":
        item = store["clients"].get(item_id)
    elif item_type == "project":
        item = store["projects"].get(item_id)
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
    else:
        return ""
    return item.get("name", "") if item else ""


def add_favorite(store: dict[str, Any], item_type: str, item_id: str) -> dict:
    if item_type == "client":
        if item_id not in store["clients"]:
            return {"error": "Client not found"}
    elif item_type == "project":
        if item_id not in store["projects"]:
            return {"error": "Project not found"}
    elif item_type == "marketplace_item":
        if item_id not in store["marketplace_items"]:
            return {"error": "Marketplace item not found"}
    else:
        return {"error": "Invalid item type"}
    for fav in store["favorites"].values():
        if fav["item_type"] == item_type and fav["item_id"] == item_id:
            return {"error": "Item already favorited"}
    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    item_name = _get_favorite_item_name(store, item_type, item_id)
    favorite = {
        "id": fav_id,
        "user_id": CURRENT_USER_ID,
        "item_type": item_type,
        "item_id": item_id,
        "created_at": now,
    }
    store["favorites"][fav_id] = favorite
    return {
        "id": fav_id,
        "item_type": item_type,
        "item_id": item_id,
        "item_name": item_name,
        "created_at": now,
    }


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    if favorite_id not in store["favorites"]:
        return False
    del store["favorites"][favorite_id]
    return True


def seed_data() -> None:
    store = get_store()
    if store["clients"]:
        return
    now = datetime.utcnow()
    store["users"][CURRENT_USER_ID] = {
        "id": CURRENT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@example.com",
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
        "name": "Global Tech Solutions",
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Sunrise Healthcare",
        "created_at": now,
        "updated_at": now,
    }
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Q4 Financial Audit",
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
        "name": "IT Infrastructure Assessment",
        "client_id": client2_id,
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "HIPAA Compliance Audit",
        "client_id": client3_id,
        "created_at": now,
        "updated_at": now,
    }
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    step6_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Planning Phase",
        "phase_description": "Initial planning and scope definition",
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Fieldwork",
        "phase_description": "On-site data collection and testing",
        "project_id": project1_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Document Review",
        "phase_description": "Review of tax documents and filings",
        "project_id": project2_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "System Analysis",
        "phase_description": "Analysis of IT systems and infrastructure",
        "project_id": project3_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Risk Assessment",
        "phase_description": "Security risk identification",
        "project_id": project3_id,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][step6_id] = {
        "id": step6_id,
        "name": "Policy Review",
        "phase_description": "Review of HIPAA policies and procedures",
        "project_id": project4_id,
        "created_at": now,
        "updated_at": now,
    }
    tasks_data = [
        {"name": "Review engagement letter", "step_id": step1_id, "status": "Review"},
        {"name": "Prepare audit timeline", "step_id": step1_id, "status": "Input Required"},
        {"name": "Gather financial statements", "step_id": step2_id, "status": "Review"},
        {"name": "Test revenue recognition", "step_id": step2_id, "status": "Approval"},
        {"name": "Verify accounts payable", "step_id": step2_id, "status": "Completed"},
        {"name": "Review prior year returns", "step_id": step3_id, "status": "Review"},
        {"name": "Analyze deductions", "step_id": step3_id, "status": "Input Required"},
        {"name": "Inventory network devices", "step_id": step4_id, "status": "Review"},
        {"name": "Assess firewall configuration", "step_id": step4_id, "status": "Approval"},
        {"name": "Identify security vulnerabilities", "step_id": step5_id, "status": "Review"},
        {"name": "Review access controls", "step_id": step5_id, "status": "Input Required"},
        {"name": "Evaluate data encryption", "step_id": step6_id, "status": "Review"},
        {"name": "Review patient data handling", "step_id": step6_id, "status": "Completed"},
        {"name": "Assess breach notification procedures", "step_id": step6_id, "status": "Approval"},
    ]
    for task_data in tasks_data:
        task_id = str(uuid.uuid4())
        store["tasks"][task_id] = {
            "id": task_id,
            "name": task_data["name"],
            "description": f"Description for {task_data['name']}",
            "step_id": task_data["step_id"],
            "status": task_data["status"],
            "assigned_user_id": CURRENT_USER_ID,
            "created_at": now,
            "updated_at": now,
        }
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    mp4_id = str(uuid.uuid4())
    mp5_id = str(uuid.uuid4())
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Audit Workpaper Template",
        "category": "Template",
        "description": "Standard audit workpaper template for financial audits",
        "long_description": "Comprehensive workpaper template including sections for planning, testing, and conclusions. Fully customizable for various audit types.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/templates/audit-workpaper",
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Tax Calculator Tool",
        "category": "Tool",
        "description": "Advanced tax calculation and estimation tool",
        "long_description": "Multi-jurisdiction tax calculator supporting federal, state, and local tax computations with automatic updates for tax law changes.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/tools/tax-calculator",
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Risk Assessment Accelerator",
        "category": "Accelerator",
        "description": "Automated risk assessment workflow accelerator",
        "long_description": "Pre-built risk assessment framework that integrates with major ERP systems to identify and categorize financial risks automatically.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/accelerators/risk-assessment",
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "SAP Integration",
        "category": "Integration",
        "description": "Seamless integration with SAP ERP systems",
        "long_description": "Bidirectional integration with SAP for real-time data synchronization, supporting GL, AP, AR, and inventory modules.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/integrations/sap",
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][mp5_id] = {
        "id": mp5_id,
        "name": "Compliance Checklist Template",
        "category": "Template",
        "description": "Comprehensive regulatory compliance checklist",
        "long_description": "Industry-specific compliance checklists covering SOX, HIPAA, GDPR, and other major regulatory frameworks.",
        "icon_url": None,
        "documentation_url": "https://docs.example.com/templates/compliance-checklist",
        "created_at": now,
        "updated_at": now,
    }
    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": CURRENT_USER_ID,
        "item_type": "client",
        "item_id": client1_id,
        "created_at": now,
    }
    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": CURRENT_USER_ID,
        "item_type": "marketplace_item",
        "item_id": mp1_id,
        "created_at": now,
    }