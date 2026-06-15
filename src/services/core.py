import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import UploadFile

from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest, TaskBulkUpdateRequest,
    CommentCreateRequest, CommentUpdateRequest,
    ProjectCreateRequest, ProjectUpdateRequest,
    TagCreateRequest,
    TaskViewCreateRequest, TaskViewUpdateRequest
)


# Valid status transitions
VALID_STATUS_TRANSITIONS = {
    "DRAFT": ["OPEN", "CANCELLED"],
    "OPEN": ["IN_PROGRESS", "CANCELLED"],
    "IN_PROGRESS": ["COMPLETED", "CANCELLED"],
    "COMPLETED": [],
    "CANCELLED": [],
}

PRIORITY_ORDER = {"LOW": 0, "MEDIUM": 1, "HIGH": 2, "URGENT": 3}


def _get_user_summary(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    if not user:
        return None
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "avatar_url": user.get("avatar_url")
    }


def _get_project_summary(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("deleted_at"):
        return None
    return {
        "id": project["id"],
        "name": project["name"],
        "color": project["color"]
    }


def _is_task_overdue(task: dict) -> bool:
    if not task.get("due_date") or task.get("deleted_at"):
        return False
    if task["status"] in ["COMPLETED", "CANCELLED"]:
        return False
    due = task["due_date"]
    if isinstance(due, str):
        due = datetime.fromisoformat(due.replace("Z", "+00:00"))
    return due < datetime.utcnow()


def _get_task_tags(store: dict[str, Any], task_id: str) -> list[str]:
    tags = []
    for tt in store["task_tags"].values():
        if tt["task_id"] == task_id:
            tag = store["tags"].get(tt["tag_id"])
            if tag:
                tags.append(tag["name"])
    return tags


def _get_task_tag_responses(store: dict[str, Any], task_id: str) -> list[dict]:
    tags = []
    for tt in store["task_tags"].values():
        if tt["task_id"] == task_id:
            tag = store["tags"].get(tt["tag_id"])
            if tag:
                tags.append({
                    "id": tag["id"],
                    "name": tag["name"],
                    "color": tag["color"],
                    "task_count": _get_tag_task_count(store, tag["id"]),
                    "created_at": tag["created_at"]
                })
    return tags


def _get_comment_count(store: dict[str, Any], task_id: str) -> int:
    return sum(1 for c in store["task_comments"].values() if c["task_id"] == task_id)


def _get_attachment_count(store: dict[str, Any], task_id: str) -> int:
    return sum(1 for a in store["task_attachments"].values() if a["task_id"] == task_id)


def _get_tag_task_count(store: dict[str, Any], tag_id: str) -> int:
    return sum(1 for tt in store["task_tags"].values() if tt["tag_id"] == tag_id)


def _log_history(store: dict[str, Any], task_id: str, action: str, user_id: str,
                 field_name: str = None, old_value: str = None, new_value: str = None):
    history_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["task_history"][history_id] = {
        "id": history_id,
        "task_id": task_id,
        "action": action,
        "field_name": field_name,
        "old_value": old_value,
        "new_value": new_value,
        "changed_by_id": user_id,
        "created_at": now
    }


def _log_assignment_history(store: dict[str, Any], task_id: str, assigned_to_id: Optional[str],
                            assigned_by_id: str, action: str):
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["task_assignment_history"][record_id] = {
        "id": record_id,
        "task_id": task_id,
        "assigned_to_id": assigned_to_id,
        "assigned_by_id": assigned_by_id,
        "action": action,
        "created_at": now
    }


def _ensure_tag_exists(store: dict[str, Any], tag_name: str) -> str:
    for tag in store["tags"].values():
        if tag["name"].lower() == tag_name.lower():
            return tag["id"]
    tag_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["tags"][tag_id] = {
        "id": tag_id,
        "name": tag_name,
        "color": "#6B7280",
        "created_at": now
    }
    return tag_id


def _set_task_tags(store: dict[str, Any], task_id: str, tag_names: list[str]):
    # Remove existing tags
    to_remove = [tt_id for tt_id, tt in store["task_tags"].items() if tt["task_id"] == task_id]
    for tt_id in to_remove:
        del store["task_tags"][tt_id]
    # Add new tags
    for tag_name in tag_names:
        tag_id = _ensure_tag_exists(store, tag_name)
        tt_id = str(uuid.uuid4())
        store["task_tags"][tt_id] = {
            "id": tt_id,
            "task_id": task_id,
            "tag_id": tag_id,
            "created_at": datetime.utcnow()
        }


def _build_task_response(store: dict[str, Any], task: dict) -> dict:
    created_by = _get_user_summary(store, task["created_by_id"])
    assigned_to = _get_user_summary(store, task.get("assigned_to_id")) if task.get("assigned_to_id") else None
    project = _get_project_summary(store, task.get("project_id")) if task.get("project_id") else None

    return {
        "id": task["id"],
        "title": task["title"],
        "description": task.get("description"),
        "priority": task["priority"],
        "status": task["status"],
        "project_id": task.get("project_id"),
        "project_name": project["name"] if project else None,
        "created_by_id": task["created_by_id"],
        "created_by_name": created_by["name"] if created_by else "Unknown",
        "assigned_to_id": task.get("assigned_to_id"),
        "assigned_to_name": assigned_to["name"] if assigned_to else None,
        "due_date": task.get("due_date"),
        "estimated_hours": task.get("estimated_hours"),
        "actual_hours": task.get("actual_hours"),
        "is_overdue": _is_task_overdue(task),
        "tags": _get_task_tags(store, task["id"]),
        "comment_count": _get_comment_count(store, task["id"]),
        "attachment_count": _get_attachment_count(store, task["id"]),
        "created_at": task["created_at"],
        "updated_at": task["updated_at"]
    }


def _build_task_detail_response(store: dict[str, Any], task: dict) -> dict:
    created_by = _get_user_summary(store, task["created_by_id"])
    assigned_to = _get_user_summary(store, task.get("assigned_to_id")) if task.get("assigned_to_id") else None
    project = _get_project_summary(store, task.get("project_id")) if task.get("project_id") else None

    attachments = []
    for att in store["task_attachments"].values():
        if att["task_id"] == task["id"]:
            uploaded_by = _get_user_summary(store, att["uploaded_by_id"])
            attachments.append({
                "id": att["id"],
                "task_id": att["task_id"],
                "filename": att["filename"],
                "original_filename": att["original_filename"],
                "mime_type": att["mime_type"],
                "file_size": att["file_size"],
                "description": att.get("description"),
                "download_url": f"/api/v1/attachments/{att['id']}/download",
                "uploaded_by": uploaded_by,
                "created_at": att["created_at"]
            })

    return {
        "id": task["id"],
        "title": task["title"],
        "description": task.get("description"),
        "priority": task["priority"],
        "status": task["status"],
        "project": project,
        "created_by": created_by,
        "assigned_to": assigned_to,
        "due_date": task.get("due_date"),
        "estimated_hours": task.get("estimated_hours"),
        "actual_hours": task.get("actual_hours"),
        "is_overdue": _is_task_overdue(task),
        "tags": _get_task_tag_responses(store, task["id"]),
        "attachments": attachments,
        "custom_fields": task.get("custom_fields"),
        "created_at": task["created_at"],
        "updated_at": task["updated_at"]
    }


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreateRequest, user_id: str) -> dict:
    if data.project_id and data.project_id not in store["projects"]:
        return None
    if data.project_id:
        project = store["projects"].get(data.project_id)
        if project and project.get("deleted_at"):
            return None

    if data.assigned_to_id:
        user = store["users"].get(data.assigned_to_id)
        if not user or not user.get("is_active", True):
            return None

    task_id = str(uuid.uuid4())
    now = datetime.utcnow()

    task = {
        "id": task_id,
        "title": data.title,
        "description": data.description,
        "priority": data.priority or "MEDIUM",
        "status": data.status or "DRAFT",
        "project_id": data.project_id,
        "created_by_id": user_id,
        "assigned_to_id": data.assigned_to_id,
        "due_date": data.due_date,
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "custom_fields": data.custom_fields or {},
        "deleted_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["tasks"][task_id] = task

    if data.tags:
        _set_task_tags(store, task_id, data.tags)

    _log_history(store, task_id, "CREATED", user_id)

    if data.assigned_to_id:
        _log_history(store, task_id, "ASSIGNED", user_id, "assigned_to_id", None, data.assigned_to_id)
        _log_assignment_history(store, task_id, data.assigned_to_id, user_id, "ASSIGNED")

    return _build_task_response(store, task)


def get_tasks(store: dict[str, Any], search: str = None, status: str = None,
              priority: str = None, assigned_to_id: str = None, project_id: str = None,
              created_by_id: str = None, tags: str = None, due_date_from: str = None,
              due_date_to: str = None, sort_by: str = "created_at", order: str = "desc",
              page: int = 1, limit: int = 20) -> dict:
    items = [t for t in store["tasks"].values() if not t.get("deleted_at")]

    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()
                 or search_lower in str(i.get("description", "")).lower()]

    if status:
        items = [i for i in items if i.get("status") == status]

    if priority:
        items = [i for i in items if i.get("priority") == priority]

    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]

    if project_id:
        items = [i for i in items if i.get("project_id") == project_id]

    if created_by_id:
        items = [i for i in items if i.get("created_by_id") == created_by_id]

    if tags:
        tag_list = [t.strip().lower() for t in tags.split(",")]
        filtered = []
        for item in items:
            task_tags = [t.lower() for t in _get_task_tags(store, item["id"])]
            if any(t in task_tags for t in tag_list):
                filtered.append(item)
        items = filtered

    if due_date_from:
        try:
            from_date = datetime.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") and
                     (i["due_date"] if isinstance(i["due_date"], datetime)
                      else datetime.fromisoformat(str(i["due_date"]).replace("Z", "+00:00"))) >= from_date]
        except ValueError:
            pass

    if due_date_to:
        try:
            to_date = datetime.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") and
                     (i["due_date"] if isinstance(i["due_date"], datetime)
                      else datetime.fromisoformat(str(i["due_date"]).replace("Z", "+00:00"))) <= to_date]
        except ValueError:
            pass

    reverse = (order == "desc")
    if sort_by == "priority":
        items.sort(key=lambda i: PRIORITY_ORDER.get(i.get("priority", "MEDIUM"), 1), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * limit
    paginated = items[start:start + limit]
    total_pages = (total + limit - 1) // limit if total > 0 else 0

    return {
        "data": [_build_task_response(store, t) for t in paginated],
        "meta": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1
        }
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return None
    return _build_task_detail_response(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return None

    updates = data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if field == "tags":
            continue
        old_value = str(task.get(field)) if task.get(field) is not None else None
        new_value = str(value) if value is not None else None
        if old_value != new_value:
            _log_history(store, task_id, "UPDATED", user_id, field, old_value, new_value)
        task[field] = value

    task["updated_at"] = datetime.utcnow()

    if "tags" in updates and updates["tags"] is not None:
        _set_task_tags(store, task_id, updates["tags"])

    return _build_task_response(store, task)


def delete_task(store: dict[str, Any], task_id: str, user_id: str) -> bool:
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return False
    task["deleted_at"] = datetime.utcnow()
    _log_history(store, task_id, "DELETED", user_id)
    return True


def bulk_update_tasks(store: dict[str, Any], data: TaskBulkUpdateRequest, user_id: str) -> dict:
    updated_count = 0
    failed_ids = []
    errors = []

    updates = data.model_dump(exclude_unset=True, exclude={"task_ids"})

    for task_id in data.task_ids:
        task = store["tasks"].get(task_id)
        if not task or task.get("deleted_at"):
            failed_ids.append(task_id)
            errors.append({"id": task_id, "error": "Task not found"})
            continue

        if "status" in updates:
            current_status = task["status"]
            new_status = updates["status"]
            if new_status not in VALID_STATUS_TRANSITIONS.get(current_status, []):
                failed_ids.append(task_id)
                errors.append({"id": task_id, "error": f"Invalid status transition from {current_status} to {new_status}"})
                continue

        for field, value in updates.items():
            old_value = str(task.get(field)) if task.get(field) is not None else None
            new_value = str(value) if value is not None else None
            if old_value != new_value:
                action = "STATUS_CHANGED" if field == "status" else "UPDATED"
                _log_history(store, task_id, action, user_id, field, old_value, new_value)
            task[field] = value

        task["updated_at"] = datetime.utcnow()
        updated_count += 1

    return {
        "updated_count": updated_count,
        "failed_ids": failed_ids,
        "errors": errors
    }


def update_task_status(store: dict[str, Any], task_id: str, new_status: str, user_id: str):
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return None

    current_status = task["status"]
    if new_status not in VALID_STATUS_TRANSITIONS.get(current_status, []):
        return "invalid_transition"

    old_status = task["status"]
    task["status"] = new_status
    task["updated_at"] = datetime.utcnow()

    _log_history(store, task_id, "STATUS_CHANGED", user_id, "status", old_status, new_status)

    return _build_task_response(store, task)


def assign_task(store: dict[str, Any], task_id: str, user_id: str, assigner_id: str):
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return None

    user = store["users"].get(user_id)
    if not user:
        return None
    if not user.get("is_active", True):
        return "inactive"

    old_assigned = task.get("assigned_to_id")
    task["assigned_to_id"] = user_id
    task["updated_at"] = datetime.utcnow()

    _log_history(store, task_id, "ASSIGNED", assigner_id, "assigned_to_id", old_assigned, user_id)
    _log_assignment_history(store, task_id, user_id, assigner_id, "ASSIGNED")

    return _build_task_response(store, task)


def unassign_task(store: dict[str, Any], task_id: str, user_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return None

    old_assigned = task.get("assigned_to_id")
    task["assigned_to_id"] = None
    task["updated_at"] = datetime.utcnow()

    _log_history(store, task_id, "UNASSIGNED", user_id, "assigned_to_id", old_assigned, None)
    _log_assignment_history(store, task_id, None, user_id, "UNASSIGNED")

    return _build_task_response(store, task)


def get_task_history(store: dict[str, Any], task_id: str, page: int = 1, limit: int = 20) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    items = [h for h in store["task_history"].values() if h["task_id"] == task_id]
    items.sort(key=lambda h: h["created_at"], reverse=True)

    total = len(items)
    start = (page - 1) * limit
    paginated = items[start:start + limit]
    total_pages = (total + limit - 1) // limit if total > 0 else 0

    data = []
    for h in paginated:
        changed_by = _get_user_summary(store, h["changed_by_id"])
        data.append({
            "id": h["id"],
            "task_id": h["task_id"],
            "action": h["action"],
            "field_name": h.get("field_name"),
            "old_value": h.get("old_value"),
            "new_value": h.get("new_value"),
            "changed_by": changed_by,
            "created_at": h["created_at"]
        })

    return {
        "data": data,
        "meta": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1
        }
    }


# Comment Functions
def create_comment(store: dict[str, Any], task_id: str, data: CommentCreateRequest, author_id: str):
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return None

    if data.mentioned_user_ids:
        for uid in data.mentioned_user_ids:
            if uid not in store["users"]:
                return "user_not_found"

    comment_id = str(uuid.uuid4())
    now = datetime.utcnow()

    comment = {
        "id": comment_id,
        "task_id": task_id,
        "author_id": author_id,
        "content": data.content,
        "is_edited": False,
        "created_at": now,
        "updated_at": now
    }
    store["task_comments"][comment_id] = comment

    if data.mentioned_user_ids:
        for uid in data.mentioned_user_ids:
            mention_id = str(uuid.uuid4())
            store["comment_mentions"][mention_id] = {
                "id": mention_id,
                "comment_id": comment_id,
                "user_id": uid
            }

    _log_history(store, task_id, "COMMENT_ADDED", author_id)

    return _build_comment_response(store, comment)


def _build_comment_response(store: dict[str, Any], comment: dict) -> dict:
    author = _get_user_summary(store, comment["author_id"])
    mentioned_users = []
    for m in store["comment_mentions"].values():
        if m["comment_id"] == comment["id"]:
            user = _get_user_summary(store, m["user_id"])
            if user:
                mentioned_users.append(user)

    return {
        "id": comment["id"],
        "task_id": comment["task_id"],
        "content": comment["content"],
        "author": author,
        "mentioned_users": mentioned_users,
        "is_edited": comment["is_edited"],
        "created_at": comment["created_at"],
        "updated_at": comment["updated_at"]
    }


def list_comments(store: dict[str, Any], task_id: str, page: int = 1, limit: int = 20) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    items = [c for c in store["task_comments"].values() if c["task_id"] == task_id]
    items.sort(key=lambda c: c["created_at"])

    total = len(items)
    start = (page - 1) * limit
    paginated = items[start:start + limit]
    total_pages = (total + limit - 1) // limit if total > 0 else 0

    return {
        "data": [_build_comment_response(store, c) for c in paginated],
        "meta": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1
        }
    }


def update_comment(store: dict[str, Any], comment_id: str, data: CommentUpdateRequest, user_id: str):
    comment = store["task_comments"].get(comment_id)
    if not comment:
        return None

    if comment["author_id"] != user_id:
        return "forbidden"

    comment["content"] = data.content
    comment["is_edited"] = True
    comment["updated_at"] = datetime.utcnow()

    # Update mentions
    to_remove = [m_id for m_id, m in store["comment_mentions"].items() if m["comment_id"] == comment_id]
    for m_id in to_remove:
        del store["comment_mentions"][m_id]

    if data.mentioned_user_ids:
        for uid in data.mentioned_user_ids:
            mention_id = str(uuid.uuid4())
            store["comment_mentions"][mention_id] = {
                "id": mention_id,
                "comment_id": comment_id,
                "user_id": uid
            }

    return _build_comment_response(store, comment)


def delete_comment(store: dict[str, Any], comment_id: str, user_id: str):
    comment = store["task_comments"].get(comment_id)
    if not comment:
        return None

    user = store["users"].get(user_id)
    is_admin = user and user.get("role") == "ADMIN"

    if comment["author_id"] != user_id and not is_admin:
        return "forbidden"

    # Delete mentions
    to_remove = [m_id for m_id, m in store["comment_mentions"].items() if m["comment_id"] == comment_id]
    for m_id in to_remove:
        del store["comment_mentions"][m_id]

    del store["task_comments"][comment_id]
    return True


# Attachment Functions
def upload_attachment(store: dict[str, Any], task_id: str, file: UploadFile,
                      description: Optional[str], user_id: str):
    task = store["tasks"].get(task_id)
    if not task or task.get("deleted_at"):
        return None

    # Read file content (simulate)
    content = file.file.read()
    file_size = len(content)

    if file_size > 10 * 1024 * 1024:  # 10MB limit
        return "file_too_large"

    attachment_id = str(uuid.uuid4())
    now = datetime.utcnow()
    filename = f"{attachment_id}_{file.filename}"

    attachment = {
        "id": attachment_id,
        "task_id": task_id,
        "filename": filename,
        "original_filename": file.filename,
        "mime_type": file.content_type or "application/octet-stream",
        "file_size": file_size,
        "storage_path": f"/uploads/{filename}",
        "description": description,
        "uploaded_by_id": user_id,
        "created_at": now
    }
    store["task_attachments"][attachment_id] = attachment

    _log_history(store, task_id, "ATTACHMENT_ADDED", user_id)

    uploaded_by = _get_user_summary(store, user_id)
    return {
        "id": attachment["id"],
        "task_id": attachment["task_id"],
        "filename": attachment["filename"],
        "original_filename": attachment["original_filename"],
        "mime_type": attachment["mime_type"],
        "file_size": attachment["file_size"],
        "description": attachment.get("description"),
        "download_url": f"/api/v1/attachments/{attachment['id']}/download",
        "uploaded_by": uploaded_by,
        "created_at": attachment["created_at"]
    }


def list_attachments(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if not task:
        return None

    attachments = []
    for att in store["task_attachments"].values():
        if att["task_id"] == task_id:
            uploaded_by = _get_user_summary(store, att["uploaded_by_id"])
            attachments.append({
                "id": att["id"],
                "task_id": att["task_id"],
                "filename": att["filename"],
                "original_filename": att["original_filename"],
                "mime_type": att["mime_type"],
                "file_size": att["file_size"],
                "description": att.get("description"),
                "download_url": f"/api/v1/attachments/{att['id']}/download",
                "uploaded_by": uploaded_by,
                "created_at": att["created_at"]
            })

    return {"data": attachments}


def delete_attachment(store: dict[str, Any], attachment_id: str, user_id: str) -> bool:
    attachment = store["task_attachments"].get(attachment_id)
    if not attachment:
        return False

    user = store["users"].get(user_id)
    is_admin = user and user.get("role") == "ADMIN"

    if attachment["uploaded_by_id"] != user_id and not is_admin:
        return False

    del store["task_attachments"][attachment_id]
    return True


# Project Functions
def create_project(store: dict[str, Any], data: ProjectCreateRequest) -> dict:
    project_id = str(uuid.uuid4())
    now = datetime.utcnow()

    project = {
        "id": project_id,
        "name": data.name,
        "description": data.description,
        "status": data.status or "ACTIVE",
        "color": data.color or "#3B82F6",
        "deleted_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["projects"][project_id] = project

    return _build_project_response(store, project)


def _build_project_response(store: dict[str, Any], project: dict) -> dict:
    tasks = [t for t in store["tasks"].values()
             if t.get("project_id") == project["id"] and not t.get("deleted_at")]
    task_count = len(tasks)
    open_task_count = sum(1 for t in tasks if t["status"] in ["DRAFT", "OPEN", "IN_PROGRESS"])

    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "status": project["status"],
        "color": project["color"],
        "task_count": task_count,
        "open_task_count": open_task_count,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"]
    }


def get_projects(store: dict[str, Any], search: str = None, status: str = None,
                 page: int = 1, limit: int = 20) -> dict:
    items = [p for p in store["projects"].values() if not p.get("deleted_at")]

    if search:
        search_lower = search.lower()
        items = [p for p in items if search_lower in p.get("name", "").lower()]

    if status:
        items = [p for p in items if p.get("status") == status]

    items.sort(key=lambda p: p.get("created_at") or datetime.min, reverse=True)

    total = len(items)
    start = (page - 1) * limit
    paginated = items[start:start + limit]
    total_pages = (total + limit - 1) // limit if total > 0 else 0

    return {
        "data": [_build_project_response(store, p) for p in paginated],
        "meta": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1
        }
    }


def get_project(store: dict[str, Any], project_id: str) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("deleted_at"):
        return None

    tasks = [t for t in store["tasks"].values()
             if t.get("project_id") == project_id and not t.get("deleted_at")]

    task_count = len(tasks)
    open_task_count = sum(1 for t in tasks if t["status"] in ["DRAFT", "OPEN", "IN_PROGRESS"])
    completed_task_count = sum(1 for t in tasks if t["status"] == "COMPLETED")
    overdue_task_count = sum(1 for t in tasks if _is_task_overdue(t))

    return {
        "id": project["id"],
        "name": project["name"],
        "description": project.get("description"),
        "status": project["status"],
        "color": project["color"],
        "task_count": task_count,
        "open_task_count": open_task_count,
        "completed_task_count": completed_task_count,
        "overdue_task_count": overdue_task_count,
        "created_at": project["created_at"],
        "updated_at": project["updated_at"]
    }


def update_project(store: dict[str, Any], project_id: str, data: ProjectUpdateRequest) -> Optional[dict]:
    project = store["projects"].get(project_id)
    if not project or project.get("deleted_at"):
        return None

    for field, value in data.model_dump(exclude_unset=True).items():
        project[field] = value

    project["updated_at"] = datetime.utcnow()

    return _build_project_response(store, project)


def delete_project(store: dict[str, Any], project_id: str) -> bool:
    project = store["projects"].get(project_id)
    if not project or project.get("deleted_at"):
        return False

    project["deleted_at"] = datetime.utcnow()
    return True


# User Functions
def list_users(store: dict[str, Any], search: str = None, role: str = None,
               page: int = 1, limit: int = 50) -> dict:
    items = [u for u in store["users"].values() if u.get("is_active", True)]

    if search:
        search_lower = search.lower()
        items = [u for u in items if search_lower in u.get("name", "").lower()
                 or search_lower in u.get("email", "").lower()]

    if role:
        items = [u for u in items if u.get("role") == role]

    items.sort(key=lambda u: u.get("name", ""))

    total = len(items)
    start = (page - 1) * limit
    paginated = items[start:start + limit]
    total_pages = (total + limit - 1) // limit if total > 0 else 0

    return {
        "data": paginated,
        "meta": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": total_pages,
            "has_next": page < total_pages,
            "has_prev": page > 1
        }
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


# Tag Functions
def list_tags(store: dict[str, Any], search: str = None) -> dict:
    items = list(store["tags"].values())

    if search:
        search_lower = search.lower()
        items = [t for t in items if search_lower in t.get("name", "").lower()]

    items.sort(key=lambda t: t.get("name", ""))

    data = []
    for tag in items:
        data.append({
            "id": tag["id"],
            "name": tag["name"],
            "color": tag["color"],
            "task_count": _get_tag_task_count(store, tag["id"]),
            "created_at": tag["created_at"]
        })

    return {"data": data}


def create_tag(store: dict[str, Any], data: TagCreateRequest):
    for tag in store["tags"].values():
        if tag["name"].lower() == data.name.lower():
            return "duplicate"

    tag_id = str(uuid.uuid4())
    now = datetime.utcnow()

    tag = {
        "id": tag_id,
        "name": data.name,
        "color": data.color or "#6B7280",
        "created_at": now
    }
    store["tags"][tag_id] = tag

    return {
        "id": tag["id"],
        "name": tag["name"],
        "color": tag["color"],
        "task_count": 0,
        "created_at": tag["created_at"]
    }


def delete_tag(store: dict[str, Any], tag_id: str) -> bool:
    if tag_id not in store["tags"]:
        return False

    # Remove tag associations
    to_remove = [tt_id for tt_id, tt in store["task_tags"].items() if tt["tag_id"] == tag_id]
    for tt_id in to_remove:
        del store["task_tags"][tt_id]

    del store["tags"][tag_id]
    return True


# Task View Functions
def list_task_views(store: dict[str, Any], user_id: str) -> dict:
    items = [v for v in store["task_views"].values() if v["user_id"] == user_id]
    items.sort(key=lambda v: v.get("created_at") or datetime.min, reverse=True)
    return {"data": items}


def create_task_view(store: dict[str, Any], data: TaskViewCreateRequest, user_id: str) -> dict:
    view_id = str(uuid.uuid4())
    now = datetime.utcnow()

    if data.is_default:
        for v in store["task_views"].values():
            if v["user_id"] == user_id:
                v["is_default"] = False

    view = {
        "id": view_id,
        "user_id": user_id,
        "name": data.name,
        "description": data.description,
        "filters": data.filters,
        "sort_by": data.sort_by,
        "sort_order": data.sort_order,
        "is_default": data.is_default or False,
        "created_at": now,
        "updated_at": now
    }
    store["task_views"][view_id] = view

    return view


def update_task_view(store: dict[str, Any], view_id: str, data: TaskViewUpdateRequest,
                     user_id: str) -> Optional[dict]:
    view = store["task_views"].get(view_id)
    if not view or view["user_id"] != user_id:
        return None

    updates = data.model_dump(exclude_unset=True)

    if updates.get("is_default"):
        for v in store["task_views"].values():
            if v["user_id"] == user_id and v["id"] != view_id:
                v["is_default"] = False

    for field, value in updates.items():
        view[field] = value

    view["updated_at"] = datetime.utcnow()

    return view


def delete_task_view(store: dict[str, Any], view_id: str, user_id: str) -> bool:
    view = store["task_views"].get(view_id)
    if not view or view["user_id"] != user_id:
        return False

    del store["task_views"][view_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], project_id: str = None) -> dict:
    tasks = [t for t in store["tasks"].values() if not t.get("deleted_at")]

    if project_id:
        tasks = [t for t in tasks if t.get("project_id") == project_id]

    total_tasks = len(tasks)
    open_tasks = sum(1 for t in tasks if t["status"] == "OPEN")
    in_progress_tasks = sum(1 for t in tasks if t["status"] == "IN_PROGRESS")
    completed_tasks = sum(1 for t in tasks if t["status"] == "COMPLETED")
    cancelled_tasks = sum(1 for t in tasks if t["status"] == "CANCELLED")
    overdue_tasks = sum(1 for t in tasks if _is_task_overdue(t))

    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    week_end = today + timedelta(days=7)

    tasks_due_today = 0
    tasks_due_this_week = 0

    for t in tasks:
        if t.get("due_date") and t["status"] not in ["COMPLETED", "CANCELLED"]:
            due = t["due_date"]
            if isinstance(due, str):
                due = datetime.fromisoformat(due.replace("Z", "+00:00")).replace(tzinfo=None)
            if today_start <= due <= today_end:
                tasks_due_today += 1
            if today_start <= due <= datetime.combine(week_end, datetime.max.time()):
                tasks_due_this_week += 1

    tasks_by_priority = {"LOW": 0, "MEDIUM": 0, "HIGH": 0, "URGENT": 0}
    for t in tasks:
        priority = t.get("priority", "MEDIUM")
        tasks_by_priority[priority] = tasks_by_priority.get(priority, 0) + 1

    tasks_by_status = {"DRAFT": 0, "OPEN": 0, "IN_PROGRESS": 0, "COMPLETED": 0, "CANCELLED": 0}
    for t in tasks:
        status = t.get("status", "DRAFT")
        tasks_by_status[status] = tasks_by_status.get(status, 0) + 1

    denominator = total_tasks - cancelled_tasks
    completion_rate = (completed_tasks / denominator * 100) if denominator > 0 else 0.0

    return {
        "total_tasks": total_tasks,
        "open_tasks": open_tasks,
        "in_progress_tasks": in_progress_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "tasks_due_today": tasks_due_today,
        "tasks_due_this_week": tasks_due_this_week,
        "tasks_by_priority": tasks_by_priority,
        "tasks_by_status": tasks_by_status,
        "completion_rate": round(completion_rate, 2)
    }


