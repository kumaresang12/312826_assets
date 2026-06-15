import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    TeamCreateRequest, TeamUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    TaskCreateRequest, TaskUpdateRequest,
    TaskAssignmentCreateRequest,
    TaskCommentCreateRequest, TaskCommentUpdateRequest,
    TaskAttachmentCreateRequest,
    TaskDependencyCreateRequest,
    MarketplaceItemCreateRequest, MarketplaceItemUpdateRequest,
    TestEmailRequest,
)
from src.database import get_store


def _now() -> datetime:
    return datetime.utcnow()


def _today() -> date:
    return date.today()


def _is_task_overdue(task: dict) -> bool:
    if task.get("status") in ("completed", "cancelled"):
        return False
    due = task.get("due_date")
    if due is None:
        return False
    if isinstance(due, str):
        due = date.fromisoformat(due)
    return due < _today()


def _enrich_user(store: dict[str, Any], user: dict) -> dict:
    return {
        **user,
        "full_name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip()
    }


def _get_user_response(store: dict[str, Any], user_id: Optional[str]) -> Optional[dict]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    if user:
        return _enrich_user(store, user)
    return None


# ============ USERS ============

def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    # Check unique email
    for u in store["users"].values():
        if u["email"].lower() == data.email.lower():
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
    return _enrich_user(store, record)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if user:
        return _enrich_user(store, user)
    return None


def get_users(store: dict[str, Any], role: str = None, team_id: str = None,
              is_active: bool = None, search: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if role:
        items = [i for i in items if i.get("role") == role]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    if team_id:
        team_user_ids = {tm["user_id"] for tm in store["team_members"].values() if tm["team_id"] == team_id}
        items = [i for i in items if i["id"] in team_user_ids]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("email", "").lower() or
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower()]
    
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_user(store, u) for u in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_user(store, record)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    del store["users"][user_id]
    return True


# ============ TEAMS ============

def _get_team_member_count(store: dict[str, Any], team_id: str) -> int:
    return sum(1 for tm in store["team_members"].values() if tm["team_id"] == team_id)


def _enrich_team(store: dict[str, Any], team: dict) -> dict:
    return {
        **team,
        "lead": _get_user_response(store, team.get("lead_id")),
        "member_count": _get_team_member_count(store, team["id"])
    }


