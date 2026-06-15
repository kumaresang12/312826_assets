import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest,
    TaskCreateRequest, TaskUpdateRequest,
    BulkAssignRequest,
    FavoriteCreateRequest,
    ChatCreateRequest, ChatUpdateRequest,
)
from src.database import get_store


# Current user ID (simulated)
CURRENT_USER_ID = "00000000-0000-0000-0000-000000000001"


# --- Users ---
def get_current_user(store: dict[str, Any]) -> dict:
    user = store["users"].get(CURRENT_USER_ID)
    return user


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    page: int = 1,
    page_size: int = 50,
) -> dict:
    items = list(store["users"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower() or search_lower in i.get("email", "").lower()
        ]

    if project_id:
        member_user_ids = {
            m["user_id"] for m in store["project_members"].values()
            if m["project_id"] == project_id
        }
        items = [i for i in items if i["id"] in member_user_ids]

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


# --- Clients ---
def get_clients(
    store: dict[str, Any],
    search: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    for item in items:
        item["project_count"] = sum(
            1 for p in store["projects"].values() if p["client_id"] == item["id"]
        )

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        client["project_count"] = sum(
            1 for p in store["projects"].values() if p["client_id"] == client_id
        )
    return client


# --- Projects ---
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    client = store["clients"].get(data.client_id)

    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "client_id": data.client_id,
        "client_name": client["name"] if client else "",
        "owner_id": CURRENT_USER_ID,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][record_id] = record

    # Add owner as project member
    member_id = str(uuid.uuid4())
    user = store["users"].get(CURRENT_USER_ID)
    store["project_members"][member_id] = {
        "id": member_id,
        "project_id": record_id,
        "user_id": CURRENT_USER_ID,
        "role": "owner",
        "created_at": now,
    }

    return record


def get_projects(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["projects"].values())

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    if client_id:
        items = [i for i in items if i.get("client_id") == client_id]

    for item in items:
        client = store["clients"].get(item["client_id"])
        item["client_name"] = client["name"] if client else ""

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None

    client = store["clients"].get(project["client_id"])
    owner = store["users"].get(project["owner_id"])

    members = []
    for m in store["project_members"].values():
        if m["project_id"] == project_id:
            user = store["users"].get(m["user_id"])
            if user:
                members.append({
                    "user_id": user["id"],
                    "name": user["name"],
                    "email": user["email"],
                    "role": m["role"],
                    "avatar_url": user.get("avatar_url"),
                })

    task_count = sum(1 for t in store["tasks"].values() if t["project_id"] == project_id)

    return {
        **project,
        "client_name": client["name"] if client else "",
        "owner_name": owner["name"] if owner else "",
        "member_count": len(members),
        "task_count": task_count,
        "members": members,
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    client = store["clients"].get(record["client_id"])
    record["client_name"] = client["name"] if client else ""

    return record


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False

    store["projects"][project_id]["status"] = "archived"
    store["projects"][project_id]["updated_at"] = datetime.utcnow()

    # Archive related tasks
    for task in store["tasks"].values():
        if task["project_id"] == project_id:
            task["status"] = "completed"
            task["completed_at"] = datetime.utcnow()
            task["updated_at"] = datetime.utcnow()

    return True


# --- Tasks ---
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project = store["projects"].get(data.project_id)
    step = store["steps"].get(data.step_id) if data.step_id else None

    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "project_id": data.project_id,
        "project_name": project["name"] if project else "",
        "step_id": data.step_id,
        "step_name": step["name"] if step else None,
        "task_type": data.task_type,
        "status": "pending",
        "priority": data.priority,
        "due_date": data.due_date,
        "created_by": CURRENT_USER_ID,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record

    # Create assignments
    assignees = []
    if data.assignee_ids:
        for user_id in data.assignee_ids:
            user = store["users"].get(user_id)
            if user:
                assignment_id = str(uuid.uuid4())
                store["task_assignments"][assignment_id] = {
                    "id": assignment_id,
                    "task_id": record_id,
                    "user_id": user_id,
                    "assigned_at": now,
                }
                assignees.append({
                    "user_id": user_id,
                    "name": user["name"],
                    "email": user["email"],
                    "avatar_url": user.get("avatar_url"),
                    "assigned_at": now,
                })

    record["assignees"] = assignees
    return record


def get_tasks(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    assignee_id: str = None,
    task_type: list[str] = None,
    status: str = None,
    priority: str = None,
    due_date_from: str = None,
    due_date_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["tasks"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower() or search_lower in str(i.get("description", "")).lower()
        ]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if assignee_id:
        task_ids = {
            a["task_id"] for a in store["task_assignments"].values()
            if a["user_id"] == assignee_id
        }
        items = [i for i in items if i["id"] in task_ids]

    if task_type:
        items = [i for i in items if i.get("task_type") in task_type]

    if status:
        items = [i for i in items if i.get("status") == status]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    if due_date_from:
        try:
            from_date = date.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") and i["due_date"] >= from_date]
        except ValueError:
            pass

    if due_date_to:
        try:
            to_date = date.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") and i["due_date"] <= to_date]
        except ValueError:
            pass

    # Enrich with assignees
    for item in items:
        project = store["projects"].get(item["project_id"])
        item["project_name"] = project["name"] if project else ""
        step = store["steps"].get(item.get("step_id")) if item.get("step_id") else None
        item["step_name"] = step["name"] if step else None
        item["assignees"] = _get_task_assignees(store, item["id"])

    reverse = order == "desc"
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
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


def _get_task_assignees(store: dict[str, Any], task_id: str) -> list[dict]:
    assignees = []
    for a in store["task_assignments"].values():
        if a["task_id"] == task_id:
            user = store["users"].get(a["user_id"])
            if user:
                assignees.append({
                    "user_id": user["id"],
                    "name": user["name"],
                    "email": user["email"],
                    "avatar_url": user.get("avatar_url"),
                    "assigned_at": a["assigned_at"],
                })
    return assignees


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    project = store["projects"].get(task["project_id"])
    client = store["clients"].get(project["client_id"]) if project else None
    step = store["steps"].get(task.get("step_id")) if task.get("step_id") else None
    created_by_user = store["users"].get(task["created_by"])

    return {
        **task,
        "project_name": project["name"] if project else "",
        "client_id": project["client_id"] if project else "",
        "client_name": client["name"] if client else "",
        "step_name": step["name"] if step else None,
        "created_by_name": created_by_user["name"] if created_by_user else "",
        "assignees": _get_task_assignees(store, task_id),
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    if "status" in update_data:
        if update_data["status"] == "completed" and record.get("status") != "completed":
            record["completed_at"] = datetime.utcnow()
        elif update_data["status"] == "pending":
            record["completed_at"] = None

    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()

    project = store["projects"].get(record["project_id"])
    record["project_name"] = project["name"] if project else ""
    step = store["steps"].get(record.get("step_id")) if record.get("step_id") else None
    record["step_name"] = step["name"] if step else None
    record["assignees"] = _get_task_assignees(store, task_id)

    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False

    del store["tasks"][task_id]

    # Delete assignments
    to_delete = [a_id for a_id, a in store["task_assignments"].items() if a["task_id"] == task_id]
    for a_id in to_delete:
        del store["task_assignments"][a_id]

    return True


# --- Task Assignments ---
def assign_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    # Check if already assigned
    for a in store["task_assignments"].values():
        if a["task_id"] == task_id and a["user_id"] == user_id:
            return None

    user = store["users"].get(user_id)
    if not user:
        return None

    assignment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": assignment_id,
        "task_id": task_id,
        "user_id": user_id,
        "assigned_at": now,
    }
    store["task_assignments"][assignment_id] = record

    return {
        "id": assignment_id,
        "task_id": task_id,
        "user_id": user_id,
        "user_name": user["name"],
        "assigned_at": now,
    }


def bulk_assign_tasks(store: dict[str, Any], data: BulkAssignRequest) -> dict:
    assignments = []
    now = datetime.utcnow()

    for task_id in data.task_ids:
        if task_id not in store["tasks"]:
            continue
        for user_id in data.user_ids:
            user = store["users"].get(user_id)
            if not user:
                continue
            # Check if already assigned
            already_assigned = any(
                a["task_id"] == task_id and a["user_id"] == user_id
                for a in store["task_assignments"].values()
            )
            if already_assigned:
                continue

            assignment_id = str(uuid.uuid4())
            record = {
                "id": assignment_id,
                "task_id": task_id,
                "user_id": user_id,
                "assigned_at": now,
            }
            store["task_assignments"][assignment_id] = record
            assignments.append({
                "id": assignment_id,
                "task_id": task_id,
                "user_id": user_id,
                "user_name": user["name"],
                "assigned_at": now,
            })

    return {
        "assignments_created": len(assignments),
        "assignments": assignments,
    }


# --- Worklist Tasks ---
def get_worklist_tasks(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: list[str] = None,
    status: str = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
    view: str = "flat",
) -> dict:
    # Get tasks assigned to current user
    user_task_ids = {
        a["task_id"]: a["assigned_at"]
        for a in store["task_assignments"].values()
        if a["user_id"] == CURRENT_USER_ID
    }

    items = []
    for task_id, assigned_at in user_task_ids.items():
        task = store["tasks"].get(task_id)
        if not task:
            continue

        project = store["projects"].get(task["project_id"])
        if not project or project.get("status") == "archived":
            continue

        client = store["clients"].get(project["client_id"])
        step = store["steps"].get(task.get("step_id")) if task.get("step_id") else None

        item = {
            "id": task["id"],
            "client_id": project["client_id"],
            "client_name": client["name"] if client else "",
            "project_id": task["project_id"],
            "project_name": project["name"],
            "step_id": task.get("step_id") or "",
            "step_name": step["name"] if step else "Default Step",
            "task_type": task["task_type"],
            "status": task["status"],
            "assigned_at": assigned_at,
            "completed_at": task.get("completed_at"),
        }
        items.append(item)

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i["client_name"].lower()
            or search_lower in i["project_name"].lower()
            or search_lower in i["step_name"].lower()
            or search_lower in i["task_type"].lower()
        ]

    if client_id:
        items = [i for i in items if i["client_id"] == client_id]

    if project_id:
        items = [i for i in items if i["project_id"] == project_id]

    if task_type:
        items = [i for i in items if i["task_type"] in task_type]

    if status:
        items = [i for i in items if i["status"] == status]

    reverse = order == "desc"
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
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


def get_worklist_tasks_grouped(
    store: dict[str, Any],
    search: str = None,
    client_id: str = None,
    project_id: str = None,
    task_type: list[str] = None,
    clients_per_page: int = 10,
) -> dict:
    # Get all worklist items first
    result = get_worklist_tasks(
        store,
        search=search,
        client_id=client_id,
        project_id=project_id,
        task_type=task_type,
        page=1,
        page_size=10000,
    )
    items = result["items"]

    # Group by client
    clients_dict = {}
    for item in items:
        cid = item["client_id"]
        if cid not in clients_dict:
            clients_dict[cid] = {
                "client_id": cid,
                "client_name": item["client_name"],
                "projects": {},
            }

        pid = item["project_id"]
        if pid not in clients_dict[cid]["projects"]:
            clients_dict[cid]["projects"][pid] = {
                "project_id": pid,
                "project_name": item["project_name"],
                "tasks": [],
            }

        clients_dict[cid]["projects"][pid]["tasks"].append(item)

    # Build response
    clients = []
    for client_data in list(clients_dict.values())[:clients_per_page]:
        projects = []
        for project_data in client_data["projects"].values():
            steps = set(t["step_id"] for t in project_data["tasks"])
            projects.append({
                "project_id": project_data["project_id"],
                "project_name": project_data["project_name"],
                "step_count": len(steps),
                "task_count": len(project_data["tasks"]),
                "tasks": project_data["tasks"],
            })

        clients.append({
            "client_id": client_data["client_id"],
            "client_name": client_data["client_name"],
            "project_count": len(projects),
            "task_count": sum(p["task_count"] for p in projects),
            "projects": projects,
        })

    return {
        "clients": clients,
        "total_tasks": len(items),
        "total_clients": len(clients_dict),
    }


def get_worklist_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    # Check if assigned to current user
    assigned = any(
        a["task_id"] == task_id and a["user_id"] == CURRENT_USER_ID
        for a in store["task_assignments"].values()
    )

    assignment = next(
        (a for a in store["task_assignments"].values()
         if a["task_id"] == task_id and a["user_id"] == CURRENT_USER_ID),
        None
    )

    project = store["projects"].get(task["project_id"])
    client = store["clients"].get(project["client_id"]) if project else None
    step = store["steps"].get(task.get("step_id")) if task.get("step_id") else None
    journey = store["journeys"].get(step.get("journey_id")) if step and step.get("journey_id") else None

    return {
        "id": task["id"],
        "client_id": project["client_id"] if project else "",
        "client_name": client["name"] if client else "",
        "project_id": task["project_id"],
        "project_name": project["name"] if project else "",
        "step_id": task.get("step_id") or "",
        "step_name": step["name"] if step else "Default Step",
        "journey_id": step.get("journey_id") if step else None,
        "journey_name": journey["name"] if journey else None,
        "task_type": task["task_type"],
        "status": task["status"],
        "description": task.get("description"),
        "navigation_url": f"/projects/{task['project_id']}/tasks/{task_id}",
        "assigned_at": assignment["assigned_at"] if assignment else datetime.utcnow(),
        "completed_at": task.get("completed_at"),
    }


def update_worklist_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    if status == "completed" and task.get("status") != "completed":
        task["completed_at"] = datetime.utcnow()
    elif status == "pending":
        task["completed_at"] = None

    task["status"] = status
    task["updated_at"] = datetime.utcnow()

    return get_worklist_task(store, task_id)


def get_worklist_filters(store: dict[str, Any]) -> dict:
    # Get tasks assigned to current user
    user_task_ids = {
        a["task_id"] for a in store["task_assignments"].values()
        if a["user_id"] == CURRENT_USER_ID
    }

    clients_set = {}
    projects_set = {}
    task_types_set = set()

    for task_id in user_task_ids:
        task = store["tasks"].get(task_id)
        if not task:
            continue

        project = store["projects"].get(task["project_id"])
        if not project or project.get("status") == "archived":
            continue

        client = store["clients"].get(project["client_id"])

        if client:
            clients_set[client["id"]] = {"id": client["id"], "name": client["name"]}
        projects_set[project["id"]] = {"id": project["id"], "name": project["name"]}
        task_types_set.add(task["task_type"])

    return {
        "clients": list(clients_set.values()),
        "projects": list(projects_set.values()),
        "task_types": list(task_types_set),
    }


# --- Dashboard ---
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    # Get tasks assigned to current user
    user_task_ids = {
        a["task_id"] for a in store["task_assignments"].values()
        if a["user_id"] == CURRENT_USER_ID
    }

    user_tasks = [store["tasks"].get(t_id) for t_id in user_task_ids if store["tasks"].get(t_id)]

    today = date.today()
    pending_tasks = sum(1 for t in user_tasks if t.get("status") == "pending")
    completed_today = sum(
        1 for t in user_tasks
        if t.get("status") == "completed"
        and t.get("completed_at")
        and t["completed_at"].date() == today
    )
    overdue_tasks = sum(
        1 for t in user_tasks
        if t.get("status") == "pending"
        and t.get("due_date")
        and t["due_date"] < today
    )

    active_projects = sum(
        1 for p in store["projects"].values()
        if p.get("status") == "active"
    )

    tasks_by_type = {
        "review": sum(1 for t in user_tasks if t.get("task_type") == "Review"),
        "approval": sum(1 for t in user_tasks if t.get("task_type") == "Approval"),
        "input_required": sum(1 for t in user_tasks if t.get("task_type") == "Input Required"),
    }

    recent_activity = [
        {
            "id": str(uuid.uuid4()),
            "type": "task_assigned",
            "description": "New task assigned: Review quarterly report",
            "timestamp": datetime.utcnow() - timedelta(hours=1),
        },
        {
            "id": str(uuid.uuid4()),
            "type": "task_completed",
            "description": "Task completed: Submit budget proposal",
            "timestamp": datetime.utcnow() - timedelta(hours=3),
        },
        {
            "id": str(uuid.uuid4()),
            "type": "project_created",
            "description": "New project created: Q4 Marketing Campaign",
            "timestamp": datetime.utcnow() - timedelta(days=1),
        },
    ]

    return {
        "pending_tasks": pending_tasks,
        "completed_tasks_today": completed_today,
        "overdue_tasks": overdue_tasks,
        "active_projects": active_projects,
        "tasks_by_type": tasks_by_type,
        "recent_activity": recent_activity,
    }


# --- Marketplace ---
def get_marketplace_items(
    store: dict[str, Any],
    search: str = None,
    category: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("description", "").lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    # Check if favorited by current user
    user_favorites = {
        f["item_id"] for f in store["favorites"].values()
        if f["user_id"] == CURRENT_USER_ID and f["item_type"] == "marketplace_item"
    }

    for item in items:
        item["is_favorited"] = item["id"] in user_favorites

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    item = store["marketplace_items"].get(item_id)
    if not item:
        return None

    user_favorites = {
        f["item_id"] for f in store["favorites"].values()
        if f["user_id"] == CURRENT_USER_ID and f["item_type"] == "marketplace_item"
    }

    return {
        **item,
        "is_favorited": item["id"] in user_favorites,
    }


# --- Favorites ---
def get_favorites(
    store: dict[str, Any],
    item_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        f for f in store["favorites"].values()
        if f["user_id"] == CURRENT_USER_ID
    ]

    if item_type:
        items = [i for i in items if i.get("item_type") == item_type]

    # Resolve item names
    for item in items:
        item_name = ""
        if item["item_type"] == "project":
            proj = store["projects"].get(item["item_id"])
            item_name = proj["name"] if proj else "Unknown Project"
        elif item["item_type"] == "chat":
            chat = store["chats"].get(item["item_id"])
            item_name = chat["title"] if chat else "Unknown Chat"
        elif item["item_type"] == "marketplace_item":
            mp = store["marketplace_items"].get(item["item_id"])
            item_name = mp["name"] if mp else "Unknown Item"
        item["item_name"] = item_name

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


def add_favorite(store: dict[str, Any], data: FavoriteCreateRequest) -> Optional[dict]:
    # Check if already favorited
    for f in store["favorites"].values():
        if (f["user_id"] == CURRENT_USER_ID and
            f["item_type"] == data.item_type and
            f["item_id"] == data.item_id):
            return None

    # Verify item exists
    item_name = ""
    if data.item_type == "project":
        proj = store["projects"].get(data.item_id)
        if not proj:
            return None
        item_name = proj["name"]
    elif data.item_type == "chat":
        chat = store["chats"].get(data.item_id)
        if not chat:
            return None
        item_name = chat["title"]
    elif data.item_type == "marketplace_item":
        mp = store["marketplace_items"].get(data.item_id)
        if not mp:
            return None
        item_name = mp["name"]

    fav_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": fav_id,
        "user_id": CURRENT_USER_ID,
        "item_type": data.item_type,
        "item_id": data.item_id,
        "item_name": item_name,
        "created_at": now,
    }
    store["favorites"][fav_id] = record
    return record


def remove_favorite(store: dict[str, Any], favorite_id: str) -> bool:
    fav = store["favorites"].get(favorite_id)
    if not fav or fav["user_id"] != CURRENT_USER_ID:
        return False
    del store["favorites"][favorite_id]
    return True


# --- Chats ---
def create_chat(store: dict[str, Any], data: ChatCreateRequest) -> dict:
    chat_id = str(uuid.uuid4())
    now = datetime.utcnow()

    title = data.title or "New Chat"
    if data.initial_message and not data.title:
        title = data.initial_message[:50] + "..." if len(data.initial_message) > 50 else data.initial_message

    project_name = None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        project_name = project["name"] if project else None

    record = {
        "id": chat_id,
        "user_id": CURRENT_USER_ID,
        "title": title,
        "project_id": data.project_id,
        "project_name": project_name,
        "is_archived": False,
        "last_message_at": now if data.initial_message else None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][chat_id] = record

    # Create initial message if provided
    if data.initial_message:
        msg_id = str(uuid.uuid4())
        store["chat_messages"][msg_id] = {
            "id": msg_id,
            "chat_id": chat_id,
            "role": "user",
            "content": data.initial_message,
            "created_at": now,
        }

        # AI response
        ai_msg_id = str(uuid.uuid4())
        store["chat_messages"][ai_msg_id] = {
            "id": ai_msg_id,
            "chat_id": chat_id,
            "role": "assistant",
            "content": f"Thank you for your message. How can I help you with '{data.initial_message[:30]}...'?",
            "created_at": now,
        }

    record["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id)
    return record


def get_chats(
    store: dict[str, Any],
    search: str = None,
    project_id: str = None,
    archived: bool = False,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [
        c for c in store["chats"].values()
        if c["user_id"] == CURRENT_USER_ID
    ]

    if not archived:
        items = [i for i in items if not i.get("is_archived", False)]
    else:
        items = [i for i in items if i.get("is_archived", False)]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    # Enrich with message count and project name
    for item in items:
        item["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == item["id"])
        if item.get("project_id"):
            project = store["projects"].get(item["project_id"])
            item["project_name"] = project["name"] if project else None

    items.sort(key=lambda i: i.get("last_message_at") or i.get("created_at"), reverse=True)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total else 1,
        },
    }


def get_chat(store: dict[str, Any], chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None

    messages = [
        m for m in store["chat_messages"].values()
        if m["chat_id"] == chat_id
    ]
    messages.sort(key=lambda m: m["created_at"])

    project_name = None
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        project_name = project["name"] if project else None

    return {
        **chat,
        "project_name": project_name,
        "messages": messages,
    }


def update_chat(store: dict[str, Any], chat_id: str, data: ChatUpdateRequest) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None

    if data.title is not None:
        chat["title"] = data.title
    chat["updated_at"] = datetime.utcnow()

    chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id)
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project["name"] if project else None

    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return False

    # Delete messages
    to_delete = [m_id for m_id, m in store["chat_messages"].items() if m["chat_id"] == chat_id]
    for m_id in to_delete:
        del store["chat_messages"][m_id]

    del store["chats"][chat_id]
    return True


def archive_chat(store: dict[str, Any], chat_id: str, is_archived: bool) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != CURRENT_USER_ID:
        return None

    chat["is_archived"] = is_archived
    chat["updated_at"] = datetime.utcnow()

    chat["message_count"] = sum(1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id)
    if chat.get("project_id"):
        project = store["projects"].get(chat["project_id"])
        chat["project_name"] = project["name"] if project else None

    return chat


def send_chat_message(store: dict[str, Any], chat_id: str, content: str) -> dict:
    now = datetime.utcnow()

    # User message
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_msg

    # AI response
    ai_msg_id = str(uuid.uuid4())
    ai_msg = {
        "id": ai_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": f"I understand you're asking about: '{content[:50]}'. Let me help you with that.",
        "created_at": now,
    }
    store["chat_messages"][ai_msg_id] = ai_msg

    # Update chat
    chat = store["chats"].get(chat_id)
    if chat:
        chat["last_message_at"] = now
        chat["updated_at"] = now

    return {
        "user_message": user_msg,
        "assistant_message": ai_msg,
    }


# --- Seed Data ---
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store["users"]:
        return

    now = datetime.utcnow()

    # Users
    users = [
        {
            "id": CURRENT_USER_ID,
            "email": "john.smith@example.com",
            "name": "John Smith",
            "title": "Senior Project Manager",
            "password_hash": "hashed_password",
            "avatar_url": None,
            "created_at": now - timedelta(days=365),
            "updated_at": now,
        },
        {
            "id": "00000000-0000-0000-0000-000000000002",
            "email": "sarah.johnson@example.com",
            "name": "Sarah Johnson",
            "title": "Marketing Director",
            "password_hash": "hashed_password",
            "avatar_url": None,
            "created_at": now - timedelta(days=300),
            "updated_at": now,
        },
        {
            "id": "00000000-0000-0000-0000-000000000003",
            "email": "mike.wilson@example.com",
            "name": "Mike Wilson",
            "title": "Financial Analyst",
            "password_hash": "hashed_password",
            "avatar_url": None,
            "created_at": now - timedelta(days=200),
            "updated_at": now,
        },
        {
            "id": "00000000-0000-0000-0000-000000000004",
            "email": "emily.davis@example.com",
            "name": "Emily Davis",
            "title": "Product Designer",
            "password_hash": "hashed_password",
            "avatar_url": None,
            "created_at": now - timedelta(days=150),
            "updated_at": now,
        },
    ]
    for u in users:
        store["users"][u["id"]] = u

    # Clients
    clients = [
        {
            "id": "c0000000-0000-0000-0000-000000000001",
            "name": "Acme Corporation",
            "description": "Leading technology solutions provider",
            "industry": "Technology",
            "created_at": now - timedelta(days=180),
            "updated_at": now,
        },
        {
            "id": "c0000000-0000-0000-0000-000000000002",
            "name": "Global Finance Inc",
            "description": "International financial services firm",
            "industry": "Finance",
            "created_at": now - timedelta(days=150),
            "updated_at": now,
        },
        {
            "id": "c0000000-0000-0000-0000-000000000003",
            "name": "HealthCare Plus",
            "description": "Healthcare management solutions",
            "industry": "Healthcare",
            "created_at": now - timedelta(days=120),
            "updated_at": now,
        },
    ]
    for c in clients:
        store["clients"][c["id"]] = c

    # Projects
    projects = [
        {
            "id": "p0000000-0000-0000-0000-000000000001",
            "name": "Digital Transformation Initiative",
            "description": "Company-wide digital transformation program",
            "client_id": "c0000000-0000-0000-0000-000000000001",
            "client_name": "Acme Corporation",
            "owner_id": CURRENT_USER_ID,
            "status": "active",
            "created_at": now - timedelta(days=90),
            "updated_at": now,
        },
        {
            "id": "p0000000-0000-0000-0000-000000000002",
            "name": "Q4 Marketing Campaign",
            "description": "End of year marketing push",
            "client_id": "c0000000-0000-0000-0000-000000000001",
            "client_name": "Acme Corporation",
            "owner_id": "00000000-0000-0000-0000-000000000002",
            "status": "active",
            "created_at": now - timedelta(days=60),
            "updated_at": now,
        },
        {
            "id": "p0000000-0000-0000-0000-000000000003",
            "name": "Annual Audit Preparation",
            "description": "Year-end financial audit preparation",
            "client_id": "c0000000-0000-0000-0000-000000000002",
            "client_name": "Global Finance Inc",
            "owner_id": "00000000-0000-0000-0000-000000000003",
            "status": "active",
            "created_at": now - timedelta(days=45),
            "updated_at": now,
        },
        {
            "id": "p0000000-0000-0000-0000-000000000004",
            "name": "Patient Portal Redesign",
            "description": "Modernizing patient-facing applications",
            "client_id": "c0000000-0000-0000-0000-000000000003",
            "client_name": "HealthCare Plus",
            "owner_id": "00000000-0000-0000-0000-000000000004",
            "status": "active",
            "created_at": now - timedelta(days=30),
            "updated_at": now,
        },
    ]
    for p in projects:
        store["projects"][p["id"]] = p

    # Project Members
    members = [
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000001", "user_id": CURRENT_USER_ID, "role": "owner", "created_at": now},
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000001", "user_id": "00000000-0000-0000-0000-000000000002", "role": "member", "created_at": now},
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000002", "user_id": "00000000-0000-0000-0000-000000000002", "role": "owner", "created_at": now},
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000002", "user_id": CURRENT_USER_ID, "role": "member", "created_at": now},
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000003", "user_id": "00000000-0000-0000-0000-000000000003", "role": "owner", "created_at": now},
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000003", "user_id": CURRENT_USER_ID, "role": "member", "created_at": now},
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000004", "user_id": "00000000-0000-0000-0000-000000000004", "role": "owner", "created_at": now},
        {"id": str(uuid.uuid4()), "project_id": "p0000000-0000-0000-0000-000000000004", "user_id": CURRENT_USER_ID, "role": "viewer", "created_at": now},
    ]
    for m in members:
        store["project_members"][m["id"]] = m

    # Journeys
    journeys = [
        {"id": "j0000000-0000-0000-0000-000000000001", "name": "Implementation Journey", "project_id": "p0000000-0000-0000-0000-000000000001", "created_at": now},
        {"id": "j0000000-0000-0000-0000-000000000002", "name": "Campaign Launch Journey", "project_id": "p0000000-0000-0000-0000-000000000002", "created_at": now},
    ]
    for j in journeys:
        store["journeys"][j["id"]] = j

    # Steps
    steps = [
        {"id": "s0000000-0000-0000-0000-000000000001", "name": "Requirements Gathering", "project_id": "p0000000-0000-0000-0000-000000000001", "journey_id": "j0000000-0000-0000-0000-000000000001", "order_index": 0, "created_at": now, "updated_at": now},
        {"id": "s0000000-0000-0000-0000-000000000002", "name": "Design Phase", "project_id": "p0000000-0000-0000-0000-000000000001", "journey_id": "j0000000-0000-0000-0000-000000000001", "order_index": 1, "created_at": now, "updated_at": now},
        {"id": "s0000000-0000-0000-0000-000000000003", "name": "Content Creation", "project_id": "p0000000-0000-0000-0000-000000000002", "journey_id": "j0000000-0000-0000-0000-000000000002", "order_index": 0, "created_at": now, "updated_at": now},
        {"id": "s0000000-0000-0000-0000-000000000004", "name": "Financial Review", "project_id": "p0000000-0000-0000-0000-000000000003", "journey_id": None, "order_index": 0, "created_at": now, "updated_at": now},
        {"id": "s0000000-0000-0000-0000-000000000005", "name": "UI/UX Design", "project_id": "p0000000-0000-0000-0000-000000000004", "journey_id": None, "order_index": 0, "created_at": now, "updated_at": now},
    ]
    for s in steps:
        store["steps"][s["id"]] = s

    # Tasks
    tasks = [
        {
            "id": "t0000000-0000-0000-0000-000000000001",
            "title": "Review system architecture document",
            "description": "Review and approve the proposed system architecture",
            "project_id": "p0000000-0000-0000-0000-000000000001",
            "project_name": "Digital Transformation Initiative",
            "step_id": "s0000000-0000-0000-0000-000000000001",
            "step_name": "Requirements Gathering",
            "task_type": "Review",
            "status": "pending",
            "priority": "high",
            "due_date": (date.today() + timedelta(days=3)),
            "created_by": "00000000-0000-0000-0000-000000000002",
            "completed_at": None,
            "created_at": now - timedelta(days=5),
            "updated_at": now,
        },
        {
            "id": "t0000000-0000-0000-0000-000000000002",
            "title": "Approve budget allocation",
            "description": "Final approval for Q4 budget allocation",
            "project_id": "p0000000-0000-0000-0000-000000000001",
            "project_name": "Digital Transformation Initiative",
            "step_id": "s0000000-0000-0000-0000-000000000002",
            "step_name": "Design Phase",
            "task_type": "Approval",
            "status": "pending",
            "priority": "high",
            "due_date": (date.today() + timedelta(days=1)),
            "created_by": "00000000-0000-0000-0000-000000000003",
            "completed_at": None,
            "created_at": now - timedelta(days=3),
            "updated_at": now,
        },
        {
            "id": "t0000000-0000-0000-0000-000000000003",
            "title": "Provide marketing content feedback",
            "description": "Review and provide input on marketing materials",
            "project_id": "p0000000-0000-0000-0000-000000000002",
            "project_name": "Q4 Marketing Campaign",
            "step_id": "s0000000-0000-0000-0000-000000000003",
            "step_name": "Content Creation",
            "task_type": "Input Required",
            "status": "pending",
            "priority": "medium",
            "due_date": (date.today() + timedelta(days=7)),
            "created_by": "00000000-0000-0000-0000-000000000002",
            "completed_at": None,
            "created_at": now - timedelta(days=2),
            "updated_at": now,
        },
        {
            "id": "t0000000-0000-0000-0000-000000000004",
            "title": "Review quarterly financial statements",
            "description": "Review Q3 financial statements for accuracy",
            "project_id": "p0000000-0000-0000-0000-000000000003",
            "project_name": "Annual Audit Preparation",
            "step_id": "s0000000-0000-0000-0000-000000000004",
            "step_name": "Financial Review",
            "task_type": "Review",
            "status": "completed",
            "priority": "high",
            "due_date": (date.today() - timedelta(days=2)),
            "created_by": "00000000-0000-0000-0000-000000000003",
            "completed_at": now - timedelta(days=1),
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=1),
        },
        {
            "id": "t0000000-0000-0000-0000-000000000005",
            "title": "Approve wireframe designs",
            "description": "Review and approve patient portal wireframes",
            "project_id": "p0000000-0000-0000-0000-000000000004",
            "project_name": "Patient Portal Redesign",
            "step_id": "s0000000-0000-0000-0000-000000000005",
            "step_name": "UI/UX Design",
            "task_type": "Approval",
            "status": "pending",
            "priority": "medium",
            "due_date": (date.today() + timedelta(days=5)),
            "created_by": "00000000-0000-0000-0000-000000000004",
            "completed_at": None,
            "created_at": now - timedelta(days=1),
            "updated_at": now,
        },
    ]
    for t in tasks:
        store["tasks"][t["id"]] = t

    # Task Assignments
    assignments = [
        {"id": str(uuid.uuid4()), "task_id": "t0000000-0000-0000-0000-000000000001", "user_id": CURRENT_USER_ID, "assigned_at": now - timedelta(days=5)},
        {"id": str(uuid.uuid4()), "task_id": "t0000000-0000-0000-0000-000000000002", "user_id": CURRENT_USER_ID, "assigned_at": now - timedelta(days=3)},
        {"id": str(uuid.uuid4()), "task_id": "t0000000-0000-0000-0000-000000000003", "user_id": CURRENT_USER_ID, "assigned_at": now - timedelta(days=2)},
        {"id": str(uuid.uuid4()), "task_id": "t0000000-0000-0000-0000-000000000004", "user_id": CURRENT_USER_ID, "assigned_at": now - timedelta(days=10)},
        {"id": str(uuid.uuid4()), "task_id": "t0000000-0000-0000-0000-000000000005", "user_id": CURRENT_USER_ID, "assigned_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "task_id": "t0000000-0000-0000-0000-000000000001", "user_id": "00000000-0000-0000-0000-000000000002", "assigned_at": now - timedelta(days=5)},
    ]
    for a in assignments:
        store["task_assignments"][a["id"]] = a

    # Marketplace Items
    marketplace_items = [
        {
            "id": "m0000000-0000-0000-0000-000000000001",
            "name": "AI Document Analyzer",
            "description": "Automatically analyze and extract insights from documents",
            "long_description": "A powerful AI tool that uses natural language processing to analyze documents, extract key information, and provide actionable insights.",
            "category": "ai_starter",
            "icon_url": None,
            "features": ["Document parsing", "Key information extraction", "Sentiment analysis", "Summary generation"],
            "usage_count": 245,
            "created_at": now - timedelta(days=60),
        },
        {
            "id": "m0000000-0000-0000-0000-000000000002",
            "name": "Project Kickoff Template",
            "description": "Comprehensive template for starting new projects",
            "long_description": "A complete project kickoff template including stakeholder analysis, risk assessment, and milestone planning.",
            "category": "template",
            "icon_url": None,
            "features": ["Stakeholder matrix", "Risk register", "Milestone tracker", "RACI chart"],
            "usage_count": 189,
            "created_at": now - timedelta(days=45),
        },
        {
            "id": "m0000000-0000-0000-0000-000000000003",
            "name": "Budget Calculator",
            "description": "Financial planning and budget tracking tool",
            "long_description": "A sophisticated budget calculator with forecasting capabilities and variance analysis.",
            "category": "tool",
            "icon_url": None,
            "features": ["Budget forecasting", "Variance analysis", "Multi-currency support", "Export to Excel"],
            "usage_count": 312,
            "created_at": now - timedelta(days=30),
        },
        {
            "id": "m0000000-0000-0000-0000-000000000004",
            "name": "Slack Integration",
            "description": "Connect your workspace with Slack",
            "long_description": "Seamlessly integrate your worklist with Slack for real-time notifications and task management.",
            "category": "integration",
            "icon_url": None,
            "features": ["Real-time notifications", "Task creation from Slack", "Status updates", "Channel sync"],
            "usage_count": 567,
            "created_at": now - timedelta(days=90),
        },
    ]
    for mp in marketplace_items:
        store["marketplace_items"][mp["id"]] = mp

    # Chats
    chats = [
        {
            "id": "ch000000-0000-0000-0000-000000000001",
            "user_id": CURRENT_USER_ID,
            "title": "Project planning discussion",
            "project_id": "p0000000-0000-0000-0000-000000000001",
            "project_name": "Digital Transformation Initiative",
            "is_archived": False,
            "last_message_at": now - timedelta(hours=2),
            "created_at": now - timedelta(days=7),
            "updated_at": now - timedelta(hours=2),
        },
        {
            "id": "ch000000-0000-0000-0000-000000000002",
            "user_id": CURRENT_USER_ID,
            "title": "Budget questions",
            "project_id": None,
            "project_name": None,
            "is_archived": False,
            "last_message_at": now - timedelta(days=1),
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=1),
        },
    ]
    for ch in chats:
        store["chats"][ch["id"]] = ch

    # Chat Messages
    chat_messages = [
        {"id": str(uuid.uuid4()), "chat_id": "ch000000-0000-0000-0000-000000000001", "role": "user", "content": "What's the status of the digital transformation project?", "created_at": now - timedelta(hours=3)},
        {"id": str(uuid.uuid4()), "chat_id": "ch000000-0000-0000-0000-000000000001", "role": "assistant", "content": "The Digital Transformation Initiative is progressing well. You have 2 pending tasks: reviewing the system architecture document and approving the budget allocation.", "created_at": now - timedelta(hours=3)},
        {"id": str(uuid.uuid4()), "chat_id": "ch000000-0000-0000-0000-000000000001", "role": "user", "content": "What's the deadline for the architecture review?", "created_at": now - timedelta(hours=2)},
        {"id": str(uuid.uuid4()), "chat_id": "ch000000-0000-0000-0000-000000000001", "role": "assistant", "content": "The system architecture document review is due in 3 days. It's marked as high priority.", "created_at": now - timedelta(hours=2)},
        {"id": str(uuid.uuid4()), "chat_id": "ch000000-0000-0000-0000-000000000002", "role": "user", "content": "How do I track project budgets?", "created_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "chat_id": "ch000000-0000-0000-0000-000000000002", "role": "assistant", "content": "You can track project budgets using the Budget Calculator tool available in the marketplace. Would you like me to show you how to get started?", "created_at": now - timedelta(days=1)},
    ]
    for cm in chat_messages:
        store["chat_messages"][cm["id"]] = cm

    # Favorites
    favorites = [
        {"id": str(uuid.uuid4()), "user_id": CURRENT_USER_ID, "item_type": "project", "item_id": "p0000000-0000-0000-0000-000000000001", "item_name": "Digital Transformation Initiative", "created_at": now - timedelta(days=30)},
        {"id": str(uuid.uuid4()), "user_id": CURRENT_USER_ID, "item_type": "marketplace_item", "item_id": "m0000000-0000-0000-0000-000000000003", "item_name": "Budget Calculator", "created_at": now - timedelta(days=15)},
    ]
    for f in favorites:
        store["favorites"][f["id"]] = f