def get_my_tasks(store: dict[str, Any], user_id: str, limit: int = 10) -> dict:
    tasks = [t for t in store["tasks"].values()
             if t.get("assigned_to_id") == user_id and not t.get("deleted_at")]

    # Sort by due_date ASC (nulls last), then priority DESC
    def sort_key(t):
        due = t.get("due_date")
        if due is None:
            due_val = datetime.max
        elif isinstance(due, str):
            due_val = datetime.fromisoformat(due.replace("Z", "+00:00"))
        else:
            due_val = due
        priority_val = -PRIORITY_ORDER.get(t.get("priority", "MEDIUM"), 1)
        return (due_val, priority_val)

    tasks.sort(key=sort_key)
    tasks = tasks[:limit]

    return {
        "data": [_build_task_response(store, t) for t in tasks],
        "meta": {
            "page": 1,
            "limit": limit,
            "total": len(tasks),
            "total_pages": 1,
            "has_next": False,
            "has_prev": False
        }
    }


def get_overdue_tasks(store: dict[str, Any], limit: int = 10) -> dict:
    tasks = [t for t in store["tasks"].values()
             if _is_task_overdue(t) and t["status"] not in ["DRAFT"]]

    tasks.sort(key=lambda t: t.get("due_date") or datetime.max)
    tasks = tasks[:limit]

    return {
        "data": [_build_task_response(store, t) for t in tasks],
        "meta": {
            "page": 1,
            "limit": limit,
            "total": len(tasks),
            "total_pages": 1,
            "has_next": False,
            "has_prev": False
        }
    }


