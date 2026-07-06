import uuid
from datetime import datetime
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import ProjectCreateRequest, FavoriteCreateRequest


CURRENT_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def _now() -> datetime:
    return datetime.utcnow()


def _compute_can_mark_completed(status: str) -> bool:
    return status in ("review", "input_required", "approval")


def _get_task_enriched(store: dict[str, Any], task: dict) -> dict:
    step = store["steps"].get(task["step_id"], {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    
    return {
        **task,
        "step_name": step.get("name", ""),
        "project_id": project.get("id", ""),
        "project_name": project.get("name", ""),
        "client_id": client.get("id", ""),
        "client_name": client.get("name", ""),
        "can_mark_completed": _compute_can_mark_completed(task["status"])
    }


def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    if user:
        return user
    return {
        "id": CURRENT_USER_ID,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": _now()
    }


def get_worklist(
    store: dict[str, Any],
    search: str = None,
    client_ids: List[str] = None,
    project_ids: List[str] = None,
    step_ids: List[str] = None,
    statuses: List[str] = None,
    view: str = "hierarchical",
    page: int = 1,
    page_size: int = 10
) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == CURRENT_USER_ID]
    
    enriched_tasks = [_get_task_enriched(store, t) for t in tasks]
    
    if search:
        search_lower = search.lower()
        enriched_tasks = [
            t for t in enriched_tasks
            if search_lower in t.get("client_name", "").lower()
            or search_lower in t.get("project_name", "").lower()
            or search_lower in t.get("step_name", "").lower()
            or search_lower in t.get("name", "").lower()
        ]
    
    if client_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("client_id") in client_ids]
    if project_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("project_id") in project_ids]
    if step_ids:
        enriched_tasks = [t for t in enriched_tasks if t.get("step_id") in step_ids]
    if statuses:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") in statuses]
    
    tasks_by_status = {}
    for t in enriched_tasks:
        s = t.get("status")
        tasks_by_status[s] = tasks_by_status.get(s, 0) + 1
    
    unique_client_ids = set(t.get("client_id") for t in enriched_tasks)
    total_clients = len(unique_client_ids)
    total_tasks = len(enriched_tasks)
    
    if view == "flat":
        enriched_tasks.sort(key=lambda t: t.get("created_at", ""), reverse=True)
        start = (page - 1) * page_size
        paginated_tasks = enriched_tasks[start:start + page_size]
        total_pages = (total_tasks + page_size - 1) // page_size if total_tasks > 0 else 0
        
        return {
            "data": [],
            "flat_data": paginated_tasks,
            "summary": {
                "total_tasks": total_tasks,
                "total_clients": total_clients,
                "tasks_by_status": tasks_by_status
            },
            "pagination": {
                "page": page,
                "page_size": page_size,
                "total_items": total_tasks,
                "total_pages": total_pages
            }
        }
    
    clients_data = {}
    for t in enriched_tasks:
        client_id = t.get("client_id")
        if client_id not in clients_data:
            clients_data[client_id] = {
                "id": client_id,
                "name": t.get("client_name"),
                "projects": {}
            }
        
        project_id = t.get("project_id")
        if project_id not in clients_data[client_id]["projects"]:
            clients_data[client_id]["projects"][project_id] = {
                "id": project_id,
                "name": t.get("project_name"),
                "client_id": client_id,
                "steps": {}
            }
        
        step_id = t.get("step_id")
        if step_id not in clients_data[client_id]["projects"][project_id]["steps"]:
            step = store["steps"].get(step_id, {})
            clients_data[client_id]["projects"][project_id]["steps"][step_id] = {
                "id": step_id,
                "name": t.get("step_name"),
                "phase_description": step.get("phase_description"),
                "tasks": []
            }
        
        clients_data[client_id]["projects"][project_id]["steps"][step_id]["tasks"].append(t)
    
    hierarchical_data = []
    for client_id, client_data in clients_data.items():
        projects_list = []
        client_task_count = 0
        
        for project_id, project_data in client_data["projects"].items():
            steps_list = []
            project_task_count = 0
            
            for step_id, step_data in project_data["steps"].items():
                step_task_count = len(step_data["tasks"])
                project_task_count += step_task_count
                steps_list.append({
                    "id": step_data["id"],
                    "name": step_data["name"],
                    "phase_description": step_data["phase_description"],
                    "task_count": step_task_count,
                    "tasks": step_data["tasks"]
                })
            
            client_task_count += project_task_count
            projects_list.append({
                "id": project_data["id"],
                "name": project_data["name"],
                "client_id": project_data["client_id"],
                "step_count": len(steps_list),
                "task_count": project_task_count,
                "steps": steps_list
            })
        
        hierarchical_data.append({
            "id": client_data["id"],
            "name": client_data["name"],
            "project_count": len(projects_list),
            "task_count": client_task_count,
            "projects": projects_list
        })
    
    hierarchical_data.sort(key=lambda c: c.get("name", ""))
    start = (page - 1) * page_size
    paginated_clients = hierarchical_data[start:start + page_size]
    total_pages = (total_clients + page_size - 1) // page_size if total_clients > 0 else 0
    
    return {
        "data": paginated_clients,
        "flat_data": None,
        "summary": {
            "total_tasks": total_tasks,
            "total_clients": total_clients,
            "tasks_by_status": tasks_by_status
        },
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total_clients,
            "total_pages": total_pages
        }
    }


