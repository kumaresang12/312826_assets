import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    UserCreate, UserUpdate,
    TeamCreate, TeamUpdate,
    ProjectCreate, ProjectUpdate,
    TaskCreate, TaskUpdate,
    TaskAssignmentCreate,
    TaskCommentCreate, TaskCommentUpdate,
    TaskAttachmentCreate,
    TaskDependencyAdd,
    EmailSettingsUpdate,
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


def _is_overdue(task: dict) -> bool:
    if task.get("status") in ("completed", "cancelled"):
        return False
    due = task.get("due_date")
    if due is None:
        return False
    if isinstance(due, str):
        due = date.fromisoformat(due)
    return due < _today()


def _paginate(items: list, page: int, page_size: int) -> tuple[list, dict]:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return paginated, {
        "page": page,
        "page_size": page_size,
        "total_count": total,
        "total_pages": (total + page_size - 1) // page_size if page_size else 0
    }


# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> Optional[dict]:
    for user in store["users"].values():
        if user["email"] == data.email:
            return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    _create_default_email_settings(store, record_id)
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_users(store: dict[str, Any], search: str = None, role: str = None, is_active: bool = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u.get("full_name", "").lower() or search_lower in u.get("email", "").lower()]
    if role:
        items = [u for u in items if u.get("role") == role]
    if is_active is not None:
        items = [u for u in items if u.get("is_active") == is_active]
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    paginated, meta = _paginate(items, page, page_size)
    return {"items": paginated, "meta": meta}


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    record = store["users"].get(user_id)
    if not record:
        return False
    record["is_active"] = False
    record["updated_at"] = _now()
    return True


# Team functions
def create_team(store: dict[str, Any], data: TeamCreate) -> Optional[dict]:
    if data.lead_id and data.lead_id not in store["users"]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["teams"][record_id] = record
    return _enrich_team(store, record)


def get_team(store: dict[str, Any], team_id: str) -> Optional[dict]:
    record = store["teams"].get(team_id)
    if not record:
        return None
    return _enrich_team(store, record)


def get_teams(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["teams"].values())
    if search:
        search_lower = search.lower()
        items = [t for t in items if search_lower in t.get("name", "").lower()]
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    enriched = [_enrich_team(store, t) for t in items]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta}


def update_team(store: dict[str, Any], team_id: str, data: TeamUpdate) -> Optional[dict]:
    record = store["teams"].get(team_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "lead_id" in update_data and update_data["lead_id"] and update_data["lead_id"] not in store["users"]:
        return None
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_team(store, record)


def delete_team(store: dict[str, Any], team_id: str) -> bool:
    if team_id not in store["teams"]:
        return False
    del store["teams"][team_id]
    to_delete = [mid for mid, m in store["team_members"].items() if m["team_id"] == team_id]
    for mid in to_delete:
        del store["team_members"][mid]
    return True


def _enrich_team(store: dict[str, Any], team: dict) -> dict:
    result = {**team}
    if team.get("lead_id"):
        result["lead"] = store["users"].get(team["lead_id"])
    else:
        result["lead"] = None
    result["member_count"] = sum(1 for m in store["team_members"].values() if m["team_id"] == team["id"])
    return result


def add_team_member(store: dict[str, Any], team_id: str, user_id: str) -> Optional[Union[dict, str]]:
    if team_id not in store["teams"]:
        return None
    if user_id not in store["users"]:
        return None
    for m in store["team_members"].values():
        if m["team_id"] == team_id and m["user_id"] == user_id:
            return "duplicate"
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "team_id": team_id,
        "user_id": user_id,
        "joined_at": _now(),
    }
    store["team_members"][record_id] = record
    return _enrich_team_member(store, record)


def remove_team_member(store: dict[str, Any], team_id: str, user_id: str) -> bool:
    for mid, m in list(store["team_members"].items()):
        if m["team_id"] == team_id and m["user_id"] == user_id:
            del store["team_members"][mid]
            return True
    return False


def list_team_members(store: dict[str, Any], team_id: str) -> Optional[dict]:
    if team_id not in store["teams"]:
        return None
    members = [m for m in store["team_members"].values() if m["team_id"] == team_id]
    enriched = [_enrich_team_member(store, m) for m in members]
    return {"items": enriched}


def _enrich_team_member(store: dict[str, Any], member: dict) -> dict:
    result = {**member}
    result["user"] = store["users"].get(member["user_id"])
    return result


# Project functions
def create_project(store: dict[str, Any], data: ProjectCreate) -> Optional[dict]:
    if data.owner_id not in store["users"]:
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
    return _enrich_project(store, record)


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    return _enrich_project(store, record)