def get_recent_activity(store: dict[str, Any], limit: int = 20) -> dict:
    history_items = list(store["task_history"].values())
    history_items.sort(key=lambda h: h["created_at"], reverse=True)
    history_items = history_items[:limit]

    data = []
    for h in history_items:
        task = store["tasks"].get(h["task_id"])
        task_title = task["title"] if task else "Unknown Task"
        user = _get_user_summary(store, h["changed_by_id"])

        action = h["action"]
        description = f"{action}"
        if h.get("field_name"):
            description = f"{action} {h['field_name']}"
            if h.get("old_value") and h.get("new_value"):
                description += f" from '{h['old_value']}' to '{h['new_value']}'"

        data.append({
            "id": h["id"],
            "task_id": h["task_id"],
            "task_title": task_title,
            "action": action,
            "description": description,
            "user": user,
            "created_at": h["created_at"]
        })

    return {"data": data}


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()

    if store["users"]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create users
    users = [
        {
            "id": "00000000-0000-0000-0000-000000000001",
            "name": "John Admin",
            "email": "john.admin@example.com",
            "role": "ADMIN",
            "avatar_url": None,
            "is_active": True,
            "created_at": now
        },
        {
            "id": "00000000-0000-0000-0000-000000000002",
            "name": "Sarah Manager",
            "email": "sarah.manager@example.com",
            "role": "MANAGER",
            "avatar_url": None,
            "is_active": True,
            "created_at": now
        },
        {
            "id": "00000000-0000-0000-0000-000000000003",
            "name": "Mike Developer",
            "email": "mike.dev@example.com",
            "role": "MEMBER",
            "avatar_url": None,
            "is_active": True,
            "created_at": now
        },
        {
            "id": "00000000-0000-0000-0000-000000000004",
            "name": "Emily Designer",
            "email": "emily.design@example.com",
            "role": "MEMBER",
            "avatar_url": None,
            "is_active": True,
            "created_at": now
        },
        {
            "id": "00000000-0000-0000-0000-000000000005",
            "name": "Tom Inactive",
            "email": "tom.inactive@example.com",
            "role": "MEMBER",
            "avatar_url": None,
            "is_active": False,
            "created_at": now
        }
    ]
    for u in users:
        store["users"][u["id"]] = u

    # Create projects
    projects = [
        {
            "id": "00000000-0000-0000-0000-000000000010",
            "name": "Website Redesign",
            "description": "Complete redesign of the company website",
            "status": "ACTIVE",
            "color": "#3B82F6",
            "deleted_at": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "00000000-0000-0000-0000-000000000011",
            "name": "Mobile App Development",
            "description": "iOS and Android mobile application",
            "status": "ACTIVE",
            "color": "#10B981",
            "deleted_at": None,
            "created_at": now,
            "updated_at": now
        },
        {
            "id": "00000000-0000-0000-0000-000000000012",
            "name": "Legacy System Migration",
            "description": "Migrating old systems to cloud",
            "status": "ON_HOLD",
            "color": "#F59E0B",
            "deleted_at": None,
            "created_at": now,
            "updated_at": now
        }
    ]
    for p in projects:
        store["projects"][p["id"]] = p

    # Create tags
    tags = [
        {"id": "00000000-0000-0000-0000-000000000020", "name": "bug", "color": "#EF4444", "created_at": now},
        {"id": "00000000-0000-0000-0000-000000000021", "name": "feature", "color": "#10B981", "created_at": now},
        {"id": "00000000-0000-0000-0000-000000000022", "name": "urgent", "color": "#F59E0B", "created_at": now},
        {"id": "00000000-0000-0000-0000-000000000023", "name": "documentation", "color": "#6366F1", "created_at": now},
        {"id": "00000000-0000-0000-0000-000000000024", "name": "refactor", "color": "#8B5CF6", "created_at": now}
    ]
    for t in tags:
        store["tags"][t["id"]] = t

    # Create tasks
    tasks = [
        {
            "id": "00000000-0000-0000-0000-000000000100",
            "title": "Implement user authentication",
            "description": "Add login and registration functionality with JWT tokens",
            "priority": "HIGH",
            "status": "IN_PROGRESS",
            "project_id": "00000000-0000-0000-0000-000000000010",
            "created_by_id": "00000000-0000-0000-0000-000000000002",
            "assigned_to_id": "00000000-0000-0000-0000-000000000003",
            "due_date": now + timedelta(days=7),
            "estimated_hours": 16.0,
            "actual_hours": 8.0,
            "custom_fields": {},
            "deleted_at": None,
            "created_at": now - timedelta(days=3),
            "updated_at": now
        },
        {
            "id": "00000000-0000-0000-0000-000000000101",
            "title": "Design landing page mockups",
            "description": "Create wireframes and high-fidelity mockups for the new landing page",
            "priority": "MEDIUM",
            "status": "COMPLETED",
            "project_id": "00000000-0000-0000-0000-000000000010",
            "created_by_id": "00000000-0000-0000-0000-000000000002",
            "assigned_to_id": "00000000-0000-0000-0000-000000000004",
            "due_date": now - timedelta(days=2),
            "estimated_hours": 8.0,
            "actual_hours": 10.0,
            "custom_fields": {},
            "deleted_at": None,
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": "00000000-0000-0000-0000-000000000102",
            "title": "Fix payment gateway bug",
            "description": "Users are getting timeout errors during checkout",
            "priority": "URGENT",
            "status": "OPEN",
            "project_id": "00000000-0000-0000-0000-000000000011",
            "created_by_id": "00000000-0000-0000-0000-000000000001",
            "assigned_to_id": "00000000-0000-0000-0000-000000000003",
            "due_date": now - timedelta(days=1),
            "estimated_hours": 4.0,
            "actual_hours": None,
            "custom_fields": {"severity": "critical"},
            "deleted_at": None,
            "created_at": now - timedelta(hours=12),
            "updated_at": now - timedelta(hours=12)
        },
        {
            "id": "00000000-0000-0000-0000-000000000103",
            "title": "Write API documentation",
            "description": "Document all REST API endpoints using OpenAPI specification",
            "priority": "LOW",
            "status": "DRAFT",
            "project_id": "00000000-0000-0000-0000-000000000010",
            "created_by_id": "00000000-0000-0000-0000-000000000002",
            "assigned_to_id": None,
            "due_date": now + timedelta(days=14),
            "estimated_hours": 12.0,
            "actual_hours": None,
            "custom_fields": {},
            "deleted_at": None,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": "00000000-0000-0000-0000-000000000104",
            "title": "Set up CI/CD pipeline",
            "description": "Configure automated testing and deployment using GitHub Actions",
            "priority": "HIGH",
            "status": "OPEN",
            "project_id": "00000000-0000-0000-0000-000000000011",
            "created_by_id": "00000000-0000-0000-0000-000000000001",
            "assigned_to_id": "00000000-0000-0000-0000-000000000003",
            "due_date": now + timedelta(days=5),
            "estimated_hours": 8.0,
            "actual_hours": None,
            "custom_fields": {},
            "deleted_at": None,
            "created_at": now - timedelta(days=2),
            "updated_at": now - timedelta(days=2)
        }
    ]
    for t in tasks:
        store["tasks"][t["id"]] = t

    # Create task tags
    task_tags = [
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000100", "tag_id": "00000000-0000-0000-0000-000000000021", "created_at": now},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000101", "tag_id": "00000000-0000-0000-0000-000000000021", "created_at": now},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000102", "tag_id": "00000000-0000-0000-0000-000000000020", "created_at": now},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000102", "tag_id": "00000000-0000-0000-0000-000000000022", "created_at": now},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000103", "tag_id": "00000000-0000-0000-0000-000000000023", "created_at": now},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000104", "tag_id": "00000000-0000-0000-0000-000000000021", "created_at": now}
    ]
    for tt in task_tags:
        store["task_tags"][tt["id"]] = tt

    # Create task history
    history_entries = [
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000100", "action": "CREATED", "field_name": None, "old_value": None, "new_value": None, "changed_by_id": "00000000-0000-0000-0000-000000000002", "created_at": now - timedelta(days=3)},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000100", "action": "ASSIGNED", "field_name": "assigned_to_id", "old_value": None, "new_value": "00000000-0000-0000-0000-000000000003", "changed_by_id": "00000000-0000-0000-0000-000000000002", "created_at": now - timedelta(days=3)},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000100", "action": "STATUS_CHANGED", "field_name": "status", "old_value": "DRAFT", "new_value": "OPEN", "changed_by_id": "00000000-0000-0000-0000-000000000002", "created_at": now - timedelta(days=2)},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000100", "action": "STATUS_CHANGED", "field_name": "status", "old_value": "OPEN", "new_value": "IN_PROGRESS", "changed_by_id": "00000000-0000-0000-0000-000000000003", "created_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000101", "action": "CREATED", "field_name": None, "old_value": None, "new_value": None, "changed_by_id": "00000000-0000-0000-0000-000000000002", "created_at": now - timedelta(days=10)},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000101", "action": "STATUS_CHANGED", "field_name": "status", "old_value": "IN_PROGRESS", "new_value": "COMPLETED", "changed_by_id": "00000000-0000-0000-0000-000000000004", "created_at": now - timedelta(days=1)},
        {"id": str(uuid.uuid4()), "task_id": "00000000-0000-0000-0000-000000000102", "action": "CREATED", "field_name": None, "old_value": None, "new_value": None, "changed_by_id": "00000000-0000-0000-0000-000000000001", "created_at": now - timedelta(hours=12)}
    ]
    for h in history_entries:
        store["task_history"][h["id"]] = h

    # Create comments
    comments = [
        {
            "id": "00000000-0000-0000-0000-000000000200",
            "task_id": "00000000-0000-0000-0000-000000000100",
            "author_id": "00000000-0000-0000-0000-000000000003",
            "content": "Started working on the JWT implementation. Will use RS256 for signing.",
            "is_edited": False,
            "created_at": now - timedelta(days=1),
            "updated_at": now - timedelta(days=1)
        },
        {
            "id": "00000000-0000-0000-0000-000000000201",
            "task_id": "00000000-0000-0000-0000-000000000100",
            "author_id": "00000000-0000-0000-0000-000000000002",
            "content": "Great! Make sure to include refresh token functionality as well.",
            "is_edited": False,
            "created_at": now - timedelta(hours=18),
            "updated_at": now - timedelta(hours=18)
        },
        {
            "id": "00000000-0000-0000-0000-000000000202",
            "task_id": "00000000-0000-0000-0000-000000000102",
            "author_id": "00000000-0000-0000-0000-000000000001",
            "content": "This is blocking several customers. Please prioritize @mike.dev",
            "is_edited": False,
            "created_at": now - timedelta(hours=10),
            "updated_at": now - timedelta(hours=10)
        }
    ]
    for c in comments:
        store["task_comments"][c["id"]] = c

    # Create comment mentions
    mentions = [
        {"id": str(uuid.uuid4()), "comment_id": "00000000-0000-0000-0000-000000000202", "user_id": "00000000-0000-0000-0000-000000000003"}
    ]
    for m in mentions:
        store["comment_mentions"][m["id"]] = m

    # Create task views
    views = [
        {
            "id": "00000000-0000-0000-0000-000000000300",
            "user_id": "00000000-0000-0000-0000-000000000001",
            "name": "My Urgent Tasks",
            "description": "All urgent tasks assigned to me",
            "filters": {"priority": "URGENT", "assigned_to_id": "00000000-0000-0000-0000-000000000001"},
            "sort_by": "due_date",
            "sort_order": "asc",
            "is_default": True,
            "created_at": now - timedelta(days=5),
            "updated_at": now - timedelta(days=5)
        },
        {
            "id": "00000000-0000-0000-0000-000000000301",
            "user_id": "00000000-0000-0000-0000-000000000001",
            "name": "Website Project Tasks",
            "description": "All tasks for the website redesign project",
            "filters": {"project_id": "00000000-0000-0000-0000-000000000010"},
            "sort_by": "created_at",
            "sort_order": "desc",
            "is_default": False,
            "created_at": now - timedelta(days=3),
            "updated_at": now - timedelta(days=3)
        }
    ]
    for v in views:
        store["task_views"][v["id"]] = v