def create_team(store: dict[str, Any], data: TeamCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["teams"][record_id] = record
    # Auto-add lead as team member
    add_team_member(store, record_id, data.lead_id)
    return _enrich_team(store, record)


def get_team(store: dict[str, Any], team_id: str) -> Optional[dict]:
    team = store["teams"].get(team_id)
    if team:
        return _enrich_team(store, team)
    return None


def get_teams(store: dict[str, Any], search: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["teams"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_team(store, t) for t in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def update_team(store: dict[str, Any], team_id: str, data: TeamUpdateRequest) -> Optional[dict]:
    record = store["teams"].get(team_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_team(store, record)


def delete_team(store: dict[str, Any], team_id: str) -> bool:
    if team_id not in store["teams"]:
        return False
    del store["teams"][team_id]
    # Cascade delete team members
    to_delete = [k for k, v in store["team_members"].items() if v["team_id"] == team_id]
    for k in to_delete:
        del store["team_members"][k]
    return True


def list_team_members(store: dict[str, Any], team_id: str) -> dict:
    items = [tm for tm in store["team_members"].values() if tm["team_id"] == team_id]
    return {
        "items": [{
            **tm,
            "user": _get_user_response(store, tm["user_id"])
        } for tm in items]
    }


def add_team_member(store: dict[str, Any], team_id: str, user_id: str) -> Optional[dict]:
    # Check unique constraint
    for tm in store["team_members"].values():
        if tm["team_id"] == team_id and tm["user_id"] == user_id:
            return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "team_id": team_id,
        "user_id": user_id,
        "joined_at": now,
    }
    store["team_members"][record_id] = record
    return {
        **record,
        "user": _get_user_response(store, user_id)
    }


def remove_team_member(store: dict[str, Any], team_id: str, user_id: str) -> bool:
    to_delete = None
    for k, v in store["team_members"].items():
        if v["team_id"] == team_id and v["user_id"] == user_id:
            to_delete = k
            break
    if to_delete:
        del store["team_members"][to_delete]
        return True
    return False


# ============ PROJECTS ============

def _get_project_task_counts(store: dict[str, Any], project_id: str) -> tuple:
    tasks = [t for t in store["tasks"].values() if t["project_id"] == project_id]
    total = len(tasks)
    completed = sum(1 for t in tasks if t.get("status") == "completed")
    return total, completed


def _enrich_project(store: dict[str, Any], project: dict) -> dict:
    task_count, completed_count = _get_project_task_counts(store, project["id"])
    return {
        **project,
        "owner": _get_user_response(store, project.get("owner_id")),
        "task_count": task_count,
        "completed_task_count": completed_count
    }


def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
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
    project = store["projects"].get(project_id)
    if project:
        return _enrich_project(store, project)
    return None


def get_projects(store: dict[str, Any], status: str = None, owner_id: str = None,
                 search: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["projects"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if owner_id:
        items = [i for i in items if i.get("owner_id") == owner_id]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_project(store, p) for p in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    record = store["projects"].get(project_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_project(store, record)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    if project_id not in store["projects"]:
        return False
    del store["projects"][project_id]
    # Cascade delete tasks
    task_ids = [k for k, v in store["tasks"].items() if v["project_id"] == project_id]
    for tid in task_ids:
        delete_task(store, tid)
    return True


# ============ TASKS ============

def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store["tasks"])
    return f"TASK-{count + 1:03d}"


def _get_task_comment_count(store: dict[str, Any], task_id: str) -> int:
    return sum(1 for c in store["task_comments"].values() if c["task_id"] == task_id)


def _get_task_attachment_count(store: dict[str, Any], task_id: str) -> int:
    return sum(1 for a in store["task_attachments"].values() if a["task_id"] == task_id)


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    return {
        **task,
        "project": _enrich_project(store, store["projects"].get(task["project_id"])) if task.get("project_id") and store["projects"].get(task["project_id"]) else None,
        "created_by": _get_user_response(store, task.get("created_by_id")),
        "assignee": _get_user_response(store, task.get("assignee_id")),
        "is_overdue": _is_task_overdue(task),
        "comment_count": _get_task_comment_count(store, task["id"]),
        "attachment_count": _get_task_attachment_count(store, task["id"]),
    }


def _create_activity(store: dict[str, Any], task_id: str, user_id: str, action: str,
                     field_changed: str = None, old_value: str = None, new_value: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": user_id,
        "action": action,
        "field_changed": field_changed,
        "old_value": old_value,
        "new_value": new_value,
        "created_at": now,
    }
    store["task_activities"][record_id] = record
    return record


def _create_notification(store: dict[str, Any], user_id: str, notification_type: str,
                         title: str, message: str, task_id: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "user_id": user_id,
        "type": notification_type,
        "title": title,
        "message": message,
        "task_id": task_id,
        "is_read": False,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    task_number = _next_task_number(store)
    record = {
        "id": record_id,
        "task_number": task_number,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    
    # Create activity
    _create_activity(store, record_id, data.created_by_id, "created")
    
    # Create notification for assignee
    if data.assignee_id:
        _create_notification(
            store, data.assignee_id, "task_assigned",
            f"You've been assigned to {task_number}",
            f"Task: {data.title}",
            record_id
        )
    
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    return store["tasks"].get(task_id)


def get_task_detail(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None
    
    enriched = _enrich_task(store, task)
    
    # Get assignments
    assignments = [a for a in store["task_assignments"].values() if a["task_id"] == task_id]
    enriched["assignments"] = [{
        **a,
        "user": _get_user_response(store, a["user_id"]),
        "assigned_by": _get_user_response(store, a["assigned_by_id"]),
    } for a in assignments]
    
    # Get comments
    comments = [c for c in store["task_comments"].values() if c["task_id"] == task_id]
    comments.sort(key=lambda x: x["created_at"], reverse=True)
    enriched["comments"] = [{
        **c,
        "author": _get_user_response(store, c["author_id"]),
    } for c in comments]
    
    # Get attachments
    attachments = [a for a in store["task_attachments"].values() if a["task_id"] == task_id]
    enriched["attachments"] = [{
        **a,
        "uploaded_by": _get_user_response(store, a["uploaded_by_id"]),
    } for a in attachments]
    
    # Get watchers
    watchers = [w for w in store["task_watchers"].values() if w["task_id"] == task_id]
    enriched["watchers"] = [{
        **w,
        "user": _get_user_response(store, w["user_id"]),
    } for w in watchers]
    
    # Get dependencies
    dependencies = [d for d in store["task_dependencies"].values() if d["task_id"] == task_id]
    enriched["dependencies"] = [{
        **d,
        "depends_on_task": _enrich_task_base(store, store["tasks"].get(d["depends_on_task_id"])) if store["tasks"].get(d["depends_on_task_id"]) else None,
    } for d in dependencies]
    
    return enriched


def _enrich_task_base(store: dict[str, Any], task: dict) -> dict:
    if not task:
        return None
    return {
        "id": task["id"],
        "task_number": task["task_number"],
        "title": task["title"],
        "description": task.get("description"),
        "project_id": task["project_id"],
        "created_by_id": task["created_by_id"],
        "assignee_id": task.get("assignee_id"),
        "status": task["status"],
        "priority": task["priority"],
        "due_date": task.get("due_date"),
        "estimated_hours": task.get("estimated_hours"),
        "actual_hours": task.get("actual_hours"),
        "is_overdue": _is_task_overdue(task),
        "comment_count": _get_task_comment_count(store, task["id"]),
        "attachment_count": _get_task_attachment_count(store, task["id"]),
        "created_at": task["created_at"],
        "updated_at": task["updated_at"],
    }


def get_tasks(store: dict[str, Any], project_id: str = None, assignee_id: str = None,
              created_by_id: str = None, status: str = None, priority: str = None,
              search: str = None, is_overdue: bool = None,
              due_date_from: str = None, due_date_to: str = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["tasks"].values())
    
    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    if created_by_id:
        items = [i for i in items if i.get("created_by_id") == created_by_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower() or
                 search_lower in i.get("task_number", "").lower() or
                 search_lower in str(i.get("description", "")).lower()]
    if is_overdue is not None:
        items = [i for i in items if _is_task_overdue(i) == is_overdue]
    if due_date_from:
        from_date = date.fromisoformat(due_date_from)
        items = [i for i in items if i.get("due_date") and 
                 (i["due_date"] if isinstance(i["due_date"], date) else date.fromisoformat(str(i["due_date"]))) >= from_date]
    if due_date_to:
        to_date = date.fromisoformat(due_date_to)
        items = [i for i in items if i.get("due_date") and 
                 (i["due_date"] if isinstance(i["due_date"], date) else date.fromisoformat(str(i["due_date"]))) <= to_date]
    
    # Sorting
    def sort_key(x):
        val = x.get(sort_by)
        if val is None:
            return ""
        return val
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_task(store, t) for t in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    old_assignee = record.get("assignee_id")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        old_val = record.get(field)
        if old_val != value:
            record[field] = value
            # Log activity for significant changes
            if field == "status":
                _create_activity(store, task_id, record["created_by_id"], "status_changed",
                                field, str(old_val), str(value))
            elif field == "assignee_id":
                if value and value != old_val:
                    _create_activity(store, task_id, record["created_by_id"], "assigned",
                                    field, str(old_val), str(value))
                    _create_notification(
                        store, value, "task_assigned",
                        f"You've been assigned to {record['task_number']}",
                        f"Task: {record['title']}",
                        task_id
                    )
    
    record["updated_at"] = _now()
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store["tasks"]:
        return False
    del store["tasks"][task_id]
    
    # Cascade delete related records
    for collection in ["task_assignments", "task_comments", "task_attachments", 
                       "task_watchers", "task_dependencies", "task_activities"]:
        to_delete = [k for k, v in store[collection].items() if v.get("task_id") == task_id]
        for k in to_delete:
            del store[collection][k]
    
    # Also delete dependencies pointing to this task
    to_delete = [k for k, v in store["task_dependencies"].items() if v.get("depends_on_task_id") == task_id]
    for k in to_delete:
        del store["task_dependencies"][k]
    
    return True


# ============ TASK ASSIGNMENTS ============

def list_task_assignments(store: dict[str, Any], task_id: str) -> dict:
    items = [a for a in store["task_assignments"].values() if a["task_id"] == task_id]
    return {
        "items": [{
            **a,
            "user": _get_user_response(store, a["user_id"]),
            "assigned_by": _get_user_response(store, a["assigned_by_id"]),
        } for a in items]
    }


def create_task_assignment(store: dict[str, Any], task_id: str, data: TaskAssignmentCreateRequest) -> Optional[dict]:
    # Check unique constraint
    for a in store["task_assignments"].values():
        if a["task_id"] == task_id and a["user_id"] == data.user_id:
            return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        **data.model_dump(),
        "assigned_at": now,
    }
    store["task_assignments"][record_id] = record
    
    # Create activity
    task = store["tasks"].get(task_id)
    if task:
        _create_activity(store, task_id, data.assigned_by_id, "assigned", None, None, data.user_id)
        _create_notification(
            store, data.user_id, "task_assigned",
            f"You've been assigned to {task['task_number']}",
            f"Task: {task['title']}",
            task_id
        )
    
    return {
        **record,
        "user": _get_user_response(store, data.user_id),
        "assigned_by": _get_user_response(store, data.assigned_by_id),
    }


def delete_task_assignment(store: dict[str, Any], task_id: str, assignment_id: str) -> bool:
    assignment = store["task_assignments"].get(assignment_id)
    if not assignment or assignment["task_id"] != task_id:
        return False
    del store["task_assignments"][assignment_id]
    return True


# ============ TASK COMMENTS ============

def list_task_comments(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> dict:
    items = [c for c in store["task_comments"].values() if c["task_id"] == task_id]
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [{
            **c,
            "author": _get_user_response(store, c["author_id"]),
        } for c in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def create_task_comment(store: dict[str, Any], task_id: str, data: TaskCommentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        **data.model_dump(),
        "is_edited": False,
        "created_at": now,
        "updated_at": now,
    }
    store["task_comments"][record_id] = record
    
    # Create activity
    _create_activity(store, task_id, data.author_id, "comment_added")
    
    # Notify assignee and watchers
    task = store["tasks"].get(task_id)
    if task:
        recipients = set()
        if task.get("assignee_id") and task["assignee_id"] != data.author_id:
            recipients.add(task["assignee_id"])
        for w in store["task_watchers"].values():
            if w["task_id"] == task_id and w["user_id"] != data.author_id:
                recipients.add(w["user_id"])
        for user_id in recipients:
            _create_notification(
                store, user_id, "comment_added",
                f"New comment on {task['task_number']}",
                data.content[:100],
                task_id
            )
    
    return {
        **record,
        "author": _get_user_response(store, data.author_id),
    }


def update_task_comment(store: dict[str, Any], task_id: str, comment_id: str, data: TaskCommentUpdateRequest) -> Optional[dict]:
    record = store["task_comments"].get(comment_id)
    if not record or record["task_id"] != task_id:
        return None
    record["content"] = data.content
    record["is_edited"] = True
    record["updated_at"] = _now()
    return {
        **record,
        "author": _get_user_response(store, record["author_id"]),
    }


def delete_task_comment(store: dict[str, Any], task_id: str, comment_id: str) -> bool:
    comment = store["task_comments"].get(comment_id)
    if not comment or comment["task_id"] != task_id:
        return False
    del store["task_comments"][comment_id]
    return True


# ============ TASK ATTACHMENTS ============

def list_task_attachments(store: dict[str, Any], task_id: str) -> dict:
    items = [a for a in store["task_attachments"].values() if a["task_id"] == task_id]
    return {
        "items": [{
            **a,
            "uploaded_by": _get_user_response(store, a["uploaded_by_id"]),
        } for a in items]
    }


def create_task_attachment(store: dict[str, Any], task_id: str, data: TaskAttachmentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        **data.model_dump(),
        "uploaded_at": now,
    }
    store["task_attachments"][record_id] = record
    
    # Create activity
    _create_activity(store, task_id, data.uploaded_by_id, "attachment_added")
    
    return {
        **record,
        "uploaded_by": _get_user_response(store, data.uploaded_by_id),
    }


def delete_task_attachment(store: dict[str, Any], task_id: str, attachment_id: str) -> bool:
    attachment = store["task_attachments"].get(attachment_id)
    if not attachment or attachment["task_id"] != task_id:
        return False
    del store["task_attachments"][attachment_id]
    return True


# ============ TASK WATCHERS ============

def list_task_watchers(store: dict[str, Any], task_id: str) -> dict:
    items = [w for w in store["task_watchers"].values() if w["task_id"] == task_id]
    return {
        "items": [{
            **w,
            "user": _get_user_response(store, w["user_id"]),
        } for w in items]
    }


def add_task_watcher(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    # Check unique constraint
    for w in store["task_watchers"].values():
        if w["task_id"] == task_id and w["user_id"] == user_id:
            return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        "user_id": user_id,
        "watching_since": now,
    }
    store["task_watchers"][record_id] = record
    
    # Create activity
    _create_activity(store, task_id, user_id, "watcher_added")
    
    return {
        **record,
        "user": _get_user_response(store, user_id),
    }


def remove_task_watcher(store: dict[str, Any], task_id: str, watcher_id: str) -> bool:
    watcher = store["task_watchers"].get(watcher_id)
    if not watcher or watcher["task_id"] != task_id:
        return False
    del store["task_watchers"][watcher_id]
    return True


# ============ TASK DEPENDENCIES ============

def _has_circular_dependency(store: dict[str, Any], task_id: str, depends_on_id: str, visited: set = None) -> bool:
    if visited is None:
        visited = set()
    if depends_on_id in visited:
        return True
    if depends_on_id == task_id:
        return True
    visited.add(depends_on_id)
    
    # Check dependencies of the depends_on task
    for dep in store["task_dependencies"].values():
        if dep["task_id"] == depends_on_id:
            if _has_circular_dependency(store, task_id, dep["depends_on_task_id"], visited):
                return True
    return False


def list_task_dependencies(store: dict[str, Any], task_id: str) -> dict:
    items = [d for d in store["task_dependencies"].values() if d["task_id"] == task_id]
    return {
        "items": [{
            **d,
            "depends_on_task": _enrich_task_base(store, store["tasks"].get(d["depends_on_task_id"])),
        } for d in items]
    }


def create_task_dependency(store: dict[str, Any], task_id: str, data: TaskDependencyCreateRequest) -> Optional[dict]:
    # Check unique constraint
    for d in store["task_dependencies"].values():
        if d["task_id"] == task_id and d["depends_on_task_id"] == data.depends_on_task_id:
            return None
    
    # Check for circular dependency
    if _has_circular_dependency(store, task_id, data.depends_on_task_id):
        return None
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "task_id": task_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["task_dependencies"][record_id] = record
    
    # Create activity
    task = store["tasks"].get(task_id)
    if task:
        _create_activity(store, task_id, task["created_by_id"], "dependency_added")
    
    return {
        **record,
        "depends_on_task": _enrich_task_base(store, store["tasks"].get(data.depends_on_task_id)),
    }


def delete_task_dependency(store: dict[str, Any], task_id: str, dependency_id: str) -> bool:
    dep = store["task_dependencies"].get(dependency_id)
    if not dep or dep["task_id"] != task_id:
        return False
    del store["task_dependencies"][dependency_id]
    return True


# ============ TASK ACTIVITY ============

def list_task_activity(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> dict:
    items = [a for a in store["task_activities"].values() if a["task_id"] == task_id]
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [{
            **a,
            "user": _get_user_response(store, a["user_id"]),
        } for a in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


# ============ WORKLIST ============

def _calculate_worklist_summary(items: list) -> dict:
    today = _today()
    total = len(items)
    overdue = sum(1 for i in items if _is_task_overdue(i))
    due_today = sum(1 for i in items if i.get("due_date") and 
                    (i["due_date"] if isinstance(i["due_date"], date) else date.fromisoformat(str(i["due_date"]))) == today)
    high_priority = sum(1 for i in items if i.get("priority") in ("high", "urgent"))
    return {
        "total_tasks": total,
        "overdue_count": overdue,
        "due_today_count": due_today,
        "high_priority_count": high_priority
    }


def get_my_worklist(store: dict[str, Any], user_id: str, status: str = None,
                    priority: str = None, is_overdue: bool = None,
                    sort_by: str = "due_date", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    # Get tasks where user is assignee or has an assignment
    assignment_task_ids = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == user_id}
    items = [t for t in store["tasks"].values() if t.get("assignee_id") == user_id or t["id"] in assignment_task_ids]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if is_overdue is not None:
        items = [i for i in items if _is_task_overdue(i) == is_overdue]
    
    summary = _calculate_worklist_summary(items)
    
    def sort_key(x):
        val = x.get(sort_by)
        if val is None:
            return "" if sort_by != "due_date" else "9999-12-31"
        return val
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_task(store, t) for t in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        },
        "summary": summary
    }


def get_team_worklist(store: dict[str, Any], team_id: str, assignee_id: str = None,
                      status: str = None, priority: str = None, is_overdue: bool = None,
                      sort_by: str = "due_date", order: str = "asc",
                      page: int = 1, page_size: int = 20) -> dict:
    # Get team member user IDs
    team_user_ids = {tm["user_id"] for tm in store["team_members"].values() if tm["team_id"] == team_id}
    
    # Get tasks assigned to team members
    items = [t for t in store["tasks"].values() if t.get("assignee_id") in team_user_ids]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if is_overdue is not None:
        items = [i for i in items if _is_task_overdue(i) == is_overdue]
    
    summary = _calculate_worklist_summary(items)
    
    def sort_key(x):
        if sort_by == "assignee":
            user = store["users"].get(x.get("assignee_id"))
            return (user.get("first_name", "") + " " + user.get("last_name", "")).strip() if user else ""
        val = x.get(sort_by)
        if val is None:
            return "" if sort_by != "due_date" else "9999-12-31"
        return val
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_task(store, t) for t in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        },
        "summary": summary
    }


def get_project_worklist(store: dict[str, Any], project_id: str, assignee_id: str = None,
                         status: str = None, priority: str = None, is_overdue: bool = None,
                         sort_by: str = "due_date", order: str = "asc",
                         page: int = 1, page_size: int = 20) -> dict:
    items = [t for t in store["tasks"].values() if t.get("project_id") == project_id]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if is_overdue is not None:
        items = [i for i in items if _is_task_overdue(i) == is_overdue]
    
    summary = _calculate_worklist_summary(items)
    
    def sort_key(x):
        if sort_by == "assignee":
            user = store["users"].get(x.get("assignee_id"))
            return (user.get("first_name", "") + " " + user.get("last_name", "")).strip() if user else ""
        val = x.get(sort_by)
        if val is None:
            return "" if sort_by != "due_date" else "9999-12-31"
        return val
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_task(store, t) for t in paginated],
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        },
        "summary": summary
    }


# ============ DASHBOARD ============

def get_dashboard_stats(store: dict[str, Any], user_id: str = None,
                        team_id: str = None, project_id: str = None) -> dict:
    tasks = list(store["tasks"].values())
    
    # Filter by context
    if user_id:
        assignment_task_ids = {a["task_id"] for a in store["task_assignments"].values() if a["user_id"] == user_id}
        tasks = [t for t in tasks if t.get("assignee_id") == user_id or t["id"] in assignment_task_ids]
    elif team_id:
        team_user_ids = {tm["user_id"] for tm in store["team_members"].values() if tm["team_id"] == team_id}
        tasks = [t for t in tasks if t.get("assignee_id") in team_user_ids]
    elif project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]
    
    total = len(tasks)
    
    # By status
    by_status = {"todo": 0, "in_progress": 0, "in_review": 0, "blocked": 0, "completed": 0, "cancelled": 0}
    for t in tasks:
        s = t.get("status")
        if s in by_status:
            by_status[s] += 1
    
    # By priority
    by_priority = {"low": 0, "medium": 0, "high": 0, "urgent": 0}
    for t in tasks:
        p = t.get("priority")
        if p in by_priority:
            by_priority[p] += 1
    
    # Overdue
    overdue_count = sum(1 for t in tasks if _is_task_overdue(t))
    
    # Due this week
    today = _today()
    week_end = today + timedelta(days=7)
    due_this_week = 0
    for t in tasks:
        due = t.get("due_date")
        if due:
            if isinstance(due, str):
                due = date.fromisoformat(due)
            if today <= due <= week_end:
                due_this_week += 1
    
    # Completion rate
    completion_rate = 0.0
    if total > 0:
        completion_rate = round((by_status["completed"] / total) * 100, 2)
    
    # Recent activity
    activities = list(store["task_activities"].values())
    if user_id:
        task_ids = {t["id"] for t in tasks}
        activities = [a for a in activities if a["task_id"] in task_ids]
    elif team_id:
        task_ids = {t["id"] for t in tasks}
        activities = [a for a in activities if a["task_id"] in task_ids]
    elif project_id:
        task_ids = {t["id"] for t in tasks}
        activities = [a for a in activities if a["task_id"] in task_ids]
    
    activities.sort(key=lambda x: x["created_at"], reverse=True)
    recent = activities[:10]
    
    return {
        "total_tasks": total,
        "tasks_by_status": by_status,
        "tasks_by_priority": by_priority,
        "overdue_count": overdue_count,
        "due_this_week": due_this_week,
        "completion_rate": completion_rate,
        "recent_activity": [{
            **a,
            "user": _get_user_response(store, a["user_id"]),
        } for a in recent]
    }


# ============ MARKETPLACE ============

def create_marketplace_item(store: dict[str, Any], data: MarketplaceItemCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "downloads": 0,
        "rating": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store["marketplace_items"][record_id] = record
    return record


def get_marketplace_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    return store["marketplace_items"].get(item_id)


def get_marketplace_items(store: dict[str, Any], category: str = None, search: str = None,
                          is_featured: bool = None, sort_by: str = "created_at", order: str = "desc",
                          page: int = 1, page_size: int = 20) -> dict:
    items = list(store["marketplace_items"].values())
    
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_featured is not None:
        items = [i for i in items if i.get("is_featured") == is_featured]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("description", "").lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda x: x.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        }
    }


def update_marketplace_item(store: dict[str, Any], item_id: str, data: MarketplaceItemUpdateRequest) -> Optional[dict]:
    record = store["marketplace_items"].get(item_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_marketplace_item(store: dict[str, Any], item_id: str) -> bool:
    if item_id not in store["marketplace_items"]:
        return False
    del store["marketplace_items"][item_id]
    return True


# ============ NOTIFICATIONS ============

def list_notifications(store: dict[str, Any], user_id: str, is_read: bool = None,
                       notification_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = [n for n in store["notifications"].values() if n["user_id"] == user_id]
    
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    if notification_type:
        items = [i for i in items if i.get("type") == notification_type]
    
    items.sort(key=lambda x: x["created_at"], reverse=True)
    
    unread_count = sum(1 for n in store["notifications"].values() if n["user_id"] == user_id and not n.get("is_read"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
        },
        "unread_count": unread_count
    }


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    return record


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for n in store["notifications"].values():
        if n["user_id"] == user_id and not n.get("is_read"):
            n["is_read"] = True
            count += 1
    return {"updated_count": count}


# ============ EMAIL ============

def send_test_email(data: TestEmailRequest) -> dict:
    # Simulated email sending
    return {
        "success": True,
        "message": f"Test email sent to {data.to_email}"
    }


# ============ SEED DATA ============

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create users
    users_data = [
        UserCreateRequest(email="john.admin@example.com", first_name="John", last_name="Admin", role="admin"),
        UserCreateRequest(email="sarah.pm@example.com", first_name="Sarah", last_name="Miller", role="project_manager"),
        UserCreateRequest(email="mike.lead@example.com", first_name="Mike", last_name="Johnson", role="team_lead"),
        UserCreateRequest(email="emily.dev@example.com", first_name="Emily", last_name="Davis", role="team_member"),
        UserCreateRequest(email="alex.dev@example.com", first_name="Alex", last_name="Wilson", role="team_member"),
    ]
    
    user_ids = []
    for data in users_data:
        result = create_user(store, data)
        if result:
            user_ids.append(result["id"])
    
    # Create teams
    team1 = create_team(store, TeamCreateRequest(name="Engineering Team", description="Core development team", lead_id=user_ids[2]))
    team2 = create_team(store, TeamCreateRequest(name="QA Team", description="Quality assurance team", lead_id=user_ids[1]))
    
    # Add members to teams
    add_team_member(store, team1["id"], user_ids[3])
    add_team_member(store, team1["id"], user_ids[4])
    
    # Create projects
    proj1 = create_project(store, ProjectCreateRequest(
        name="Website Redesign",
        description="Complete overhaul of the company website",
        owner_id=user_ids[1],
        status="active",
        start_date=_today() - timedelta(days=30),
        end_date=_today() + timedelta(days=60)
    ))
    
    proj2 = create_project(store, ProjectCreateRequest(
        name="Mobile App Development",
        description="New mobile application for customers",
        owner_id=user_ids[1],
        status="planning",
        start_date=_today() + timedelta(days=7),
        end_date=_today() + timedelta(days=120)
    ))
    
    # Create tasks
    task1 = create_task(store, TaskCreateRequest(
        title="Design homepage mockups",
        description="Create wireframes and mockups for the new homepage",
        project_id=proj1["id"],
        created_by_id=user_ids[1],
        assignee_id=user_ids[3],
        status="in_progress",
        priority="high",
        due_date=_today() + timedelta(days=7),
        estimated_hours=16.0
    ))
    
    task2 = create_task(store, TaskCreateRequest(
        title="Implement responsive navigation",
        description="Build responsive navigation component",
        project_id=proj1["id"],
        created_by_id=user_ids[1],
        assignee_id=user_ids[4],
        status="todo",
        priority="medium",
        due_date=_today() + timedelta(days=14),
        estimated_hours=8.0
    ))
    
    task3 = create_task(store, TaskCreateRequest(
        title="Set up development environment",
        description="Configure local development environment for mobile app",
        project_id=proj2["id"],
        created_by_id=user_ids[1],
        assignee_id=user_ids[2],
        status="completed",
        priority="urgent",
        due_date=_today() - timedelta(days=3),
        estimated_hours=4.0
    ))
    
    task4 = create_task(store, TaskCreateRequest(
        title="API documentation review",
        description="Review and update API documentation",
        project_id=proj1["id"],
        created_by_id=user_ids[2],
        assignee_id=user_ids[3],
        status="in_review",
        priority="low",
        due_date=_today() - timedelta(days=1),
        estimated_hours=6.0
    ))
    
    # Add comments
    create_task_comment(store, task1["id"], TaskCommentCreateRequest(
        content="Started working on initial wireframes. Will share progress tomorrow.",
        author_id=user_ids[3]
    ))
    
    create_task_comment(store, task1["id"], TaskCommentCreateRequest(
        content="Looks great! Consider adding more whitespace in the hero section.",
        author_id=user_ids[1]
    ))
    
    # Add attachments
    create_task_attachment(store, task1["id"], TaskAttachmentCreateRequest(
        file_name="homepage_wireframe_v1.pdf",
        file_url="https://storage.example.com/files/homepage_wireframe_v1.pdf",
        file_size=2456789,
        file_type="application/pdf",
        uploaded_by_id=user_ids[3]
    ))
    
    # Add watchers
    add_task_watcher(store, task1["id"], user_ids[0])
    add_task_watcher(store, task2["id"], user_ids[1])
    
    # Add dependencies
    create_task_dependency(store, task2["id"], TaskDependencyCreateRequest(
        depends_on_task_id=task1["id"],
        dependency_type="blocked_by"
    ))
    
    # Create marketplace items
    create_marketplace_item(store, MarketplaceItemCreateRequest(
        name="Sprint Planning Template",
        category="template",
        description="A comprehensive template for planning sprints including backlog grooming and capacity planning",
        is_featured=True,
        tags=["agile", "scrum", "planning"]
    ))
    
    create_marketplace_item(store, MarketplaceItemCreateRequest(
        name="Slack Integration",
        category="integration",
        description="Connect your tasks with Slack for real-time notifications and updates",
        is_featured=True,
        tags=["slack", "notifications", "chat"]
    ))
    
    create_marketplace_item(store, MarketplaceItemCreateRequest(
        name="Time Tracking Plugin",
        category="plugin",
        description="Track time spent on tasks with detailed reports and analytics",
        is_featured=False,
        tags=["time", "tracking", "reports"]
    ))