def get_projects(store: dict[str, Any], search: str = None, status: str = None, owner_id: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    if status:
        items = [p for p in items if p.get("status") == status]
    if owner_id:
        items = [p for p in items if p.get("owner_id") == owner_id]
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    enriched = [_enrich_project(store, p) for p in items]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta}


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdate) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "owner_id" in update_data and update_data["owner_id"] not in store["users"]:
        return None
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    record = store["projects"].get(project_id)
    if not record:
        return False
    record["status"] = "archived"
    record["updated_at"] = _now()
    return True


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    result = {**project}
    result["owner"] = store["users"].get(project.get("owner_id"))
    tasks = [t for t in store["tasks"].values() if t.get("project_id") == project["id"]]
    result["task_count"] = len(tasks)
    result["completed_task_count"] = sum(1 for t in tasks if t.get("status") == "completed")
    return result


# Task functions
def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store["tasks"])
    return f"TASK-{count + 1:03d}"


def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    if data.created_by_id not in store["users"]:
        return None
    if data.project_id and data.project_id not in store["projects"]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    task_data = data.model_dump(exclude={"assignee_ids"})
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **task_data,
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    _log_activity(store, record_id, data.created_by_id, "created")
    for assignee_id in data.assignee_ids:
        if assignee_id in store["users"]:
            _create_assignment(store, record_id, assignee_id, data.created_by_id)
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)


def get_task_detail(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    return _enrich_task_detail(store, record)


def get_tasks(store: dict[str, Any], search: str = None, status: str = None, priority: str = None,
              project_id: str = None, assignee_id: str = None, created_by_id: str = None,
              due_date_from: str = None, due_date_to: str = None, is_overdue: bool = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["tasks"].values())
    if search:
        search_lower = search.lower()
        items = [t for t in items if search_lower in t.get("title", "").lower() or search_lower in str(t.get("description", "")).lower()]
    if status:
        items = [t for t in items if t.get("status") == status]
    if priority:
        items = [t for t in items if t.get("priority") == priority]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    if created_by_id:
        items = [t for t in items if t.get("created_by_id") == created_by_id]
    if assignee_id:
        task_ids_assigned = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == assignee_id}
        items = [t for t in items if t["id"] in task_ids_assigned]
    if due_date_from:
        from_date = date.fromisoformat(due_date_from)
        items = [t for t in items if t.get("due_date") and (t["due_date"] if isinstance(t["due_date"], date) else date.fromisoformat(t["due_date"])) >= from_date]
    if due_date_to:
        to_date = date.fromisoformat(due_date_to)
        items = [t for t in items if t.get("due_date") and (t["due_date"] if isinstance(t["due_date"], date) else date.fromisoformat(t["due_date"])) <= to_date]
    if is_overdue is not None:
        items = [t for t in items if _is_overdue(t) == is_overdue]
    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"todo": 0, "in_progress": 1, "in_review": 2, "blocked": 3, "completed": 4, "cancelled": 5}
    reverse = (order == "desc")
    if sort_by == "priority":
        items.sort(key=lambda x: priority_order.get(x.get("priority"), 99), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda x: status_order.get(x.get("status"), 99), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda x: x.get("due_date") or "9999-12-31", reverse=reverse)
    elif sort_by == "title":
        items.sort(key=lambda x: x.get("title", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda x: x.get("created_at") or "", reverse=reverse)
    enriched = [_enrich_task(store, t) for t in items]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta}


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        old_value = record.get(field)
        record[field] = value
        if old_value != value:
            _log_activity(store, task_id, record["created_by_id"], "updated", field, str(old_value), str(value))
    record["updated_at"] = _now()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    for coll in ["task_assignments", "task_comments", "task_attachments", "task_watchers", "task_dependencies", "activity_logs"]:
        to_delete = [k for k, v in store[coll].items() if v.get("task_id") == task_id]
        for k in to_delete:
            del store[coll][k]
    return True


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    old_status = record.get("status")
    record["status"] = status
    record["updated_at"] = _now()
    _log_activity(store, task_id, record["created_by_id"], "status_changed", "status", old_status, status)
    return _enrich_task(store, record)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    result = {**task}
    result["is_overdue"] = _is_overdue(task)
    result["project"] = store["projects"].get(task.get("project_id")) if task.get("project_id") else None
    result["created_by"] = store["users"].get(task.get("created_by_id"))
    assignments = [a for a in store["task_assignments"].values() if a["task_id"] == task["id"]]
    result["assignees"] = [store["users"].get(a["user_id"]) for a in assignments if store["users"].get(a["user_id"])]
    return result


