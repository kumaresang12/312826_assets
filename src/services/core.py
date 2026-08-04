import uuid
from datetime import datetime
from typing import Any, Optional
from fastapi import HTTPException
from src.schemas import (
    TodoCreateRequest, TodoUpdateRequest,
    CategoryCreateRequest, CategoryUpdateRequest
)
from src.database import get_store

_TODOS_COLLECTION = "todos"
_CATEGORIES_COLLECTION = "categories"

# Todo functions
def create_todo(store: dict[str, Any], data: TodoCreateRequest) -> dict:
    # Validate category exists if provided
    if data.category_id:
        category = get_category_by_id(store, data.category_id)
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
    
    todo_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    todo = {
        "id": todo_id,
        "text": data.text,
        "completed": False,
        "category_id": data.category_id,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TODOS_COLLECTION][todo_id] = todo
    return _enrich_todo_with_category(store, todo)

def get_todos(store: dict[str, Any], category_id: Optional[str] = None, 
              completed: Optional[bool] = None, search: Optional[str] = None) -> list[dict]:
    todos = list(store[_TODOS_COLLECTION].values())
    
    # Filter by category
    if category_id:
        todos = [t for t in todos if t.get("category_id") == category_id]
    
    # Filter by completed status
    if completed is not None:
        todos = [t for t in todos if t.get("completed") == completed]
    
    # Search in text
    if search:
        search_lower = search.lower()
        todos = [t for t in todos if search_lower in t.get("text", "").lower()]
    
    # Sort by created_at descending (newest first)
    todos.sort(key=lambda t: t.get("created_at", datetime.min), reverse=True)
    
    # Enrich with category data
    return [_enrich_todo_with_category(store, todo) for todo in todos]

def get_todo(store: dict[str, Any], todo_id: str) -> Optional[dict]:
    todo = store[_TODOS_COLLECTION].get(todo_id)
    if not todo:
        return None
    return _enrich_todo_with_category(store, todo)

def update_todo(store: dict[str, Any], todo_id: str, data: TodoUpdateRequest) -> Optional[dict]:
    todo = store[_TODOS_COLLECTION].get(todo_id)
    if not todo:
        return None
    
    # Validate category exists if being changed
    update_data = data.model_dump(exclude_unset=True)
    if "category_id" in update_data and update_data["category_id"]:
        category = get_category_by_id(store, update_data["category_id"])
        if not category:
            raise HTTPException(status_code=404, detail="Category not found")
    
    # Update fields
    for field, value in update_data.items():
        todo[field] = value
    
    todo["updated_at"] = datetime.utcnow()
    return _enrich_todo_with_category(store, todo)

def delete_todo(store: dict[str, Any], todo_id: str) -> bool:
    if todo_id not in store[_TODOS_COLLECTION]:
        return False
    del store[_TODOS_COLLECTION][todo_id]
    return True

# Category functions
def create_category(store: dict[str, Any], data: CategoryCreateRequest) -> dict:
    # Check name uniqueness
    existing_categories = store[_CATEGORIES_COLLECTION].values()
    if any(cat.get("name", "").lower() == data.name.lower() for cat in existing_categories):
        raise HTTPException(status_code=422, detail="Category name must be unique")
    
    category_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    category = {
        "id": category_id,
        "name": data.name,
        "color": data.color,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_CATEGORIES_COLLECTION][category_id] = category
    return _enrich_category_with_count(store, category)

def get_categories(store: dict[str, Any]) -> list[dict]:
    categories = list(store[_CATEGORIES_COLLECTION].values())
    # Sort by name
    categories.sort(key=lambda c: c.get("name", ""))
    return [_enrich_category_with_count(store, cat) for cat in categories]

def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    category = store[_CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    return _enrich_category_with_count(store, category)

def get_category_by_id(store: dict[str, Any], category_id: str) -> Optional[dict]:
    """Helper function to get category without todo count."""
    return store[_CATEGORIES_COLLECTION].get(category_id)

def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdateRequest) -> Optional[dict]:
    category = store[_CATEGORIES_COLLECTION].get(category_id)
    if not category:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data:
        existing_categories = [cat for cat in store[_CATEGORIES_COLLECTION].values() 
                             if cat["id"] != category_id]
        if any(cat.get("name", "").lower() == update_data["name"].lower() for cat in existing_categories):
            raise HTTPException(status_code=422, detail="Category name must be unique")
    
    # Update fields
    for field, value in update_data.items():
        category[field] = value
    
    category["updated_at"] = datetime.utcnow()
    return _enrich_category_with_count(store, category)

