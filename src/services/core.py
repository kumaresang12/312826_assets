import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import TaskRequest, TaskUpdate, CategoryRequest, CategoryUpdate, SettingsRequest

# Collection names
TASKS_COLLECTION = "tasks"
CATEGORIES_COLLECTION = "categories"
SETTINGS_COLLECTION = "settings"

def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate category exists if provided
    if data.category_id:
        category = store[CATEGORIES_COLLECTION].get(data.category_id)
        if not category:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Category not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get default priority from settings if not provided
    if not hasattr(data, 'priority') or data.priority is None:
        settings = get_settings(store)
        priority = settings["default_priority"]
    else:
        priority = data.priority
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "due_date": data.due_date.isoformat() + "Z" if data.due_date else None,
        "priority": priority,
        "status": "pending",
        "category_id": data.category_id,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    # Add computed fields
    record = _add_computed_task_fields(store, record)
    
    store[TASKS_COLLECTION][record_id] = record
    return record

def get_tasks(store: dict[str, Any], status: str = None, category_id: str = None, 
              priority: str = None, search: str = None, sort_by: str = "created_at", 
              order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TASKS_COLLECTION].values())
    
    # Add computed fields to all items
    items = [_add_computed_task_fields(store, item) for item in items]
    
    # Apply filters
    if search:
        search_lower = search.lower()
        items = [item for item in items 
                if search_lower in str(item.get("title", "")).lower() or 
                   search_lower in str(item.get("description", "")).lower()]
    
    if status:
        items = [item for item in items if item.get("status") == status]
    
    if category_id:
        items = [item for item in items if item.get("category_id") == category_id]
    
    if priority:
        items = [item for item in items if item.get("priority") == priority]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "priority":
        priority_order = {"low": 0, "medium": 1, "high": 2, "urgent": 3}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "medium"), 1), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "tasks": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[TASKS_COLLECTION].get(task_id)
    if task:
        task = _add_computed_task_fields(store, task)
    return task

def update_task(store: dict[str, Any], task_id: str, data: TaskRequest) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # Validate category exists if provided
    if data.category_id:
        category = store[CATEGORIES_COLLECTION].get(data.category_id)
        if not category:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Category not found")
    
    # Update fields
    record["title"] = data.title
    record["description"] = data.description
    record["due_date"] = data.due_date.isoformat() + "Z" if data.due_date else None
    record["priority"] = data.priority
    record["category_id"] = data.category_id
    record["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    # Add computed fields
    record = _add_computed_task_fields(store, record)
    
    return record

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[TASKS_COLLECTION]:
        return False
    del store[TASKS_COLLECTION][task_id]
    return True

def complete_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    if record["status"] == "completed":
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="Task is already completed")
    
    record["status"] = "completed"
    record["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    # Add computed fields
    record = _add_computed_task_fields(store, record)
    
    return record

def create_category(store: dict[str, Any], data: CategoryRequest) -> dict:
    # Check for unique name (case-insensitive)
    existing = [cat for cat in store[CATEGORIES_COLLECTION].values() 
                if cat["name"].lower() == data.name.lower()]
    if existing:
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="Category name already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "color": data.color,
        "created_at": now.isoformat() + "Z",
        "updated_at": now.isoformat() + "Z",
    }
    
    # Add computed fields
    record = _add_computed_category_fields(store, record)
    
    store[CATEGORIES_COLLECTION][record_id] = record
    return record

def get_categories(store: dict[str, Any], search: str = None) -> list:
    items = list(store[CATEGORIES_COLLECTION].values())
    
    # Add computed fields
    items = [_add_computed_category_fields(store, item) for item in items]
    
    # Apply search filter
    if search:
        search_lower = search.lower()
        items = [item for item in items if search_lower in str(item.get("name", "")).lower()]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    return items

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[CATEGORIES_COLLECTION].get(category_id)
    if category:
        category = _add_computed_category_fields(store, category)
    return category