def _enrich_task_detail(store: dict[str, Any], task: dict) -> dict:
    result = _enrich_task(store, task)
    watchers = [w for w in store["task_watchers"].values() if w["task_id"] == task["id"]]
    result["watchers"] = [store["users"].get(w["user_id"]) for w in watchers if store["users"].get(w["user_id"])]
    deps = [d for d in store["task_dependencies"].values() if d["task_id"] == task["id"]]
    result["dependencies"] = [_enrich_dependency(store, d) for d in deps]
    comments = [c for c in store["task_comments"].values() if c["task_id"] == task["id"]]
    comments.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    result["comments"] = [_enrich_comment(store, c) for c in comments]
    attachments = [a for a in store["task_attachments"].values() if a["task_id"] == task["id"]]
    result["attachments"] = [_enrich_attachment(store, a) for a in attachments]
    return result


# Task Assignment functions
def _create_assignment(store: dict[str, Any], task_id: str, user_id: str, assigned_by_id: str) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": user_id,
        "assigned_by_id": assigned_by_id,
        "assigned_at": _now(),
    }
    store["task_assignments"][record_id] = record
    _log_activity(store, task_id, assigned_by_id, "assigned", None, None, user_id)
    _create_notification(store, user_id, "task_assigned", "Task Assigned", f"You have been assigned to a task", task_id)
    return record


def create_task_assignment(store: dict[str, Any], task_id: str, data: TaskAssignmentCreate) -> Optional[Union[dict, str]]:
    if task_id not in store["tasks"]:
        return None
    if data.user_id not in store["users"]:
        return None
    if data.assigned_by_id not in store["users"]:
        return None
    for a in store["task_assignments"].values():
        if a["task_id"] == task_id and a["user_id"] == data.user_id:
            return "duplicate"
    record = _create_assignment(store, task_id, data.user_id, data.assigned_by_id)
    return _enrich_assignment(store, record)


def delete_task_assignment(store: dict[str, Any], task_id: str, assignment_id: str) -> bool:
    assignment = store["task_assignments"].get(assignment_id)
    if not assignment or assignment["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "unassigned", None, assignment["user_id"], None)
    del store["task_assignments"][assignment_id]
    return True


def list_task_assignments(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    assignments = [a for a in store["task_assignments"].values() if a["task_id"] == task_id]
    enriched = [_enrich_assignment(store, a) for a in assignments]
    return {"items": enriched}


def _enrich_assignment(store: dict[str, Any], assignment: dict) -> dict:
    result = {**assignment}
    result["user"] = store["users"].get(assignment["user_id"])
    result["assigned_by"] = store["users"].get(assignment["assigned_by_id"])
    return result


# Task Comment functions
def create_task_comment(store: dict[str, Any], task_id: str, data: TaskCommentCreate) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    if data.user_id not in store["users"]:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": data.user_id,
        "content": data.content,
        "is_edited": False,
        "created_at": now,
        "updated_at": now,
    }
    store["task_comments"][record_id] = record
    _log_activity(store, task_id, data.user_id, "comment_added")
    return _enrich_comment(store, record)


def update_task_comment(store: dict[str, Any], task_id: str, comment_id: str, data: TaskCommentUpdate) -> Optional[dict]:
    comment = store["task_comments"].get(comment_id)
    if not comment or comment["task_id"] != task_id:
        return None
    comment["content"] = data.content
    comment["is_edited"] = True
    comment["updated_at"] = _now()
    return _enrich_comment(store, comment)


def delete_task_comment(store: dict[str, Any], task_id: str, comment_id: str) -> bool:
    comment = store["task_comments"].get(comment_id)
    if not comment or comment["task_id"] != task_id:
        return False
    del store["task_comments"][comment_id]
    return True


def list_task_comments(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    comments = [c for c in store["task_comments"].values() if c["task_id"] == task_id]
    comments.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    enriched = [_enrich_comment(store, c) for c in comments]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta}


def _enrich_comment(store: dict[str, Any], comment: dict) -> dict:
    result = {**comment}
    result["user"] = store["users"].get(comment["user_id"])
    return result


# Task Attachment functions
def create_task_attachment(store: dict[str, Any], task_id: str, data: TaskAttachmentCreate) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    if data.uploaded_by_id not in store["users"]:
        return None
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_id": task_id,
        **data.model_dump(),
        "created_at": _now(),
    }
    store["task_attachments"][record_id] = record
    _log_activity(store, task_id, data.uploaded_by_id, "attachment_added")
    return _enrich_attachment(store, record)


