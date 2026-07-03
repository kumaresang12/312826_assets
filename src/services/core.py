import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    TaskCreateRequest, TaskUpdateRequest,
    CategoryCreateRequest, CategoryUpdateRequest
)
from src.database import get_store

# Default user ID for simplified auth (simulating current user)
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _compute_is_overdue(task: dict) -> bool:
    if task.get("completed"):
        return False
    due_date = task.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, datetime):
        return due_date < datetime.utcnow()
    return False


def _get_category_with_count(store: dict[str, Any], category: dict) -> dict:
    task_count = sum(
        1 for t in store["tasks"].values()
        if t.get("category_id") == category["id"]
    )
    return {**category, "task_count": task_count}


def _get_task_with_category(store: dict[str, Any], task: dict) -> dict:
    result = {**task, "is_overdue": _compute_is_overdue(task)}
    category_id = task.get("category_id")
    if category_id and category_id in store["categories"]:
        category = store["categories"][category_id]
        result["category"] = _get_category_with_count(store, category)
    else:
        result["category"] = None
    return result


# User functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    # Check email uniqueness
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower():
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email.lower(),
        "password_hash": _hash_password(data.password),
        "name": data.name,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record

    # Return without password_hash
    return {k: v for k, v in record.items() if k != "password_hash"}


def get_current_user(store: dict[str, Any]) -> Optional[dict]:
    # Get default user for simplified auth
    user = store["users"].get(DEFAULT_USER_ID)
    if user:
        return {k: v for k, v in user.items() if k != "password_hash"}
    return None


def update_current_user(store: dict[str, Any], data: UserUpdateRequest) -> Optional[Union[dict, str]]:
    user = store["users"].get(DEFAULT_USER_ID)
    if not user:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check email uniqueness if changing email
    if "email" in update_data and update_data["email"]:
        new_email = update_data["email"].lower()
        for uid, u in store["users"].items():
            if uid != DEFAULT_USER_ID and u["email"].lower() == new_email:
                return "email_exists"
        update_data["email"] = new_email

    for field, value in update_data.items():
        if value is not None:
            user[field] = value
    user["updated_at"] = datetime.utcnow()

    return {k: v for k, v in user.items() if k != "password_hash"}


# Task functions
def create_task(store: dict[str, Any], data: TaskCreateRequest) -> Union[dict, str]:
    user_id = DEFAULT_USER_ID

    # Validate category if provided
    if data.category_id:
        category = store["categories"].get(data.category_id)
        if not category or category.get("user_id") != user_id:
            return "category_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "title": data.title,
        "description": data.description,
        "completed": False,
        "due_date": data.due_date,
        "priority": data.priority,
        "category_id": data.category_id,
        "created_at": now,
        "updated_at": now,
    }
    store["tasks"][record_id] = record
    return _get_task_with_category(store, record)