def get_worklist_filters(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == CURRENT_USER_ID]
    enriched_tasks = [_get_task_enriched(store, t) for t in tasks]
    
    clients_count = {}
    projects_count = {}
    steps_count = {}
    status_count = {"review": 0, "completed": 0, "input_required": 0, "approval": 0}
    
    for t in enriched_tasks:
        client_id = t.get("client_id")
        client_name = t.get("client_name")
        if client_id:
            if client_id not in clients_count:
                clients_count[client_id] = {"id": client_id, "name": client_name, "count": 0}
            clients_count[client_id]["count"] += 1
        
        project_id = t.get("project_id")
        project_name = t.get("project_name")
        if project_id:
            if project_id not in projects_count:
                projects_count[project_id] = {"id": project_id, "name": project_name, "count": 0}
            projects_count[project_id]["count"] += 1
        
        step_id = t.get("step_id")
        step_name = t.get("step_name")
        if step_id:
            if step_id not in steps_count:
                steps_count[step_id] = {"id": step_id, "name": step_name, "count": 0}
            steps_count[step_id]["count"] += 1
        
        status = t.get("status")
        if status in status_count:
            status_count[status] += 1
    
    status_labels = {
        "review": "Review",
        "completed": "Completed",
        "input_required": "Input Required",
        "approval": "Approval"
    }
    
    return {
        "clients": list(clients_count.values()),
        "projects": list(projects_count.values()),
        "steps": list(steps_count.values()),
        "statuses": [
            {"value": k, "label": status_labels[k], "count": v}
            for k, v in status_count.items()
        ]
    }


