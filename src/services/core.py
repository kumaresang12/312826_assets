import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest,
    UserCreateRequest, UserUpdateRequest,
)
from src.database import get_store

_USERS = "users"
_TASKS = "tasks"
_AUDIT_LOGS = "audit_logs"


def _get_user_summary(store: dict[str, Any], user_id: Optional[str]) -> Optional[dict]:
    if not user_id:
        return None
    user = store[_USERS].get(user_id)
    if not user:
        return None
    return {
        "id": user["id"],
        "name": user["name"],
        "avatar_url": user.get("avatar_url"),
    }


def _create_audit_log(
    store: dict[str, Any],
    task_id: str,
    action: str,
    changed_by: str,
    field_name: Optional[str] = None,
    old_value: Optional[str] = None,
    new_value: Optional[str] = None,
) -> dict:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    log_entry = {
        "id": log_id,
        "task_id": task_id,
        "action": action,
        "field_name": field_name,
        "old_value": old_value,
        "new_value": new_value,
        "changed_by": changed_by,
        "changed_at": now,
    }
    store[_AUDIT_LOGS][log_id] = log_entry
    return log_entry


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = task.copy()
    enriched["assignee"] = _get_user_summary(store, task.get("assignee_id"))
    enriched["creator"] = _get_user_summary(store, task.get("created_by"))
    return enriched


# User Operations
def create_user(store: dict[str, Any], data: UserCreateRequest) -> dict:
    for user in store[_USERS].values():
        if user["email"].lower() == data.email.lower():
            return {"error": "Email already exists", "status_code": 409}
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        "email": data.email,
        "name": data.name,
        "avatar_url": data.avatar_url,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS][user_id] = user
    return user


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USERS].get(user_id)


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = True,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_USERS].values())
    
    if is_active is not None:
        items = [u for u in items if u.get("is_active") == is_active]
    
    if search:
        search_lower = search.lower()
        items = [
            u for u in items
            if search_lower in u.get("name", "").lower()
            or search_lower in u.get("email", "").lower()
        ]
    
    items.sort(key=lambda u: u.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    user = store[_USERS].get(user_id)
    if not user:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        user[field] = value
    user["updated_at"] = datetime.utcnow()
    return user


def delete_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[_USERS].get(user_id)
    if not user:
        return None
    
    for task in store[_TASKS].values():
        if task.get("assignee_id") == user_id:
            return {"error": "Cannot delete user with assigned tasks", "status_code": 422}
    
    user["is_active"] = False
    user["updated_at"] = datetime.utcnow()
    return {"success": True}


# Task Operations
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    creator = store[_USERS].get(data.created_by)
    if not creator:
        return {"error": "Creator not found", "status_code": 404}
    
    if data.assignee_id:
        assignee = store[_USERS].get(data.assignee_id)
        if not assignee:
            return {"error": "Assignee not found", "status_code": 404}
        if not assignee.get("is_active", False):
            return {"error": "Assignee is not active", "status_code": 422}
    
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    description = data.description
    if description is not None:
        description = description.strip()
        if description == "":
            description = None
    
    task = {
        "id": task_id,
        "title": data.title.strip(),
        "description": description,
        "status": data.status or "TO_DO",
        "priority": data.priority or "MEDIUM",
        "assignee_id": data.assignee_id,
        "created_by": data.created_by,
        "created_at": now,
        "updated_at": now,
        "status_updated_at": now,
        "assigned_at": now if data.assignee_id else None,
        "completed_at": now if data.status == "DONE" else None,
    }
    store[_TASKS][task_id] = task
    
    _create_audit_log(store, task_id, "CREATED", data.created_by)
    
    return _enrich_task(store, task)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    created_by: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TASKS].values())
    
    if status:
        items = [t for t in items if t.get("status") == status]
    
    if priority:
        items = [t for t in items if t.get("priority") == priority]
    
    if assignee_id:
        items = [t for t in items if t.get("assignee_id") == assignee_id]
    
    if created_by:
        items = [t for t in items if t.get("created_by") == created_by]
    
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in t.get("title", "").lower()
            or search_lower in (t.get("description") or "").lower()
        ]
    
    priority_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    status_order = {"TO_DO": 0, "IN_PROGRESS": 1, "DONE": 2}
    
    reverse = order == "desc"
    
    if sort_by == "priority":
        items.sort(key=lambda t: priority_order.get(t.get("priority", "MEDIUM"), 1), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda t: status_order.get(t.get("status", "TO_DO"), 0), reverse=reverse)
    elif sort_by == "title":
        items.sort(key=lambda t: t.get("title", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest, current_user_id: Optional[str] = None) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    now = datetime.utcnow()
    changed_by = current_user_id or task.get("created_by")
    
    if "assignee_id" in update_data:
        new_assignee_id = update_data["assignee_id"]
        if new_assignee_id is not None:
            assignee = store[_USERS].get(new_assignee_id)
            if not assignee:
                return {"error": "Assignee not found", "status_code": 404}
            if not assignee.get("is_active", False):
                return {"error": "Assignee is not active", "status_code": 422}
        
        old_assignee_id = task.get("assignee_id")
        if old_assignee_id != new_assignee_id:
            if old_assignee_id and not new_assignee_id:
                _create_audit_log(store, task_id, "UNASSIGNED", changed_by, "assignee_id", old_assignee_id, None)
            elif new_assignee_id:
                _create_audit_log(store, task_id, "ASSIGNED", changed_by, "assignee_id", old_assignee_id, new_assignee_id)
                task["assigned_at"] = now
    
    if "status" in update_data:
        old_status = task.get("status")
        new_status = update_data["status"]
        if old_status != new_status:
            _create_audit_log(store, task_id, "STATUS_CHANGED", changed_by, "status", old_status, new_status)
            task["status_updated_at"] = now
            if new_status == "DONE":
                task["completed_at"] = now
            elif old_status == "DONE":
                task["completed_at"] = None
    
    for field, value in update_data.items():
        if field not in ["status", "assignee_id"]:
            old_value = task.get(field)
            if old_value != value:
                _create_audit_log(store, task_id, "UPDATED", changed_by, field, str(old_value) if old_value else None, str(value) if value else None)
        task[field] = value
    
    if "description" in task and task["description"] is not None:
        task["description"] = task["description"].strip()
        if task["description"] == "":
            task["description"] = None
    
    task["updated_at"] = now
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str, current_user_id: Optional[str] = None) -> bool:
    task = store[_TASKS].get(task_id)
    if not task:
        return False
    
    changed_by = current_user_id or task.get("created_by")
    _create_audit_log(store, task_id, "DELETED", changed_by)
    
    del store[_TASKS][task_id]
    
    logs_to_delete = [log_id for log_id, log in store[_AUDIT_LOGS].items() if log.get("task_id") == task_id]
    for log_id in logs_to_delete:
        del store[_AUDIT_LOGS][log_id]
    
    return True


