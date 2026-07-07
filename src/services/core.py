import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    WorkItemCreate,
    WorkItemUpdate,
    CategoryCreate,
    CategoryUpdate,
)

WORK_ITEMS = "work_items"
STATUS_HISTORY = "status_history"
CATEGORIES = "categories"

# Counter for sequential item numbers
_item_counter = {"value": 0}


def _next_item_number(store: dict[str, Any]) -> str:
    """Generate next sequential item number."""
    count = len(store[WORK_ITEMS]) + 1
    while True:
        item_number = f"WI-{count:04d}"
        exists = any(
            item.get("item_number") == item_number
            for item in store[WORK_ITEMS].values()
        )
        if not exists:
            return item_number
        count += 1


def _compute_is_overdue(item: dict) -> bool:
    """Check if a work item is overdue."""
    if item.get("status") in ("completed", "cancelled"):
        return False
    due_date = item.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _get_category_name(store: dict[str, Any], category_id: Optional[str]) -> Optional[str]:
    """Get category name by ID."""
    if not category_id:
        return None
    category = store[CATEGORIES].get(category_id)
    return category.get("name") if category else None


def _enrich_work_item(store: dict[str, Any], item: dict) -> dict:
    """Add computed fields to work item."""
    enriched = dict(item)
    enriched["is_overdue"] = _compute_is_overdue(item)
    enriched["category_name"] = _get_category_name(store, item.get("category_id"))
    return enriched


