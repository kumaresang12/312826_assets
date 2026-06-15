"""Core business logic with in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from fastapi import UploadFile

from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    TeamCreateRequest, TeamUpdateRequest, TeamMemberAddRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    TaskCreateRequest, TaskUpdateRequest, TaskBulkUpdateRequest, TaskBulkDeleteRequest,
    TaskAssignmentCreateRequest,
    TaskCommentCreateRequest, TaskCommentUpdateRequest,
    TaskWatcherAddRequest,
    TaskDependencyCreateRequest,
    EmailSettingsUpdateRequest,
)

# Task counter for task_number generation
_task_counter = 0


def _next_task_number(store: dict[str, Any]) -> str:
    global _task_counter
    _task_counter += 1
    return f"TASK-{_task_counter:03d}"


def _is_overdue(task: dict) -> bool:
    if task.get("status") in ["completed", "archived"]:
        return False
    due = task.get("due_date")
    if not due:
        return False
    if isinstance(due, str):
        due = date.fromisoformat(due)
    elif isinstance(due, datetime):
        due = due.date()
    return due < date.today()


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> Optional[str]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    return user["full_name"] if user else None


def _get_team_name(store: dict[str, Any], team_id: Optional[str]) -> Optional[str]:
    if not team_id:
        return None
    team = store["teams"].get(team_id)
    return team["name"] if team else None


def _get_project_name(store: dict[str, Any], project_id: Optional[str]) -> Optional[str]:
    if not project_id:
        return None
    project = store["projects"].get(project_id)
    return project["name"] if project else None


def _count_task_comments(store: dict[str, Any], task_id: str) -> int:
    return sum(1 for c in store["task_comments"].values() if c["task_id"] == task_id)


def _count_task_attachments(store: dict[str, Any], task_id: str) -> int:
    return sum(1 for a in store["task_attachments"].values() if a["task_id"] == task_id)


def _count_team_members(store: dict[str, Any], team_id: str) -> int:
    return sum(1 for m in store["team_members"].values() if m["team_id"] == team_id)


def _count_project_tasks(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id)


def _count_project_completed_tasks(store: dict[str, Any], project_id: str) -> int:
    return sum(1 for t in store["tasks"].values() if t.get("project_id") == project_id and t.get("status") == "completed")


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "project_name": _get_project_name(store, task.get("project_id")),
        "team_name": _get_team_name(store, task.get("team_id")),
        "created_by_name": _get_user_name(store, task["created_by_id"]) or "Unknown",
        "assignee_name": _get_user_name(store, task.get("assignee_id")),
        "is_overdue": _is_overdue(task),
        "comment_count": _count_task_comments(store, task["id"]),
        "attachment_count": _count_task_attachments(store, task["id"]),
    }


def _log_activity(store: dict[str, Any], task_id: str, actor_id: str, action: str,
                  field_changed: Optional[str] = None, old_value: Optional[str] = None, new_value: Optional[str] = None):
    activity_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["task_activities"][activity_id] = {
        "id": activity_id,
        "task_id": task_id,
        "actor_id": actor_id,
        "actor_name": _get_user_name(store, actor_id) or "Unknown",
        "action": action,
        "field_changed": field_changed,
        "old_value": old_value,
        "new_value": new_value,
        "created_at": now,
    }


def _create_notification(store: dict[str, Any], user_id: str, notification_type: str,
                         title: str, message: str, task_id: Optional[str] = None, task_title: Optional[str] = None):
    notif_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["notifications"][notif_id] = {
        "id": notif_id,
        "user_id": user_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "task_id": task_id,
        "task_title": task_title,
        "is_read": False,
        "created_at": now,
    }


# User CRUD
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    for u in store["users"].values():
        if u["email"].lower() == data.email.lower():
            return None
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user_id] = user
    return user


def get_users(store: dict[str, Any], role: Optional[str] = None, team_id: Optional[str] = None,
              search: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    if role:
        items = [u for u in items if u.get("role") == role]
    if team_id:
        member_user_ids = {m["user_id"] for m in store["team_members"].values() if m["team_id"] == team_id}
        items = [u for u in items if u["id"] in member_user_ids]
    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u.get("full_name", "").lower() or search_lower in u.get("email", "").lower()]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    user = store["users"][user_id]
    user["is_active"] = False
    user["updated_at"] = datetime.utcnow()
    for task in store["tasks"].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
    return True


# Team CRUD
def create_team(store: dict[str, Any], data: TeamCreateRequest) -> Optional[dict]:
    for t in store["teams"].values():
        if t["name"].lower() == data.name.lower():
            return None
    if data.lead_id and data.lead_id not in store["users"]:
        return None
    team_id = str(uuid.uuid4())
    now = datetime.utcnow()
    team = {
        "id": team_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["teams"][team_id] = team
    return _enrich_team(store, team)


def _enrich_team(store: dict[str, Any], team: dict) -> dict:
    return {
        **team,
        "lead_name": _get_user_name(store, team.get("lead_id")),
        "member_count": _count_team_members(store, team["id"]),
    }


def get_teams(store: dict[str, Any], search: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["teams"].values())
    if search:
        search_lower = search.lower()
        items = [t for t in items if search_lower in t.get("name", "").lower()]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_team(store, t) for t in items[start:start + page_size]]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_team(store: dict[str, Any], team_id: str) -> Optional[dict]:
    team = store["teams"].get(team_id)
    if not team:
        return None
    return _enrich_team(store, team)


def update_team(store: dict[str, Any], team_id: str, data: TeamUpdateRequest) -> Optional[dict]:
    team = store["teams"].get(team_id)
    if not team:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "lead_id" and value and value not in store["users"]:
            continue
        team[field] = value
    team["updated_at"] = datetime.utcnow()
    return _enrich_team(store, team)


def delete_team(store: dict[str, Any], team_id: str) -> bool:
    if team_id not in store["teams"]:
        return False
    del store["teams"][team_id]
    to_delete = [m_id for m_id, m in store["team_members"].items() if m["team_id"] == team_id]
    for m_id in to_delete:
        del store["team_members"][m_id]
    for task in store["tasks"].values():
        if task.get("team_id") == team_id:
            task["team_id"] = None
    return True


def get_team_members(store: dict[str, Any], team_id: str) -> Optional[dict]:
    if team_id not in store["teams"]:
        return None
    members = [m for m in store["team_members"].values() if m["team_id"] == team_id]
    enriched = []
    for m in members:
        user = store["users"].get(m["user_id"])
        if user:
            enriched.append({
                **m,
                "user_name": user["full_name"],
                "user_email": user["email"],
                "user_role": user["role"],
            })
    return {"items": enriched}


def add_team_member(store: dict[str, Any], team_id: str, data: TeamMemberAddRequest) -> Union[dict, str, None]:
    if team_id not in store["teams"]:
        return None
    if data.user_id not in store["users"]:
        return None
    for m in store["team_members"].values():
        if m["team_id"] == team_id and m["user_id"] == data.user_id:
            return "User already a member of this team"
    member_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = store["users"][data.user_id]
    member = {
        "id": member_id,
        "team_id": team_id,
        "user_id": data.user_id,
        "joined_at": now,
    }
    store["team_members"][member_id] = member
    return {
        **member,
        "user_name": user["full_name"],
        "user_email": user["email"],
        "user_role": user["role"],
    }


def remove_team_member(store: dict[str, Any], team_id: str, user_id: str) -> bool:
    for m_id, m in list(store["team_members"].items()):
        if m["team_id"] == team_id and m["user_id"] == user_id:
            del store["team_members"][m_id]
            return True
    return False


# Project CRUD
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> Optional[dict]:
    if data.owner_id and data.owner_id not in store["users"]:
        return None
    if data.team_id and data.team_id not in store["teams"]:
        return None
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()
    project = {
        "id": project_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project_id] = project
    return _enrich_project(store, project)


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    return {
        **project,
        "owner_name": _get_user_name(store, project.get("owner_id")),
        "team_name": _get_team_name(store, project.get("team_id")),
        "task_count": _count_project_tasks(store, project["id"]),
        "completed_task_count": _count_project_completed_tasks(store, project["id"]),
    }


def get_projects(store: dict[str, Any], status: Optional[str] = None, search: Optional[str] = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    if status:
        items = [p for p in items if p.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_project(store, p) for p in items[start:start + page_size]]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    return _enrich_project(store, project)


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value
    project["updated_at"] = datetime.utcnow()
    return _enrich_project(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    for task in store["tasks"].values():
        if task.get("project_id") == project_id:
            task["project_id"] = None
    return True


# Task CRUD
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> Optional[dict]:
    if data.created_by_id not in store["users"]:
        return None
    if data.project_id and data.project_id not in store["projects"]:
        return None
    if data.team_id and data.team_id not in store["teams"]:
        return None
    if data.assignee_id and data.assignee_id not in store["users"]:
        return None
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    task_number = _next_task_number(store)
    task = {
        "id": task_id,
        "task_number": task_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][task_id] = task
    _log_activity(store, task_id, data.created_by_id, "created")
    if data.assignee_id:
        _create_notification(
            store, data.assignee_id, "task_assigned",
            f"Task assigned: {task['title']}",
            f"You have been assigned to task {task_number}",
            task_id, task["title"]
        )
    return _enrich_task(store, task)


def get_tasks(store: dict[str, Any], status: Optional[str] = None, priority: Optional[str] = None,
              assignee_id: Optional[str] = None, project_id: Optional[str] = None,
              team_id: Optional[str] = None, created_by_id: Optional[str] = None,
              due_date_from: Optional[str] = None, due_date_to: Optional[str] = None,
              is_overdue: Optional[bool] = None, search: Optional[str] = None,
              sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["tasks"].values())
    if status:
        items = [t for t in items if t.get("status") == status]
    if priority:
        items = [t for t in items if t.get("priority") == priority]
    if assignee_id:
        items = [t for t in items if t.get("assignee_id") == assignee_id]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]
    if team_id:
        items = [t for t in items if t.get("team_id") == team_id]
    if created_by_id:
        items = [t for t in items if t.get("created_by_id") == created_by_id]
    if due_date_from:
        from_date = date.fromisoformat(due_date_from)
        items = [t for t in items if t.get("due_date") and (t["due_date"] if isinstance(t["due_date"], date) else date.fromisoformat(str(t["due_date"]))) >= from_date]
    if due_date_to:
        to_date = date.fromisoformat(due_date_to)
        items = [t for t in items if t.get("due_date") and (t["due_date"] if isinstance(t["due_date"], date) else date.fromisoformat(str(t["due_date"]))) <= to_date]
    if is_overdue is not None:
        items = [t for t in items if _is_overdue(t) == is_overdue]
    if search:
        search_lower = search.lower()
        items = [t for t in items if search_lower in t.get("title", "").lower() or search_lower in (t.get("description") or "").lower()]

    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}
    status_order = {"todo": 0, "in_progress": 1, "in_review": 2, "blocked": 3, "completed": 4, "archived": 5}

    def sort_key(t):
        if sort_by == "priority":
            return priority_order.get(t.get("priority", "medium"), 2)
        elif sort_by == "status":
            return status_order.get(t.get("status", "todo"), 0)
        elif sort_by == "due_date":
            dd = t.get("due_date")
            if dd is None:
                return date.max if order == "asc" else date.min
            if isinstance(dd, str):
                dd = date.fromisoformat(dd)
            return dd
        elif sort_by == "title":
            return t.get("title", "").lower()
        else:
            return t.get("created_at") or datetime.min

    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_task(store, t) for t in items[start:start + page_size]]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_task_detail(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    enriched = _enrich_task(store, task)
    assignments = []
    for a in store["task_assignments"].values():
        if a["task_id"] == task_id:
            user = store["users"].get(a["user_id"])
            if user:
                assignments.append({
                    **a,
                    "user_name": user["full_name"],
                    "user_email": user["email"],
                    "assigned_by_name": _get_user_name(store, a.get("assigned_by_id")),
                })
    watchers = []
    for w in store["task_watchers"].values():
        if w["task_id"] == task_id:
            user = store["users"].get(w["user_id"])
            if user:
                watchers.append({
                    **w,
                    "user_name": user["full_name"],
                    "user_email": user["email"],
                })
    dependencies = []
    dependents = []
    for d in store["task_dependencies"].values():
        if d["task_id"] == task_id:
            dep_task = store["tasks"].get(d["depends_on_task_id"])
            if dep_task:
                dependencies.append({
                    **d,
                    "depends_on_task_title": dep_task["title"],
                    "depends_on_task_status": dep_task["status"],
                })
        if d["depends_on_task_id"] == task_id:
            parent_task = store["tasks"].get(d["task_id"])
            if parent_task:
                dependents.append({
                    **d,
                    "depends_on_task_title": parent_task["title"],
                    "depends_on_task_status": parent_task["status"],
                })
    enriched["assignments"] = assignments
    enriched["watchers"] = watchers
    enriched["dependencies"] = dependencies
    enriched["dependents"] = dependents
    return enriched


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    old_status = task.get("status")
    old_assignee = task.get("assignee_id")
    for field, value in data.model_dump(exclude_unset=True).items():
        task[field] = value
    task["updated_at"] = datetime.utcnow()
    if data.status and data.status != old_status:
        _log_activity(store, task_id, task["created_by_id"], "status_changed", "status", old_status, data.status)
    if data.assignee_id is not None and data.assignee_id != old_assignee:
        if old_assignee:
            _log_activity(store, task_id, task["created_by_id"], "unassigned", "assignee", old_assignee, None)
        if data.assignee_id:
            _log_activity(store, task_id, task["created_by_id"], "assigned", "assignee", None, data.assignee_id)
            _create_notification(
                store, data.assignee_id, "task_assigned",
                f"Task assigned: {task['title']}",
                f"You have been assigned to task {task['task_number']}",
                task_id, task["title"]
            )
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    to_delete_assignments = [a_id for a_id, a in store["task_assignments"].items() if a["task_id"] == task_id]
    for a_id in to_delete_assignments:
        del store["task_assignments"][a_id]
    to_delete_comments = [c_id for c_id, c in store["task_comments"].items() if c["task_id"] == task_id]
    for c_id in to_delete_comments:
        del store["task_comments"][c_id]
    to_delete_attachments = [att_id for att_id, att in store["task_attachments"].items() if att["task_id"] == task_id]
    for att_id in to_delete_attachments:
        del store["task_attachments"][att_id]
    to_delete_watchers = [w_id for w_id, w in store["task_watchers"].items() if w["task_id"] == task_id]
    for w_id in to_delete_watchers:
        del store["task_watchers"][w_id]
    to_delete_deps = [d_id for d_id, d in store["task_dependencies"].items() if d["task_id"] == task_id or d["depends_on_task_id"] == task_id]
    for d_id in to_delete_deps:
        del store["task_dependencies"][d_id]
    to_delete_activities = [act_id for act_id, act in store["task_activities"].items() if act["task_id"] == task_id]
    for act_id in to_delete_activities:
        del store["task_activities"][act_id]
    return True


def bulk_update_tasks(store: dict[str, Any], data: TaskBulkUpdateRequest) -> dict:
    updated_ids = []
    updates = data.model_dump(exclude_unset=True, exclude={"task_ids"})
    for task_id in data.task_ids:
        if task_id in store["tasks"]:
            task = store["tasks"][task_id]
            for field, value in updates.items():
                if value is not None:
                    task[field] = value
            task["updated_at"] = datetime.utcnow()
            updated_ids.append(task_id)
    return {"updated_count": len(updated_ids), "task_ids": updated_ids}


def bulk_delete_tasks(store: dict[str, Any], data: TaskBulkDeleteRequest) -> dict:
    deleted_count = 0
    for task_id in data.task_ids:
        if delete_task(store, task_id):
            deleted_count += 1
    return {"deleted_count": deleted_count}


# Task Assignment CRUD
def get_task_assignments(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    assignments = []
    for a in store["task_assignments"].values():
        if a["task_id"] == task_id:
            user = store["users"].get(a["user_id"])
            if user:
                assignments.append({
                    **a,
                    "user_name": user["full_name"],
                    "user_email": user["email"],
                    "assigned_by_name": _get_user_name(store, a.get("assigned_by_id")),
                })
    return {"items": assignments}


def create_task_assignment(store: dict[str, Any], task_id: str, data: TaskAssignmentCreateRequest) -> Union[dict, str, None]:
    if task_id not in store["tasks"]:
        return None
    if data.user_id not in store["users"]:
        return None
    for a in store["task_assignments"].values():
        if a["task_id"] == task_id and a["user_id"] == data.user_id:
            return "User already assigned to this task"
    assignment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = store["users"][data.user_id]
    task = store["tasks"][task_id]
    assignment = {
        "id": assignment_id,
        "task_id": task_id,
        "user_id": data.user_id,
        "assigned_by_id": data.assigned_by_id,
        "assigned_at": now,
    }
    store["task_assignments"][assignment_id] = assignment
    actor_id = data.assigned_by_id or task["created_by_id"]
    _log_activity(store, task_id, actor_id, "assigned", "assignee", None, data.user_id)
    _create_notification(
        store, data.user_id, "task_assigned",
        f"Task assigned: {task['title']}",
        f"You have been assigned to task {task['task_number']}",
        task_id, task["title"]
    )
    return {
        **assignment,
        "user_name": user["full_name"],
        "user_email": user["email"],
        "assigned_by_name": _get_user_name(store, data.assigned_by_id),
    }


def delete_task_assignment(store: dict[str, Any], task_id: str, assignment_id: str) -> bool:
    assignment = store["task_assignments"].get(assignment_id)
    if not assignment or assignment["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "unassigned", "assignee", assignment["user_id"], None)
    del store["task_assignments"][assignment_id]
    return True


# Task Comment CRUD
def get_task_comments(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    comments = [c for c in store["task_comments"].values() if c["task_id"] == task_id]
    comments.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    total = len(comments)
    start = (page - 1) * page_size
    paginated = []
    for c in comments[start:start + page_size]:
        author = store["users"].get(c["author_id"])
        if author:
            paginated.append({
                **c,
                "author_name": author["full_name"],
                "author_avatar_url": author.get("avatar_url"),
            })
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def create_task_comment(store: dict[str, Any], task_id: str, data: TaskCommentCreateRequest) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    if data.author_id not in store["users"]:
        return None
    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    author = store["users"][data.author_id]
    task = store["tasks"][task_id]
    comment = {
        "id": comment_id,
        "task_id": task_id,
        "content": data.content,
        "author_id": data.author_id,
        "mentions": data.mentions or [],
        "is_edited": False,
        "created_at": now,
        "updated_at": now,
    }
    store["task_comments"][comment_id] = comment
    _log_activity(store, task_id, data.author_id, "commented")
    for mention_id in (data.mentions or []):
        if mention_id in store["users"]:
            _create_notification(
                store, mention_id, "mention",
                f"You were mentioned in a comment",
                f"{author['full_name']} mentioned you in task {task['task_number']}",
                task_id, task["title"]
            )
    watchers = [w["user_id"] for w in store["task_watchers"].values() if w["task_id"] == task_id]
    for watcher_id in watchers:
        if watcher_id != data.author_id and watcher_id not in (data.mentions or []):
            _create_notification(
                store, watcher_id, "comment_added",
                f"New comment on {task['title']}",
                f"{author['full_name']} commented on task {task['task_number']}",
                task_id, task["title"]
            )
    return {
        **comment,
        "author_name": author["full_name"],
        "author_avatar_url": author.get("avatar_url"),
    }


def update_task_comment(store: dict[str, Any], task_id: str, comment_id: str, data: TaskCommentUpdateRequest) -> Optional[dict]:
    comment = store["task_comments"].get(comment_id)
    if not comment or comment["task_id"] != task_id:
        return None
    comment["content"] = data.content
    comment["is_edited"] = True
    comment["updated_at"] = datetime.utcnow()
    author = store["users"].get(comment["author_id"])
    return {
        **comment,
        "author_name": author["full_name"] if author else "Unknown",
        "author_avatar_url": author.get("avatar_url") if author else None,
    }


def delete_task_comment(store: dict[str, Any], task_id: str, comment_id: str) -> bool:
    comment = store["task_comments"].get(comment_id)
    if not comment or comment["task_id"] != task_id:
        return False
    del store["task_comments"][comment_id]
    return True


# Task Attachment CRUD
def get_task_attachments(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    attachments = []
    for a in store["task_attachments"].values():
        if a["task_id"] == task_id:
            user = store["users"].get(a["uploaded_by_id"])
            attachments.append({
                **a,
                "uploaded_by_name": user["full_name"] if user else "Unknown",
                "download_url": f"/api/v1/tasks/{task_id}/attachments/{a['id']}",
            })
    return {"items": attachments}


async def create_task_attachment(store: dict[str, Any], task_id: str, file: UploadFile, uploaded_by_id: str) -> Union[dict, str, None]:
    if task_id not in store["tasks"]:
        return None
    if uploaded_by_id not in store["users"]:
        return None
    content = await file.read()
    if len(content) > 26214400:
        return "File size exceeds 25MB limit"
    attachment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = store["users"][uploaded_by_id]
    task = store["tasks"][task_id]
    attachment = {
        "id": attachment_id,
        "task_id": task_id,
        "file_name": file.filename or "unnamed",
        "file_size": len(content),
        "mime_type": file.content_type or "application/octet-stream",
        "uploaded_by_id": uploaded_by_id,
        "file_content": content,
        "created_at": now,
    }
    store["task_attachments"][attachment_id] = attachment
    _log_activity(store, task_id, uploaded_by_id, "attachment_added")
    return {
        "id": attachment_id,
        "task_id": task_id,
        "file_name": attachment["file_name"],
        "file_size": attachment["file_size"],
        "mime_type": attachment["mime_type"],
        "uploaded_by_id": uploaded_by_id,
        "uploaded_by_name": user["full_name"],
        "download_url": f"/api/v1/tasks/{task_id}/attachments/{attachment_id}",
        "created_at": now,
    }


def download_task_attachment(store: dict[str, Any], task_id: str, attachment_id: str) -> Optional[dict]:
    attachment = store["task_attachments"].get(attachment_id)
    if not attachment or attachment["task_id"] != task_id:
        return None
    return {
        "content": attachment["file_content"],
        "mime_type": attachment["mime_type"],
        "file_name": attachment["file_name"],
    }


def delete_task_attachment(store: dict[str, Any], task_id: str, attachment_id: str) -> bool:
    attachment = store["task_attachments"].get(attachment_id)
    if not attachment or attachment["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, attachment["uploaded_by_id"], "attachment_removed")
    del store["task_attachments"][attachment_id]
    return True


# Task Watcher CRUD
def get_task_watchers(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    watchers = []
    for w in store["task_watchers"].values():
        if w["task_id"] == task_id:
            user = store["users"].get(w["user_id"])
            if user:
                watchers.append({
                    **w,
                    "user_name": user["full_name"],
                    "user_email": user["email"],
                })
    return {"items": watchers}


def add_task_watcher(store: dict[str, Any], task_id: str, data: TaskWatcherAddRequest) -> Union[dict, str, None]:
    if task_id not in store["tasks"]:
        return None
    if data.user_id not in store["users"]:
        return None
    for w in store["task_watchers"].values():
        if w["task_id"] == task_id and w["user_id"] == data.user_id:
            return "User already watching this task"
    watcher_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = store["users"][data.user_id]
    task = store["tasks"][task_id]
    watcher = {
        "id": watcher_id,
        "task_id": task_id,
        "user_id": data.user_id,
        "added_at": now,
    }
    store["task_watchers"][watcher_id] = watcher
    _log_activity(store, task_id, task["created_by_id"], "watcher_added")
    return {
        **watcher,
        "user_name": user["full_name"],
        "user_email": user["email"],
    }


def remove_task_watcher(store: dict[str, Any], task_id: str, watcher_id: str) -> bool:
    watcher = store["task_watchers"].get(watcher_id)
    if not watcher or watcher["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "watcher_removed")
    del store["task_watchers"][watcher_id]
    return True


# Task Dependency CRUD
def get_task_dependencies(store: dict[str, Any], task_id: str) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    dependencies = []
    for d in store["task_dependencies"].values():
        if d["task_id"] == task_id:
            dep_task = store["tasks"].get(d["depends_on_task_id"])
            if dep_task:
                dependencies.append({
                    **d,
                    "depends_on_task_title": dep_task["title"],
                    "depends_on_task_status": dep_task["status"],
                })
    return {"items": dependencies}


def _has_circular_dependency(store: dict[str, Any], task_id: str, depends_on_id: str, depth: int = 0) -> bool:
    if depth > 10:
        return True
    if task_id == depends_on_id:
        return True
    for d in store["task_dependencies"].values():
        if d["task_id"] == depends_on_id:
            if _has_circular_dependency(store, task_id, d["depends_on_task_id"], depth + 1):
                return True
    return False


def create_task_dependency(store: dict[str, Any], task_id: str, data: TaskDependencyCreateRequest) -> Union[dict, str, None]:
    if task_id not in store["tasks"]:
        return None
    if data.depends_on_task_id not in store["tasks"]:
        return None
    if task_id == data.depends_on_task_id:
        return "Task cannot depend on itself"
    for d in store["task_dependencies"].values():
        if d["task_id"] == task_id and d["depends_on_task_id"] == data.depends_on_task_id:
            return "Dependency already exists"
    if _has_circular_dependency(store, task_id, data.depends_on_task_id):
        return "Circular dependency detected"
    dependency_id = str(uuid.uuid4())
    now = datetime.utcnow()
    dep_task = store["tasks"][data.depends_on_task_id]
    task = store["tasks"][task_id]
    dependency = {
        "id": dependency_id,
        "task_id": task_id,
        "depends_on_task_id": data.depends_on_task_id,
        "dependency_type": data.dependency_type or "blocks",
        "created_at": now,
    }
    store["task_dependencies"][dependency_id] = dependency
    _log_activity(store, task_id, task["created_by_id"], "dependency_added")
    return {
        **dependency,
        "depends_on_task_title": dep_task["title"],
        "depends_on_task_status": dep_task["status"],
    }


def delete_task_dependency(store: dict[str, Any], task_id: str, dependency_id: str) -> bool:
    dependency = store["task_dependencies"].get(dependency_id)
    if not dependency or dependency["task_id"] != task_id:
        return False
    task = store["tasks"].get(task_id)
    if task:
        _log_activity(store, task_id, task["created_by_id"], "dependency_removed")
    del store["task_dependencies"][dependency_id]
    return True


# Task Activity
def get_task_activity(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> Optional[dict]:
    if task_id not in store["tasks"]:
        return None
    activities = [a for a in store["task_activities"].values() if a["task_id"] == task_id]
    activities.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    total = len(activities)
    start = (page - 1) * page_size
    paginated = activities[start:start + page_size]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


# Worklist
def get_my_tasks(store: dict[str, Any], user_id: str, status: Optional[str] = None,
                 priority: Optional[str] = None, sort_by: str = "due_date", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    assigned_task_ids = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == user_id}
    items = [t for t in store["tasks"].values() if t.get("assignee_id") == user_id or t["id"] in assigned_task_ids]
    if status:
        items = [t for t in items if t.get("status") == status]
    if priority:
        items = [t for t in items if t.get("priority") == priority]

    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}

    def sort_key(t):
        if sort_by == "priority":
            return priority_order.get(t.get("priority", "medium"), 2)
        elif sort_by == "due_date":
            dd = t.get("due_date")
            if dd is None:
                return date.max if order == "asc" else date.min
            if isinstance(dd, str):
                dd = date.fromisoformat(dd)
            return dd
        else:
            return t.get("created_at") or datetime.min

    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_task(store, t) for t in items[start:start + page_size]]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_team_worklist(store: dict[str, Any], team_id: str, status: Optional[str] = None,
                      assignee_id: Optional[str] = None, sort_by: str = "due_date", order: str = "asc",
                      page: int = 1, page_size: int = 20) -> Optional[dict]:
    if team_id not in store["teams"]:
        return None
    items = [t for t in store["tasks"].values() if t.get("team_id") == team_id]
    if status:
        items = [t for t in items if t.get("status") == status]
    if assignee_id:
        items = [t for t in items if t.get("assignee_id") == assignee_id]

    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}

    def sort_key(t):
        if sort_by == "priority":
            return priority_order.get(t.get("priority", "medium"), 2)
        elif sort_by == "due_date":
            dd = t.get("due_date")
            if dd is None:
                return date.max if order == "asc" else date.min
            if isinstance(dd, str):
                dd = date.fromisoformat(dd)
            return dd
        elif sort_by == "assignee":
            return t.get("assignee_id") or ""
        else:
            return t.get("created_at") or datetime.min

    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_task(store, t) for t in items[start:start + page_size]]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_project_worklist(store: dict[str, Any], project_id: str, status: Optional[str] = None,
                         assignee_id: Optional[str] = None, sort_by: str = "due_date", order: str = "asc",
                         page: int = 1, page_size: int = 20) -> Optional[dict]:
    if project_id not in store["projects"]:
        return None
    items = [t for t in store["tasks"].values() if t.get("project_id") == project_id]
    if status:
        items = [t for t in items if t.get("status") == status]
    if assignee_id:
        items = [t for t in items if t.get("assignee_id") == assignee_id]

    priority_order = {"urgent": 0, "high": 1, "medium": 2, "low": 3}

    def sort_key(t):
        if sort_by == "priority":
            return priority_order.get(t.get("priority", "medium"), 2)
        elif sort_by == "due_date":
            dd = t.get("due_date")
            if dd is None:
                return date.max if order == "asc" else date.min
            if isinstance(dd, str):
                dd = date.fromisoformat(dd)
            return dd
        elif sort_by == "assignee":
            return t.get("assignee_id") or ""
        else:
            return t.get("created_at") or datetime.min

    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = [_enrich_task(store, t) for t in items[start:start + page_size]]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


# Dashboard
def get_dashboard_stats(store: dict[str, Any], user_id: Optional[str] = None,
                        team_id: Optional[str] = None, project_id: Optional[str] = None) -> dict:
    items = list(store["tasks"].values())
    if user_id:
        assigned_task_ids = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == user_id}
        items = [t for t in items if t.get("assignee_id") == user_id or t["id"] in assigned_task_ids]
    if team_id:
        items = [t for t in items if t.get("team_id") == team_id]
    if project_id:
        items = [t for t in items if t.get("project_id") == project_id]

    total = len(items)
    by_status = {"todo": 0, "in_progress": 0, "in_review": 0, "blocked": 0, "completed": 0}
    by_priority = {"low": 0, "medium": 0, "high": 0, "urgent": 0}
    overdue = 0
    due_this_week = 0
    completed_this_week = 0
    unassigned = 0
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)

    for t in items:
        status = t.get("status", "todo")
        if status in by_status:
            by_status[status] += 1
        priority = t.get("priority", "medium")
        if priority in by_priority:
            by_priority[priority] += 1
        if _is_overdue(t):
            overdue += 1
        due = t.get("due_date")
        if due:
            if isinstance(due, str):
                due = date.fromisoformat(due)
            elif isinstance(due, datetime):
                due = due.date()
            if week_start <= due <= week_end:
                due_this_week += 1
        if status == "completed":
            updated = t.get("updated_at")
            if updated:
                if isinstance(updated, datetime):
                    updated_date = updated.date()
                else:
                    updated_date = date.fromisoformat(str(updated)[:10])
                if week_start <= updated_date <= week_end:
                    completed_this_week += 1
        if not t.get("assignee_id"):
            unassigned += 1

    return {
        "total_tasks": total,
        "tasks_by_status": by_status,
        "tasks_by_priority": by_priority,
        "overdue_tasks": overdue,
        "due_this_week": due_this_week,
        "completed_this_week": completed_this_week,
        "unassigned_tasks": unassigned,
    }


def get_recent_activity(store: dict[str, Any], user_id: Optional[str] = None, limit: int = 10) -> dict:
    activities = list(store["task_activities"].values())
    if user_id:
        activities = [a for a in activities if a.get("actor_id") == user_id]
    activities.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    return {"items": activities[:limit]}


# Notifications
def get_notifications(store: dict[str, Any], user_id: str, is_read: Optional[bool] = None,
                      notification_type: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    if is_read is not None:
        items = [n for n in items if n["is_read"] == is_read]
    if notification_type:
        items = [n for n in items if n["type"] == notification_type]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    unread_count = sum(1 for n in store["notifications"].values() if n["user_id"] == user_id and not n["is_read"])
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        },
        "unread_count": unread_count,
    }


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
    return {"marked_count": count}


# Marketplace
def get_marketplace_items(store: dict[str, Any], category: Optional[str] = None,
                          search: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_items"].values())
    if category:
        items = [i for i in items if i.get("category") == category]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("description", "").lower()]
    items.sort(key=lambda x: x.get("created_at") or datetime.min, reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
        }
    }


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


# Email Settings
def get_email_settings(store: dict[str, Any], user_id: str) -> dict:
    for es in store["email_settings"].values():
        if es["user_id"] == user_id:
            return es
    settings_id = str(uuid.uuid4())
    now = datetime.utcnow()
    settings = {
        "id": settings_id,
        "user_id": user_id,
        "notify_on_assignment": True,
        "notify_on_status_change": True,
        "notify_on_comment": True,
        "notify_on_mention": True,
        "notify_on_due_soon": True,
        "due_soon_days": 2,
        "digest_frequency": "none",
        "updated_at": now,
    }
    store["email_settings"][settings_id] = settings
    return settings


def update_email_settings(store: dict[str, Any], data: EmailSettingsUpdateRequest) -> dict:
    settings = None
    for es in store["email_settings"].values():
        if es["user_id"] == data.user_id:
            settings = es
            break
    if not settings:
        settings = get_email_settings(store, data.user_id)
    for field, value in data.model_dump(exclude_unset=True, exclude={"user_id"}).items():
        settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    return settings


# Admin
def archive_old_tasks(store: dict[str, Any]) -> dict:
    count = 0
    cutoff = datetime.utcnow() - timedelta(days=30)
    for task in store["tasks"].values():
        if task.get("status") == "completed":
            updated = task.get("updated_at")
            if isinstance(updated, datetime) and updated < cutoff:
                task["status"] = "archived"
                task["updated_at"] = datetime.utcnow()
                count += 1
    return {"archived_count": count}


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()

    if store["users"]:
        return

    global _task_counter
    _task_counter = 0

    now = datetime.utcnow()

    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())

    store["users"][user1_id] = {
        "id": user1_id,
        "email": "john.smith@example.com",
        "full_name": "John Smith",
        "role": "admin",
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user2_id] = {
        "id": user2_id,
        "email": "sarah.johnson@example.com",
        "full_name": "Sarah Johnson",
        "role": "project_manager",
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user3_id] = {
        "id": user3_id,
        "email": "mike.wilson@example.com",
        "full_name": "Mike Wilson",
        "role": "team_lead",
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][user4_id] = {
        "id": user4_id,
        "email": "emily.chen@example.com",
        "full_name": "Emily Chen",
        "role": "team_member",
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    # Create teams
    team1_id = str(uuid.uuid4())
    team2_id = str(uuid.uuid4())

    store["teams"][team1_id] = {
        "id": team1_id,
        "name": "Engineering",
        "description": "Core engineering team",
        "lead_id": user3_id,
        "created_at": now,
        "updated_at": now,
    }
    store["teams"][team2_id] = {
        "id": team2_id,
        "name": "Product",
        "description": "Product management and design",
        "lead_id": user2_id,
        "created_at": now,
        "updated_at": now,
    }

    # Add team members
    for uid in [user3_id, user4_id]:
        member_id = str(uuid.uuid4())
        store["team_members"][member_id] = {
            "id": member_id,
            "team_id": team1_id,
            "user_id": uid,
            "joined_at": now,
        }
    for uid in [user2_id]:
        member_id = str(uuid.uuid4())
        store["team_members"][member_id] = {
            "id": member_id,
            "team_id": team2_id,
            "user_id": uid,
            "joined_at": now,
        }

    # Create projects
    project1_id = str(uuid.uuid4())
    project2_id = str(uuid.uuid4())

    store["projects"][project1_id] = {
        "id": project1_id,
        "name": "Website Redesign",
        "description": "Complete overhaul of the company website",
        "status": "active",
        "owner_id": user2_id,
        "team_id": team1_id,
        "start_date": date.today() - timedelta(days=30),
        "target_date": date.today() + timedelta(days=60),
        "created_at": now,
        "updated_at": now,
    }
    store["projects"][project2_id] = {
        "id": project2_id,
        "name": "Mobile App Development",
        "description": "Build native mobile applications",
        "status": "active",
        "owner_id": user3_id,
        "team_id": team1_id,
        "start_date": date.today() - timedelta(days=14),
        "target_date": date.today() + timedelta(days=90),
        "created_at": now,
        "updated_at": now,
    }

    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())

    _task_counter = 0
    store["tasks"][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Design homepage mockups",
        "description": "Create initial design mockups for the new homepage",
        "status": "in_progress",
        "priority": "high",
        "project_id": project1_id,
        "team_id": team1_id,
        "created_by_id": user2_id,
        "assignee_id": user4_id,
        "due_date": date.today() + timedelta(days=7),
        "estimated_hours": 16.0,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=1),
    }
    _task_counter = 1

    store["tasks"][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Implement user authentication",
        "description": "Build login, registration, and password reset functionality",
        "status": "todo",
        "priority": "urgent",
        "project_id": project1_id,
        "team_id": team1_id,
        "created_by_id": user3_id,
        "assignee_id": user3_id,
        "due_date": date.today() + timedelta(days=3),
        "estimated_hours": 24.0,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    _task_counter = 2

    store["tasks"][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Write API documentation",
        "description": "Document all REST API endpoints",
        "status": "completed",
        "priority": "medium",
        "project_id": project1_id,
        "team_id": team1_id,
        "created_by_id": user2_id,
        "assignee_id": user4_id,
        "due_date": date.today() - timedelta(days=2),
        "estimated_hours": 8.0,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=2),
    }
    _task_counter = 3

    store["tasks"][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Setup CI/CD pipeline",
        "description": "Configure automated testing and deployment",
        "status": "in_review",
        "priority": "high",
        "project_id": project2_id,
        "team_id": team1_id,
        "created_by_id": user3_id,
        "assignee_id": user3_id,
        "due_date": date.today() + timedelta(days=1),
        "estimated_hours": 12.0,
        "created_at": now - timedelta(days=7),
        "updated_at": now,
    }
    _task_counter = 4

    store["tasks"][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Performance optimization",
        "description": "Analyze and improve application performance",
        "status": "blocked",
        "priority": "medium",
        "project_id": project2_id,
        "team_id": team1_id,
        "created_by_id": user2_id,
        "assignee_id": None,
        "due_date": date.today() + timedelta(days=14),
        "estimated_hours": 20.0,
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    _task_counter = 5

    # Create task activities
    for task_id, actor_id in [(task1_id, user2_id), (task2_id, user3_id), (task3_id, user2_id)]:
        activity_id = str(uuid.uuid4())
        store["task_activities"][activity_id] = {
            "id": activity_id,
            "task_id": task_id,
            "actor_id": actor_id,
            "actor_name": _get_user_name(store, actor_id),
            "action": "created",
            "field_changed": None,
            "old_value": None,
            "new_value": None,
            "created_at": now - timedelta(days=5),
        }

    # Create notifications
    notif1_id = str(uuid.uuid4())
    store["notifications"][notif1_id] = {
        "id": notif1_id,
        "user_id": user4_id,
        "type": "task_assigned",
        "title": "New task assigned",
        "message": "You have been assigned to Design homepage mockups",
        "task_id": task1_id,
        "task_title": "Design homepage mockups",
        "is_read": False,
        "created_at": now - timedelta(days=1),
    }

    # Create marketplace items
    mp1_id = str(uuid.uuid4())
    mp2_id = str(uuid.uuid4())
    mp3_id = str(uuid.uuid4())

    store["marketplace_items"][mp1_id] = {
        "id": mp1_id,
        "name": "Slack Integration",
        "description": "Connect your tasks with Slack for real-time notifications",
        "category": "integration",
        "icon_url": None,
        "is_installed": False,
        "created_at": now,
    }
    store["marketplace_items"][mp2_id] = {
        "id": mp2_id,
        "name": "Sprint Planning Template",
        "description": "Pre-configured template for agile sprint planning",
        "category": "template",
        "icon_url": None,
        "is_installed": True,
        "created_at": now,
    }
    store["marketplace_items"][mp3_id] = {
        "id": mp3_id,
        "name": "Time Tracking Tool",
        "description": "Track time spent on tasks automatically",
        "category": "tool",
        "icon_url": None,
        "is_installed": False,
        "created_at": now,
    }