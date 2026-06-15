import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ClientCreateRequest, ClientUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    StepCreateRequest, StepUpdateRequest,
    TaskCreateRequest, TaskUpdateRequest,
    FavoriteCreateRequest,
    ChatCreateRequest, ChatUpdateRequest, ChatMessageCreateRequest,
    UserProfileUpdateRequest,
)


# Helper functions
def _now() -> datetime:
    return datetime.utcnow()


def _get_client_name(store: dict[str, Any], client_id: str) -> str:
    client = store["clients"].get(client_id)
    return client["name"] if client else "Unknown"


def _get_project_info(store: dict[str, Any], project_id: str) -> tuple[str, str, str]:
    project = store["projects"].get(project_id)
    if not project:
        return "Unknown", "Unknown", ""
    client_name = _get_client_name(store, project["client_id"])
    return project["name"], client_name, project["client_id"]


def _get_step_info(store: dict[str, Any], step_id: str) -> tuple[str, str, str, str, str]:
    step = store["steps"].get(step_id)
    if not step:
        return "Unknown", "Unknown", "Unknown", "", ""
    project = store["projects"].get(step["project_id"])
    if not project:
        return step["name"], "Unknown", "Unknown", "", ""
    client_name = _get_client_name(store, project["client_id"])
    return step["name"], project["name"], client_name, project["id"], project["client_id"]


def _get_user_name(store: dict[str, Any], user_id: str) -> str:
    user = store["users"].get(user_id)
    return user["full_name"] if user else "Unknown"


def _count_project_steps(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for s in store["steps"].values() if s["project_id"] == project_id)


def _count_project_tasks(store: dict[str, Any], project_id: str) -> int:
    count = 0
    for step in store["steps"].values():
        if step["project_id"] == project_id:
            count += sum(1 for t in store["tasks"].values() if t["step_id"] == step["id"])
    return count


def _count_step_tasks(store: dict[str, Any], step_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t["step_id"] == step_id)


def _count_client_projects(store: dict[str, Any], client_id: str) -> int:
    return sum(1 for p in store["projects"].values() if p["client_id"] == client_id and p["status"] != "archived")


def _count_chat_messages(store: dict[str, Any], chat_id: str) -> int:
    return sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id)


def _get_last_message_at(store: dict[str, Any], chat_id: str) -> Optional[datetime]:
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    if not messages:
        return None
    return max(m["created_at"] for m in messages)


def _get_entity_name(store: dict[str, Any], entity_type: str, entity_id: str) -> str:
    if entity_type == "project":
        proj = store["projects"].get(entity_id)
        return proj["name"] if proj else "Unknown"
    elif entity_type == "marketplace_item":
        item = store["marketplace_items"].get(entity_id)
        return item["name"] if item else "Unknown"
    elif entity_type == "chat":
        chat = store["chats"].get(entity_id)
        return chat["title"] if chat else "Unknown"
    return "Unknown"


def _entity_exists(store: dict[str, Any], entity_type: str, entity_id: str) -> bool:
    if entity_type == "project":
        return entity_id in store["projects"]
    elif entity_type == "marketplace_item":
        return entity_id in store["marketplace_items"]
    elif entity_type == "chat":
        return entity_id in store["chats"]
    return False


def _create_notification(store: dict[str, Any], user_id: str, title: str, message: str,
                         notification_type: str, entity_type: str = None, entity_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "is_read": False,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def _create_activity(store: dict[str, Any], activity_type: str, description: str,
                     entity_type: str, entity_id: str, entity_name: str) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "activity_type": activity_type,
        "description": description,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_name": entity_name,
        "occurred_at": _now(),
    }
    store["activities"][record_id] = record
    return record


# Client functions
def create_client(store: dict[str, Any], data: ClientCreateRequest) -> Optional[dict]:
    for client in store["clients"].values():
        if client["name"].lower() == data.name.lower():
            return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return {**record, "project_count": 0}