def _create_status_history(
    store: dict[str, Any],
    work_item_id: str,
    previous_status: Optional[str],
    new_status: str,
    comment: Optional[str] = None,
) -> dict:
    """Create a status history entry."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "work_item_id": work_item_id,
        "previous_status": previous_status,
        "new_status": new_status,
        "comment": comment,
        "changed_at": now,
    }
    store[STATUS_HISTORY][record_id] = record
    return record


# Work Item Functions
def create_work_item(store: dict[str, Any], data: WorkItemCreate) -> dict:
    """Creates work item with auto-generated item_number."""
    # Validate category exists if provided
    if data.category_id and data.category_id not in store[CATEGORIES]:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Category not found")

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    item_number = _next_item_number(store)

    record = {
        "id": record_id,
        "item_number": item_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[WORK_ITEMS][record_id] = record

    # Create initial status history entry
    _create_status_history(store, record_id, None, data.status or "pending")

    return _enrich_work_item(store, record)


def list_work_items(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category_id: Optional[str] = None,
    due_date_from: Optional[date] = None,
    due_date_to: Optional[date] = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List work items with filtering, sorting, and pagination."""
    items = list(store[WORK_ITEMS].values())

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
        items = [i for i in items if i.get("status") == status]

    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Category filter
    if category_id:
        items = [i for i in items if i.get("category_id") == category_id]

    # Due date range filters
    if due_date_from:
        items = [
            i for i in items
            if i.get("due_date") and (
                i.get("due_date") if isinstance(i.get("due_date"), date)
                else date.fromisoformat(i.get("due_date"))
            ) >= due_date_from
        ]

    if due_date_to:
        items = [
            i for i in items
            if i.get("due_date") and (
                i.get("due_date") if isinstance(i.get("due_date"), date)
                else date.fromisoformat(i.get("due_date"))
            ) <= due_date_to
        ]

    # Priority sort ordering
    priority_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if sort_by == "priority":
            return priority_order.get(val, 999)
        if val is None:
            return "" if not reverse else "zzzzz"
        return val

    items.sort(key=sort_key, reverse=reverse)

    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    # Enrich items
    enriched_items = [_enrich_work_item(store, item) for item in paginated]

    return {
        "items": enriched_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_work_item(store: dict[str, Any], work_item_id: str) -> Optional[dict]:
    """Get a single work item by ID."""
    item = store[WORK_ITEMS].get(work_item_id)
    if not item:
        return None
    return _enrich_work_item(store, item)


def get_work_item_detail(store: dict[str, Any], work_item_id: str) -> Optional[dict]:
    """Get work item with status history."""
    item = store[WORK_ITEMS].get(work_item_id)
    if not item:
        return None

    enriched = _enrich_work_item(store, item)

    # Get status history
    history = [
        h for h in store[STATUS_HISTORY].values()
        if h.get("work_item_id") == work_item_id
    ]
    history.sort(key=lambda h: h.get("changed_at", datetime.min), reverse=True)
    enriched["status_history"] = history

    return enriched


def update_work_item(
    store: dict[str, Any],
    work_item_id: str,
    data: WorkItemUpdate,
) -> Optional[dict]:
    """Update an existing work item."""
    record = store[WORK_ITEMS].get(work_item_id)
    if not record:
        return None

    # Validate category exists if provided
    update_data = data.model_dump(exclude_unset=True)
    if "category_id" in update_data and update_data["category_id"]:
        if update_data["category_id"] not in store[CATEGORIES]:
            from fastapi import HTTPException
            raise HTTPException(status_code=404, detail="Category not found")

    # Track status change
    old_status = record.get("status")
    new_status = update_data.get("status")

    for field, value in update_data.items():
        if field != "item_number":  # item_number is immutable
            record[field] = value

    record["updated_at"] = datetime.utcnow()

    # Create status history if status changed
    if new_status and new_status != old_status:
        _create_status_history(store, work_item_id, old_status, new_status)

    return _enrich_work_item(store, record)


def delete_work_item(store: dict[str, Any], work_item_id: str) -> bool:
    """Delete a work item and its status history."""
    if work_item_id not in store[WORK_ITEMS]:
        return False

    del store[WORK_ITEMS][work_item_id]

    # Cascade delete status history
    to_delete = [
        h_id for h_id, h in store[STATUS_HISTORY].items()
        if h.get("work_item_id") == work_item_id
    ]
    for h_id in to_delete:
        del store[STATUS_HISTORY][h_id]

    return True


def update_work_item_status(
    store: dict[str, Any],
    work_item_id: str,
    status: str,
    comment: Optional[str] = None,
) -> Optional[dict]:
    """Update only the status of a work item."""
    record = store[WORK_ITEMS].get(work_item_id)
    if not record:
        return None

    old_status = record.get("status")
    record["status"] = status
    record["updated_at"] = datetime.utcnow()

    # Create status history entry
    _create_status_history(store, work_item_id, old_status, status, comment)

    return _enrich_work_item(store, record)


def get_work_item_history(
    store: dict[str, Any],
    work_item_id: str,
) -> Optional[List[dict]]:
    """Get status history for a work item."""
    if work_item_id not in store[WORK_ITEMS]:
        return None

    history = [
        h for h in store[STATUS_HISTORY].values()
        if h.get("work_item_id") == work_item_id
    ]
    history.sort(key=lambda h: h.get("changed_at", datetime.min), reverse=True)
    return history


def get_work_items_summary(store: dict[str, Any]) -> dict:
    """Get counts of work items grouped by status."""
    items = list(store[WORK_ITEMS].values())

    summary = {
        "total": len(items),
        "pending": 0,
        "in_progress": 0,
        "on_hold": 0,
        "completed": 0,
        "cancelled": 0,
        "overdue": 0,
    }

    for item in items:
        status = item.get("status")
        if status in summary:
            summary[status] += 1
        if _compute_is_overdue(item):
            summary["overdue"] += 1

    return summary


# Category Functions
def create_category(store: dict[str, Any], data: CategoryCreate) -> Optional[dict]:
    """Create a new category."""
    # Check name uniqueness (case-insensitive)
    name_lower = data.name.lower()
    for cat in store[CATEGORIES].values():
        if cat.get("name", "").lower() == name_lower:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CATEGORIES][record_id] = record

    return _enrich_category(store, record)