def update_category(store: dict[str, Any], category_id: str, data: CategoryRequest) -> Optional[dict]:
    record = store[CATEGORIES_COLLECTION].get(category_id)
    if not record:
        return None
    
    # Check for unique name (case-insensitive) if name changed
    if data.name.lower() != record["name"].lower():
        existing = [cat for cat in store[CATEGORIES_COLLECTION].values() 
                    if cat["name"].lower() == data.name.lower() and cat["id"] != category_id]
        if existing:
            from fastapi import HTTPException
            raise HTTPException(status_code=400, detail="Category name already exists")
    
    # Update fields
    record["name"] = data.name
    record["description"] = data.description
    record["color"] = data.color
    record["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    # Add computed fields
    record = _add_computed_category_fields(store, record)
    
    return record

def delete_category(store: dict[str, Any], category_id: str) -> str:
    if category_id not in store[CATEGORIES_COLLECTION]:
        return "not_found"
    
    # Check if category has active (non-archived) tasks
    active_tasks = [task for task in store[TASKS_COLLECTION].values() 
                   if task.get("category_id") == category_id and task.get("status") != "archived"]
    
    if active_tasks:
        return "has_tasks"
    
    # Set category_id to NULL for all referencing tasks
    for task in store[TASKS_COLLECTION].values():
        if task.get("category_id") == category_id:
            task["category_id"] = None
            task["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    del store[CATEGORIES_COLLECTION][category_id]
    return "success"

def get_settings(store: dict[str, Any]) -> dict:
    # Settings is a singleton - get the first (and only) record
    if store[SETTINGS_COLLECTION]:
        return list(store[SETTINGS_COLLECTION].values())[0]
    
    # Create default settings if none exist
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "default_priority": "medium",
        "auto_archive_completed": False,
        "archive_after_days": 30,
        "notifications_enabled": True,
        "theme": "auto",
        "updated_at": now.isoformat() + "Z",
    }
    
    store[SETTINGS_COLLECTION][record_id] = record
    return record

def update_settings(store: dict[str, Any], data: SettingsRequest) -> dict:
    settings = get_settings(store)
    
    # Update only provided fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        settings[field] = value
    
    settings["updated_at"] = datetime.utcnow().isoformat() + "Z"
    
    return settings

def _add_computed_task_fields(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to a task record."""
    # Add category_name
    if task.get("category_id"):
        category = store[CATEGORIES_COLLECTION].get(task["category_id"])
        task["category_name"] = category["name"] if category else None
    else:
        task["category_name"] = None
    
    # Add is_overdue
    if task.get("due_date") and task.get("status") != "completed":
        due_date = datetime.fromisoformat(task["due_date"].rstrip("Z"))
        task["is_overdue"] = due_date < datetime.utcnow()
    else:
        task["is_overdue"] = False
    
    return task

def _add_computed_category_fields(store: dict[str, Any], category: dict) -> dict:
    """Add computed fields to a category record."""
    # Add task_count (count of non-archived tasks)
    task_count = len([task for task in store[TASKS_COLLECTION].values()
                     if task.get("category_id") == category["id"] and task.get("status") != "archived"])
    category["task_count"] = task_count
    
    return category

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    # Seed categories first
    if not store[CATEGORIES_COLLECTION]:
        categories_data = [
            {"name": "Work", "description": "Work-related tasks", "color": "#3B82F6"},
            {"name": "Personal", "description": "Personal tasks and errands", "color": "#10B981"},
            {"name": "Shopping", "description": "Shopping lists and purchases", "color": "#F59E0B"},
        ]
        
        for cat_data in categories_data:
            create_category(store, CategoryRequest(**cat_data))
    
    # Seed tasks
    if not store[TASKS_COLLECTION]:
        # Get the work category ID for some tasks
        work_category = next((cat for cat in store[CATEGORIES_COLLECTION].values() if cat["name"] == "Work"), None)
        personal_category = next((cat for cat in store[CATEGORIES_COLLECTION].values() if cat["name"] == "Personal"), None)
        
        today = datetime.utcnow()
        tasks_data = [
            {
                "title": "Complete project proposal",
                "description": "Write and submit the Q4 project proposal document",
                "due_date": today + timedelta(days=3),
                "priority": "high",
                "category_id": work_category["id"] if work_category else None
            },
            {
                "title": "Review team performance",
                "description": "Conduct quarterly performance reviews for team members",
                "due_date": today + timedelta(days=7),
                "priority": "medium",
                "category_id": work_category["id"] if work_category else None
            },
            {
                "title": "Schedule dentist appointment",
                "description": "Book routine dental checkup and cleaning",
                "priority": "low",
                "category_id": personal_category["id"] if personal_category else None
            },
            {
                "title": "Prepare presentation slides",
                "description": "Create slides for Monday's client presentation",
                "due_date": today + timedelta(days=1),
                "priority": "urgent",
                "category_id": work_category["id"] if work_category else None
            },
        ]
        
        for task_data in tasks_data:
            create_task(store, TaskRequest(**task_data))
    
    # Seed settings (will create default if none exist)
    get_settings(store)