def get_clients(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["clients"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    items.sort(key=lambda i: i.get("name", "").lower())
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    result_items = [{**i, "project_count": _count_client_projects(store, i["id"])} for i in paginated]
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if not client:
        return None
    return {**client, "project_count": _count_client_projects(store, client_id)}


def update_client(store: dict[str, Any], client_id: str, data: ClientUpdateRequest) -> Any:
    client = store["clients"].get(client_id)
    if not client:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "name" in update_data:
        for c in store["clients"].values():
            if c["id"] != client_id and c["name"].lower() == update_data["name"].lower():
                return "duplicate"
    for field, value in update_data.items():
        client[field] = value
    client["updated_at"] = _now()
    return {**client, "project_count": _count_client_projects(store, client_id)}


def delete_client(store: dict[str, Any], client_id: str) -> str:
    if client_id not in store["clients"]:
        return "not_found"
    has_projects = any(p["client_id"] == client_id for p in store["projects"].values())
    if has_projects:
        return "has_projects"
    del store["clients"][client_id]
    return "deleted"


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    if data.client_id not in store["clients"]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record
    client_name = _get_client_name(store, data.client_id)
    _create_activity(store, "project_created", f"Project '{record['name']}' was created",
                     "project", record_id, record["name"])
    return {
        **record,
        "client_name": client_name,
        "step_count": 0,
        "task_count": 0,
    }


def get_projects(store: dict[str, Any], search: str = None, client_id: str = None,
                 status: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    result_items = []
    for p in paginated:
        result_items.append({
            **p,
            "client_name": _get_client_name(store, p["client_id"]),
            "step_count": _count_project_steps(store, p["id"]),
            "task_count": _count_project_tasks(store, p["id"]),
        })
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project_detail(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    steps.sort(key=lambda s: s.get("order_index", 0))
    step_responses = []
    for s in steps:
        step_responses.append({
            **s,
            "task_count": _count_step_tasks(store, s["id"]),
        })
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "steps": step_responses,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = _now()
    return {
        **project,
        "client_name": _get_client_name(store, project["client_id"]),
        "step_count": _count_project_steps(store, project_id),
        "task_count": _count_project_tasks(store, project_id),
    }


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project:
        return False
    project["status"] = "archived"
    project["updated_at"] = _now()
    return True


# Step functions
def get_project_steps(store: dict[str, Any], project_id: str) -> Optional[dict]:
    if project_id not in store["projects"]:
        return None
    steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    steps.sort(key=lambda s: s.get("order_index", 0))
    step_responses = [{**s, "task_count": _count_step_tasks(store, s["id"])} for s in steps]
    return {"items": step_responses}


def create_step(store: dict[str, Any], project_id: str, data: StepCreateRequest) -> Optional[dict]:
    if project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    existing_steps = [s for s in store["steps"].values() if s["project_id"] == project_id]
    order_index = data.order_index if data.order_index else len(existing_steps)
    record = {
        "id": record_id,
        "project_id": project_id,
        "name": data.name,
        "description": data.description,
        "order_index": order_index,
        "created_at": now,
        "updated_at": now,
    }
    store["steps"][record_id] = record
    return {**record, "task_count": 0}


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    return {**step, "task_count": _count_step_tasks(store, step_id)}


def update_step(store: dict[str, Any], step_id: str, data: StepUpdateRequest) -> Optional[dict]:
    step = store["steps"].get(step_id)
    if not step:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        step[field] = value
    step["updated_at"] = _now()
    return {**step, "task_count": _count_step_tasks(store, step_id)}


def delete_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["steps"]:
        return False
    tasks_to_delete = [t_id for t_id, t in store["tasks"].items() if t["step_id"] == step_id]
    for t_id in tasks_to_delete:
        del store["tasks"][t_id]
    del store["steps"][step_id]
    return True


# Task functions
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> Any:
    if data.step_id not in store["steps"]:
        return "step_not_found"
    if data.assignee_id not in store["users"]:
        return "user_not_found"
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "step_id": data.step_id,
        "assignee_id": data.assignee_id,
        "task_type": data.task_type,
        "description": data.description,
        "is_completed": False,
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    step_name, project_name, client_name, project_id, client_id = _get_step_info(store, data.step_id)
    assignee_name = _get_user_name(store, data.assignee_id)
    _create_notification(
        store, data.assignee_id,
        f"New {data.task_type} task assigned",
        f"You have been assigned a {data.task_type} task in {project_name}",
        "task_assigned", "task", record_id
    )
    _create_activity(store, "task_assigned", f"Task assigned to {assignee_name}",
                     "task", record_id, f"{project_name} - {step_name}")
    return {
        **record,
        "step_name": step_name,
        "assignee_name": assignee_name,
    }


def get_tasks(store: dict[str, Any], step_id: str = None, assignee_id: str = None,
              task_type: str = None, is_completed: bool = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["tasks"].values())
    if step_id:
        items = [i for i in items if i.get("step_id") == step_id]
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    if task_type:
        items = [i for i in items if i.get("task_type") == task_type]
    if is_completed is not None:
        items = [i for i in items if i.get("is_completed") == is_completed]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    result_items = []
    for t in paginated:
        step_name = store["steps"].get(t["step_id"], {}).get("name", "Unknown")
        assignee_name = _get_user_name(store, t["assignee_id"])
        result_items.append({**t, "step_name": step_name, "assignee_name": assignee_name})
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    step_name = store["steps"].get(task["step_id"], {}).get("name", "Unknown")
    assignee_name = _get_user_name(store, task["assignee_id"])
    return {**task, "step_name": step_name, "assignee_name": assignee_name}


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "is_completed" in update_data:
        if update_data["is_completed"] and not task["is_completed"]:
            task["completed_at"] = _now()
        elif not update_data["is_completed"] and task["is_completed"]:
            task["completed_at"] = None
    for field, value in update_data.items():
        task[field] = value
    task["updated_at"] = _now()
    step_name = store["steps"].get(task["step_id"], {}).get("name", "Unknown")
    assignee_name = _get_user_name(store, task["assignee_id"])
    return {**task, "step_name": step_name, "assignee_name": assignee_name}


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    return True


# Worklist functions
def get_worklist_tasks(store: dict[str, Any], user_id: str, search: str = None,
                       client_ids: list[str] = None, project_ids: list[str] = None,
                       task_types: list[str] = None, status: str = None,
                       sort_by: str = "assigned_at", order: str = "desc",
                       page: int = 1, page_size: int = 10) -> dict:
    items = []
    for task in store["tasks"].values():
        if task["assignee_id"] != user_id:
            continue
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        project = store["projects"].get(step["project_id"])
        if not project or project["status"] == "archived":
            continue
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        items.append({
            "id": task["id"],
            "client_id": client["id"],
            "client_name": client["name"],
            "project_id": project["id"],
            "project_name": project["name"],
            "step_id": step["id"],
            "step_name": step["name"],
            "task_type": task["task_type"],
            "is_completed": task["is_completed"],
            "assigned_at": task["assigned_at"],
            "completed_at": task["completed_at"],
            "created_at": task["created_at"],
            "updated_at": task["updated_at"],
        })
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i["client_name"].lower() or
            search_lower in i["project_name"].lower() or
            search_lower in i["step_name"].lower() or
            search_lower in i["task_type"].lower()
        )]
    if client_ids:
        items = [i for i in items if i["client_id"] in client_ids]
    if project_ids:
        items = [i for i in items if i["project_id"] in project_ids]
    if task_types:
        items = [i for i in items if i["task_type"] in task_types]
    if status:
        if status == "pending":
            items = [i for i in items if not i["is_completed"]]
        elif status == "completed":
            items = [i for i in items if i["is_completed"]]
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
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


def get_worklist_tasks_grouped(store: dict[str, Any], user_id: str, search: str = None,
                               client_ids: list[str] = None, project_ids: list[str] = None,
                               task_types: list[str] = None, clients_per_page: int = 10) -> dict:
    tasks_data = get_worklist_tasks(
        store, user_id, search=search, client_ids=client_ids,
        project_ids=project_ids, task_types=task_types,
        page=1, page_size=1000
    )
    all_tasks = tasks_data["items"]
    clients_dict = {}
    for task in all_tasks:
        client_id = task["client_id"]
        if client_id not in clients_dict:
            clients_dict[client_id] = {
                "client_id": client_id,
                "client_name": task["client_name"],
                "projects": {},
            }
        project_id = task["project_id"]
        if project_id not in clients_dict[client_id]["projects"]:
            clients_dict[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": task["project_name"],
                "tasks": [],
            }
        clients_dict[client_id]["projects"][project_id]["tasks"].append({
            "id": task["id"],
            "step_name": task["step_name"],
            "task_type": task["task_type"],
            "is_completed": task["is_completed"],
            "assigned_at": task["assigned_at"],
        })
    clients = []
    for client_data in list(clients_dict.values())[:clients_per_page]:
        projects = []
        total_client_tasks = 0
        for proj_data in client_data["projects"].values():
            step_ids = set(
                store["tasks"].get(t["id"], {}).get("step_id") for t in proj_data["tasks"]
            )
            projects.append({
                "project_id": proj_data["project_id"],
                "project_name": proj_data["project_name"],
                "step_count": len(step_ids),
                "task_count": len(proj_data["tasks"]),
                "tasks": proj_data["tasks"],
            })
            total_client_tasks += len(proj_data["tasks"])
        clients.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": total_client_tasks,
            "projects": projects,
        })
    return {
        "clients": clients,
        "total_tasks": len(all_tasks),
        "total_clients": len(clients_dict),
    }


