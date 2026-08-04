import uuid
import re
from datetime import datetime, date, timedelta
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import TaskRequest, TaskUpdate, CategoryRequest, CategoryUpdate

_TASKS_COLLECTION = "tasks"
_CATEGORIES_COLLECTION = "categories"

def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate category_id exists if provided
    if data.category_id:
        if data.category_id not in store[_CATEGORIES_COLLECTION]:
            raise HTTPException(status_code=404, detail="Category not found")
    
    # Validate title is not empty after trim
    if not data.title.strip():
        raise HTTPException(status_code=422, detail="Task title cannot be empty")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title.strip(),
        "description": data.description,
        "completed": False,
        "priority": data.priority,
        "due_date": data.due_date.isoformat() if data.due_date else None,
        "category_id": data.category_id,
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS_COLLECTION][record_id] = record
    
    # Add category_name for response
    if data.category_id and data.category_id in store[_CATEGORIES_COLLECTION]:
        record["category_name"] = store[_CATEGORIES_COLLECTION][data.category_id]["name"]
    else:
        record["category_name"] = None
    
    return record

def get_tasks(store: dict[str, Any], status: str = None, priority: str = None, 
              category_id: str = None, search: str = None, sort_by: str = "created_at", 
              order: str = "desc") -> list[dict]:
    items = list(store[_TASKS_COLLECTION].values())
    
    # Filter by completion status
    if status and status != "all":
        completed = (status == "completed")
        items = [i for i in items if i.get("completed") == completed]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by category_id
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    
    # Search in title and description
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or
                search_lower in str(i.get("description", "") or "").lower()]
    
    # Sort
    def sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return ""
        if isinstance(value, datetime):
            return value.isoformat()
        return str(value)
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    # Add category_name to each task
    for item in items:
        if item.get("category_id") and item["category_id"] in store[_CATEGORIES_COLLECTION]:
            item["category_name"] = store[_CATEGORIES_COLLECTION][item["category_id"]]["name"]
        else:
            item["category_name"] = None
    
    return items

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    # Add category_name
    if task.get("category_id") and task["category_id"] in store[_CATEGORIES_COLLECTION]:
        task["category_name"] = store[_CATEGORIES_COLLECTION][task["category_id"]]["name"]
    else:
        task["category_name"] = None
    
    return task

def update_task(store: dict[str, Any], task_id: str, data: TaskRequest) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    # Validate category_id exists if provided
    if data.category_id:
        if data.category_id not in store[_CATEGORIES_COLLECTION]:
            raise HTTPException(status_code=404, detail="Category not found")
    
    # Validate title is not empty after trim
    if not data.title.strip():
        raise HTTPException(status_code=422, detail="Task title cannot be empty")
    
    # Update fields
    task["title"] = data.title.strip()
    task["description"] = data.description
    task["priority"] = data.priority
    task["due_date"] = data.due_date.isoformat() if data.due_date else None
    task["category_id"] = data.category_id
    task["updated_at"] = datetime.utcnow()
    
    # Add category_name for response
    if data.category_id and data.category_id in store[_CATEGORIES_COLLECTION]:
        task["category_name"] = store[_CATEGORIES_COLLECTION][data.category_id]["name"]
    else:
        task["category_name"] = None
    
    return task

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    del store[_TASKS_COLLECTION][task_id]
    return True

def toggle_task_completion(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    task["completed"] = not task["completed"]
    task["updated_at"] = datetime.utcnow()
    
    # Add category_name for response
    if task.get("category_id") and task["category_id"] in store[_CATEGORIES_COLLECTION]:
        task["category_name"] = store[_CATEGORIES_COLLECTION][task["category_id"]]["name"]
    else:
        task["category_name"] = None
    
    return task

def create_category(store: dict[str, Any], data: CategoryRequest) -> dict:
    # Validate name uniqueness (case-insensitive)
    name_lower = data.name.strip().lower()
    for category in store[_CATEGORIES_COLLECTION].values():
        if category["name"].lower() == name_lower:
            raise HTTPException(status_code=422, detail="Category name already exists")
    
    # Validate color format if provided
    if data.color and not re.match(r'^#[0-9A-Fa-f]{6}$', data.color):
        raise HTTPException(status_code=422, detail="Invalid color format. Use #RRGGBB")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name.strip(),
        "color": data.color,
        "created_at": now,
        "updated_at": now,
    }
    store[_CATEGORIES_COLLECTION][record_id] = record
    
    # Add task_count for response
    record["task_count"] = 0
    
    return record