def bulk_update_status(store: dict[str, Any], task_ids: list[str], status: str, current_user_id: Optional[str] = None) -> dict:
    results = []
    updated_count = 0
    failed_count = 0
    
    for task_id in task_ids:
        task = store[_TASKS].get(task_id)
        if not task:
            results.append({"task_id": task_id, "success": False, "error": "Task not found"})
            failed_count += 1
            continue
        
        now = datetime.utcnow()
        changed_by = current_user_id or task.get("created_by")
        old_status = task.get("status")
        
        if old_status != status:
            _create_audit_log(store, task_id, "STATUS_CHANGED", changed_by, "status", old_status, status)
            task["status"] = status
            task["status_updated_at"] = now
            task["updated_at"] = now
            
            if status == "DONE":
                task["completed_at"] = now
            elif old_status == "DONE":
                task["completed_at"] = None
        
        results.append({"task_id": task_id, "success": True, "error": None})
        updated_count += 1
    
    return {
        "updated_count": updated_count,
        "failed_count": failed_count,
        "results": results,
    }


def get_task_audit_log(store: dict[str, Any], task_id: str, page: int = 1, page_size: int = 20) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if not task:
        return None
    
    logs = [log for log in store[_AUDIT_LOGS].values() if log.get("task_id") == task_id]
    logs.sort(key=lambda l: l.get("changed_at") or datetime.min, reverse=True)
    
    total = len(logs)
    start = (page - 1) * page_size
    paginated = logs[start:start + page_size]
    
    enriched = []
    for log in paginated:
        log_copy = log.copy()
        log_copy["changed_by_user"] = _get_user_summary(store, log.get("changed_by"))
        enriched.append(log_copy)
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


