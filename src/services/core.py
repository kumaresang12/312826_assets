"""Core business logic with in-memory store operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    TaskCreateRequest, TaskUpdateRequest,
    UserCreateRequest, UserUpdateRequest,
    CategoryCreateRequest, CategoryUpdateRequest,
    CommentCreateRequest
)
from src.database import get_store

TASKS = "tasks"
USERS = "users"
CATEGORIES = "categories"
COMMENTS = "comments"
ACTIVITIES = "activities"


def _now() -> datetime:
    return datetime.utcnow()


def _next_task_number(store: dict[str, Any]) -> str:
    count = len(store[TASKS])
    return f"TASK-{count + 1:03d}"


def _get_user_summary(store: dict[str, Any], user_id: Optional[str]) -> Optional[dict]:
    if not user_id:
        return None
    user = store[USERS].get(user_id)
    if not user:
        return None
    return {
        "id": user["id"],
        "full_name": user["full_name"],
        "email": user["email"],
        "avatar_url": user.get("avatar_url"),
    }


def _get_category_summary(store: dict[str, Any], category_id: Optional[str]) -> Optional[dict]:
    if not category_id:
        return None
    category = store[CATEGORIES].get(category_id)
    if not category:
        return None
    return {
        "id": category["id"],
        "name": category["name"],
        "color": category["color"],
    }


def _is_task_overdue(task: dict) -> bool:
    if task["status"] in ["completed", "cancelled"]:
        return False
    if not task.get("due_date"):
        return False
    due = task["due_date"]
    if isinstance(due, str):
        due = datetime.fromisoformat(due.replace("Z", "+00:00"))
    return due < _now()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    enriched = dict(task)
    enriched["assignee"] = _get_user_summary(store, task.get("assignee_id"))
    enriched["category"] = _get_category_summary(store, task.get("category_id"))
    enriched["is_overdue"] = _is_task_overdue(task)
    return enriched


def _log_activity(store: dict[str, Any], action: str, task_id: str, task_title: str, user_id: Optional[str] = None, details: Optional[str] = None) -> None:
    activity_id = str(uuid.uuid4())
    activity = {
        "id": activity_id,
        "action": action,
        "task_id": task_id,
        "task_title": task_title,
        "user_id": user_id,
        "details": details,
        "created_at": _now(),
    }
    store[ACTIVITIES][activity_id] = activity


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> dict:
    if data.assignee_id and data.assignee_id not in store[USERS]:
        return {"error": "Assignee not found"}
    if data.assignee_id:
        user = store[USERS].get(data.assignee_id)
        if user and not user.get("is_active", True):
            return {"error": "Cannot assign task to inactive user"}
    if data.category_id and data.category_id not in store[CATEGORIES]:
        return {"error": "Category not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    task_data = data.model_dump()
    record = {
        "id": record_id,
        "task_number": _next_task_number(store),
        **task_data,
        "actual_hours": None,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    if record["tags"] is None:
        record["tags"] = []
    store[TASKS][record_id] = record
    _log_activity(store, "created", record_id, record["title"], data.assignee_id)
    return _enrich_task(store, record)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[str] = None,
    category_id: Optional[str] = None,
    due_date_from: Optional[str] = None,
    due_date_to: Optional[str] = None,
    is_overdue: Optional[bool] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TASKS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    if due_date_from:
        try:
            from_date = datetime.fromisoformat(due_date_from)
            items = [i for i in items if i.get("due_date") and (i["due_date"] if isinstance(i["due_date"], datetime) else datetime.fromisoformat(str(i["due_date"]).replace("Z", "+00:00"))) >= from_date]
        except (ValueError, TypeError):
            pass
    
    if due_date_to:
        try:
            to_date = datetime.fromisoformat(due_date_to)
            items = [i for i in items if i.get("due_date") and (i["due_date"] if isinstance(i["due_date"], datetime) else datetime.fromisoformat(str(i["due_date"]).replace("Z", "+00:00"))) <= to_date]
        except (ValueError, TypeError):
            pass
    
    if is_overdue is not None:
        items = [i for i in items if _is_task_overdue(i) == is_overdue]
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
    priority_order = {"critical": 4, "high": 3, "medium": 2, "low": 1}
    status_order = {"pending": 1, "in_progress": 2, "on_hold": 3, "completed": 4, "cancelled": 5}
    
    if sort_by == "priority":
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 0), reverse=(order == "desc"))
    elif sort_by == "status":
        items.sort(key=lambda i: status_order.get(i.get("status", "pending"), 0), reverse=(order == "desc"))
    else:
        items.sort(key=get_sort_key, reverse=(order == "desc"))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_task(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[dict]:
    record = store[TASKS].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[USERS]:
            return {"error": "Assignee not found"}
        user = store[USERS].get(update_data["assignee_id"])
        if user and not user.get("is_active", True):
            return {"error": "Cannot assign task to inactive user"}
    
    if "category_id" in update_data and update_data["category_id"]:
        if update_data["category_id"] not in store[CATEGORIES]:
            return {"error": "Category not found"}
    
    old_status = record.get("status")
    
    for field, value in update_data.items():
        if field != "task_number":
            record[field] = value
    
    new_status = record.get("status")
    if new_status == "completed" and old_status != "completed":
        record["completed_at"] = _now()
    elif new_status != "completed" and old_status == "completed":
        record["completed_at"] = None
    
    record["updated_at"] = _now()
    
    _log_activity(store, "updated", task_id, record["title"], record.get("assignee_id"))
    
    return _enrich_task(store, record)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS]:
        return False
    
    comments_to_delete = [cid for cid, c in store[COMMENTS].items() if c.get("task_id") == task_id]
    for cid in comments_to_delete:
        del store[COMMENTS][cid]
    
    activities_to_delete = [aid for aid, a in store[ACTIVITIES].items() if a.get("task_id") == task_id]
    for aid in activities_to_delete:
        del store[ACTIVITIES][aid]
    
    del store[TASKS][task_id]
    return True


def update_task_status(store: dict[str, Any], task_id: str, status: str) -> Optional[dict]:
    record = store[TASKS].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    record["status"] = status
    
    if status == "completed" and old_status != "completed":
        record["completed_at"] = _now()
        _log_activity(store, "completed", task_id, record["title"], record.get("assignee_id"))
    elif status != "completed" and old_status == "completed":
        record["completed_at"] = None
    
    record["updated_at"] = _now()
    _log_activity(store, "status_changed", task_id, record["title"], record.get("assignee_id"), f"Status changed to {status}")
    
    return _enrich_task(store, record)


def assign_task(store: dict[str, Any], task_id: str, assignee_id: str) -> Optional[dict]:
    record = store[TASKS].get(task_id)
    if not record:
        return None
    
    if assignee_id not in store[USERS]:
        return {"error": "Assignee not found"}
    
    user = store[USERS].get(assignee_id)
    if user and not user.get("is_active", True):
        return {"error": "Cannot assign task to inactive user"}
    
    record["assignee_id"] = assignee_id
    record["updated_at"] = _now()
    
    _log_activity(store, "assigned", task_id, record["title"], assignee_id, f"Assigned to {user['full_name']}")
    
    return _enrich_task(store, record)


def bulk_assign_tasks(store: dict[str, Any], task_ids: list[str], assignee_id: str) -> dict:
    if assignee_id not in store[USERS]:
        return {"updated_count": 0, "failed_ids": task_ids}
    
    user = store[USERS].get(assignee_id)
    if user and not user.get("is_active", True):
        return {"updated_count": 0, "failed_ids": task_ids}
    
    updated = 0
    failed = []
    
    for tid in task_ids:
        if tid in store[TASKS]:
            store[TASKS][tid]["assignee_id"] = assignee_id
            store[TASKS][tid]["updated_at"] = _now()
            updated += 1
        else:
            failed.append(tid)
    
    return {"updated_count": updated, "failed_ids": failed}


def bulk_update_status(store: dict[str, Any], task_ids: list[str], status: str) -> dict:
    updated = 0
    failed = []
    
    for tid in task_ids:
        if tid in store[TASKS]:
            old_status = store[TASKS][tid].get("status")
            store[TASKS][tid]["status"] = status
            store[TASKS][tid]["updated_at"] = _now()
            
            if status == "completed" and old_status != "completed":
                store[TASKS][tid]["completed_at"] = _now()
            elif status != "completed" and old_status == "completed":
                store[TASKS][tid]["completed_at"] = None
            
            updated += 1
        else:
            failed.append(tid)
    
    return {"updated_count": updated, "failed_ids": failed}


# User Functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> dict:
    for existing in store[USERS].values():
        if existing.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[USERS][record_id] = record
    return _enrich_user(store, record)


def _enrich_user(store: dict[str, Any], user: dict) -> dict:
    enriched = dict(user)
    task_count = sum(1 for t in store[TASKS].values() if t.get("assignee_id") == user["id"])
    enriched["task_count"] = task_count
    return enriched


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[USERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("full_name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_user(store, u) for u in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[USERS].get(user_id)
    if not user:
        return None
    return _enrich_user(store, user)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store[USERS].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record.get("email"):
        for existing in store[USERS].values():
            if existing["id"] != user_id and existing.get("email") == update_data["email"]:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = _now()
    return _enrich_user(store, record)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS]:
        return False
    
    for task in store[TASKS].values():
        if task.get("assignee_id") == user_id:
            task["assignee_id"] = None
    
    comments_to_delete = [cid for cid, c in store[COMMENTS].items() if c.get("user_id") == user_id]
    for cid in comments_to_delete:
        del store[COMMENTS][cid]
    
    del store[USERS][user_id]
    return True


# Category Functions
def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    for existing in store[CATEGORIES].values():
        if existing.get("name") == data.name:
            return {"error": "Category name already exists"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES][record_id] = record
    return _enrich_category(store, record)


def _enrich_category(store: dict[str, Any], category: dict) -> dict:
    enriched = dict(category)
    task_count = sum(1 for t in store[TASKS].values() if t.get("category_id") == category["id"])
    enriched["task_count"] = task_count
    return enriched


def get_categories(
    store: dict[str, Any],
    search: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[CATEGORIES].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    items.sort(key=lambda i: i.get("name", "").lower())
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_category(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[CATEGORIES].get(category_id)
    if not category:
        return None
    return _enrich_category(store, category)


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    record = store[CATEGORIES].get(category_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data and update_data["name"] != record.get("name"):
        for existing in store[CATEGORIES].values():
            if existing["id"] != category_id and existing.get("name") == update_data["name"]:
                return {"error": "Category name already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = _now()
    return _enrich_category(store, record)


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[CATEGORIES]:
        return False
    
    for task in store[TASKS].values():
        if task.get("category_id") == category_id:
            task["category_id"] = None
    
    del store[CATEGORIES][category_id]
    return True


# Comment Functions
def create_comment(store: dict[str, Any], data: CommentCreateRequest) -> dict:
    if data.task_id not in store[TASKS]:
        return {"error": "Task not found"}
    if data.user_id not in store[USERS]:
        return {"error": "User not found"}
    
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[COMMENTS][record_id] = record
    
    task = store[TASKS].get(data.task_id)
    _log_activity(store, "commented", data.task_id, task["title"], data.user_id, "Added a comment")
    
    return _enrich_comment(store, record)


def _enrich_comment(store: dict[str, Any], comment: dict) -> dict:
    enriched = dict(comment)
    enriched["user"] = _get_user_summary(store, comment.get("user_id"))
    return enriched


def get_comments(
    store: dict[str, Any],
    task_id: str,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = [c for c in store[COMMENTS].values() if c.get("task_id") == task_id]
    items.sort(key=lambda i: i.get("created_at", ""), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    enriched = [_enrich_comment(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1,
    }


def delete_comment(store: dict[str, Any], comment_id: str) -> bool:
    if comment_id not in store[COMMENTS]:
        return False
    del store[COMMENTS][comment_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[TASKS].values())
    total = len(tasks)
    
    pending = sum(1 for t in tasks if t.get("status") == "pending")
    in_progress = sum(1 for t in tasks if t.get("status") == "in_progress")
    completed = sum(1 for t in tasks if t.get("status") == "completed")
    overdue = sum(1 for t in tasks if _is_task_overdue(t))
    
    today = date.today()
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    week_end = today + timedelta(days=7)
    
    tasks_due_today = 0
    tasks_due_this_week = 0
    
    for t in tasks:
        if t.get("due_date") and t.get("status") not in ["completed", "cancelled"]:
            due = t["due_date"]
            if isinstance(due, str):
                try:
                    due = datetime.fromisoformat(due.replace("Z", "+00:00"))
                except (ValueError, TypeError):
                    continue
            due_date = due.date() if isinstance(due, datetime) else due
            if due_date == today:
                tasks_due_today += 1
            if today <= due_date <= week_end:
                tasks_due_this_week += 1
    
    completion_rate = (completed / total * 100) if total > 0 else 0.0
    
    completion_times = []
    for t in tasks:
        if t.get("status") == "completed" and t.get("completed_at") and t.get("created_at"):
            completed_at = t["completed_at"]
            created_at = t["created_at"]
            if isinstance(completed_at, datetime) and isinstance(created_at, datetime):
                diff = (completed_at - created_at).total_seconds() / 3600
                completion_times.append(diff)
    
    avg_completion_time = sum(completion_times) / len(completion_times) if completion_times else 0.0
    
    return {
        "total_tasks": total,
        "pending_tasks": pending,
        "in_progress_tasks": in_progress,
        "completed_tasks": completed,
        "overdue_tasks": overdue,
        "tasks_due_today": tasks_due_today,
        "tasks_due_this_week": tasks_due_this_week,
        "completion_rate": round(completion_rate, 2),
        "avg_completion_time_hours": round(avg_completion_time, 2),
    }


def get_recent_activity(store: dict[str, Any], limit: int = 10) -> dict:
    activities = list(store[ACTIVITIES].values())
    activities.sort(key=lambda a: a.get("created_at", ""), reverse=True)
    
    items = []
    for a in activities[:limit]:
        item = {
            "id": a["id"],
            "action": a["action"],
            "task_id": a["task_id"],
            "task_title": a["task_title"],
            "user": _get_user_summary(store, a.get("user_id")),
            "details": a.get("details"),
            "created_at": a["created_at"],
        }
        items.append(item)
    
    return {"items": items}


# Report Functions
def get_workload_report(store: dict[str, Any], date_from: Optional[str] = None, date_to: Optional[str] = None) -> dict:
    tasks = list(store[TASKS].values())
    
    if date_from:
        try:
            from_dt = datetime.fromisoformat(date_from)
            tasks = [t for t in tasks if t.get("created_at") and t["created_at"] >= from_dt]
        except (ValueError, TypeError):
            pass
    
    if date_to:
        try:
            to_dt = datetime.fromisoformat(date_to)
            tasks = [t for t in tasks if t.get("created_at") and t["created_at"] <= to_dt]
        except (ValueError, TypeError):
            pass
    
    user_workloads = []
    for user in store[USERS].values():
        user_tasks = [t for t in tasks if t.get("assignee_id") == user["id"]]
        total_tasks = len(user_tasks)
        pending = sum(1 for t in user_tasks if t.get("status") == "pending")
        in_progress = sum(1 for t in user_tasks if t.get("status") == "in_progress")
        completed = sum(1 for t in user_tasks if t.get("status") == "completed")
        overdue = sum(1 for t in user_tasks if _is_task_overdue(t))
        estimated_hours = sum(t.get("estimated_hours", 0) or 0 for t in user_tasks)
        
        user_workloads.append({
            "user": {
                "id": user["id"],
                "full_name": user["full_name"],
                "email": user["email"],
                "avatar_url": user.get("avatar_url"),
            },
            "total_tasks": total_tasks,
            "pending": pending,
            "in_progress": in_progress,
            "completed": completed,
            "overdue": overdue,
            "estimated_hours": round(estimated_hours, 2),
        })
    
    total_assigned = sum(1 for t in tasks if t.get("assignee_id"))
    total_unassigned = sum(1 for t in tasks if not t.get("assignee_id"))
    
    return {
        "user_workloads": user_workloads,
        "total_assigned": total_assigned,
        "total_unassigned": total_unassigned,
    }


def get_completion_report(store: dict[str, Any], date_from: Optional[str] = None, date_to: Optional[str] = None, group_by: str = "day") -> dict:
    tasks = list(store[TASKS].values())
    
    from_dt = None
    to_dt = None
    
    if date_from:
        try:
            from_dt = datetime.fromisoformat(date_from)
        except (ValueError, TypeError):
            pass
    
    if date_to:
        try:
            to_dt = datetime.fromisoformat(date_to)
        except (ValueError, TypeError):
            pass
    
    if not from_dt:
        from_dt = _now() - timedelta(days=30)
    if not to_dt:
        to_dt = _now()
    
    def get_period_key(dt: datetime) -> str:
        if group_by == "week":
            week_start = dt - timedelta(days=dt.weekday())
            return week_start.strftime("%Y-W%W")
        elif group_by == "month":
            return dt.strftime("%Y-%m")
        else:
            return dt.strftime("%Y-%m-%d")
    
    periods: dict[str, dict[str, int]] = {}
    
    current = from_dt
    while current <= to_dt:
        key = get_period_key(current)
        if key not in periods:
            periods[key] = {"created": 0, "completed": 0}
        if group_by == "week":
            current += timedelta(days=7)
        elif group_by == "month":
            current += timedelta(days=30)
        else:
            current += timedelta(days=1)
    
    total_created = 0
    total_completed = 0
    
    for task in tasks:
        created_at = task.get("created_at")
        if isinstance(created_at, datetime):
            if from_dt <= created_at <= to_dt:
                key = get_period_key(created_at)
                if key not in periods:
                    periods[key] = {"created": 0, "completed": 0}
                periods[key]["created"] += 1
                total_created += 1
        
        completed_at = task.get("completed_at")
        if isinstance(completed_at, datetime):
            if from_dt <= completed_at <= to_dt:
                key = get_period_key(completed_at)
                if key not in periods:
                    periods[key] = {"created": 0, "completed": 0}
                periods[key]["completed"] += 1
                total_completed += 1
    
    data_points = [{"period": k, "created": v["created"], "completed": v["completed"]} for k, v in sorted(periods.items())]
    
    return {
        "data_points": data_points,
        "total_created": total_created,
        "total_completed": total_completed,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[USERS]:
        return
    
    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    now = _now()
    
    store[USERS][user1_id] = {
        "id": user1_id,
        "email": "john.smith@example.com",
        "full_name": "John Smith",
        "avatar_url": None,
        "role": "admin",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[USERS][user2_id] = {
        "id": user2_id,
        "email": "sarah.jones@example.com",
        "full_name": "Sarah Jones",
        "avatar_url": None,
        "role": "manager",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[USERS][user3_id] = {
        "id": user3_id,
        "email": "mike.wilson@example.com",
        "full_name": "Mike Wilson",
        "avatar_url": None,
        "role": "member",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create categories
    cat1_id = str(uuid.uuid4())
    cat2_id = str(uuid.uuid4())
    cat3_id = str(uuid.uuid4())
    
    store[CATEGORIES][cat1_id] = {
        "id": cat1_id,
        "name": "Development",
        "color": "#3B82F6",
        "description": "Software development tasks",
        "created_at": now,
        "updated_at": now,
    }
    
    store[CATEGORIES][cat2_id] = {
        "id": cat2_id,
        "name": "Design",
        "color": "#8B5CF6",
        "description": "UI/UX design tasks",
        "created_at": now,
        "updated_at": now,
    }
    
    store[CATEGORIES][cat3_id] = {
        "id": cat3_id,
        "name": "Documentation",
        "color": "#10B981",
        "description": "Documentation and technical writing",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create tasks
    task1_id = str(uuid.uuid4())
    task2_id = str(uuid.uuid4())
    task3_id = str(uuid.uuid4())
    task4_id = str(uuid.uuid4())
    task5_id = str(uuid.uuid4())
    
    store[TASKS][task1_id] = {
        "id": task1_id,
        "task_number": "TASK-001",
        "title": "Implement user authentication",
        "description": "Set up JWT-based authentication with login and registration endpoints",
        "priority": "high",
        "status": "in_progress",
        "due_date": now + timedelta(days=5),
        "assignee_id": user1_id,
        "category_id": cat1_id,
        "estimated_hours": 16.0,
        "actual_hours": 8.0,
        "tags": ["backend", "security"],
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now,
    }
    
    store[TASKS][task2_id] = {
        "id": task2_id,
        "task_number": "TASK-002",
        "title": "Design dashboard mockups",
        "description": "Create wireframes and high-fidelity mockups for the main dashboard",
        "priority": "medium",
        "status": "completed",
        "due_date": now - timedelta(days=1),
        "assignee_id": user2_id,
        "category_id": cat2_id,
        "estimated_hours": 8.0,
        "actual_hours": 10.0,
        "tags": ["design", "ui"],
        "completed_at": now - timedelta(hours=12),
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(hours=12),
    }
    
    store[TASKS][task3_id] = {
        "id": task3_id,
        "task_number": "TASK-003",
        "title": "Write API documentation",
        "description": "Document all REST API endpoints with examples",
        "priority": "low",
        "status": "pending",
        "due_date": now + timedelta(days=14),
        "assignee_id": user3_id,
        "category_id": cat3_id,
        "estimated_hours": 12.0,
        "actual_hours": None,
        "tags": ["docs", "api"],
        "completed_at": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    store[TASKS][task4_id] = {
        "id": task4_id,
        "task_number": "TASK-004",
        "title": "Fix critical login bug",
        "description": "Users report intermittent login failures on mobile devices",
        "priority": "critical",
        "status": "pending",
        "due_date": now - timedelta(days=2),
        "assignee_id": user1_id,
        "category_id": cat1_id,
        "estimated_hours": 4.0,
        "actual_hours": None,
        "tags": ["bug", "urgent"],
        "completed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3),
    }
    
    store[TASKS][task5_id] = {
        "id": task5_id,
        "task_number": "TASK-005",
        "title": "Update color scheme",
        "description": "Apply new brand colors to all UI components",
        "priority": "medium",
        "status": "on_hold",
        "due_date": now + timedelta(days=21),
        "assignee_id": None,
        "category_id": cat2_id,
        "estimated_hours": 6.0,
        "actual_hours": None,
        "tags": ["design", "branding"],
        "completed_at": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    
    # Create activity logs
    _log_activity(store, "created", task1_id, "Implement user authentication", user1_id)
    _log_activity(store, "created", task2_id, "Design dashboard mockups", user2_id)
    _log_activity(store, "completed", task2_id, "Design dashboard mockups", user2_id)
    _log_activity(store, "created", task3_id, "Write API documentation", user3_id)
    _log_activity(store, "created", task4_id, "Fix critical login bug", user1_id)
    _log_activity(store, "status_changed", task5_id, "Update color scheme", None, "Status changed to on_hold")
    
    # Create comments
    comment1_id = str(uuid.uuid4())
    comment2_id = str(uuid.uuid4())
    
    store[COMMENTS][comment1_id] = {
        "id": comment1_id,
        "task_id": task1_id,
        "user_id": user2_id,
        "content": "Make sure to use bcrypt for password hashing",
        "created_at": now - timedelta(hours=6),
    }
    
    store[COMMENTS][comment2_id] = {
        "id": comment2_id,
        "task_id": task4_id,
        "user_id": user1_id,
        "content": "Investigating the root cause now, seems to be a token refresh issue",
        "created_at": now - timedelta(hours=2),
    }