def delete_task_attachment(store: dict[str, Any], task_id: str, attachment_id: str) -> bool:
    attachment = store["task_attachments"].get(attachment_id)
    if not attachment or attachment["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "attachment_removed")
    del store["task_attachments"][attachment_id]
    return True


def list_task_attachments(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    attachments = [a for a in store["task_attachments"].values() if a["task_id"] == task_id]
    enriched = [_enrich_attachment(store, a) for a in attachments]
    return {"items": enriched}


def _enrich_attachment(store: dict[str, Any], attachment: dict) -> dict:
    result = {**attachment}
    result["uploaded_by"] = store["users"].get(attachment["uploaded_by_id"])
    return result


# Task Watcher functions
def add_task_watcher(store: dict[str, Any], task_id: str, user_id: str) -> Optional[Union[dict, str]]:
    if task_id not in store["tasks"]:
        return None
    if user_id not in store["users"]:
        return None
    for w in store["task_watchers"].values():
        if w["task_id"] == task_id and w["user_id"] == user_id:
            return "duplicate"
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": user_id,
        "created_at": _now(),
    }
    store["task_watchers"][record_id] = record
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "watcher_added")
    return _enrich_watcher(store, record)


def remove_task_watcher(store: dict[str, Any], task_id: str, watcher_id: str) -> bool:
    watcher = store["task_watchers"].get(watcher_id)
    if not watcher or watcher["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "watcher_removed")
    del store["task_watchers"][watcher_id]
    return True


def list_task_watchers(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    watchers = [w for w in store["task_watchers"].values() if w["task_id"] == task_id]
    enriched = [_enrich_watcher(store, w) for w in watchers]
    return {"items": enriched}


def _enrich_watcher(store: dict[str, Any], watcher: dict) -> dict:
    result = {**watcher}
    result["user"] = store["users"].get(watcher["user_id"])
    return result


# Task Dependency functions
def add_task_dependency(store: dict[str, Any], task_id: str, data: TaskDependencyAdd) -> Optional[Union[dict, str]]:
    if task_id not in store["tasks"]:
        return None
    if data.depends_on_task_id not in store["tasks"]:
        return None
    if task_id == data.depends_on_task_id:
        return "self"
    for d in store["task_dependencies"].values():
        if d["task_id"] == task_id and d["depends_on_task_id"] == data.depends_on_task_id:
            return "duplicate"
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_id": task_id,
        "depends_on_task_id": data.depends_on_task_id,
        "dependency_type": data.dependency_type,
        "created_at": _now(),
    }
    store["task_dependencies"][record_id] = record
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "dependency_added")
    return _enrich_dependency(store, record)


def remove_task_dependency(store: dict[str, Any], task_id: str, dependency_id: str) -> bool:
    dependency = store["task_dependencies"].get(dependency_id)
    if not dependency or dependency["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "dependency_removed")
    del store["task_dependencies"][dependency_id]
    return True


def list_task_dependencies(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    deps = [d for d in store["task_dependencies"].values() if d["task_id"] == task_id]
    enriched = [_enrich_dependency(store, d) for d in deps]
    return {"items": enriched}


def _enrich_dependency(store: dict[str, Any], dep: dict) -> dict:
    result = {**dep}
    depends_task = store["tasks"].get(dep["depends_on_task_id"])
    if depends_task:
        result["depends_on_task"] = _enrich_task(store, depends_task)
    else:
        result["depends_on_task"] = None
    return result


# Activity Log functions
def _log_activity(store: dict[str, Any], task_id: str, user_id: str, action: str,
                  field_changed: str = None, old_value: str = None, new_value: str = None):
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": user_id,
        "action": action,
        "field_changed": field_changed,
        "old_value": old_value,
        "new_value": new_value,
        "created_at": _now(),
    }
    store["activity_logs"][record_id] = record
    return record


def list_task_activity(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    activities = [a for a in store["activity_logs"].values() if a["task_id"] == task_id]
    activities.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    enriched = [_enrich_activity(store, a) for a in activities]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta}


def _enrich_activity(store: dict[str, Any], activity: dict) -> dict:
    result = {**activity}
    result["user"] = store["users"].get(activity["user_id"])
    return result


# Worklist functions
def _compute_worklist_summary(tasks: list) -> dict:
    today = _today()
    week_end = today + timedelta(days=7)
    by_status = {}
    by_priority = {}
    overdue_count = 0
    due_today_count = 0
    due_this_week_count = 0
    for t in tasks:
        st = t.get("status", "unknown")
        by_status[st] = by_status.get(st, 0) + 1
        pr = t.get("priority", "unknown")
        by_priority[pr] = by_priority.get(pr, 0) + 1
        if _is_overdue(t):
            overdue_count += 1
        due = t.get("due_date")
        if due:
            if isinstance(due, str):
                due = date.fromisoformat(due)
            if due == today:
                due_today_count += 1
            if today <= due <= week_end:
                due_this_week_count += 1
    return {
        "total_tasks": len(tasks),
        "overdue_count": overdue_count,
        "due_today_count": due_today_count,
        "due_this_week_count": due_this_week_count,
        "by_status": by_status,
        "by_priority": by_priority,
    }


def _filter_worklist_tasks(tasks: list, status: str = None, priority: str = None,
                           assignee_id: str = None, is_overdue: bool = None, store: dict = None) -> list:
    if status:
        tasks = [t for t in tasks if t.get("status") == status]
    if priority:
        tasks = [t for t in tasks if t.get("priority") == priority]
    if assignee_id and store:
        task_ids_assigned = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == assignee_id}
        tasks = [t for t in tasks if t["id"] in task_ids_assigned]
    if is_overdue is not None:
        tasks = [t for t in tasks if _is_overdue(t) == is_overdue]
    return tasks