# Dashboard Operations
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[_TASKS].values())
    total_tasks = len(tasks)
    
    tasks_by_status = {"TO_DO": 0, "IN_PROGRESS": 0, "DONE": 0}
    tasks_by_priority = {"HIGH": 0, "MEDIUM": 0, "LOW": 0}
    
    today = date.today()
    tasks_completed_today = 0
    tasks_created_today = 0
    unassigned_tasks = 0
    
    for task in tasks:
        status = task.get("status", "TO_DO")
        priority = task.get("priority", "MEDIUM")
        
        if status in tasks_by_status:
            tasks_by_status[status] += 1
        if priority in tasks_by_priority:
            tasks_by_priority[priority] += 1
        
        completed_at = task.get("completed_at")
        if completed_at and isinstance(completed_at, datetime) and completed_at.date() == today:
            tasks_completed_today += 1
        
        created_at = task.get("created_at")
        if created_at and isinstance(created_at, datetime) and created_at.date() == today:
            tasks_created_today += 1
        
        if not task.get("assignee_id"):
            unassigned_tasks += 1
    
    return {
        "total_tasks": total_tasks,
        "tasks_by_status": tasks_by_status,
        "tasks_by_priority": tasks_by_priority,
        "tasks_completed_today": tasks_completed_today,
        "tasks_created_today": tasks_created_today,
        "overdue_tasks": 0,
        "unassigned_tasks": unassigned_tasks,
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    logs = list(store[_AUDIT_LOGS].values())
    logs.sort(key=lambda l: l.get("changed_at") or datetime.min, reverse=True)
    
    limited = logs[:limit]
    
    items = []
    for log in limited:
        task = store[_TASKS].get(log.get("task_id"))
        task_title = task.get("title", "Unknown Task") if task else "Deleted Task"
        
        user_summary = _get_user_summary(store, log.get("changed_by"))
        if not user_summary:
            user_summary = {"id": log.get("changed_by", ""), "name": "Unknown User", "avatar_url": None}
        
        description = None
        action = log.get("action")
        if action == "STATUS_CHANGED":
            description = f"Status changed from {log.get('old_value')} to {log.get('new_value')}"
        elif action == "ASSIGNED":
            description = f"Task assigned"
        elif action == "UNASSIGNED":
            description = f"Task unassigned"
        elif action == "UPDATED" and log.get("field_name"):
            description = f"Field '{log.get('field_name')}' updated"
        
        items.append({
            "id": log.get("id"),
            "action": action,
            "task_id": log.get("task_id"),
            "task_title": task_title,
            "user": user_summary,
            "description": description,
            "timestamp": log.get("changed_at"),
        })
    
    return {"items": items}


def seed_data() -> None:
    store = get_store()
    
    if store[_USERS]:
        return
    
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[_USERS][user1_id] = {
        "id": user1_id,
        "email": "alice.johnson@example.com",
        "name": "Alice Johnson",
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_USERS][user2_id] = {
        "id": user2_id,
        "email": "bob.smith@example.com",
        "name": "Bob Smith",
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_USERS][user3_id] = {
        "id": user3_id,
        "email": "carol.williams@example.com",
        "name": "Carol Williams",
        "avatar_url": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    
    store[_TASKS][task1_id] = {
        "id": task1_id,
        "title": "Design new landing page",
        "description": "Create mockups for the new marketing landing page with responsive design",
        "status": "IN_PROGRESS",
        "priority": "HIGH",
        "assignee_id": user1_id,
        "created_by": user2_id,
        "created_at": now,
        "updated_at": now,
        "status_updated_at": now,
        "assigned_at": now,
        "completed_at": None,
    }
    
    store[_TASKS][task2_id] = {
        "id": task2_id,
        "title": "Implement user authentication",
        "description": "Add OAuth2 authentication with Google and GitHub providers",
        "status": "TO_DO",
        "priority": "HIGH",
        "assignee_id": user2_id,
        "created_by": user1_id,
        "created_at": now,
        "updated_at": now,
        "status_updated_at": now,
        "assigned_at": now,
        "completed_at": None,
    }
    
    store[_TASKS][task3_id] = {
        "id": task3_id,
        "title": "Write API documentation",
        "description": "Document all REST API endpoints using OpenAPI 3.0 specification",
        "status": "DONE",
        "priority": "MEDIUM",
        "assignee_id": user3_id,
        "created_by": user1_id,
        "created_at": now,
        "updated_at": now,
        "status_updated_at": now,
        "assigned_at": now,
        "completed_at": now,
    }
    
    store[_TASKS][task4_id] = {
        "id": task4_id,
        "title": "Set up CI/CD pipeline",
        "description": "Configure GitHub Actions for automated testing and deployment",
        "status": "TO_DO",
        "priority": "LOW",
        "assignee_id": None,
        "created_by": user2_id,
        "created_at": now,
        "updated_at": now,
        "status_updated_at": now,
        "assigned_at": None,
        "completed_at": None,
    }
    
    _create_audit_log(store, task1_id, "CREATED", user2_id)
    _create_audit_log(store, task2_id, "CREATED", user1_id)
    _create_audit_log(store, task3_id, "CREATED", user1_id)
    _create_audit_log(store, task3_id, "STATUS_CHANGED", user3_id, "status", "TO_DO", "DONE")
    _create_audit_log(store, task4_id, "CREATED", user2_id)