def delete_category(store: dict[str, Any], category_id: str) -> bool:
    if category_id not in store[_CATEGORIES_COLLECTION]:
        return False
    
    # Set category_id to None for all todos in this category (cascade SET NULL)
    for todo in store[_TODOS_COLLECTION].values():
        if todo.get("category_id") == category_id:
            todo["category_id"] = None
            todo["updated_at"] = datetime.utcnow()
    
    del store[_CATEGORIES_COLLECTION][category_id]
    return True

# Stats function
def get_stats(store: dict[str, Any]) -> dict:
    todos = list(store[_TODOS_COLLECTION].values())
    categories = list(store[_CATEGORIES_COLLECTION].values())
    
    total_todos = len(todos)
    completed_todos = sum(1 for todo in todos if todo.get("completed", False))
    pending_todos = total_todos - completed_todos
    completion_rate = round((completed_todos / total_todos * 100) if total_todos > 0 else 0, 2)
    
    # Category counts
    categories_with_counts = []
    for category in categories:
        cat_id = category["id"]
        todo_count = sum(1 for todo in todos if todo.get("category_id") == cat_id)
        categories_with_counts.append({
            "category_id": cat_id,
            "category_name": category["name"],
            "category_color": category["color"],
            "todo_count": todo_count
        })
    
    # Sort by name
    categories_with_counts.sort(key=lambda c: c["category_name"])
    
    return {
        "total_todos": total_todos,
        "completed_todos": completed_todos,
        "pending_todos": pending_todos,
        "completion_rate": completion_rate,
        "categories_with_counts": categories_with_counts
    }

# Helper functions
def _enrich_todo_with_category(store: dict[str, Any], todo: dict) -> dict:
    """Add category name and color to todo response."""
    enriched = todo.copy()
    enriched["category_name"] = None
    enriched["category_color"] = None
    
    if todo.get("category_id"):
        category = get_category_by_id(store, todo["category_id"])
        if category:
            enriched["category_name"] = category["name"]
            enriched["category_color"] = category["color"]
    
    return enriched

def _enrich_category_with_count(store: dict[str, Any], category: dict) -> dict:
    """Add todo count to category response."""
    enriched = category.copy()
    cat_id = category["id"]
    todo_count = sum(1 for todo in store[_TODOS_COLLECTION].values() 
                    if todo.get("category_id") == cat_id)
    enriched["todo_count"] = todo_count
    return enriched

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[_CATEGORIES_COLLECTION] or store[_TODOS_COLLECTION]:
        return
    
    # Create sample categories
    work_cat = create_category(store, CategoryCreateRequest(name="Work", color="blue"))
    personal_cat = create_category(store, CategoryCreateRequest(name="Personal", color="green"))
    health_cat = create_category(store, CategoryCreateRequest(name="Health", color="red"))
    
    # Create sample todos
    create_todo(store, TodoCreateRequest(
        text="Review quarterly reports", 
        category_id=work_cat["id"]
    ))
    
    create_todo(store, TodoCreateRequest(
        text="Plan weekend trip",
        category_id=personal_cat["id"]
    ))
    
    create_todo(store, TodoCreateRequest(
        text="Schedule dentist appointment",
        category_id=health_cat["id"]
    ))
    
    # Create a completed todo
    completed_todo = create_todo(store, TodoCreateRequest(
        text="Grocery shopping",
        category_id=personal_cat["id"]
    ))
    # Mark as completed
    store[_TODOS_COLLECTION][completed_todo["id"]]["completed"] = True
    store[_TODOS_COLLECTION][completed_todo["id"]]["updated_at"] = datetime.utcnow()
    
    # Create an uncategorized todo
    create_todo(store, TodoCreateRequest(
        text="Call mom",
        category_id=None
    ))