def get_tasks(
    store: dict[str, Any],
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    due_date_from: Optional[str] = None,
    due_date_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    limit: int = 20
) -> dict:
    user_id = DEFAULT_USER_ID
    items = [t for t in store["tasks"].values() if t.get("user_id") == user_id]

    # Status filter
    if status == "active":
        items = [t for t in items if not t.get("completed")]
    elif status == "completed":
        items = [t for t in items if t.get("completed")]

    # Priority filter
    if priority:
        items = [t for t in items if t.get("priority") == priority]

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            t for t in items
            if search_lower in str(t.get("title", "")).lower()
            or search_lower in str(t.get("description", "") or "").lower()
        ]

    # Due date filters
    if due_date_from:
        try:
            from_date = datetime.fromisoformat(due_date_from.replace("Z", "+00:00"))
            if from_date.tzinfo:
                from_date = from_date.replace(tzinfo=None)
            items = [
                t for t in items
                if t.get("due_date") and t["due_date"] >= from_date
            ]
        except ValueError:
            pass

    if due_date_to:
        try:
            to_date = datetime.fromisoformat(due_date_to.replace("Z", "+00:00"))
            if to_date.tzinfo:
                to_date = to_date.replace(tzinfo=None)
            items = [
                t for t in items
                if t.get("due_date") and t["due_date"] <= to_date
            ]
        except ValueError:
            pass

    # Validate sort_by
    allowed_sort_fields = ["created_at", "due_date", "priority", "title"]
    if sort_by not in allowed_sort_fields:
        sort_by = "created_at"

    # Sort
    priority_order = {"high": 0, "medium": 1, "low": 2}
    reverse = order == "desc"

    def sort_key(item):
        value = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(value, 1)
        if value is None:
            return "" if not reverse else "zzzzzzzzz"
        if isinstance(value, datetime):
            return value.isoformat()
        return str(value).lower()

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    if page < 1:
        page = 1
    if limit > 100:
        limit = 100

    start = (page - 1) * limit
    paginated = items[start:start + limit]

    # Add computed fields
    result_items = [_get_task_with_category(store, t) for t in paginated]

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit if total > 0 else 1
    }


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    user_id = DEFAULT_USER_ID
    task = store["tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None
    return _get_task_with_category(store, task)


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdateRequest) -> Optional[Union[dict, str]]:
    user_id = DEFAULT_USER_ID
    task = store["tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate category if provided
    if "category_id" in update_data and update_data["category_id"]:
        category = store["categories"].get(update_data["category_id"])
        if not category or category.get("user_id") != user_id:
            return "category_not_found"

    for field, value in update_data.items():
        task[field] = value
    task["updated_at"] = datetime.utcnow()

    return _get_task_with_category(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    user_id = DEFAULT_USER_ID
    task = store["tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return False
    del store["tasks"][task_id]
    return True


def toggle_task_completion(store: dict[str, Any], task_id: str, completed: bool) -> Optional[dict]:
    user_id = DEFAULT_USER_ID
    task = store["tasks"].get(task_id)
    if not task or task.get("user_id") != user_id:
        return None

    task["completed"] = completed
    task["updated_at"] = datetime.utcnow()
    return _get_task_with_category(store, task)


def get_task_stats(store: dict[str, Any]) -> dict:
    user_id = DEFAULT_USER_ID
    tasks = [t for t in store["tasks"].values() if t.get("user_id") == user_id]

    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("completed"))
    active_tasks = total_tasks - completed_tasks

    now = datetime.utcnow()
    today = now.date()
    week_end = today + timedelta(days=7)

    overdue_tasks = sum(
        1 for t in tasks
        if not t.get("completed")
        and t.get("due_date")
        and t["due_date"] < now
    )

    tasks_due_today = sum(
        1 for t in tasks
        if not t.get("completed")
        and t.get("due_date")
        and t["due_date"].date() == today
    )

    tasks_due_this_week = sum(
        1 for t in tasks
        if not t.get("completed")
        and t.get("due_date")
        and today <= t["due_date"].date() <= week_end
    )

    by_priority = {"low": 0, "medium": 0, "high": 0}
    for t in tasks:
        priority = t.get("priority", "medium")
        if priority in by_priority:
            by_priority[priority] += 1

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "active_tasks": active_tasks,
        "overdue_tasks": overdue_tasks,
        "tasks_due_today": tasks_due_today,
        "tasks_due_this_week": tasks_due_this_week,
        "by_priority": by_priority
    }


# Category functions
def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> Union[dict, str]:
    user_id = DEFAULT_USER_ID

    # Check name uniqueness (case-insensitive)
    for cat in store["categories"].values():
        if cat.get("user_id") == user_id and cat["name"].lower() == data.name.lower():
            return "name_exists"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "user_id": user_id,
        "name": data.name,
        "color": data.color,
        "created_at": now,
        "updated_at": now,
    }
    store["categories"][record_id] = record
    return _get_category_with_count(store, record)