def get_categories(store: dict[str, Any]) -> list[dict]:
    categories = list(store[_CATEGORIES_COLLECTION].values())
    
    # Add task_count to each category
    for category in categories:
        task_count = sum(1 for task in store[_TASKS_COLLECTION].values() 
                        if task.get("category_id") == category["id"])
        category["task_count"] = task_count
    
    return categories

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[_CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    # Add task_count
    task_count = sum(1 for task in store[_TASKS_COLLECTION].values() 
                    if task.get("category_id") == category_id)
    category["task_count"] = task_count
    
    return category

def update_category(store: dict[str, Any], category_id: str, data: CategoryRequest) -> Optional[dict]:
    category = store[_CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    # Validate name uniqueness if changed (case-insensitive)
    name_lower = data.name.strip().lower()
    if category["name"].lower() != name_lower:
        for cat in store[_CATEGORIES_COLLECTION].values():
            if cat["id"] != category_id and cat["name"].lower() == name_lower:
                raise HTTPException(status_code=422, detail="Category name already exists")
    
    # Validate color format if provided
    if data.color and not re.match(r'^#[0-9A-Fa-f]{6}$', data.color):
        raise HTTPException(status_code=422, detail="Invalid color format. Use #RRGGBB")
    
    # Update fields
    category["name"] = data.name.strip()
    category["color"] = data.color
    category["updated_at"] = datetime.utcnow()
    
    # Add task_count for response
    task_count = sum(1 for task in store[_TASKS_COLLECTION].values() 
                    if task.get("category_id") == category_id)
    category["task_count"] = task_count
    
    return category

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[_CATEGORIES_COLLECTION]:
        return False
    
    # Set category_id to NULL for all associated tasks (cascade update)
    for task in store[_TASKS_COLLECTION].values():
        if task.get("category_id") == category_id:
            task["category_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[_CATEGORIES_COLLECTION][category_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_CATEGORIES_COLLECTION]:
        return  # Already seeded
    
    # Create sample categories
    personal_id = str(uuid.uuid4())
    work_id = str(uuid.uuid4())
    shopping_id = str(uuid.uuid4())
    
    now = datetime.utcnow()
    
    store[_CATEGORIES_COLLECTION][personal_id] = {
        "id": personal_id,
        "name": "Personal",
        "color": "#3B82F6",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CATEGORIES_COLLECTION][work_id] = {
        "id": work_id,
        "name": "Work",
        "color": "#EF4444",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CATEGORIES_COLLECTION][shopping_id] = {
        "id": shopping_id,
        "name": "Shopping",
        "color": "#10B981",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create sample tasks
    today = date.today()
    
    tasks = [
        {
            "title": "Review quarterly reports",
            "description": "Analyze Q3 performance metrics and prepare presentation",
            "priority": "high",
            "due_date": (today + timedelta(days=3)).isoformat(),
            "category_id": work_id,
            "completed": False,
        },
        {
            "title": "Buy groceries",
            "description": "Milk, eggs, bread, vegetables, and fruits",
            "priority": "medium",
            "due_date": (today + timedelta(days=1)).isoformat(),
            "category_id": shopping_id,
            "completed": False,
        },
        {
            "title": "Schedule dentist appointment",
            "description": "Annual checkup and cleaning",
            "priority": "low",
            "due_date": (today + timedelta(days=7)).isoformat(),
            "category_id": personal_id,
            "completed": False,
        },
        {
            "title": "Update project documentation",
            "description": "Add new API endpoints and examples",
            "priority": "medium",
            "due_date": None,
            "category_id": work_id,
            "completed": True,
        },
        {
            "title": "Plan weekend trip",
            "description": "Research destinations and book accommodations",
            "priority": "low",
            "due_date": (today + timedelta(days=10)).isoformat(),
            "category_id": personal_id,
            "completed": False,
        },
    ]
    
    for task_data in tasks:
        task_id = str(uuid.uuid4())
        task = {
            "id": task_id,
            "created_at": now,
            "updated_at": now,
            **task_data,
        }
        store[_TASKS_COLLECTION][task_id] = task