def export_worklist(store: dict[str, Any], format: str = "csv", statuses: List[str] = None) -> dict:
    tasks = list(store["tasks"].values())
    tasks = [t for t in tasks if t.get("assigned_user_id") == CURRENT_USER_ID]
    enriched_tasks = [_get_task_enriched(store, t) for t in tasks]
    
    if statuses:
        enriched_tasks = [t for t in enriched_tasks if t.get("status") in statuses]
    
    return {
        "exported_at": _now(),
        "total_tasks": len(enriched_tasks),
        "tasks": enriched_tasks
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    step = store["steps"].get(task["step_id"], {})
    project = store["projects"].get(step.get("project_id", ""), {})
    client = store["clients"].get(project.get("client_id", ""), {})
    
    assigned_user = None
    if task.get("assigned_user_id"):
        user = store["users"].get(task["assigned_user_id"])
        if user:
            assigned_user = {
                "id": user["id"],
                "name": user["name"],
                "role": user.get("role"),
                "avatar_url": user.get("avatar_url")
            }
    
    return {
        "id": task["id"],
        "name": task["name"],
        "description": task.get("description"),
        "status": task["status"],
        "step": {
            "id": step.get("id", ""),
            "name": step.get("name", ""),
            "phase_description": step.get("phase_description")
        },
        "project": {
            "id": project.get("id", ""),
            "name": project.get("name", ""),
            "step_count": len([s for s in store["steps"].values() if s.get("project_id") == project.get("id")]),
            "task_count": len([t for t in store["tasks"].values() 
                             for s in store["steps"].values() 
                             if s.get("project_id") == project.get("id") and t.get("step_id") == s.get("id")])
        },
        "client": {
            "id": client.get("id", ""),
            "name": client.get("name", ""),
            "project_count": len([p for p in store["projects"].values() if p.get("client_id") == client.get("id")]),
            "task_count": len([t for t in store["tasks"].values() if _get_task_enriched(store, t).get("client_id") == client.get("id")])
        },
        "assigned_user": assigned_user,
        "can_mark_completed": _compute_can_mark_completed(task["status"]),
        "created_at": task["created_at"],
        "updated_at": task["updated_at"]
    }


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    old_status = task["status"]
    task["status"] = status
    task["updated_at"] = _now()
    
    action = "task_completed" if status == "completed" else "status_changed"
    activity_id = str(uuid.uuid4())
    store["activity_logs"][activity_id] = {
        "id": activity_id,
        "user_id": CURRENT_USER_ID,
        "action": action,
        "entity_type": "task",
        "entity_id": task_id,
        "entity_name": task["name"],
        "old_value": old_status,
        "new_value": status,
        "timestamp": _now()
    }
    
    return _get_task_enriched(store, task)


def list_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 10) -> dict:
    clients = list(store["clients"].values())
    
    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]
    
    for client in clients:
        client_id = client["id"]
        projects = [p for p in store["projects"].values() if p.get("client_id") == client_id]
        client["project_count"] = len(projects)
        
        task_count = 0
        for project in projects:
            steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
            for step in steps:
                task_count += len([t for t in store["tasks"].values() if t.get("step_id") == step["id"]])
        client["task_count"] = task_count
    
    clients.sort(key=lambda c: c.get("name", ""))
    total = len(clients)
    start = (page - 1) * page_size
    paginated = clients[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    
    projects = [p for p in store["projects"].values() if p.get("client_id") == client_id]
    
    enriched_projects = []
    total_task_count = 0
    for project in projects:
        steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
        task_count = 0
        for step in steps:
            task_count += len([t for t in store["tasks"].values() if t.get("step_id") == step["id"]])
        total_task_count += task_count
        
        client_data = store["clients"].get(project.get("client_id", ""), {})
        enriched_projects.append({
            **project,
            "client_name": client_data.get("name", ""),
            "step_count": len(steps),
            "task_count": task_count
        })
    
    return {
        **client,
        "project_count": len(projects),
        "task_count": total_task_count,
        "projects": enriched_projects
    }


def list_projects(store: dict[str, Any], search: str = None, client_id: str = None, page: int = 1, page_size: int = 10) -> dict:
    projects = list(store["projects"].values())
    
    if search:
        search_lower = search.lower()
        projects = [p for p in projects if search_lower in p.get("name", "").lower()]
    
    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]
    
    enriched_projects = []
    for project in projects:
        client = store["clients"].get(project.get("client_id", ""), {})
        steps = [s for s in store["steps"].values() if s.get("project_id") == project["id"]]
        task_count = 0
        for step in steps:
            task_count += len([t for t in store["tasks"].values() if t.get("step_id") == step["id"]])
        
        enriched_projects.append({
            **project,
            "client_name": client.get("name", ""),
            "step_count": len(steps),
            "task_count": task_count
        })
    
    enriched_projects.sort(key=lambda p: p.get("name", ""))
    total = len(enriched_projects)
    start = (page - 1) * page_size
    paginated = enriched_projects[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    project_id = str(uuid.uuid4())
    now = _now()
    
    client = store["clients"].get(data.client_id, {})
    
    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project_id] = project
    
    return {
        **project,
        "client_name": client.get("name", ""),
        "step_count": 0,
        "task_count": 0
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    
    client = store["clients"].get(project.get("client_id", ""), {})
    steps = [s for s in store["steps"].values() if s.get("project_id") == project_id]
    steps.sort(key=lambda s: s.get("sort_order", 0))
    
    steps_with_tasks = []
    total_task_count = 0
    for step in steps:
        tasks = [t for t in store["tasks"].values() if t.get("step_id") == step["id"]]
        enriched_tasks = [_get_task_enriched(store, t) for t in tasks]
        total_task_count += len(tasks)
        
        steps_with_tasks.append({
            "id": step["id"],
            "name": step["name"],
            "phase_description": step.get("phase_description"),
            "task_count": len(tasks),
            "tasks": enriched_tasks
        })
    
    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "client": {
            "id": client.get("id", ""),
            "name": client.get("name", ""),
            "project_count": len([p for p in store["projects"].values() if p.get("client_id") == client.get("id")]),
            "task_count": total_task_count
        },
        "step_count": len(steps),
        "task_count": total_task_count,
        "steps": steps_with_tasks,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"]
    }