def _sort_worklist(tasks: list, sort_by: str, order: str) -> list:
    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"todo": 0, "in_progress": 1, "in_review": 2, "blocked": 3, "completed": 4, "cancelled": 5}
    reverse = (order == "desc")
    if sort_by == "priority":
        tasks.sort(key=lambda x: priority_order.get(x.get("priority"), 99), reverse=reverse)
    elif sort_by == "status":
        tasks.sort(key=lambda x: status_order.get(x.get("status"), 99), reverse=reverse)
    elif sort_by == "due_date":
        tasks.sort(key=lambda x: x.get("due_date") or "9999-12-31", reverse=reverse)
    else:
        tasks.sort(key=lambda x: x.get("created_at") or "", reverse=reverse)
    return tasks


def get_my_worklist(store: dict[str, Any], user_id: str, status: str = None, priority: str = None,
                    is_overdue: bool = None, sort_by: str = "due_date", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    task_ids_assigned = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == user_id}
    tasks = [t for t in store["tasks"].values() if t["id"] in task_ids_assigned]
    summary = _compute_worklist_summary(tasks)
    tasks = _filter_worklist_tasks(tasks, status, priority, None, is_overdue, store)
    tasks = _sort_worklist(tasks, sort_by, order)
    enriched = [_enrich_task(store, t) for t in tasks]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta, "summary": summary}


def get_team_worklist(store: dict[str, Any], team_id: str, status: str = None, priority: str = None,
                      assignee_id: str = None, is_overdue: bool = None, sort_by: str = "due_date",
                      order: str = "asc", page: int = 1, page_size: int = 20) -> Optional[dict]:
    if team_id not in store["teams"]:
        return None
    team_user_ids = {m["user_id"] for m in store["team_members"].values() if m["team_id"] == team_id}
    task_ids_assigned = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] in team_user_ids}
    tasks = [t for t in store["tasks"].values() if t["id"] in task_ids_assigned]
    summary = _compute_worklist_summary(tasks)
    tasks = _filter_worklist_tasks(tasks, status, priority, assignee_id, is_overdue, store)
    tasks = _sort_worklist(tasks, sort_by, order)
    enriched = [_enrich_task(store, t) for t in tasks]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta, "summary": summary}


def get_project_worklist(store: dict[str, Any], project_id: str, status: str = None, priority: str = None,
                         assignee_id: str = None, is_overdue: bool = None, sort_by: str = "due_date",
                         order: str = "asc", page: int = 1, page_size: int = 20) -> Optional[dict]:
    if project_id not in store["projects"]:
        return None
    tasks = [t for t in store["tasks"].values() if t.get("project_id") == project_id]
    summary = _compute_worklist_summary(tasks)
    tasks = _filter_worklist_tasks(tasks, status, priority, assignee_id, is_overdue, store)
    tasks = _sort_worklist(tasks, sort_by, order)
    enriched = [_enrich_task(store, t) for t in tasks]
    paginated, meta = _paginate(enriched, page, page_size)
    return {"items": paginated, "meta": meta, "summary": summary}


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], user_id: str = None) -> dict:
    tasks = list(store["tasks"].values())
    today = _today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=7)
    if user_id:
        task_ids_assigned = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == user_id}
        user_tasks = [t for t in tasks if t["id"] in task_ids_assigned]
        my_tasks_count = len(user_tasks)
    else:
        my_tasks_count = 0
    tasks_by_status = {}
    tasks_by_priority = {}
    overdue_tasks = 0
    tasks_due_today = 0
    tasks_due_this_week = 0
    tasks_completed_today = 0
    tasks_completed_this_week = 0
    for t in tasks:
        st = t.get("status", "unknown")
        tasks_by_status[st] = tasks_by_status.get(st, 0) + 1
        pr = t.get("priority", "unknown")
        tasks_by_priority[pr] = tasks_by_priority.get(pr, 0) + 1
        if _is_overdue(t):
            overdue_tasks += 1
        due = t.get("due_date")
        if due:
            if isinstance(due, str):
                due = date.fromisoformat(due)
            if due == today:
                tasks_due_today += 1
            if today <= due <= week_end:
                tasks_due_this_week += 1
        if t.get("status") == "completed":
            updated = t.get("updated_at")
            if updated:
                if isinstance(updated, datetime):
                    updated_date = updated.date()
                else:
                    updated_date = datetime.fromisoformat(str(updated)).date()
                if updated_date == today:
                    tasks_completed_today += 1
                if week_start <= updated_date <= week_end:
                    tasks_completed_this_week += 1
    activities = list(store["activity_logs"].values())
    activities.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    recent_activity = [_enrich_activity(store, a) for a in activities[:10]]
    unread_notifications = 0
    if user_id:
        unread_notifications = sum(1 for n in store["notifications"].values() if n["user_id"] == user_id and not n["is_read"])
    return {
        "total_tasks": len(tasks),
        "tasks_completed_today": tasks_completed_today,
        "tasks_completed_this_week": tasks_completed_this_week,
        "overdue_tasks": overdue_tasks,
        "tasks_due_today": tasks_due_today,
        "tasks_due_this_week": tasks_due_this_week,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "recent_activity": recent_activity,
        "my_tasks_count": my_tasks_count,
        "unread_notifications": unread_notifications,
    }


