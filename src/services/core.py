import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    TaskCreate, TaskUpdate,
    CategoryCreate, CategoryUpdate,
    TasksByPriority
)
from src.database import get_store

TASKS_COLLECTION = "tasks"
CATEGORIES_COLLECTION = "categories"

PRIORITY_ORDER = {"high": 0, "medium": 1, "low": 2}


def _get_category_info(store: dict[str, Any], category_id: Optional[str]) -> tuple[Optional[str], Optional[str]]:
    """Get category name and color for a given category_id."""
    if not category_id:
        return None, None
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if category:
        return category["name"], category["color"]
    return None, None


def _compute_is_overdue(task: dict) -> bool:
    """Compute if a task is overdue."""
    if task.get("completed"):
        return False
    due_date = task.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to a task."""
    category_name, category_color = _get_category_info(store, task.get("category_id"))
    return {
        **task,
        "category_name": category_name,
        "category_color": category_color,
        "is_overdue": _compute_is_overdue(task)
    }


def _count_tasks_for_category(store: dict[str, Any], category_id: str) -> int:
    """Count tasks belonging to a category."""
    return sum(
        1 for task in store[TASKS_COLLECTION].values()
        if task.get("category_id") == category_id
    )


# Task CRUD operations
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    """Create a new task."""
    # Validate category exists if provided
    if data.category_id and data.category_id not in store[CATEGORIES_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "text": data.text,
        "completed": False,
        "category_id": data.category_id,
        "priority": data.priority,
        "due_date": data.due_date,
        "created_at": now,
        "updated_at": now,
    }
    store[TASKS_COLLECTION][record_id] = record
    return _enrich_task(store, record)


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Get a single task by ID."""
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    return _enrich_task(store, task)


def get_tasks(
    store: dict[str, Any],
    search: Optional[str] = None,
    completed: Optional[bool] = None,
    category_id: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc"
) -> list[dict]:
    """Get all tasks with optional filtering and sorting."""
    tasks = list(store[TASKS_COLLECTION].values())
    
    # Filter by search text
    if search:
        search_lower = search.lower()
        tasks = [t for t in tasks if search_lower in t.get("text", "").lower()]
    
    # Filter by completion status
    if completed is not None:
        tasks = [t for t in tasks if t.get("completed") == completed]
    
    # Filter by category
    if category_id:
        tasks = [t for t in tasks if t.get("category_id") == category_id]
    
    # Filter by priority
    if priority:
        tasks = [t for t in tasks if t.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        tasks.sort(key=lambda t: PRIORITY_ORDER.get(t.get("priority", "medium"), 1), reverse=not reverse)
    elif sort_by == "due_date":
        def due_date_key(t):
            dd = t.get("due_date")
            if dd is None:
                return date.max if reverse else date.min
            if isinstance(dd, str):
                return date.fromisoformat(dd)
            return dd
        tasks.sort(key=due_date_key, reverse=reverse)
    else:
        tasks.sort(key=lambda t: t.get(sort_by) or datetime.min, reverse=reverse)
    
    return [_enrich_task(store, t) for t in tasks]


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[Any]:
    """Update a task."""
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate category if being updated
    if "category_id" in update_data and update_data["category_id"] is not None:
        if update_data["category_id"] not in store[CATEGORIES_COLLECTION]:
            return "category_not_found"
    
    for field, value in update_data.items():
        task[field] = value
    
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    """Delete a task."""
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True


def toggle_task_completion(store: dict[str, Any], task_id: str) -> Optional[dict]:
    """Toggle the completion status of a task."""
    task = store[TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    task["completed"] = not task.get("completed", False)
    task["updated_at"] = datetime.utcnow()
    return _enrich_task(store, task)


def get_task_stats(store: dict[str, Any]) -> dict:
    """Get task statistics."""
    tasks = list(store[TASKS_COLLECTION].values())
    total = len(tasks)
    completed = sum(1 for t in tasks if t.get("completed"))
    pending = total - completed
    
    overdue = sum(1 for t in tasks if _compute_is_overdue(t))
    
    by_priority = {"low": 0, "medium": 0, "high": 0}
    for task in tasks:
        priority = task.get("priority", "medium")
        if priority in by_priority:
            by_priority[priority] += 1
    
    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "pending_tasks": pending,
        "overdue_tasks": overdue,
        "tasks_by_priority": TasksByPriority(**by_priority)
    }


# Category CRUD operations
def create_category(store: dict[str, Any], data: CategoryCreate) -> Optional[dict]:
    """Create a new category."""
    # Check for duplicate name
    for cat in store[CATEGORIES_COLLECTION].values():
        if cat["name"] == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "color": data.color,
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES_COLLECTION][record_id] = record
    
    return {
        **record,
        "task_count": 0
    }


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    """Get a single category by ID."""
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    return {
        **category,
        "task_count": _count_tasks_for_category(store, category_id)
    }


def get_categories(store: dict[str, Any]) -> list[dict]:
    """Get all categories."""
    categories = list(store[CATEGORIES_COLLECTION].values())
    return [
        {
            **cat,
            "task_count": _count_tasks_for_category(store, cat["id"])
        }
        for cat in categories
    ]


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[Any]:
    """Update a category."""
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for cat_id, cat in store[CATEGORIES_COLLECTION].items():
            if cat_id != category_id and cat["name"] == update_data["name"]:
                return "duplicate_name"
    
    for field, value in update_data.items():
        category[field] = value
    
    category["updated_at"] = datetime.utcnow()
    
    return {
        **category,
        "task_count": _count_tasks_for_category(store, category_id)
    }


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    """Delete a category and set category_id to None for all related tasks."""
    if category_id not in store[CATEGORIES_COLLECTION]:
        return False
    
    # Set category_id to None for all tasks with this category
    for task in store[TASKS_COLLECTION].values():
        if task.get("category_id") == category_id:
            task["category_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[CATEGORIES_COLLECTION][category_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CATEGORIES_COLLECTION]:
        return  # Already seeded
    
    # Create sample categories
    cat1 = create_category(store, CategoryCreate(name="Work", color="#3B82F6"))
    cat2 = create_category(store, CategoryCreate(name="Personal", color="#10B981"))
    cat3 = create_category(store, CategoryCreate(name="Shopping", color="#F59E0B"))
    
    today = date.today()
    
    # Create sample tasks
    create_task(store, TaskCreate(
        text="Complete quarterly report",
        category_id=cat1["id"] if cat1 else None,
        priority="high",
        due_date=today + timedelta(days=3)
    ))
    
    create_task(store, TaskCreate(
        text="Review project proposal",
        category_id=cat1["id"] if cat1 else None,
        priority="medium",
        due_date=today + timedelta(days=7)
    ))
    
    create_task(store, TaskCreate(
        text="Schedule dentist appointment",
        category_id=cat2["id"] if cat2 else None,
        priority="low",
        due_date=today + timedelta(days=14)
    ))
    
    create_task(store, TaskCreate(
        text="Buy groceries",
        category_id=cat3["id"] if cat3 else None,
        priority="medium",
        due_date=today + timedelta(days=1)
    ))
    
    # Create an overdue task
    overdue_task = create_task(store, TaskCreate(
        text="Pay electricity bill",
        category_id=cat2["id"] if cat2 else None,
        priority="high",
        due_date=today - timedelta(days=2)
    ))