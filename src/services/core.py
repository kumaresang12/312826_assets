import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List, Literal
from fastapi import HTTPException
from src.schemas import TaskCreate, TaskUpdate, CategoryCreate, CategoryUpdate
from src.database import get_store

_TASKS_COLLECTION = "tasks"
_CATEGORIES_COLLECTION = "categories"

# Task functions
def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    # Validate category exists if provided
    if data.category_id:
        category = store[_CATEGORIES_COLLECTION].get(data.category_id)
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
    
    task_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    task = {
        "id": task_id,
        "title": data.title.strip(),
        "description": data.description,
        "priority": data.priority,
        "due_date": data.due_date.isoformat() if data.due_date else None,
        "completed": False,
        "category_id": data.category_id,
        "created_at": now,
        "updated_at": now,
        "completed_at": None
    }
    
    store[_TASKS_COLLECTION][task_id] = task
    return _enrich_task(store, task)

def get_tasks(
    store: dict[str, Any],
    status: Optional[Literal["completed", "pending", "all"]] = None,
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH"]] = None,
    sort_by: Optional[str] = None,
    order: Optional[str] = None
) -> List[dict]:
    tasks = list(store[_TASKS_COLLECTION].values())
    
    # Filter by status
    if status == "completed":
        tasks = [t for t in tasks if t["completed"]]
    elif status == "pending":
        tasks = [t for t in tasks if not t["completed"]]
    # status == "all" or None: return all tasks
    
    # Filter by priority
    if priority:
        tasks = [t for t in tasks if t["priority"] == priority]
    
    # Sort
    if not sort_by:
        sort_by = "created_at"
    if not order:
        order = "desc"
    
    reverse = (order == "desc")
    
    def sort_key(task):
        value = task.get(sort_by)
        if sort_by in ["created_at", "updated_at", "completed_at"]:
            return value or datetime.min
        elif sort_by == "due_date":
            if value:
                return datetime.fromisoformat(value).date()
            return date.max
        elif sort_by == "priority":
            priority_order = {"LOW": 1, "MEDIUM": 2, "HIGH": 3}
            return priority_order.get(value, 0)
        else:
            return str(value or "")
    
    tasks.sort(key=sort_key, reverse=reverse)
    
    # Enrich with category names
    return [_enrich_task(store, task) for task in tasks]

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    return _enrich_task(store, task) if task else None

def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if not task:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate category exists if being updated
    if "category_id" in update_data and update_data["category_id"]:
        category = store[_CATEGORIES_COLLECTION].get(update_data["category_id"])
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
    
    # Update fields
    for field, value in update_data.items():
        if field == "title" and value:
            task[field] = value.strip()
        elif field == "due_date":
            task[field] = value.isoformat() if value else None
        else:
            task[field] = value
    
    task["updated_at"] = datetime.utcnow()
    
    # Handle completion status change
    if "completed" in update_data:
        if update_data["completed"]:
            task["completed_at"] = datetime.utcnow()
        else:
            task["completed_at"] = None
    
    return _enrich_task(store, task)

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
    
    if task["completed"]:
        task["completed_at"] = datetime.utcnow()
    else:
        task["completed_at"] = None
    
    return _enrich_task(store, task)

# Category functions
def create_category(store: dict[str, Any], data: CategoryCreate) -> dict:
    # Check for unique name (case-insensitive)
    name_lower = data.name.strip().lower()
    for category in store[_CATEGORIES_COLLECTION].values():
        if category["name"].lower() == name_lower:
            raise HTTPException(status_code=400, detail="Category name already exists")
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    category = {
        "id": category_id,
        "name": data.name.strip(),
        "color": data.color,
        "created_at": now,
        "updated_at": now
    }
    
    store[_CATEGORIES_COLLECTION][category_id] = category
    return _enrich_category(store, category)

def get_categories(store: dict[str, Any]) -> List[dict]:
    categories = list(store[_CATEGORIES_COLLECTION].values())
    categories.sort(key=lambda c: c["name"].lower())
    return [_enrich_category(store, category) for category in categories]

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[_CATEGORIES_COLLECTION].get(category_id)
    return _enrich_category(store, category) if category else None

def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    category = store[_CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for unique name if being updated
    if "name" in update_data:
        name_lower = update_data["name"].strip().lower()
        for cid, cat in store[_CATEGORIES_COLLECTION].items():
            if cid != category_id and cat["name"].lower() == name_lower:
                raise HTTPException(status_code=400, detail="Category name already exists")
        category["name"] = update_data["name"].strip()
    
    if "color" in update_data:
        category["color"] = update_data["color"]
    
    category["updated_at"] = datetime.utcnow()
    return _enrich_category(store, category)

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[_CATEGORIES_COLLECTION]:
        return False
    
    # Set category_id to None for all associated tasks
    for task in store[_TASKS_COLLECTION].values():
        if task.get("category_id") == category_id:
            task["category_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[_CATEGORIES_COLLECTION][category_id]
    return True

# Helper functions
def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add category_name to task response"""
    enriched = task.copy()
    category_id = task.get("category_id")
    if category_id:
        category = store[_CATEGORIES_COLLECTION].get(category_id)
        enriched["category_name"] = category["name"] if category else None
    else:
        enriched["category_name"] = None
    return enriched

def _enrich_category(store: dict[str, Any], category: dict) -> dict:
    """Add task_count to category response"""
    enriched = category.copy()
    task_count = sum(1 for task in store[_TASKS_COLLECTION].values() 
                    if task.get("category_id") == category["id"])
    enriched["task_count"] = task_count
    return enriched

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed categories first
    if not store[_CATEGORIES_COLLECTION]:
        work_category = create_category(store, CategoryCreate(name="Work", color="#3B82F6"))
        personal_category = create_category(store, CategoryCreate(name="Personal", color="#10B981"))
        shopping_category = create_category(store, CategoryCreate(name="Shopping", color="#F59E0B"))
        
        # Seed tasks
        today = date.today()
        
        create_task(store, TaskCreate(
            title="Complete project proposal",
            description="Finish the Q4 project proposal for client presentation",
            priority="HIGH",
            due_date=today + timedelta(days=3),
            category_id=work_category["id"]
        ))
        
        create_task(store, TaskCreate(
            title="Schedule dentist appointment",
            description="Book routine dental checkup",
            priority="MEDIUM",
            due_date=today + timedelta(days=7),
            category_id=personal_category["id"]
        ))
        
        create_task(store, TaskCreate(
            title="Buy groceries",
            description="Milk, bread, eggs, vegetables",
            priority="LOW",
            due_date=today + timedelta(days=1),
            category_id=shopping_category["id"]
        ))
        
        create_task(store, TaskCreate(
            title="Review team performance",
            description="Quarterly review meeting with team members",
            priority="HIGH",
            due_date=today + timedelta(days=5),
            category_id=work_category["id"]
        ))
        
        create_task(store, TaskCreate(
            title="Plan weekend trip",
            description="Research destinations and book accommodations",
            priority="MEDIUM",
            category_id=personal_category["id"]
        ))