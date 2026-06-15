import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    ProjectCreateRequest,
    ProjectUpdateRequest,
    TaskCreateRequest,
    TaskUpdateRequest,
    ChatCreateRequest,
    ChatUpdateRequest,
)


def create_user(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_current_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_team_members(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    users = list(store["users"].values())

    if project_id:
        member_user_ids = {
            m["user_id"]
            for m in store["project_members"].values()
            if m["project_id"] == project_id
        }
        users = [u for u in users if u["id"] in member_user_ids]

    if search:
        search_lower = search.lower()
        users = [
            u
            for u in users
            if search_lower in u.get("name", "").lower()
            or search_lower in u.get("email", "").lower()
        ]

    total = len(users)
    start = (page - 1) * page_size
    paginated = users[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_client(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
        "updated_at": now,
    }
    store["clients"][record_id] = record
    return record


def get_client(store: dict[str, Any], client_id: str) -> Optional[dict]:
    client = store["clients"].get(client_id)
    if client:
        project_count = sum(
            1 for p in store["projects"].values() if p["client_id"] == client_id
        )
        return {**client, "project_count": project_count}
    return None


def get_clients(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    clients = list(store["clients"].values())

    if search:
        search_lower = search.lower()
        clients = [c for c in clients if search_lower in c.get("name", "").lower()]

    for client in clients:
        client["project_count"] = sum(
            1 for p in store["projects"].values() if p["client_id"] == client["id"]
        )

    total = len(clients)
    start = (page - 1) * page_size
    paginated = clients[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def create_project(
    store: dict[str, Any], data: ProjectCreateRequest, owner_id: str
) -> Optional[dict]:
    client = store["clients"].get(data.client_id)
    if not client:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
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
        "joined_at": now,
    }

    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project_detail(store, project)


def get_projects(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_id: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "updated_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    user_project_ids = {
        m["project_id"]
        for m in store["project_members"].values()
        if m["user_id"] == user_id
    }
    projects = [p for p in store["projects"].values() if p["id"] in user_project_ids]

    if search:
        search_lower = search.lower()
        projects = [
            p
            for p in projects
            if search_lower in p.get("name", "").lower()
            or search_lower in str(p.get("description", "")).lower()
        ]

    if client_id:
        projects = [p for p in projects if p.get("client_id") == client_id]

    if status:
        projects = [p for p in projects if p.get("status") == status]

    reverse = order == "desc"
    projects.sort(key=lambda p: p.get(sort_by) or "", reverse=reverse)

    total = len(projects)
    start = (page - 1) * page_size
    paginated = projects[start : start + page_size]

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


def update_project(
    store: dict[str, Any], project_id: str, data: ProjectUpdateRequest
) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project:
        return False
    project["status"] = "archived"
    project["updated_at"] = datetime.utcnow()
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"))
    task_count = sum(
        1 for t in store["tasks"].values() if t["project_id"] == project["id"]
    )
    step_count = sum(
        1 for s in store["steps"].values() if s["project_id"] == project["id"]
    )
    return {
        **project,
        "client_name": client.get("name") if client else None,
        "task_count": task_count,
        "step_count": step_count,
    }


def _enrich_project_detail(store: dict[str, Any], project: dict) -> dict:
    client = store["clients"].get(project.get("client_id"))
    owner = store["users"].get(project.get("owner_id"))
    steps = [
        _enrich_step(store, s)
        for s in store["steps"].values()
        if s["project_id"] == project["id"]
    ]
    steps.sort(key=lambda s: s.get("order", 0))
    members = [
        _enrich_project_member(store, m)
        for m in store["project_members"].values()
        if m["project_id"] == project["id"]
    ]
    task_count = sum(
        1 for t in store["tasks"].values() if t["project_id"] == project["id"]
    )

    client_data = None
    if client:
        client_data = {
            **client,
            "project_count": sum(
                1 for p in store["projects"].values() if p["client_id"] == client["id"]
            ),
        }

    return {
        **project,
        "client": client_data,
        "owner": owner,
        "steps": steps,
        "members": members,
        "task_count": task_count,
    }


def _enrich_step(store: dict[str, Any], step: dict) -> dict:
    task_count = sum(
        1 for t in store["tasks"].values() if t.get("step_id") == step["id"]
    )
    return {**step, "task_count": task_count}


def _enrich_project_member(store: dict[str, Any], member: dict) -> dict:
    user = store["users"].get(member.get("user_id"))
    return {**member, "user": user}


def create_step(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
    }
    store["steps"][record_id] = record
    return record


def get_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store["steps"].get(step_id)


def create_task(
    store: dict[str, Any], data: TaskCreateRequest, created_by: str
) -> Optional[dict]:
    project = store["projects"].get(data.project_id)
    if not project:
        return None

    if data.step_id:
        step = store["steps"].get(data.step_id)
        if not step or step["project_id"] != data.project_id:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_data = data.model_dump(exclude={"assignee_ids"})
    record = {
        "id": record_id,
        **task_data,
        "created_by": created_by,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record

    if data.assignee_ids:
        for user_id in data.assignee_ids:
            assignment_id = str(uuid.uuid4())
            store["task_assignments"][assignment_id] = {
                "id": assignment_id,
                "task_id": record_id,
                "user_id": user_id,
                "assigned_at": now,
            }

    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    return _enrich_task_detail(store, task)


def get_tasks(
    store: dict[str, Any],
    project_id: Optional[str] = None,
    step_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    task_type: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    due_date_from: Optional[str] = None,
    due_date_to: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    tasks = list(store["tasks"].values())

    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]

    if step_id:
        tasks = [t for t in tasks if t.get("step_id") == step_id]

    if assignee_id:
        assigned_task_ids = {
            a["task_id"]
            for a in store["task_assignments"].values()
            if a["user_id"] == assignee_id
        }
        tasks = [t for t in tasks if t["id"] in assigned_task_ids]

    if task_type:
        tasks = [t for t in tasks if t.get("task_type") == task_type]

    if status:
        tasks = [t for t in tasks if t.get("status") == status]

    if priority:
        tasks = [t for t in tasks if t.get("priority") == priority]

    if due_date_from:
        try:
            from_date = datetime.strptime(due_date_from, "%Y-%m-%d").date()
            tasks = [
                t
                for t in tasks
                if t.get("due_date") and t["due_date"] >= from_date
            ]
        except ValueError:
            pass

    if due_date_to:
        try:
            to_date = datetime.strptime(due_date_to, "%Y-%m-%d").date()
            tasks = [
                t for t in tasks if t.get("due_date") and t["due_date"] <= to_date
            ]
        except ValueError:
            pass

    if search:
        search_lower = search.lower()
        tasks = [
            t
            for t in tasks
            if search_lower in t.get("title", "").lower()
            or search_lower in str(t.get("description", "")).lower()
        ]

    reverse = order == "desc"
    tasks.sort(key=lambda t: t.get(sort_by) or "", reverse=reverse)

    total = len(tasks)
    start = (page - 1) * page_size
    paginated = tasks[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def update_task(
    store: dict[str, Any], task_id: str, data: TaskUpdateRequest
) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    update_data = data.model_dump(exclude_unset=True)
    if "step_id" in update_data and update_data["step_id"]:
        step = store["steps"].get(update_data["step_id"])
        if not step or step["project_id"] != task["project_id"]:
            return None

    for field, value in update_data.items():
        task[field] = value
    task["updated_at"] = datetime.utcnow()
    return task


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    assignments_to_delete = [
        aid for aid, a in store["task_assignments"].items() if a["task_id"] == task_id
    ]
    for aid in assignments_to_delete:
        del store["task_assignments"][aid]
    return True


def bulk_assign_tasks(
    store: dict[str, Any], task_ids: List[str], user_ids: List[str]
) -> dict:
    assigned_count = 0
    now = datetime.utcnow()

    for task_id in task_ids:
        if task_id not in store["tasks"]:
            continue
        for user_id in user_ids:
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
                    "assigned_at": now,
                }
                assigned_count += 1

    return {
        "assigned_count": assigned_count,
        "task_ids": task_ids,
        "user_ids": user_ids,
    }


def get_task_assignments(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    assignments = [
        a for a in store["task_assignments"].values() if a["task_id"] == task_id
    ]
    enriched = [_enrich_task_assignee(store, a) for a in assignments]
    return {"task_id": task_id, "assignees": enriched}


def update_task_assignments(
    store: dict[str, Any], task_id: str, user_ids: List[str]
) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None

    to_delete = [
        aid for aid, a in store["task_assignments"].items() if a["task_id"] == task_id
    ]
    for aid in to_delete:
        del store["task_assignments"][aid]

    now = datetime.utcnow()
    for user_id in user_ids:
        assignment_id = str(uuid.uuid4())
        store["task_assignments"][assignment_id] = {
            "id": assignment_id,
            "task_id": task_id,
            "user_id": user_id,
            "assigned_at": now,
        }

    return get_task_assignments(store, task_id)


def _enrich_task_detail(store: dict[str, Any], task: dict) -> dict:
    project = store["projects"].get(task.get("project_id"))
    step = store["steps"].get(task.get("step_id")) if task.get("step_id") else None
    creator = store["users"].get(task.get("created_by"))
    assignments = [
        a for a in store["task_assignments"].values() if a["task_id"] == task["id"]
    ]
    assignees = [_enrich_task_assignee(store, a) for a in assignments]

    enriched_project = _enrich_project(store, project) if project else None
    enriched_step = _enrich_step(store, step) if step else None

    return {
        **task,
        "project": enriched_project,
        "step": enriched_step,
        "creator": creator,
        "assignees": assignees,
    }


def _enrich_task_assignee(store: dict[str, Any], assignment: dict) -> dict:
    user = store["users"].get(assignment.get("user_id"))
    return {**assignment, "user": user}


def get_worklist(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
    status: Optional[str] = None,
    sort_by: str = "assigned_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> dict:
    user_assignments = [
        a for a in store["task_assignments"].values() if a["user_id"] == user_id
    ]
    worklist_items = []

    for assignment in user_assignments:
        task = store["tasks"].get(assignment["task_id"])
        if not task:
            continue
        project = store["projects"].get(task.get("project_id"))
        if not project or project.get("status") == "archived":
            continue
        client = store["clients"].get(project.get("client_id"))
        if not client:
            continue
        step = store["steps"].get(task.get("step_id")) if task.get("step_id") else None
        step_name = step.get("name") if step else "No Step"

        worklist_items.append(
            {
                "id": task["id"],
                "client_id": client["id"],
                "client_name": client["name"],
                "project_id": project["id"],
                "project_name": project["name"],
                "step_id": task.get("step_id"),
                "step_name": step_name,
                "task_type": task["task_type"],
                "status": task["status"],
                "assigned_at": assignment["assigned_at"],
            }
        )

    if search:
        search_lower = search.lower()
        worklist_items = [
            i
            for i in worklist_items
            if search_lower in i["client_name"].lower()
            or search_lower in i["project_name"].lower()
            or search_lower in i["step_name"].lower()
            or search_lower in i["task_type"].lower()
        ]

    if client_ids:
        worklist_items = [i for i in worklist_items if i["client_id"] in client_ids]

    if project_ids:
        worklist_items = [i for i in worklist_items if i["project_id"] in project_ids]

    if task_types:
        worklist_items = [i for i in worklist_items if i["task_type"] in task_types]

    if status:
        worklist_items = [i for i in worklist_items if i["status"] == status]

    reverse = order == "desc"
    worklist_items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(worklist_items)
    start = (page - 1) * page_size
    paginated = worklist_items[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_worklist_grouped(
    store: dict[str, Any],
    user_id: str,
    search: Optional[str] = None,
    client_ids: Optional[List[str]] = None,
    project_ids: Optional[List[str]] = None,
    task_types: Optional[List[str]] = None,
    clients_per_page: int = 10,
) -> dict:
    worklist_data = get_worklist(
        store,
        user_id,
        search=search,
        client_ids=client_ids,
        project_ids=project_ids,
        task_types=task_types,
        page=1,
        page_size=10000,
    )
    items = worklist_data["items"]

    clients_dict: dict[str, dict] = {}
    for item in items:
        client_id = item["client_id"]
        if client_id not in clients_dict:
            clients_dict[client_id] = {
                "client_id": client_id,
                "client_name": item["client_name"],
                "project_count": 0,
                "task_count": 0,
                "projects": {},
            }

        project_id = item["project_id"]
        if project_id not in clients_dict[client_id]["projects"]:
            clients_dict[client_id]["projects"][project_id] = {
                "project_id": project_id,
                "project_name": item["project_name"],
                "step_count": 0,
                "task_count": 0,
                "tasks": [],
                "steps_seen": set(),
            }
            clients_dict[client_id]["project_count"] += 1

        project_data = clients_dict[client_id]["projects"][project_id]
        project_data["tasks"].append(
            {
                "id": item["id"],
                "step_name": item["step_name"],
                "task_type": item["task_type"],
                "status": item["status"],
            }
        )
        project_data["task_count"] += 1
        clients_dict[client_id]["task_count"] += 1

        if item["step_id"] and item["step_id"] not in project_data["steps_seen"]:
            project_data["steps_seen"].add(item["step_id"])
            project_data["step_count"] += 1

    result_clients = []
    for client_data in list(clients_dict.values())[:clients_per_page]:
        projects_list = []
        for proj in client_data["projects"].values():
            projects_list.append(
                {
                    "project_id": proj["project_id"],
                    "project_name": proj["project_name"],
                    "step_count": proj["step_count"],
                    "task_count": proj["task_count"],
                    "tasks": proj["tasks"],
                }
            )
        result_clients.append(
            {
                "client_id": client_data["client_id"],
                "client_name": client_data["client_name"],
                "project_count": client_data["project_count"],
                "task_count": client_data["task_count"],
                "projects": projects_list,
            }
        )

    return {
        "clients": result_clients,
        "total_tasks": len(items),
        "total_clients": len(clients_dict),
    }


def get_worklist_task(
    store: dict[str, Any], user_id: str, task_id: str
) -> Optional[dict]:
    assignment = next(
        (
            a
            for a in store["task_assignments"].values()
            if a["task_id"] == task_id and a["user_id"] == user_id
        ),
        None,
    )
    if not assignment:
        return None

    task = store["tasks"].get(task_id)
    if not task:
        return None

    project = store["projects"].get(task.get("project_id"))
    if not project:
        return None

    client = store["clients"].get(project.get("client_id"))
    if not client:
        return None

    step = store["steps"].get(task.get("step_id")) if task.get("step_id") else None
    step_name = step.get("name") if step else "No Step"

    return {
        "id": task["id"],
        "client_id": client["id"],
        "client_name": client["name"],
        "project_id": project["id"],
        "project_name": project["name"],
        "step_id": task.get("step_id"),
        "step_name": step_name,
        "task_type": task["task_type"],
        "status": task["status"],
        "description": task.get("description"),
        "navigation_url": f"/projects/{project['id']}/tasks/{task['id']}",
        "assigned_at": assignment["assigned_at"],
    }


def toggle_task_completion(
    store: dict[str, Any], user_id: str, task_id: str, completed: bool
) -> Optional[dict]:
    assignment = next(
        (
            a
            for a in store["task_assignments"].values()
            if a["task_id"] == task_id and a["user_id"] == user_id
        ),
        None,
    )
    if not assignment:
        return None

    task = store["tasks"].get(task_id)
    if not task:
        return None

    task["status"] = "completed" if completed else "pending"
    task["updated_at"] = datetime.utcnow()

    project = store["projects"].get(task.get("project_id"))
    client = store["clients"].get(project.get("client_id")) if project else None
    step = store["steps"].get(task.get("step_id")) if task.get("step_id") else None

    return {
        "id": task["id"],
        "client_id": client["id"] if client else "",
        "client_name": client["name"] if client else "",
        "project_id": project["id"] if project else "",
        "project_name": project["name"] if project else "",
        "step_id": task.get("step_id"),
        "step_name": step["name"] if step else "No Step",
        "task_type": task["task_type"],
        "status": task["status"],
        "assigned_at": assignment["assigned_at"],
    }


def get_worklist_filter_options(store: dict[str, Any], user_id: str) -> dict:
    worklist_data = get_worklist(store, user_id, page=1, page_size=10000)
    items = worklist_data["items"]

    clients_set: dict[str, str] = {}
    projects_set: dict[str, str] = {}
    task_types_set: set = set()

    for item in items:
        clients_set[item["client_id"]] = item["client_name"]
        projects_set[item["project_id"]] = item["project_name"]
        task_types_set.add(item["task_type"])

    return {
        "clients": [{"id": k, "name": v} for k, v in clients_set.items()],
        "projects": [{"id": k, "name": v} for k, v in projects_set.items()],
        "task_types": list(task_types_set),
    }


def get_dashboard(store: dict[str, Any], user_id: str) -> dict:
    user_task_ids = {
        a["task_id"]
        for a in store["task_assignments"].values()
        if a["user_id"] == user_id
    }
    user_tasks = [t for t in store["tasks"].values() if t["id"] in user_task_ids]

    pending_count = sum(1 for t in user_tasks if t["status"] == "pending")
    today = date.today()
    completed_today = sum(
        1
        for t in user_tasks
        if t["status"] == "completed"
        and t.get("updated_at")
        and t["updated_at"].date() == today
    )

    user_project_ids = {
        m["project_id"]
        for m in store["project_members"].values()
        if m["user_id"] == user_id
    }
    active_projects_count = sum(
        1
        for p in store["projects"].values()
        if p["id"] in user_project_ids and p["status"] == "active"
    )

    overdue_count = sum(
        1
        for t in user_tasks
        if t["status"] == "pending" and t.get("due_date") and t["due_date"] < today
    )

    tasks_by_type = {"Review": 0, "Approval": 0, "Input Required": 0}
    for t in user_tasks:
        if t["status"] == "pending" and t["task_type"] in tasks_by_type:
            tasks_by_type[t["task_type"]] += 1

    recent_activity = []
    sorted_tasks = sorted(
        user_tasks, key=lambda t: t.get("updated_at") or t["created_at"], reverse=True
    )[:5]
    for t in sorted_tasks:
        activity_type = "task_completed" if t["status"] == "completed" else "task_assigned"
        recent_activity.append(
            {
                "id": t["id"],
                "type": activity_type,
                "title": t["title"],
                "description": f"Task {t['status']}",
                "timestamp": t.get("updated_at") or t["created_at"],
            }
        )

    return {
        "pending_tasks_count": pending_count,
        "completed_tasks_today": completed_today,
        "active_projects_count": active_projects_count,
        "overdue_tasks_count": overdue_count,
        "recent_activity": recent_activity,
        "tasks_by_type": tasks_by_type,
    }


def create_marketplace_item(store: dict[str, Any], data: dict) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "created_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_marketplace_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "popularity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["marketplace_items"].values())

    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    if category:
        items = [i for i in items if i.get("category") == category]

    sort_field = "popularity_score" if sort_by == "popularity" else sort_by
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_field) or "", reverse=reverse)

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


def get_favorites(
    store: dict[str, Any],
    user_id: str,
    item_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    favorites = [f for f in store["favorites"].values() if f["user_id"] == user_id]

    if item_type:
        favorites = [f for f in favorites if f.get("item_type") == item_type]

    for fav in favorites:
        fav["item_name"] = _get_favorite_item_name(store, fav["item_type"], fav["item_id"])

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
    store: dict[str, Any], user_id: str, item_type: str, item_id: str
) -> Optional[dict]:
    if item_type == "project":
        if item_id not in store["projects"]:
            return None
    elif item_type == "chat":
        if item_id not in store["chats"]:
            return None
    elif item_type == "marketplace_item":
        if item_id not in store["marketplace_items"]:
            return None
    else:
        return None

    existing = any(
        f["user_id"] == user_id
        and f["item_type"] == item_type
        and f["item_id"] == item_id
        for f in store["favorites"].values()
    )
    if existing:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "item_type": item_type,
        "item_id": item_id,
        "created_at": now,
    }
    store["favorites"][record_id] = record
    record["item_name"] = _get_favorite_item_name(store, item_type, item_id)
    return record


def remove_favorite(store: dict[str, Any], user_id: str, favorite_id: str) -> bool:
    favorite = store["favorites"].get(favorite_id)
    if not favorite or favorite["user_id"] != user_id:
        return False
    del store["favorites"][favorite_id]
    return True


def _get_favorite_item_name(
    store: dict[str, Any], item_type: str, item_id: str
) -> Optional[str]:
    if item_type == "project":
        project = store["projects"].get(item_id)
        return project.get("name") if project else None
    elif item_type == "chat":
        chat = store["chats"].get(item_id)
        return chat.get("title") if chat else None
    elif item_type == "marketplace_item":
        item = store["marketplace_items"].get(item_id)
        return item.get("name") if item else None
    return None


def get_chats(
    store: dict[str, Any],
    user_id: str,
    status: Optional[str] = None,
    project_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    chats = [c for c in store["chats"].values() if c["user_id"] == user_id]

    if status:
        chats = [c for c in chats if c.get("status") == status]

    if project_id:
        chats = [c for c in chats if c.get("project_id") == project_id]

    if search:
        search_lower = search.lower()
        chats = [c for c in chats if search_lower in str(c.get("title", "")).lower()]

    for chat in chats:
        chat["message_count"] = sum(
            1 for m in store["chat_messages"].values() if m["chat_id"] == chat["id"]
        )

    chats.sort(key=lambda c: c.get("updated_at") or c["created_at"], reverse=True)

    total = len(chats)
    start = (page - 1) * page_size
    paginated = chats[start : start + page_size]

    return {
        "items": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
    }


def get_recent_chats(store: dict[str, Any], user_id: str, limit: int = 5) -> dict:
    chats = [
        c
        for c in store["chats"].values()
        if c["user_id"] == user_id and c.get("status") == "active"
    ]

    for chat in chats:
        chat["message_count"] = sum(
            1 for m in store["chat_messages"].values() if m["chat_id"] == chat["id"]
        )

    chats.sort(key=lambda c: c.get("last_message_at") or c["created_at"], reverse=True)
    return {"chats": chats[:limit]}


def create_chat(
    store: dict[str, Any], user_id: str, data: ChatCreateRequest
) -> Optional[dict]:
    if data.project_id and data.project_id not in store["projects"]:
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    title = data.title
    if not title and data.initial_message:
        title = data.initial_message[:50] + ("..." if len(data.initial_message) > 50 else "")

    record = {
        "id": record_id,
        "title": title,
        "user_id": user_id,
        "project_id": data.project_id,
        "status": "active",
        "last_message_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["chats"][record_id] = record

    if data.initial_message:
        send_chat_message(store, user_id, record_id, data.initial_message, "auto")

    record["message_count"] = sum(
        1 for m in store["chat_messages"].values() if m["chat_id"] == record_id
    )
    return record


def get_chat(store: dict[str, Any], user_id: str, chat_id: str) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None

    messages = [m for m in store["chat_messages"].values() if m["chat_id"] == chat_id]
    messages.sort(key=lambda m: m["created_at"])

    project = store["projects"].get(chat.get("project_id")) if chat.get("project_id") else None
    enriched_project = _enrich_project(store, project) if project else None

    return {
        **chat,
        "project": enriched_project,
        "messages": messages,
    }


def update_chat(
    store: dict[str, Any], chat_id: str, data: ChatUpdateRequest
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat:
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        chat[field] = value
    chat["updated_at"] = datetime.utcnow()

    chat["message_count"] = sum(
        1 for m in store["chat_messages"].values() if m["chat_id"] == chat_id
    )
    return chat


def delete_chat(store: dict[str, Any], chat_id: str) -> bool:
    if chat_id not in store["chats"]:
        return False
    del store["chats"][chat_id]
    msgs_to_delete = [
        mid for mid, m in store["chat_messages"].items() if m["chat_id"] == chat_id
    ]
    for mid in msgs_to_delete:
        del store["chat_messages"][mid]
    return True


def send_chat_message(
    store: dict[str, Any],
    user_id: str,
    chat_id: str,
    content: str,
    agent: Optional[str] = "auto",
) -> Optional[dict]:
    chat = store["chats"].get(chat_id)
    if not chat or chat["user_id"] != user_id:
        return None

    now = datetime.utcnow()

    user_msg_id = str(uuid.uuid4())
    user_message = {
        "id": user_msg_id,
        "chat_id": chat_id,
        "role": "user",
        "content": content,
        "created_at": now,
    }
    store["chat_messages"][user_msg_id] = user_message

    assistant_msg_id = str(uuid.uuid4())
    assistant_content = f"I understand you're asking about: {content[:100]}. How can I help you further?"
    assistant_message = {
        "id": assistant_msg_id,
        "chat_id": chat_id,
        "role": "assistant",
        "content": assistant_content,
        "created_at": now + timedelta(seconds=1),
    }
    store["chat_messages"][assistant_msg_id] = assistant_message

    chat["last_message_at"] = assistant_message["created_at"]
    chat["updated_at"] = now

    return {
        "user_message": user_message,
        "assistant_message": assistant_message,
    }


def get_sidebar_data(store: dict[str, Any], user_id: str) -> dict:
    user = store["users"].get(user_id)

    user_project_ids = {
        m["project_id"]
        for m in store["project_members"].values()
        if m["user_id"] == user_id
    }
    projects = [p for p in store["projects"].values() if p["id"] in user_project_ids]
    projects.sort(key=lambda p: p.get("updated_at") or p["created_at"], reverse=True)
    recent_projects = [_enrich_project(store, p) for p in projects[:3]]

    recent_chats_data = get_recent_chats(store, user_id, 5)
    recent_chats = recent_chats_data["chats"]

    worklist_data = get_worklist(store, user_id, page=1, page_size=10000)
    worklist_count = worklist_data["pagination"]["total_items"]

    favorites_count = sum(
        1 for f in store["favorites"].values() if f["user_id"] == user_id
    )

    return {
        "user": user,
        "recent_projects": recent_projects,
        "recent_chats": recent_chats,
        "worklist_count": worklist_count,
        "favorites_count": favorites_count,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()
    if store["users"]:
        return

    now = datetime.utcnow()

    user1 = create_user(
        store,
        {
            "id": "00000000-0000-0000-0000-000000000001",
            "email": "john.doe@example.com",
            "name": "John Doe",
            "password_hash": "hashed_password",
            "avatar_url": None,
            "role": "manager",
        },
    )
    store["users"]["00000000-0000-0000-0000-000000000001"] = user1
    user1["id"] = "00000000-0000-0000-0000-000000000001"

    user2 = create_user(
        store,
        {
            "email": "jane.smith@example.com",
            "name": "Jane Smith",
            "password_hash": "hashed_password",
            "avatar_url": None,
            "role": "developer",
        },
    )

    user3 = create_user(
        store,
        {
            "email": "bob.wilson@example.com",
            "name": "Bob Wilson",
            "password_hash": "hashed_password",
            "avatar_url": None,
            "role": "analyst",
        },
    )

    client1 = create_client(
        store,
        {
            "name": "Acme Corporation",
            "description": "Global technology solutions provider",
            "logo_url": None,
        },
    )

    client2 = create_client(
        store,
        {
            "name": "TechStart Inc",
            "description": "Innovative startup focusing on AI solutions",
            "logo_url": None,
        },
    )

    client3 = create_client(
        store,
        {
            "name": "Global Finance Ltd",
            "description": "International financial services company",
            "logo_url": None,
        },
    )

    project1_id = str(uuid.uuid4())
    project1 = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete redesign of corporate website with modern UI/UX",
        "client_id": client1["id"],
        "owner_id": user1["id"],
        "status": "active",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=1),
    }
    store["projects"][project1_id] = project1

    pm1_id = str(uuid.uuid4())
    store["project_members"][pm1_id] = {
        "id": pm1_id,
        "project_id": project1_id,
        "user_id": user1["id"],
        "role": "owner",
        "joined_at": now - timedelta(days=30),
    }

    pm2_id = str(uuid.uuid4())
    store["project_members"][pm2_id] = {
        "id": pm2_id,
        "project_id": project1_id,
        "user_id": user2["id"],
        "role": "member",
        "joined_at": now - timedelta(days=28),
    }

    project2_id = str(uuid.uuid4())
    project2 = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Native iOS and Android application for customer engagement",
        "client_id": client2["id"],
        "owner_id": user1["id"],
        "status": "active",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(hours=5),
    }
    store["projects"][project2_id] = project2

    pm3_id = str(uuid.uuid4())
    store["project_members"][pm3_id] = {
        "id": pm3_id,
        "project_id": project2_id,
        "user_id": user1["id"],
        "role": "owner",
        "joined_at": now - timedelta(days=20),
    }

    project3_id = str(uuid.uuid4())
    project3 = {
        "id": project3_id,
        "name": "Data Analytics Platform",
        "description": "Enterprise-grade analytics and reporting solution",
        "client_id": client3["id"],
        "owner_id": user1["id"],
        "status": "active",
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(hours=2),
    }
    store["projects"][project3_id] = project3

    pm4_id = str(uuid.uuid4())
    store["project_members"][pm4_id] = {
        "id": pm4_id,
        "project_id": project3_id,
        "user_id": user1["id"],
        "role": "owner",
        "joined_at": now - timedelta(days=15),
    }

    step1 = create_step(
        store,
        {
            "name": "Design Phase",
            "project_id": project1_id,
            "order": 1,
        },
    )

    step2 = create_step(
        store,
        {
            "name": "Development Phase",
            "project_id": project1_id,
            "order": 2,
        },
    )

    step3 = create_step(
        store,
        {
            "name": "Requirements Gathering",
            "project_id": project2_id,
            "order": 1,
        },
    )

    step4 = create_step(
        store,
        {
            "name": "Data Modeling",
            "project_id": project3_id,
            "order": 1,
        },
    )

    task1_id = str(uuid.uuid4())
    task1 = {
        "id": task1_id,
        "title": "Review wireframe designs",
        "description": "Review and approve the initial wireframe designs for homepage",
        "project_id": project1_id,
        "step_id": step1["id"],
        "created_by": user2["id"],
        "task_type": "Review",
        "priority": "high",
        "status": "pending",
        "due_date": (now + timedelta(days=3)).date(),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    store["tasks"][task1_id] = task1

    ta1_id = str(uuid.uuid4())
    store["task_assignments"][ta1_id] = {
        "id": ta1_id,
        "task_id": task1_id,
        "user_id": user1["id"],
        "assigned_at": now - timedelta(days=2),
    }

    task2_id = str(uuid.uuid4())
    task2 = {
        "id": task2_id,
        "title": "Approve color scheme",
        "description": "Final approval needed for the new brand color palette",
        "project_id": project1_id,
        "step_id": step1["id"],
        "created_by": user2["id"],
        "task_type": "Approval",
        "priority": "medium",
        "status": "pending",
        "due_date": (now + timedelta(days=5)).date(),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=12),
    }
    store["tasks"][task2_id] = task2

    ta2_id = str(uuid.uuid4())
    store["task_assignments"][ta2_id] = {
        "id": ta2_id,
        "task_id": task2_id,
        "user_id": user1["id"],
        "assigned_at": now - timedelta(days=1),
    }

    task3_id = str(uuid.uuid4())
    task3 = {
        "id": task3_id,
        "title": "Provide feedback on API specs",
        "description": "Technical input required for REST API specifications",
        "project_id": project2_id,
        "step_id": step3["id"],
        "created_by": user3["id"],
        "task_type": "Input Required",
        "priority": "high",
        "status": "pending",
        "due_date": (now + timedelta(days=2)).date(),
        "created_at": now - timedelta(hours=10),
        "updated_at": now - timedelta(hours=5),
    }
    store["tasks"][task3_id] = task3

    ta3_id = str(uuid.uuid4())
    store["task_assignments"][ta3_id] = {
        "id": ta3_id,
        "task_id": task3_id,
        "user_id": user1["id"],
        "assigned_at": now - timedelta(hours=10),
    }

    task4_id = str(uuid.uuid4())
    task4 = {
        "id": task4_id,
        "title": "Review data model diagram",
        "description": "Review the proposed entity relationship diagram",
        "project_id": project3_id,
        "step_id": step4["id"],
        "created_by": user3["id"],
        "task_type": "Review",
        "priority": "medium",
        "status": "pending",
        "due_date": (now + timedelta(days=7)).date(),
        "created_at": now - timedelta(hours=5),
        "updated_at": now - timedelta(hours=2),
    }
    store["tasks"][task4_id] = task4

    ta4_id = str(uuid.uuid4())
    store["task_assignments"][ta4_id] = {
        "id": ta4_id,
        "task_id": task4_id,
        "user_id": user1["id"],
        "assigned_at": now - timedelta(hours=5),
    }

    task5_id = str(uuid.uuid4())
    task5 = {
        "id": task5_id,
        "title": "Code review for frontend module",
        "description": "Review pull request #42 for the frontend navigation component",
        "project_id": project1_id,
        "step_id": step2["id"],
        "created_by": user2["id"],
        "task_type": "Review",
        "priority": "low",
        "status": "completed",
        "due_date": (now - timedelta(days=1)).date(),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    store["tasks"][task5_id] = task5

    ta5_id = str(uuid.uuid4())
    store["task_assignments"][ta5_id] = {
        "id": ta5_id,
        "task_id": task5_id,
        "user_id": user1["id"],
        "assigned_at": now - timedelta(days=5),
    }

    mp1 = create_marketplace_item(
        store,
        {
            "name": "Project Starter Template",
            "description": "A comprehensive project template with best practices",
            "long_description": "This template includes folder structure, CI/CD configs, and documentation templates.",
            "category": "templates",
            "icon_url": None,
            "screenshots": [],
            "features": ["Ready-to-use structure", "CI/CD integration", "Documentation"],
            "popularity_score": 150,
        },
    )

    mp2 = create_marketplace_item(
        store,
        {
            "name": "Slack Integration",
            "description": "Connect your workspace with Slack for notifications",
            "long_description": "Real-time notifications for task updates, mentions, and project changes.",
            "category": "integrations",
            "icon_url": None,
            "screenshots": [],
            "features": ["Real-time notifications", "Channel mapping", "Custom alerts"],
            "popularity_score": 200,
        },
    )

    mp3 = create_marketplace_item(
        store,
        {
            "name": "Analytics Dashboard Starter",
            "description": "Pre-built analytics dashboard with charts and reports",
            "long_description": "Includes common chart types, date filters, and export functionality.",
            "category": "starters",
            "icon_url": None,
            "screenshots": [],
            "features": ["Multiple chart types", "Date filtering", "PDF export"],
            "popularity_score": 175,
        },
    )

    chat1_id = str(uuid.uuid4())
    chat1 = {
        "id": chat1_id,
        "title": "Help with project setup",
        "user_id": user1["id"],
        "project_id": project1_id,
        "status": "active",
        "last_message_at": now - timedelta(hours=1),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(hours=1),
    }
    store["chats"][chat1_id] = chat1

    msg1_id = str(uuid.uuid4())
    store["chat_messages"][msg1_id] = {
        "id": msg1_id,
        "chat_id": chat1_id,
        "role": "user",
        "content": "How do I add team members to my project?",
        "created_at": now - timedelta(days=2),
    }

    msg2_id = str(uuid.uuid4())
    store["chat_messages"][msg2_id] = {
        "id": msg2_id,
        "chat_id": chat1_id,
        "role": "assistant",
        "content": "To add team members, go to Project Settings > Team and click 'Add Member'. You can search by email or name.",
        "created_at": now - timedelta(days=2) + timedelta(seconds=30),
    }

    chat2_id = str(uuid.uuid4())
    chat2 = {
        "id": chat2_id,
        "title": "Task automation questions",
        "user_id": user1["id"],
        "project_id": None,
        "status": "active",
        "last_message_at": now - timedelta(hours=3),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=3),
    }
    store["chats"][chat2_id] = chat2

    fav1_id = str(uuid.uuid4())
    store["favorites"][fav1_id] = {
        "id": fav1_id,
        "user_id": user1["id"],
        "item_type": "project",
        "item_id": project1_id,
        "created_at": now - timedelta(days=5),
    }

    fav2_id = str(uuid.uuid4())
    store["favorites"][fav2_id] = {
        "id": fav2_id,
        "user_id": user1["id"],
        "item_type": "marketplace_item",
        "item_id": mp2["id"],
        "created_at": now - timedelta(days=3),
    }