# Notification functions
def _create_notification(store: dict[str, Any], user_id: str, notification_type: str, title: str, message: str, task_id: str = None):
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "task_id": task_id,
        "is_read": False,
        "created_at": _now(),
    }
    store["notifications"][record_id] = record
    return record


def list_notifications(store: dict[str, Any], user_id: str, is_read: bool = None, notification_type: str = None,
                       page: int = 1, page_size: int = 20) -> dict:
    notifications = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    if is_read is not None:
        notifications = [n for n in notifications if n["is_read"] == is_read]
    if notification_type:
        notifications = [n for n in notifications if n["type"] == notification_type]
    notifications.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    unread_count = sum(1 for n in store["notifications"].values() if n["user_id"] == user_id and not n["is_read"])
    paginated, meta = _paginate(notifications, page, page_size)
    return {"items": paginated, "meta": meta, "unread_count": unread_count}


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    return notification


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for n in store["notifications"].values():
        if n["user_id"] == user_id and not n["is_read"]:
            n["is_read"] = True
            count += 1
    return {"updated_count": count}


# Email Settings functions
def _create_default_email_settings(store: dict[str, Any], user_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "notify_on_assignment": True,
        "notify_on_status_change": True,
        "notify_on_comment": True,
        "notify_on_mention": True,
        "notify_on_due_date": True,
        "due_date_reminder_days": 1,
        "digest_frequency": "immediate",
        "created_at": now,
        "updated_at": now,
    }
    store["email_settings"][record_id] = record
    return record


def get_email_settings(store: dict[str, Any], user_id: str) -> Optional[dict]:
    if user_id not in store["users"]:
        return None
    for s in store["email_settings"].values():
        if s["user_id"] == user_id:
            return s
    return _create_default_email_settings(store, user_id)


def update_email_settings(store: dict[str, Any], data: EmailSettingsUpdate) -> Optional[dict]:
    if data.user_id not in store["users"]:
        return None
    settings = None
    for s in store["email_settings"].values():
        if s["user_id"] == data.user_id:
            settings = s
            break
    if not settings:
        settings = _create_default_email_settings(store, data.user_id)
    update_data = data.model_dump(exclude_unset=True, exclude={"user_id"})
    for field, value in update_data.items():
        settings[field] = value
    settings["updated_at"] = _now()
    return settings