def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store["tasks"].values())
    user_tasks = [t for t in tasks if t.get("assigned_user_id") == CURRENT_USER_ID]
    enriched_tasks = [_get_task_enriched(store, t) for t in user_tasks]
    
    total_tasks = len(enriched_tasks)
    total_clients = len(set(t.get("client_id") for t in enriched_tasks if t.get("client_id")))
    total_projects = len(set(t.get("project_id") for t in enriched_tasks if t.get("project_id")))
    
    tasks_by_status = {"review": 0, "completed": 0, "input_required": 0, "approval": 0}
    for t in enriched_tasks:
        status = t.get("status")
        if status in tasks_by_status:
            tasks_by_status[status] += 1
    
    tasks_by_client = {}
    for t in enriched_tasks:
        client_id = t.get("client_id")
        client_name = t.get("client_name")
        if client_id:
            if client_id not in tasks_by_client:
                tasks_by_client[client_id] = {"client_id": client_id, "client_name": client_name, "task_count": 0}
            tasks_by_client[client_id]["task_count"] += 1
    
    completion_rate = 0.0
    if total_tasks > 0:
        completion_rate = round((tasks_by_status["completed"] / total_tasks) * 100, 2)
    
    return {
        "total_tasks": total_tasks,
        "total_clients": total_clients,
        "total_projects": total_projects,
        "tasks_by_status": tasks_by_status,
        "tasks_by_client": list(tasks_by_client.values()),
        "completion_rate": completion_rate
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store["activity_logs"].values())
    activities = [a for a in activities if a.get("user_id") == CURRENT_USER_ID]
    activities.sort(key=lambda a: a.get("timestamp", ""), reverse=True)
    
    return {"activities": activities[:limit]}