def get_worklist_task(store: dict[str, Any], user_id: str, task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task["assignee_id"] != user_id:
        return None
    step = store["steps"].get(task["step_id"])
    if not step:
        return None
    project = store["projects"].get(step["project_id"])
    if not project:
        return None
    client = store["clients"].get(project["client_id"])
    if not client:
        return None
    return {
        "id": task["id"],
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_id": step["id"],
        "step_name": step["name"],
        "task_type": task["task_type"],
        "is_completed": task["is_completed"],
        "assigned_at": task["assigned_at"],
        "completed_at": task["completed_at"],
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def update_worklist_task_status(store: dict[str, Any], user_id: str, task_id: str, is_completed: bool) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task["assignee_id"] != user_id:
        return None
    now = _now()
    if is_completed and not task["is_completed"]:
        task["completed_at"] = now
        step_name, project_name, _, _, _ = _get_step_info(store, task["step_id"])
        _create_activity(store, "task_completed", f"Task completed in {project_name}",
                         "task", task_id, f"{project_name} - {step_name}")
    elif not is_completed and task["is_completed"]:
        task["completed_at"] = None
    task["is_completed"] = is_completed
    task["updated_at"] = now
    return get_worklist_task(store, user_id, task_id)


def get_worklist_filters(store: dict[str, Any], user_id: str) -> dict:
    clients_set = {}
    projects_set = {}
    task_types_set = set()
    for task in store["tasks"].values():
        if task["assignee_id"] != user_id:
            continue
        step = store["steps"].get(task["step_id"])
        if not step:
            continue
        project = store["projects"].get(step["project_id"])
        if not project or project["status"] == "archived":
            continue
        client = store["clients"].get(project["client_id"])
        if not client:
            continue
        clients_set[client["id"]] = client["name"]
        projects_set[project["id"]] = {"name": project["name"], "client_id": client["id"]}
        task_types_set.add(task["task_type"])
    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v["name"], "client_id": v["client_id"]} for k, v in projects_set.items()],
        "task_types": list(task_types_set),
    }


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any], user_id: str) -> dict:
    tasks = [t for t in store["tasks"].values() if t["assignee_id"] == user_id]
    total_tasks = len(tasks)
    pending_tasks = sum(1 for t in tasks if not t["is_completed"])
    completed_tasks = sum(1 for t in tasks if t["is_completed"])
    review_count = sum(1 for t in tasks if t["task_type"] == "Review")
    approval_count = sum(1 for t in tasks if t["task_type"] == "Approval")
    input_required_count = sum(1 for t in tasks if t["task_type"] == "Input Required")
    active_projects = sum(1 for p in store["projects"].values() if p["status"] == "active")
    total_clients = len(store["clients"])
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
    }