def get_categories(store: dict[str, Any]) -> list:
    user_id = DEFAULT_USER_ID
    categories = [
        c for c in store["categories"].values()
        if c.get("user_id") == user_id
    ]
    return [_get_category_with_count(store, c) for c in categories]


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    user_id = DEFAULT_USER_ID
    category = store["categories"].get(category_id)
    if not category or category.get("user_id") != user_id:
        return None
    return _get_category_with_count(store, category)


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[Union[dict, str]]:
    user_id = DEFAULT_USER_ID
    category = store["categories"].get(category_id)
    if not category or category.get("user_id") != user_id:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check name uniqueness if changing name
    if "name" in update_data and update_data["name"]:
        new_name_lower = update_data["name"].lower()
        for cid, cat in store["categories"].items():
            if cid != category_id and cat.get("user_id") == user_id and cat["name"].lower() == new_name_lower:
                return "name_exists"

    for field, value in update_data.items():
        if value is not None:
            category[field] = value
    category["updated_at"] = datetime.utcnow()

    return _get_category_with_count(store, category)


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    user_id = DEFAULT_USER_ID
    category = store["categories"].get(category_id)
    if not category or category.get("user_id") != user_id:
        return False

    # Set category_id to null on associated tasks
    for task in store["tasks"].values():
        if task.get("category_id") == category_id:
            task["category_id"] = None

    del store["categories"][category_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    # Create default user if not exists
    if DEFAULT_USER_ID not in store["users"]:
        now = datetime.utcnow()
        store["users"][DEFAULT_USER_ID] = {
            "id": DEFAULT_USER_ID,
            "email": "demo@example.com",
            "password_hash": _hash_password("password123"),
            "name": "Demo User",
            "created_at": now,
            "updated_at": now,
        }

    # Seed categories if empty
    if not store["categories"]:
        cat1_id = str(uuid.uuid4())
        cat2_id = str(uuid.uuid4())
        cat3_id = str(uuid.uuid4())
        now = datetime.utcnow()

        store["categories"][cat1_id] = {
            "id": cat1_id,
            "user_id": DEFAULT_USER_ID,
            "name": "Work",
            "color": "#EF4444",
            "created_at": now,
            "updated_at": now,
        }
        store["categories"][cat2_id] = {
            "id": cat2_id,
            "user_id": DEFAULT_USER_ID,
            "name": "Personal",
            "color": "#10B981",
            "created_at": now,
            "updated_at": now,
        }
        store["categories"][cat3_id] = {
            "id": cat3_id,
            "user_id": DEFAULT_USER_ID,
            "name": "Shopping",
            "color": "#F59E0B",
            "created_at": now,
            "updated_at": now,
        }

        # Seed tasks if empty
        if not store["tasks"]:
            today = datetime.utcnow()
            tomorrow = today + timedelta(days=1)
            next_week = today + timedelta(days=7)
            yesterday = today - timedelta(days=1)

            tasks_data = [
                {
                    "title": "Complete project proposal",
                    "description": "Draft and finalize the Q4 project proposal for the marketing team",
                    "priority": "high",
                    "due_date": tomorrow,
                    "category_id": cat1_id,
                    "completed": False,
                },
                {
                    "title": "Review pull requests",
                    "description": "Review and merge pending PRs from the development team",
                    "priority": "medium",
                    "due_date": today,
                    "category_id": cat1_id,
                    "completed": False,
                },
                {
                    "title": "Schedule dentist appointment",
                    "description": "Call the dental clinic for a routine checkup",
                    "priority": "low",
                    "due_date": next_week,
                    "category_id": cat2_id,
                    "completed": False,
                },
                {
                    "title": "Buy groceries",
                    "description": "Milk, eggs, bread, vegetables, and fruits",
                    "priority": "medium",
                    "due_date": yesterday,
                    "category_id": cat3_id,
                    "completed": False,
                },
                {
                    "title": "Prepare meeting notes",
                    "description": "Prepare notes for the weekly team standup",
                    "priority": "high",
                    "due_date": today,
                    "category_id": cat1_id,
                    "completed": True,
                },
            ]

            for task_data in tasks_data:
                task_id = str(uuid.uuid4())
                now = datetime.utcnow()
                store["tasks"][task_id] = {
                    "id": task_id,
                    "user_id": DEFAULT_USER_ID,
                    "title": task_data["title"],
                    "description": task_data["description"],
                    "completed": task_data["completed"],
                    "due_date": task_data["due_date"],
                    "priority": task_data["priority"],
                    "category_id": task_data["category_id"],
                    "created_at": now,
                    "updated_at": now,
                }