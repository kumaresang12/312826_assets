import uuid
from datetime import datetime, date
from typing import Any, Optional
from src.schemas import (
    WorkItemCreate,
    WorkItemUpdate,
    WorkItemStatusUpdate,
    CategoryCreate,
    CategoryUpdate,
)

WORK_ITEMS_COLLECTION = "work_items"
CATEGORIES_COLLECTION = "categories"

PRIORITY_ORDER = {"critical": 4, "high": 3, "medium": 2, "low": 1}


def _compute_is_overdue(item: dict) -> bool:
    """Check if a work item is overdue."""
    if item.get("status") == "completed":
        return False
    due_date = item.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, datetime):
        return due_date.date() < date.today()
    return False


def _get_category(store: dict[str, Any], category_id: Optional[str]) -> Optional[dict]:
    """Get category by ID."""
    if category_id is None:
        return None
    return store[CATEGORIES_COLLECTION].get(category_id)


def _enrich_work_item(store: dict[str, Any], item: dict) -> dict:
    """Add computed fields and category to work item."""
    enriched = dict(item)
    enriched["is_overdue"] = _compute_is_overdue(item)
    enriched["category"] = _get_category(store, item.get("category_id"))
    return enriched


# Work Items CRUD
def create_work_item(store: dict[str, Any], data: WorkItemCreate) -> dict:
    """Create a new work item."""
    title = data.title.strip() if data.title else ""
    if not title:
        return {"error": True, "status_code": 422, "message": "Title must be non-empty"}
    
    description = data.description.strip() if data.description else None
    if description == "":
        description = None
    
    if data.category_id:
        category = store[CATEGORIES_COLLECTION].get(data.category_id)
        if not category:
            return {"error": True, "status_code": 404, "message": "Category not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "title": title,
        "description": description,
        "status": data.status,
        "priority": data.priority,
        "due_date": data.due_date,
        "category_id": data.category_id,
        "created_at": now,
        "updated_at": now,
    }
    store[WORK_ITEMS_COLLECTION][record_id] = record
    return _enrich_work_item(store, record)


def get_work_item(store: dict[str, Any], item_id: str) -> Optional[dict]:
    """Get a single work item by ID."""
    item = store[WORK_ITEMS_COLLECTION].get(item_id)
    if item is None:
        return None
    return _enrich_work_item(store, item)