# Marketplace functions
def list_marketplace_items(store: dict[str, Any], search: str = None, category: str = None,
                           is_featured: bool = None, sort_by: str = "created_at", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_items"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda x: x.get("name", "").lower(), reverse=reverse)
    elif sort_by == "rating":
        items.sort(key=lambda x: x.get("rating", 0), reverse=reverse)
    elif sort_by == "downloads":
        items.sort(key=lambda x: x.get("download_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda x: x.get("created_at") or "", reverse=reverse)
    paginated, meta = _paginate(items, page, page_size)
    return {"items": paginated, "meta": meta}


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Seed data
def seed_data() -> None:
    store = get_store()
    if store["users"]:
        return
    now = _now()
    today = _today()
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())
    store["users"][user1_id] = {
        "id": user1_id,
        "email": "admin@example.com",
        "full_name": "Alice Admin",
        "avatar_url": None,
        "role": "admin",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user2_id] = {
        "id": user2_id,
        "email": "pm@example.com",
        "full_name": "Bob Manager",
        "avatar_url": None,
        "role": "project_manager",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user3_id] = {
        "id": user3_id,
        "email": "lead@example.com",
        "full_name": "Carol Lead",
        "avatar_url": None,
        "role": "team_lead",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user4_id] = {
        "id": user4_id,
        "email": "dev@example.com",
        "full_name": "David Developer",
        "avatar_url": None,
        "role": "team_member",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    for uid in [user1_id, user2_id, user3_id, user4_id]:
        _create_default_email_settings(store, uid)
    team1_id = str(uuid.uuid4())
    team2_id = str(uuid.uuid4())
    store["teams"][team1_id] = {
        "id": team1_id,
        "name": "Engineering Team",
        "description": "Core engineering and development team",
        "lead_id": user3_id,
        "created_at": now,
        "updated_at": now,
    }
    store["teams"][team2_id] = {
        "id": team2_id,
        "name": "Product Team",
        "description": "Product management and design team",
        "lead_id": user2_id,
        "created_at": now,
        "updated_at": now,
    }
    tm1_id = str(uuid.uuid4())
    tm2_id = str(uuid.uuid4())
    tm3_id = str(uuid.uuid4())
    store["team_members"][tm1_id] = {
        "id": tm1_id,
        "team_id": team1_id,
        "user_id": user3_id,
        "joined_at": now,
    }
    store["team_members"][tm2_id] = {
        "id": tm2_id,
        "team_id": team1_id,
        "user_id": user4_id,
        "joined_at": now,
    }
    store["team_members"][tm3_id] = {
        "id": tm3_id,
        "team_id": team2_id,
        "user_id": user2_id,
        "joined_at": now,
    }
    proj1_id = str(uuid.uuid4())
    proj2_id = str(uuid.uuid4())
    store["projects"][proj1_id] = {
        "id": proj1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of the company website with modern design",
        "status": "active",
        "owner_id": user2_id,
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=60),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][proj2_id] = {
        "id": proj2_id,
        "name": "Mobile App Development",
        "description": "Build native mobile applications for iOS and Android",
        "status": "planning",
        "owner_id": user2_id,
        "start_date": today + timedelta(days=14),
        "end_date": today + timedelta(days=120),
        "created_at": now,
        "updated_at": now,
    }
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    store["tasks"][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Design new homepage layout",
        "description": "Create wireframes and mockups for the new homepage design",
        "status": "in_progress",
        "priority": "high",
        "project_id": proj1_id,
        "created_by_id": user2_id,
        "due_date": today + timedelta(days=7),
        "estimated_hours": 16.0,
        "actual_hours": 8.0,
        "tags": ["design", "homepage"],
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Implement responsive navigation",
        "description": "Build responsive navigation component with mobile menu",
        "status": "todo",
        "priority": "medium",
        "project_id": proj1_id,
        "created_by_id": user3_id,
        "due_date": today + timedelta(days=14),
        "estimated_hours": 24.0,
        "actual_hours": None,
        "tags": ["frontend", "navigation"],
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Set up CI/CD pipeline",
        "description": "Configure automated build and deployment pipeline",
        "status": "completed",
        "priority": "urgent",
        "project_id": proj1_id,
        "created_by_id": user3_id,
        "due_date": today - timedelta(days=3),
        "estimated_hours": 8.0,
        "actual_hours": 10.0,
        "tags": ["devops", "automation"],
        "created_at": now - timedelta(days=10),
        "updated_at": now,
    }
    store["tasks"][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Research mobile frameworks",
        "description": "Evaluate React Native vs Flutter for mobile development",
        "status": "todo",
        "priority": "low",
        "project_id": proj2_id,
        "created_by_id": user2_id,
        "due_date": today + timedelta(days=21),
        "estimated_hours": 12.0,
        "actual_hours": None,
        "tags": ["research", "mobile"],
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Fix login page bug",
        "description": "Users unable to login on Safari browser",
        "status": "blocked",
        "priority": "urgent",
        "project_id": proj1_id,
        "created_by_id": user4_id,
        "due_date": today - timedelta(days=1),
        "estimated_hours": 4.0,
        "actual_hours": 2.0,
        "tags": ["bug", "urgent"],
        "created_at": now - timedelta(days=2),
        "updated_at": now,
    }
    assign1_id = str(uuid.uuid4())
    assign2_id = str(uuid.uuid4())
    assign3_id = str(uuid.uuid4())
    assign4_id = str(uuid.uuid4())
    store["task_assignments"][assign1_id] = {
        "id": assign1_id,
        "task_id": task1_id,
        "user_id": user4_id,
        "assigned_by_id": user2_id,
        "assigned_at": now,
    }
    store["task_assignments"][assign2_id] = {
        "id": assign2_id,
        "task_id": task2_id,
        "user_id": user4_id,
        "assigned_by_id": user3_id,
        "assigned_at": now,
    }
    store["task_assignments"][assign3_id] = {
        "id": assign3_id,
        "task_id": task3_id,
        "user_id": user3_id,
        "assigned_by_id": user2_id,
        "assigned_at": now - timedelta(days=10),
    }
    store["task_assignments"][assign4_id] = {
        "id": assign4_id,
        "task_id": task5_id,
        "user_id": user4_id,
        "assigned_by_id": user3_id,
        "assigned_at": now - timedelta(days=2),
    }
    comment1_id = str(uuid.uuid4())
    comment2_id = str(uuid.uuid4())
    store["task_comments"][comment1_id] = {
        "id": comment1_id,
        "task_id": task1_id,
        "user_id": user2_id,
        "content": "Please ensure the design follows our brand guidelines.",
        "is_edited": False,
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=2),
    }
    store["task_comments"][comment2_id] = {
        "id": comment2_id,
        "task_id": task5_id,
        "user_id": user3_id,
        "content": "Blocked waiting for Safari testing device. @admin can we get one?",
        "is_edited": False,
        "created_at": now - timedelta(hours=5),
        "updated_at": now - timedelta(hours=5),
    }
    watcher1_id = str(uuid.uuid4())
    watcher2_id = str(uuid.uuid4())
    store["task_watchers"][watcher1_id] = {
        "id": watcher1_id,
        "task_id": task1_id,
        "user_id": user2_id,
        "created_at": now,
    }
    store["task_watchers"][watcher2_id] = {
        "id": watcher2_id,
        "task_id": task5_id,
        "user_id": user1_id,
        "created_at": now - timedelta(days=1),
    }
    dep1_id = str(uuid.uuid4())
    store["task_dependencies"][dep1_id] = {
        "id": dep1_id,
        "task_id": task2_id,
        "depends_on_task_id": task1_id,
        "dependency_type": "blocked_by",
        "created_at": now,
    }
    act1_id = str(uuid.uuid4())
    act2_id = str(uuid.uuid4())
    act3_id = str(uuid.uuid4())
    store["activity_logs"][act1_id] = {
        "id": act1_id,
        "task_id": task1_id,
        "user_id": user2_id,
        "action": "created",
        "field_changed": None,
        "old_value": None,
        "new_value": None,
        "created_at": now - timedelta(days=5),
    }
    store["activity_logs"][act2_id] = {
        "id": act2_id,
        "task_id": task3_id,
        "user_id": user3_id,
        "action": "status_changed",
        "field_changed": "status",
        "old_value": "in_progress",
        "new_value": "completed",
        "created_at": now,
    }
    store["activity_logs"][act3_id] = {
        "id": act3_id,
        "task_id": task5_id,
        "user_id": user4_id,
        "action": "status_changed",
        "field_changed": "status",
        "old_value": "in_progress",
        "new_value": "blocked",
        "created_at": now - timedelta(hours=6),
    }
    notif1_id = str(uuid.uuid4())
    notif2_id = str(uuid.uuid4())
    notif3_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user4_id,
        "type": "task_assigned",
        "title": "New Task Assignment",
        "message": "You have been assigned to: Design new homepage layout",
        "task_id": task1_id,
        "is_read": False,
        "created_at": now,
    }
    store["notifications"][notif2_id] = {
        "id": notif2_id,
        "user_id": user1_id,
        "type": "mention",
        "title": "You were mentioned",
        "message": "Carol Lead mentioned you in a comment on: Fix login page bug",
        "task_id": task5_id,
        "is_read": False,
        "created_at": now - timedelta(hours=5),
    }
    store["notifications"][notif3_id] = {
        "id": notif3_id,
        "user_id": user4_id,
        "type": "due_date_reminder",
        "title": "Task Due Soon",
        "message": "Task 'Design new homepage layout' is due in 7 days",
        "task_id": task1_id,
        "is_read": True,
        "created_at": now - timedelta(days=1),
    }
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())
    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Agile Sprint Template",
        "description": "Pre-configured template for running agile sprints with standard ceremonies",
        "category": "template",
        "icon_url": "https://example.com/icons/agile.png",
        "author": "TaskPro Team",
        "version": "1.2.0",
        "rating": 4.5,
        "download_count": 1523,
        "is_featured": True,
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Slack Integration",
        "description": "Connect your tasks with Slack for real-time notifications",
        "category": "integration",
        "icon_url": "https://example.com/icons/slack.png",
        "author": "Integrations Inc",
        "version": "2.0.1",
        "rating": 4.8,
        "download_count": 5621,
        "is_featured": True,
        "created_at": now - timedelta(days=120),
        "updated_at": now - timedelta(days=14),
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Time Tracking Plugin",
        "description": "Track time spent on tasks with detailed reports",
        "category": "plugin",
        "icon_url": "https://example.com/icons/time.png",
        "author": "Productivity Tools",
        "version": "1.0.0",
        "rating": 3.9,
        "download_count": 892,
        "is_featured": False,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }