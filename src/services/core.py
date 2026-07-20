import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import TaskRequest, CategoryRequest, ProfileRequest
from src.database import get_store

_TASKS_COLLECTION = "tasks"
_CATEGORIES_COLLECTION = "categories"
_PROFILES_COLLECTION = "profiles"

def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate category exists if provided
    if data.category_id:
        if data.category_id not in store[_CATEGORIES_COLLECTION]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Category not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS_COLLECTION][record_id] = record
    
    # Add computed fields
    return _enrich_task(store, record)

def get_tasks(store: dict[str, Any], status: str = None, category_id: str = None,
              priority: str = None, search: str = None, sort_by: str = "created_at",
              order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TASKS_COLLECTION].values())
    
    # Apply filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                search_lower in str(i.get("title", "")).lower() or
                search_lower in str(i.get("description", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    sort_key = lambda i: i.get(sort_by) or ""
    if sort_by in ["created_at", "updated_at", "due_date"]:
        sort_key = lambda i: i.get(sort_by) or datetime.min
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched_tasks = [_enrich_task(store, task) for task in paginated]
    
    return {
        "tasks": enriched_tasks,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    return _enrich_task(store, record)

def update_task(store: dict[str, Any], task_id: str, data: TaskRequest) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    # Validate category exists if being changed
    if data.category_id and data.category_id != record.get("category_id"):
        if data.category_id not in store[_CATEGORIES_COLLECTION]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Category not found")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_task(store, record)

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    del store[_TASKS_COLLECTION][task_id]
    return True

def _enrich_task(store: dict[str, Any], task: dict) -> dict:
    """Add computed fields to task"""
    enriched = task.copy()
    
    # Add category_name
    if task.get("category_id"):
        category = store[_CATEGORIES_COLLECTION].get(task["category_id"])
        enriched["category_name"] = category.get("name") if category else None
    else:
        enriched["category_name"] = None
    
    # Add is_overdue
    due_date = task.get("due_date")
    is_overdue = False
    if due_date and task.get("status") != "completed":
        if isinstance(due_date, datetime):
            is_overdue = due_date.date() < date.today()
        elif isinstance(due_date, str):
            try:
                due_dt = datetime.fromisoformat(due_date.replace('Z', '+00:00'))
                is_overdue = due_dt.date() < date.today()
            except:
                pass
    enriched["is_overdue"] = is_overdue
    
    return enriched

def create_category(store: dict[str, Any], data: CategoryRequest) -> dict:
    # Check for unique name
    for category in store[_CATEGORIES_COLLECTION].values():
        if category.get("name") == data.name:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Category name must be unique")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_CATEGORIES_COLLECTION][record_id] = record
    
    return _enrich_category(store, record)

def get_categories(store: dict[str, Any]) -> list[dict]:
    categories = list(store[_CATEGORIES_COLLECTION].values())
    return [_enrich_category(store, category) for category in categories]

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    record = store[_CATEGORIES_COLLECTION].get(category_id)
    if not record:
        return None
    return _enrich_category(store, record)

def update_category(store: dict[str, Any], category_id: str, data: CategoryRequest) -> Optional[dict]:
    record = store[_CATEGORIES_COLLECTION].get(category_id)
    if not record:
        return None
    
    # Check for unique name if changing
    if data.name != record.get("name"):
        for cat_id, category in store[_CATEGORIES_COLLECTION].items():
            if cat_id != category_id and category.get("name") == data.name:
                from fastapi import HTTPException
                raise HTTPException(status_code=422, detail="Category name must be unique")
    
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_category(store, record)

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[_CATEGORIES_COLLECTION]:
        return False
    
    # Cascade update: set category_id=None for related tasks
    for task in store[_TASKS_COLLECTION].values():
        if task.get("category_id") == category_id:
            task["category_id"] = None
            task["updated_at"] = datetime.utcnow()
    
    del store[_CATEGORIES_COLLECTION][category_id]
    return True

def _enrich_category(store: dict[str, Any], category: dict) -> dict:
    """Add computed fields to category"""
    enriched = category.copy()
    
    # Count related tasks
    task_count = sum(1 for task in store[_TASKS_COLLECTION].values() 
                    if task.get("category_id") == category["id"])
    enriched["task_count"] = task_count
    
    return enriched

def get_profile(store: dict[str, Any]) -> dict:
    # Get or create default profile
    profiles = list(store[_PROFILES_COLLECTION].values())
    if profiles:
        profile = profiles[0]  # Single user system
    else:
        # Create default profile
        profile_data = ProfileRequest(
            name="User",
            email="user@example.com",
            timezone="UTC",
            theme="light",
            notifications_enabled=True
        )
        profile = create_profile(store, profile_data)
    
    return _enrich_profile(store, profile)

def update_profile(store: dict[str, Any], data: ProfileRequest) -> dict:
    profiles = list(store[_PROFILES_COLLECTION].values())
    if profiles:
        profile = profiles[0]
        for field, value in data.model_dump().items():
            profile[field] = value
        profile["updated_at"] = datetime.utcnow()
    else:
        profile = create_profile(store, data)
    
    return _enrich_profile(store, profile)

def create_profile(store: dict[str, Any], data: ProfileRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PROFILES_COLLECTION][record_id] = record
    return record

def _enrich_profile(store: dict[str, Any], profile: dict) -> dict:
    """Add computed fields to profile"""
    enriched = profile.copy()
    
    # Count tasks
    tasks = list(store[_TASKS_COLLECTION].values())
    total_tasks = len(tasks)
    completed_tasks = sum(1 for task in tasks if task.get("status") == "completed")
    
    enriched["total_tasks"] = total_tasks
    enriched["completed_tasks"] = completed_tasks
    
    return enriched

def get_stats(store: dict[str, Any]) -> dict:
    tasks = list(store[_TASKS_COLLECTION].values())
    categories = list(store[_CATEGORIES_COLLECTION].values())
    
    total_tasks = len(tasks)
    pending_tasks = sum(1 for task in tasks if task.get("status") == "pending")
    completed_tasks = sum(1 for task in tasks if task.get("status") == "completed")
    
    # Count overdue tasks
    today = date.today()
    overdue_tasks = 0
    for task in tasks:
        due_date = task.get("due_date")
        if due_date and task.get("status") != "completed":
            if isinstance(due_date, datetime):
                if due_date.date() < today:
                    overdue_tasks += 1
            elif isinstance(due_date, str):
                try:
                    due_dt = datetime.fromisoformat(due_date.replace('Z', '+00:00'))
                    if due_dt.date() < today:
                        overdue_tasks += 1
                except:
                    pass
    
    # Calculate completion rate
    completion_rate = 0.0
    if total_tasks > 0:
        completion_rate = (completed_tasks / total_tasks) * 100
    
    # Category breakdown
    category_breakdown = []
    category_task_counts = {}
    
    for task in tasks:
        category_id = task.get("category_id")
        if category_id:
            category_task_counts[category_id] = category_task_counts.get(category_id, 0) + 1
    
    # Add uncategorized tasks
    uncategorized_count = sum(1 for task in tasks if not task.get("category_id"))
    if uncategorized_count > 0:
        category_breakdown.append({
            "category_name": "Uncategorized",
            "task_count": uncategorized_count
        })
    
    # Add categorized tasks
    for category in categories:
        count = category_task_counts.get(category["id"], 0)
        if count > 0:
            category_breakdown.append({
                "category_name": category["name"],
                "task_count": count
            })
    
    return {
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "overdue_tasks": overdue_tasks,
        "completion_rate": round(completion_rate, 2),
        "category_breakdown": category_breakdown
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed categories
    if not store[_CATEGORIES_COLLECTION]:
        from datetime import timedelta
        
        categories_data = [
            {"name": "Work", "color": "#3B82F6", "description": "Work-related tasks"},
            {"name": "Personal", "color": "#10B981", "description": "Personal tasks and activities"},
            {"name": "Shopping", "color": "#F59E0B", "description": "Shopping and errands"},
            {"name": "Health", "color": "#EF4444", "description": "Health and fitness tasks"}
        ]
        
        category_ids = []
        for cat_data in categories_data:
            category_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": category_id,
                **cat_data,
                "created_at": now,
                "updated_at": now,
            }
            store[_CATEGORIES_COLLECTION][category_id] = record
            category_ids.append(category_id)
        
        # Seed tasks
        tasks_data = [
            {
                "title": "Complete project proposal",
                "description": "Draft and finalize the Q1 project proposal document",
                "category_id": category_ids[0],  # Work
                "priority": "high",
                "status": "pending",
                "due_date": datetime.utcnow() + timedelta(days=3)
            },
            {
                "title": "Review team feedback",
                "description": "Go through the feedback received from the development team",
                "category_id": category_ids[0],  # Work
                "priority": "medium",
                "status": "completed",
                "due_date": None
            },
            {
                "title": "Buy groceries",
                "description": "Weekly grocery shopping including fruits and vegetables",
                "category_id": category_ids[2],  # Shopping
                "priority": "medium",
                "status": "pending",
                "due_date": datetime.utcnow() + timedelta(days=1)
            },
            {
                "title": "Schedule doctor appointment",
                "description": "Book annual health checkup appointment",
                "category_id": category_ids[3],  # Health
                "priority": "low",
                "status": "pending",
                "due_date": datetime.utcnow() + timedelta(days=7)
            },
            {
                "title": "Plan weekend trip",
                "description": "Research and plan weekend getaway destinations",
                "category_id": category_ids[1],  # Personal
                "priority": "low",
                "status": "archived",
                "due_date": None
            }
        ]
        
        for task_data in tasks_data:
            task_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": task_id,
                **task_data,
                "created_at": now,
                "updated_at": now,
            }
            store[_TASKS_COLLECTION][task_id] = record
    
    # Seed profile
    if not store[_PROFILES_COLLECTION]:
        profile_id = str(uuid.uuid4())
        now = datetime.utcnow()
        profile = {
            "id": profile_id,
            "name": "John Doe",
            "email": "john.doe@example.com",
            "timezone": "America/New_York",
            "theme": "light",
            "notifications_enabled": True,
            "created_at": now,
            "updated_at": now,
        }
        store[_PROFILES_COLLECTION][profile_id] = profile