def get_recent_activity(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    activities = list(store["activities"].values())
    activities.sort(key=lambda a: a["occurred_at"], reverse=True)
    return {"items": activities[:limit]}


# Marketplace functions
def get_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                          is_featured: bool = None, sort_by: str = "popularity",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    if sort_by == "popularity":
        items.sort(key=lambda i: i.get("popularity_score", 0), reverse=True)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower())
    else:
        items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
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


# Favorites functions
def get_favorites(store: dict[str, Any], user_id: str, entity_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = [f for f in store["favorites"].values() if f["user_id"] == user_id]
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    result_items = []
    for f in paginated:
        entity_name = _get_entity_name(store, f["entity_type"], f["entity_id"])
        result_items.append({**f, "entity_name": entity_name})
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def add_favorite(store: dict[str, Any], user_id: str, data: FavoriteCreateRequest) -> Any:
    if not _entity_exists(store, data.entity_type, data.entity_id):
        return "not_found"
    for f in store["favorites"].values():
        if (f["user_id"] == user_id and f["entity_type"] == data.entity_type and
            f["entity_id"] == data.entity_id):
            return "duplicate"
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "entity_type": data.entity_type,
        "entity_id": data.entity_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    entity_name = _get_entity_name(store, data.entity_type, data.entity_id)
    return {**record, "entity_name": entity_name}


def remove_favorite(store: dict[str, Any], user_id: str, favorite_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite["user_id"] != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


# Chat functions
def get_chats(store: dict[str, Any], user_id: str, search: str = None,
              is_archived: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["chats"].values() if c["user_id"] == user_id and c["is_archived"] == is_archived]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    items.sort(key=lambda i: i.get("updated_at") or "", reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    result_items = []
    for c in paginated:
        result_items.append({
            **c,
            "message_count": _count_chat_messages(store, c["id"]),
            "last_message_at": _get_last_message_at(store, c["id"]),
        })
    return {
        "items": result_items,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def create_chat(store: dict[str, Any], user_id: str, data: ChatCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": data.title or "New Chat",
        "is_archived": False,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record
    if data.initial_message:
        _add_chat_message(store, record_id, "user", data.initial_message)
        ai_response = f"Thank you for your message. I'm here to help you with '{data.initial_message[:50]}...'"
        _add_chat_message(store, record_id, "assistant", ai_response)
    return {
        **record,
        "message_count": _count_chat_messages(store, record_id),
        "last_message_at": _get_last_message_at(store, record_id),
    }


def _add_chat_message(store: dict[str, Any], chat_id: str, role: str, content: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "chat_id": chat_id,
        "role": role,
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][record_id] = record
    if chat_id in store["chats"]:
        store["chats"][chat_id]["updated_at"] = now
    return record


def get_chat_detail(store: dict[str, Any], user_id: str, chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m["created_at"])
    return {**chat, "messages": messages}


def update_chat(store: dict[str, Any], user_id: str, chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    if data.title:
        chat["title"] = data.title
    chat["updated_at"] = _now()
    return {
        **chat,
        "message_count": _count_chat_messages(store, chat_id),
        "last_message_at": _get_last_message_at(store, chat_id),
    }


def archive_chat(store: dict[str, Any], user_id: str, chat_id: str, is_archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    chat["is_archived"] = is_archived
    chat["updated_at"] = _now()
    return {
        **chat,
        "message_count": _count_chat_messages(store, chat_id),
        "last_message_at": _get_last_message_at(store, chat_id),
    }


def delete_chat(store: dict[str, Any], user_id: str, chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return False
    messages_to_delete = [m_id for m_id, m in store["chat_messages"].items() if m["chat_id"] == chat_id]
    for m_id in messages_to_delete:
        del store["chat_messages"][m_id]
    del store["chats"][chat_id]
    return True


def send_chat_message(store: dict[str, Any], user_id: str, chat_id: str,
                      data: ChatMessageCreateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None
    user_message = _add_chat_message(store, chat_id, "user", data.content)
    ai_response = f"I understand you're asking about: '{data.content[:100]}'. How can I assist you further?"
    assistant_message = _add_chat_message(store, chat_id, "assistant", ai_response)
    _create_activity(store, "chat_message", f"Message sent in chat '{chat['title']}'",
                     "chat", chat_id, chat["title"])
    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


# User functions
def get_current_user(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)
    if not user:
        now = _now()
        user = {
            "id": user_id,
            "email": "demo@example.com",
            "full_name": "Demo User",
            "job_title": "Project Manager",
            "avatar_url": None,
            "preferences": {"theme": "auto", "notifications_enabled": True},
            "created_at": now,
            "updated_at": now,
        }
        store["users"][user_id] = user
    return user


def update_current_user(store: dict[str, Any], user_id: str, data: UserProfileUpdateRequest) -> dict:
    user = get_current_user(store, user_id)
    update_data = data.model_dump(exclude_unset=True)
    if "preferences" in update_data and update_data["preferences"]:
        if user.get("preferences"):
            user["preferences"].update(update_data["preferences"].model_dump(exclude_unset=True))
        else:
            user["preferences"] = update_data["preferences"].model_dump()
        del update_data["preferences"]
    for field, value in update_data.items():
        user[field] = value
    user["updated_at"] = _now()
    return user


# Notification functions
def get_notifications(store: dict[str, Any], user_id: str, is_read: bool = None,
                      page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    unread_count = sum(1 for n in store["notifications"].values()
                       if n["user_id"] == user_id and not n.get("is_read"))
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
        }
    }


def mark_notification_read(store: dict[str, Any], user_id: str, notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification or notification["user_id"] != user_id:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    updated_count = 0
    for notification in store["notifications"].values():
        if notification["user_id"] == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            updated_count += 1
    return {"updated_count": updated_count}


# Seed data
def seed_data() -> None:
    store = get_store()
    if store["users"]:
        return
    now = _now()
    user_id = "00000000-0000-0000-0000-000000000001"
    store["users"][user_id] = {
        "id": user_id,
        "email": "demo@example.com",
        "full_name": "John Smith",
        "job_title": "Senior Project Manager",
        "avatar_url": None,
        "preferences": {"theme": "auto", "notifications_enabled": True},
        "created_at": now,
        "updated_at": now,
    }
    user2_id = "00000000-0000-0000-0000-000000000002"
    store["users"][user2_id] = {
        "id": user2_id,
        "email": "jane@example.com",
        "full_name": "Jane Doe",
        "job_title": "Business Analyst",
        "avatar_url": None,
        "preferences": {"theme": "light", "notifications_enabled": True},
        "created_at": now,
        "updated_at": now,
    }
    client1_id = str(uuid.uuid4())
    store["clients"][client1_id] = {
        "id": client1_id,
        "name": "Acme Corporation",
        "description": "Global technology solutions provider",
        "industry": "Technology",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    client2_id = str(uuid.uuid4())
    store["clients"][client2_id] = {
        "id": client2_id,
        "name": "Beta Industries",
        "description": "Manufacturing and logistics company",
        "industry": "Manufacturing",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    client3_id = str(uuid.uuid4())
    store["clients"][client3_id] = {
        "id": client3_id,
        "name": "Gamma Healthcare",
        "description": "Healthcare services provider",
        "industry": "Healthcare",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    project1_id = str(uuid.uuid4())
    store["projects"][project1_id] = {
        "id": project1_id,
        "client_id": client1_id,
        "name": "Digital Transformation Initiative",
        "description": "Comprehensive digital transformation project",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    project2_id = str(uuid.uuid4())
    store["projects"][project2_id] = {
        "id": project2_id,
        "client_id": client1_id,
        "name": "Cloud Migration Project",
        "description": "Migrate legacy systems to cloud infrastructure",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    project3_id = str(uuid.uuid4())
    store["projects"][project3_id] = {
        "id": project3_id,
        "client_id": client2_id,
        "name": "Supply Chain Optimization",
        "description": "Optimize supply chain processes",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    project4_id = str(uuid.uuid4())
    store["projects"][project4_id] = {
        "id": project4_id,
        "client_id": client3_id,
        "name": "Patient Portal Development",
        "description": "Develop patient-facing web portal",
        "status": "on_hold",
        "created_at": now,
        "updated_at": now,
    }
    step1_id = str(uuid.uuid4())
    store["steps"][step1_id] = {
        "id": step1_id,
        "project_id": project1_id,
        "name": "Requirements Gathering",
        "description": "Collect and document business requirements",
        "order_index": 0,
        "created_at": now,
        "updated_at": now,
    }
    step2_id = str(uuid.uuid4())
    store["steps"][step2_id] = {
        "id": step2_id,
        "project_id": project1_id,
        "name": "Solution Design",
        "description": "Design technical solution architecture",
        "order_index": 1,
        "created_at": now,
        "updated_at": now,
    }
    step3_id = str(uuid.uuid4())
    store["steps"][step3_id] = {
        "id": step3_id,
        "project_id": project2_id,
        "name": "Infrastructure Assessment",
        "description": "Assess current infrastructure",
        "order_index": 0,
        "created_at": now,
        "updated_at": now,
    }
    step4_id = str(uuid.uuid4())
    store["steps"][step4_id] = {
        "id": step4_id,
        "project_id": project3_id,
        "name": "Process Analysis",
        "description": "Analyze current supply chain processes",
        "order_index": 0,
        "created_at": now,
        "updated_at": now,
    }
    task1_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id,
        "step_id": step1_id,
        "assignee_id": user_id,
        "task_type": "Review",
        "description": "Review stakeholder interview notes",
        "is_completed": False,
        "assigned_at": now - timedelta(days=2),
        "completed_at": None,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    task2_id = str(uuid.uuid4())
    store["tasks"][task2_id] = {
        "id": task2_id,
        "step_id": step1_id,
        "assignee_id": user_id,
        "task_type": "Approval",
        "description": "Approve requirements document",
        "is_completed": False,
        "assigned_at": now - timedelta(days=1),
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    task3_id = str(uuid.uuid4())
    store["tasks"][task3_id] = {
        "id": task3_id,
        "step_id": step2_id,
        "assignee_id": user_id,
        "task_type": "Input Required",
        "description": "Provide technical specifications input",
        "is_completed": False,
        "assigned_at": now,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    task4_id = str(uuid.uuid4())
    store["tasks"][task4_id] = {
        "id": task4_id,
        "step_id": step3_id,
        "assignee_id": user_id,
        "task_type": "Review",
        "description": "Review infrastructure audit report",
        "is_completed": True,
        "assigned_at": now - timedelta(days=5),
        "completed_at": now - timedelta(days=3),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3),
    }
    task5_id = str(uuid.uuid4())
    store["tasks"][task5_id] = {
        "id": task5_id,
        "step_id": step4_id,
        "assignee_id": user_id,
        "task_type": "Approval",
        "description": "Approve process optimization plan",
        "is_completed": False,
        "assigned_at": now - timedelta(hours=6),
        "completed_at": None,
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=6),
    }
    mp1_id = str(uuid.uuid4())
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "AI Document Analyzer",
        "description": "Automatically analyze and extract insights from documents",
        "long_description": "Our AI Document Analyzer uses advanced machine learning to extract key information, identify patterns, and provide actionable insights from your documents.",
        "category": "ai_starter",
        "icon_url": None,
        "is_featured": True,
        "popularity_score": 95,
        "features": ["OCR support", "Multi-language", "Custom training"],
        "use_cases": ["Contract analysis", "Invoice processing", "Report summarization"],
        "created_at": now,
        "updated_at": now,
    }
    mp2_id = str(uuid.uuid4())
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Project Dashboard Template",
        "description": "Ready-to-use project dashboard template",
        "long_description": "A comprehensive dashboard template for tracking project progress, team performance, and key metrics.",
        "category": "template",
        "icon_url": None,
        "is_featured": True,
        "popularity_score": 87,
        "features": ["Customizable widgets", "Real-time updates", "Export options"],
        "use_cases": ["Project tracking", "Team management", "Executive reporting"],
        "created_at": now,
        "updated_at": now,
    }
    mp3_id = str(uuid.uuid4())
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Slack Integration",
        "description": "Connect your workspace with Slack",
        "long_description": "Seamlessly integrate with Slack to receive notifications, updates, and collaborate with your team.",
        "category": "integration",
        "icon_url": None,
        "is_featured": False,
        "popularity_score": 72,
        "features": ["Two-way sync", "Custom notifications", "Channel mapping"],
        "use_cases": ["Team collaboration", "Instant notifications", "Workflow automation"],
        "created_at": now,
        "updated_at": now,
    }
    mp4_id = str(uuid.uuid4())
    store["marketplace_items"][mp4_id] = {
        "id": mp4_id,
        "name": "Time Tracking Tool",
        "description": "Track time spent on tasks and projects",
        "long_description": "A powerful time tracking tool that helps teams monitor productivity and optimize resource allocation.",
        "category": "tool",
        "icon_url": None,
        "is_featured": False,
        "popularity_score": 65,
        "features": ["Automatic tracking", "Reports", "Integrations"],
        "use_cases": ["Productivity analysis", "Billing", "Resource planning"],
        "created_at": now,
        "updated_at": now,
    }
    chat1_id = str(uuid.uuid4())
    store["chats"][chat1_id] = {
        "id": chat1_id,
        "user_id": user_id,
        "title": "Project Planning Help",
        "is_archived": False,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=2),
    }
    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "Can you help me plan the milestones for my digital transformation project?",
        "created_at": now - timedelta(days=1),
    }
    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "Of course! For a digital transformation project, I recommend breaking it down into key phases: Discovery, Planning, Implementation, Testing, and Rollout. Would you like me to elaborate on each phase?",
        "created_at": now - timedelta(days=1) + timedelta(minutes=1),
    }
    notif1_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user_id,
        "title": "New task assigned",
        "message": "You have been assigned a Review task in Digital Transformation Initiative",
        "notification_type": "task_assigned",
        "is_read": False,
        "entity_type": "task",
        "entity_id": task1_id,
        "created_at": now - timedelta(days=2),
    }
    notif2_id = str(uuid.uuid4())
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user_id,
        "title": "Task completed",
        "message": "Infrastructure audit review has been completed",
        "notification_type": "task_completed",
        "is_read": True,
        "entity_type": "task",
        "entity_id": task4_id,
        "created_at": now - timedelta(days=3),
    }
    notif3_id = str(uuid.uuid4())
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user_id,
        "title": "Welcome!",
        "message": "Welcome to the Worklist Management System. Get started by reviewing your assigned tasks.",
        "notification_type": "system",
        "is_read": False,
        "entity_type": None,
        "entity_id": None,
        "created_at": now - timedelta(days=7),
    }
    activity1_id = str(uuid.uuid4())
    store["activities"][activity1_id] = {
        "id": activity1_id,
        "activity_type": "project_created",
        "description": "Project 'Digital Transformation Initiative' was created",
        "entity_type": "project",
        "entity_id": project1_id,
        "entity_name": "Digital Transformation Initiative",
        "occurred_at": now - timedelta(days=7),
    }
    activity2_id = str(uuid.uuid4())
    store["activities"][activity2_id] = {
        "id": activity2_id,
        "activity_type": "task_assigned",
        "description": "Task assigned to John Smith",
        "entity_type": "task",
        "entity_id": task1_id,
        "entity_name": "Digital Transformation Initiative - Requirements Gathering",
        "occurred_at": now - timedelta(days=2),
    }
    activity3_id = str(uuid.uuid4())
    store["activities"][activity3_id] = {
        "id": activity3_id,
        "activity_type": "task_completed",
        "description": "Task completed in Cloud Migration Project",
        "entity_type": "task",
        "entity_id": task4_id,
        "entity_name": "Cloud Migration Project - Infrastructure Assessment",
        "occurred_at": now - timedelta(days=3),
    }