def get_work_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[list[str]] = None,
    priority: Optional[list[str]] = None,
    due_date_from: Optional[str] = None,
    due_date_to: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get work items with filtering, sorting, and pagination."""
    items = list(store[WORK_ITEMS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") in priority]
    
    # Due date range filter
    if due_date_from:
        try:
            from_date = datetime.strptime(due_date_from, "%Y-%m-%d").date()
            items = [
                i for i in items
                if i.get("due_date") and (
                    i["due_date"].date() if isinstance(i["due_date"], datetime) else i["due_date"]
                ) >= from_date
            ]
        except ValueError:
            pass
    
    if due_date_to:
        try:
            to_date = datetime.strptime(due_date_to, "%Y-%m-%d").date()
            items = [
                i for i in items
                if i.get("due_date") and (
                    i["due_date"].date() if isinstance(i["due_date"], datetime) else i["due_date"]
                ) <= to_date
            ]
        except ValueError:
            pass
    
    # Sorting
    reverse = sort_order == "desc"
    if sort_by == "priority":
        items.sort(key=lambda i: PRIORITY_ORDER.get(i.get("priority", "medium"), 2), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(
            key=lambda i: i.get("due_date") or datetime.max,
            reverse=reverse
        )
    elif sort_by == "title":
        items.sort(key=lambda i: i.get("title", "").lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Pagination
    total = len(items)
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched_items = [_enrich_work_item(store, item) for item in paginated]
    
    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_work_item(store: dict[str, Any], item_id: str, data: WorkItemUpdate) -> Optional[dict]:
    """Update an existing work item."""
    record = store[WORK_ITEMS_COLLECTION].get(item_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "title" in update_data:
        title = update_data["title"].strip() if update_data["title"] else ""
        if not title:
            return {"error": True, "status_code": 422, "message": "Title must be non-empty"}
        update_data["title"] = title
    
    if "description" in update_data:
        desc = update_data["description"]
        if desc is not None:
            desc = desc.strip()
            if desc == "":
                desc = None
        update_data["description"] = desc
    
    if "category_id" in update_data and update_data["category_id"] is not None:
        category = store[CATEGORIES_COLLECTION].get(update_data["category_id"])
        if not category:
            return {"error": True, "status_code": 404, "message": "Category not found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_work_item(store, record)


def delete_work_item(store: dict[str, Any], item_id: str) -> bool:
    """Delete a work item."""
    if item_id not in store[WORK_ITEMS_COLLECTION]:
        return False
    del store[WORK_ITEMS_COLLECTION][item_id]
    return True


def update_work_item_status(store: dict[str, Any], item_id: str, data: WorkItemStatusUpdate) -> Optional[dict]:
    """Update only the status of a work item."""
    record = store[WORK_ITEMS_COLLECTION].get(item_id)
    if not record:
        return None
    
    record["status"] = data.status
    record["updated_at"] = datetime.utcnow()
    return _enrich_work_item(store, record)


def get_work_items_stats(store: dict[str, Any]) -> dict:
    """Get aggregated statistics for work items."""
    items = list(store[WORK_ITEMS_COLLECTION].values())
    total = len(items)
    
    by_status = {"pending": 0, "in_progress": 0, "completed": 0, "on_hold": 0}
    by_priority = {"low": 0, "medium": 0, "high": 0, "critical": 0}
    overdue_count = 0
    
    today = date.today()
    
    for item in items:
        status = item.get("status")
        if status in by_status:
            by_status[status] += 1
        
        priority = item.get("priority")
        if priority in by_priority:
            by_priority[priority] += 1
        
        if status != "completed":
            due_date = item.get("due_date")
            if due_date:
                item_date = due_date.date() if isinstance(due_date, datetime) else due_date
                if item_date < today:
                    overdue_count += 1
    
    return {
        "total": total,
        "by_status": by_status,
        "by_priority": by_priority,
        "overdue_count": overdue_count,
    }


# Categories CRUD
def create_category(store: dict[str, Any], data: CategoryCreate) -> dict:
    """Create a new category."""
    name = data.name.strip() if data.name else ""
    if not name:
        return {"error": True, "status_code": 422, "message": "Name must be non-empty"}
    
    existing = [c for c in store[CATEGORIES_COLLECTION].values() if c.get("name", "").lower() == name.lower()]
    if existing:
        return {"error": True, "status_code": 422, "message": "Category name already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": name,
        "color": data.color,
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES_COLLECTION][record_id] = record
    return record


def get_categories(store: dict[str, Any]) -> list[dict]:
    """Get all categories ordered by name."""
    categories = list(store[CATEGORIES_COLLECTION].values())
    categories.sort(key=lambda c: c.get("name", "").lower())
    return categories


def update_category(store: dict[str, Any], category_id: str, data: CategoryUpdate) -> Optional[dict]:
    """Update an existing category."""
    record = store[CATEGORIES_COLLECTION].get(category_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "name" in update_data:
        name = update_data["name"].strip() if update_data["name"] else ""
        if not name:
            return {"error": True, "status_code": 422, "message": "Name must be non-empty"}
        
        existing = [
            c for c in store[CATEGORIES_COLLECTION].values()
            if c.get("name", "").lower() == name.lower() and c["id"] != category_id
        ]
        if existing:
            return {"error": True, "status_code": 422, "message": "Category name already exists"}
        
        update_data["name"] = name
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_category(store: dict[str, Any], category_id: str) -> bool:
    """Delete a category and set associated work items' category_id to null."""
    if category_id not in store[CATEGORIES_COLLECTION]:
        return False
    
    for item in store[WORK_ITEMS_COLLECTION].values():
        if item.get("category_id") == category_id:
            item["category_id"] = None
    
    del store[CATEGORIES_COLLECTION][category_id]
    return True


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    from datetime import timedelta
    
    store = get_store()
    
    if store[CATEGORIES_COLLECTION]:
        return
    
    # Create categories
    cat1_id = str(uuid.uuid4())
    cat2_id = str(uuid.uuid4())
    cat3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[CATEGORIES_COLLECTION][cat1_id] = {
        "id": cat1_id,
        "name": "Development",
        "color": "#3B82F6",
        "created_at": now,
        "updated_at": now,
    }
    
    store[CATEGORIES_COLLECTION][cat2_id] = {
        "id": cat2_id,
        "name": "Design",
        "color": "#EC4899",
        "created_at": now,
        "updated_at": now,
    }
    
    store[CATEGORIES_COLLECTION][cat3_id] = {
        "id": cat3_id,
        "name": "Documentation",
        "color": "#10B981",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create work items
    work_items = [
        {
            "title": "Implement user authentication",
            "description": "Add OAuth2 login flow with Google and GitHub providers",
            "status": "in_progress",
            "priority": "high",
            "due_date": now + timedelta(days=7),
            "category_id": cat1_id,
        },
        {
            "title": "Design landing page mockups",
            "description": "Create Figma mockups for the new marketing landing page",
            "status": "completed",
            "priority": "medium",
            "due_date": now - timedelta(days=2),
            "category_id": cat2_id,
        },
        {
            "title": "Write API documentation",
            "description": "Document all REST endpoints with examples and error codes",
            "status": "pending",
            "priority": "medium",
            "due_date": now + timedelta(days=14),
            "category_id": cat3_id,
        },
        {
            "title": "Fix critical security vulnerability",
            "description": "Patch SQL injection vulnerability in search endpoint",
            "status": "pending",
            "priority": "critical",
            "due_date": now - timedelta(days=1),
            "category_id": cat1_id,
        },
        {
            "title": "Update UI component library",
            "description": "Upgrade to latest version of the design system",
            "status": "on_hold",
            "priority": "low",
            "due_date": now + timedelta(days=30),
            "category_id": cat2_id,
        },
    ]
    
    for item_data in work_items:
        item_id = str(uuid.uuid4())
        store[WORK_ITEMS_COLLECTION][item_id] = {
            "id": item_id,
            "title": item_data["title"],
            "description": item_data["description"],
            "status": item_data["status"],
            "priority": item_data["priority"],
            "due_date": item_data["due_date"],
            "category_id": item_data["category_id"],
            "created_at": now,
            "updated_at": now,
        }