def list_marketplace_solutions(store: dict[str, Any], search: str = None, category: str = None, page: int = 1, page_size: int = 12) -> dict:
    solutions = list(store["marketplace_solutions"].values())
    
    if search:
        search_lower = search.lower()
        solutions = [
            s for s in solutions
            if search_lower in s.get("name", "").lower()
            or search_lower in str(s.get("description", "")).lower()
        ]
    
    if category:
        solutions = [s for s in solutions if s.get("category") == category]
    
    solutions.sort(key=lambda s: (not s.get("is_featured", False), s.get("name", "")))
    total = len(solutions)
    start = (page - 1) * page_size
    paginated = solutions[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def get_marketplace_solution(store: dict[str, Any], solution_id: str) -> Optional[dict]:
    return store["marketplace_solutions"].get(solution_id)


def list_favorites(store: dict[str, Any], entity_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    favorites = list(store["favorites"].values())
    favorites = [f for f in favorites if f.get("user_id") == CURRENT_USER_ID]
    
    if entity_type:
        favorites = [f for f in favorites if f.get("entity_type") == entity_type]
    
    for fav in favorites:
        entity_name = ""
        et = fav.get("entity_type")
        eid = fav.get("entity_id")
        
        if et == "client":
            entity = store["clients"].get(eid, {})
            entity_name = entity.get("name", "")
        elif et == "project":
            entity = store["projects"].get(eid, {})
            entity_name = entity.get("name", "")
        elif et == "solution":
            entity = store["marketplace_solutions"].get(eid, {})
            entity_name = entity.get("name", "")
        
        fav["entity_name"] = entity_name
    
    favorites.sort(key=lambda f: f.get("created_at", ""), reverse=True)
    total = len(favorites)
    start = (page - 1) * page_size
    paginated = favorites[start:start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
        }
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest) -> Any:
    entity_type = data.entity_type
    entity_id = data.entity_id
    
    entity = None
    entity_name = ""
    if entity_type == "client":
        entity = store["clients"].get(entity_id)
        if entity:
            entity_name = entity.get("name", "")
    elif entity_type == "project":
        entity = store["projects"].get(entity_id)
        if entity:
            entity_name = entity.get("name", "")
    elif entity_type == "solution":
        entity = store["marketplace_solutions"].get(entity_id)
        if entity:
            entity_name = entity.get("name", "")
    
    if not entity:
        return None
    
    for fav in store["favorites"].values():
        if (fav.get("user_id") == CURRENT_USER_ID and
            fav.get("entity_type") == entity_type and
            fav.get("entity_id") == entity_id):
            return "duplicate"
    
    fav_id = str(uuid.uuid4())
    favorite = {
        "id": fav_id,
        "user_id": CURRENT_USER_ID,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "created_at": _now()
    }
    store["favorites"][fav_id] = favorite
    
    return favorite


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite.get("user_id") != CURRENT_USER_ID:
        return False
    
    del store["favorites"][favorite_id]
    return True


def seed_data() -> None:
    store = get_store()
    
    if store["users"]:
        return
    
    now = _now()
    
    user_id = CURRENT_USER_ID
    store["users"][user_id] = {
        "id": user_id,
        "name": "John Doe",
        "email": "john.doe@example.com",
        "role": "Senior Consultant",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now
    }
    
    user2_id = str(uuid.uuid4())
    store["users"][user2_id] = {
        "id": user2_id,
        "name": "Jane Smith",
        "email": "jane.smith@example.com",
        "role": "Project Manager",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now
    }
    
    client1_id = str(uuid.uuid4())
    client2_id = str(uuid.uuid4())
    client3_id = str(uuid.uuid4())
    
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "created_at": now,
        "updated_at": now
    }
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Global Tech Industries",
        "created_at": now,
        "updated_at": now
    }
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Summit Financial Services",
        "created_at": now,
        "updated_at": now
    }
    
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())
    project3_id = str(uuid.uuid4())
    project4_id = str(uuid.uuid4())
    
    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "SAP S/4HANA Migration",
        "description": "Full system migration from legacy SAP ECC to S/4HANA",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Financial Reporting Automation",
        "description": "Automated financial reporting dashboard implementation",
        "client_id": client1_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project3_id] = {
        "id": project3_id,
        "name": "Cloud Infrastructure Setup",
        "description": "AWS cloud infrastructure and DevOps pipeline setup",
        "client_id": client2_id,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project4_id] = {
        "id": project4_id,
        "name": "Risk Assessment Platform",
        "description": "Custom risk assessment and compliance platform",
        "client_id": client3_id,
        "created_at": now,
        "updated_at": now
    }
    
    step1_id = str(uuid.uuid4())
    step2_id = str(uuid.uuid4())
    step3_id = str(uuid.uuid4())
    step4_id = str(uuid.uuid4())
    step5_id = str(uuid.uuid4())
    step6_id = str(uuid.uuid4())
    
    store["steps"][step1_id] = {
        "id": step1_id,
        "name": "Discovery & Assessment",
        "phase_description": "Initial discovery phase",
        "project_id": project1_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step2_id] = {
        "id": step2_id,
        "name": "Data Migration Planning",
        "phase_description": "Data migration strategy and planning",
        "project_id": project1_id,
        "sort_order": 2,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step3_id] = {
        "id": step3_id,
        "name": "Requirements Gathering",
        "phase_description": "Gather and document requirements",
        "project_id": project2_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step4_id] = {
        "id": step4_id,
        "name": "Infrastructure Design",
        "phase_description": "Cloud architecture design",
        "project_id": project3_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step5_id] = {
        "id": step5_id,
        "name": "Implementation",
        "phase_description": "Core implementation phase",
        "project_id": project3_id,
        "sort_order": 2,
        "created_at": now,
        "updated_at": now
    }
    store["steps"][step6_id] = {
        "id": step6_id,
        "name": "Compliance Review",
        "phase_description": "Regulatory compliance review",
        "project_id": project4_id,
        "sort_order": 1,
        "created_at": now,
        "updated_at": now
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    task6_id = str(uuid.uuid4())
    task7_id = str(uuid.uuid4())
    task8_id = str(uuid.uuid4())
    
    store["tasks"][task1_id] = {
        "id": task1_id,
        "name": "Review current system architecture",
        "description": "Document existing SAP ECC system architecture and integrations",
        "status": "review",
        "step_id": step1_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "name": "Identify data migration scope",
        "description": "Define which data needs to be migrated",
        "status": "input_required",
        "step_id": step1_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "name": "Create data mapping document",
        "description": "Map source fields to target S/4HANA fields",
        "status": "approval",
        "step_id": step2_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "name": "Document reporting requirements",
        "description": "Gather all financial reporting requirements from stakeholders",
        "status": "completed",
        "step_id": step3_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "name": "Design VPC architecture",
        "description": "Design AWS VPC with public and private subnets",
        "status": "review",
        "step_id": step4_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task6_id] = {
        "id": task6_id,
        "name": "Configure Kubernetes cluster",
        "description": "Set up EKS cluster with node groups",
        "status": "input_required",
        "step_id": step5_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task7_id] = {
        "id": task7_id,
        "name": "Review regulatory requirements",
        "description": "Document all applicable regulations and compliance requirements",
        "status": "approval",
        "step_id": step6_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task8_id] = {
        "id": task8_id,
        "name": "Prepare compliance checklist",
        "description": "Create detailed compliance checklist for audit",
        "status": "review",
        "step_id": step6_id,
        "assigned_user_id": user_id,
        "created_at": now,
        "updated_at": now
    }
    
    solution1_id = str(uuid.uuid4())
    solution2_id = str(uuid.uuid4())
    solution3_id = str(uuid.uuid4())
    solution4_id = str(uuid.uuid4())
    
    store["marketplace_solutions"][solution1_id] = {
        "id": solution1_id,
        "name": "SAP Analytics Cloud Connector",
        "description": "Seamlessly connect SAP Analytics Cloud to your data sources",
        "long_description": "A comprehensive connector solution that enables real-time data integration between SAP Analytics Cloud and various enterprise data sources including SAP S/4HANA, SAP BW, and third-party databases.",
        "category": "sap",
        "icon_url": None,
        "is_featured": True,
        "features": ["Real-time data sync", "Automated scheduling", "Data transformation", "Error handling"],
        "requirements": ["SAP Analytics Cloud license", "Network connectivity"],
        "created_at": now,
        "updated_at": now
    }
    store["marketplace_solutions"][solution2_id] = {
        "id": solution2_id,
        "name": "Financial Dashboard Template",
        "description": "Pre-built financial reporting dashboard with KPIs",
        "long_description": "Accelerate your financial reporting with this comprehensive dashboard template featuring pre-built KPIs, variance analysis, and trend visualizations.",
        "category": "analytics",
        "icon_url": None,
        "is_featured": True,
        "features": ["20+ pre-built KPIs", "Customizable layouts", "Export to PDF/Excel", "Mobile responsive"],
        "requirements": ["Dashboard platform license"],
        "created_at": now,
        "updated_at": now
    }
    store["marketplace_solutions"][solution3_id] = {
        "id": solution3_id,
        "name": "API Integration Hub",
        "description": "Centralized API management and integration platform",
        "long_description": "Enterprise-grade API management solution for connecting disparate systems and enabling secure data exchange across your organization.",
        "category": "integration",
        "icon_url": None,
        "is_featured": False,
        "features": ["API gateway", "Rate limiting", "Authentication", "Monitoring"],
        "requirements": ["Cloud infrastructure", "SSL certificates"],
        "created_at": now,
        "updated_at": now
    }
    store["marketplace_solutions"][solution4_id] = {
        "id": solution4_id,
        "name": "Process Automation Toolkit",
        "description": "RPA toolkit for automating repetitive business processes",
        "long_description": "Comprehensive robotic process automation toolkit with pre-built bots for common business processes including invoice processing, data entry, and report generation.",
        "category": "automation",
        "icon_url": None,
        "is_featured": False,
        "features": ["50+ pre-built bots", "Visual workflow designer", "Scheduling", "Audit trail"],
        "requirements": ["RPA platform license", "Windows Server"],
        "created_at": now,
        "updated_at": now
    }
    
    activity1_id = str(uuid.uuid4())
    activity2_id = str(uuid.uuid4())
    
    store["activity_logs"][activity1_id] = {
        "id": activity1_id,
        "user_id": user_id,
        "action": "task_completed",
        "entity_type": "task",
        "entity_id": task4_id,
        "entity_name": "Document reporting requirements",
        "old_value": "review",
        "new_value": "completed",
        "timestamp": now
    }
    store["activity_logs"][activity2_id] = {
        "id": activity2_id,
        "user_id": user_id,
        "action": "status_changed",
        "entity_type": "task",
        "entity_id": task3_id,
        "entity_name": "Create data mapping document",
        "old_value": "input_required",
        "new_value": "approval",
        "timestamp": now
    }