def _enrich_category(store: dict[str, Any], category: dict) -> dict:
    """Add work_item_count to category."""
    enriched = dict(category)
    count = sum(
        1 for item in store[WORK_ITEMS].values()
        if item.get("category_id") == category.get("id")
    )
    enriched["work_item_count"] = count
    return enriched


def list_categories(store: dict[str, Any]) -> List[dict]:
    """List all categories with work_item_count."""
    categories = list(store[CATEGORIES].values())
    return [_enrich_category(store, cat) for cat in categories]


def get_category(store: dict[str, Any], category_id: str) -> Optional[dict]:
    """Get a single category by ID."""
    category = store[CATEGORIES].get(category_id)
    if not category:
        return None
    return _enrich_category(store, category)


def update_category(
    store: dict[str, Any],
    category_id: str,
    data: CategoryUpdate,
) -> Optional[dict]:
    """Update an existing category."""
    record = store[CATEGORIES].get(category_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check name uniqueness if name is being changed
    if "name" in update_data:
        name_lower = update_data["name"].lower()
        for cat_id, cat in store[CATEGORIES].items():
            if cat_id != category_id and cat.get("name", "").lower() == name_lower:
                return "duplicate"

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()

    return _enrich_category(store, record)


def delete_category(store: dict[str, Any], category_id: str) -> str:
    """Delete a category if no work items reference it."""
    if category_id not in store[CATEGORIES]:
        return "not_found"

    # Check if any work items reference this category
    for item in store[WORK_ITEMS].values():
        if item.get("category_id") == category_id:
            return "has_items"

    del store[CATEGORIES][category_id]
    return "deleted"


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()

    if store[CATEGORIES] or store[WORK_ITEMS]:
        return  # Already seeded

    # Create categories
    cat1 = create_category(store, CategoryCreate(
        name="Development",
        description="Software development tasks",
        color_code="#3B82F6"
    ))
    cat2 = create_category(store, CategoryCreate(
        name="Design",
        description="UI/UX design tasks",
        color_code="#8B5CF6"
    ))
    cat3 = create_category(store, CategoryCreate(
        name="Documentation",
        description="Documentation and writing tasks",
        color_code="#10B981"
    ))
    cat4 = create_category(store, CategoryCreate(
        name="Bug Fixes",
        description="Bug fixes and maintenance",
        color_code="#EF4444"
    ))

    today = date.today()

    # Create work items
    create_work_item(store, WorkItemCreate(
        title="Implement user authentication",
        description="Set up OAuth2 authentication with JWT tokens for the API",
        status="in_progress",
        priority="high",
        due_date=today + timedelta(days=7),
        category_id=cat1["id"] if cat1 else None,
        assigned_to="John Smith"
    ))

    create_work_item(store, WorkItemCreate(
        title="Design dashboard layout",
        description="Create wireframes and mockups for the main dashboard view",
        status="pending",
        priority="medium",
        due_date=today + timedelta(days=14),
        category_id=cat2["id"] if cat2 else None,
        assigned_to="Jane Doe"
    ))

    create_work_item(store, WorkItemCreate(
        title="Write API documentation",
        description="Document all API endpoints with examples and usage guidelines",
        status="pending",
        priority="low",
        due_date=today + timedelta(days=21),
        category_id=cat3["id"] if cat3 else None,
        assigned_to="Bob Wilson"
    ))

    create_work_item(store, WorkItemCreate(
        title="Fix login page redirect issue",
        description="Users are not redirected to the correct page after login",
        status="on_hold",
        priority="critical",
        due_date=today - timedelta(days=2),
        category_id=cat4["id"] if cat4 else None,
        assigned_to="Alice Johnson"
    ))

    create_work_item(store, WorkItemCreate(
        title="Optimize database queries",
        description="Improve performance of slow database queries in the reports module",
        status="completed",
        priority="high",
        due_date=today - timedelta(days=5),
        category_id=cat1["id"] if cat1 else None,
        assigned_to="Mike Brown"
    ))