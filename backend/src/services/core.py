"""In-memory data store and CRUD operations for AIRE Worklist."""

import uuid
from datetime import datetime
from typing import Optional

# In-memory store
_store: dict = {
    "work_items": {},
    "clients": {},
    "projects": {},
    "users": {},
    "status_history": {},
}

# Current user (simulated)
CURRENT_USER = {
    "id": "user-001",
    "name": "Matthew Hogger",
    "email": "matthew.hogger@accenture.com",
    "role": "Solution Architect",
}


def get_work_items(
    page: int = 1,
    limit: int = 10,
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> tuple[list[dict], dict]:
    """Get paginated work items with optional filtering."""
    items = list(_store["work_items"].values())

    # Filter by search
    if search:
        search_lower = search.lower()
        items = [
            item
            for item in items
            if search_lower in item["client"].lower()
            or search_lower in item["project"].lower()
            or search_lower in item["step"].lower()
        ]

    # Filter by status
    if status:
        items = [item for item in items if item["status"] == status]

    # Sort
    reverse = sort_order == "desc"
    if sort_by in ["created_at", "updated_at"]:
        items.sort(key=lambda x: x.get(sort_by, ""), reverse=reverse)
    elif sort_by in ["client", "project", "step", "status"]:
        items.sort(key=lambda x: x.get(sort_by, "").lower(), reverse=reverse)

    # Pagination
    total = len(items)
    total_pages = max(1, (total + limit - 1) // limit)
    start = (page - 1) * limit
    end = start + limit
    paginated_items = items[start:end]

    pagination = {
        "currentPage": page,
        "totalPages": total_pages,
        "totalResults": total,
        "resultsPerPage": limit,
    }

    return paginated_items, pagination


def get_work_item_by_id(item_id: str) -> Optional[dict]:
    """Get a single work item by ID with detailed information."""
    item = _store["work_items"].get(item_id)
    if not item:
        return None

    # Build detailed response
    client = _store["clients"].get(item.get("client_id", ""))
    project = _store["projects"].get(item.get("project_id", ""))
    history = _store["status_history"].get(item_id, [])

    return {
        "id": item["id"],
        "client": {
            "id": client["id"] if client else "",
            "name": client["name"] if client else item["client"],
        },
        "project": {
            "id": project["id"] if project else "",
            "name": project["name"] if project else item["project"],
            "phase": project.get("phase") if project else None,
        },
        "step": item["step"],
        "task": item["task"],
        "status": item["status"],
        "statusHistory": history,
        "assignedTo": item["assigned_to"],
        "createdAt": item["created_at"],
        "updatedAt": item["updated_at"],
    }


def update_work_item_status(
    item_id: str, new_status: str, notes: Optional[str] = None
) -> Optional[dict]:
    """Update the status of a work item."""
    item = _store["work_items"].get(item_id)
    if not item:
        return None

    old_status = item["status"]
    now = datetime.utcnow().isoformat() + "Z"

    # Update item
    item["status"] = new_status
    item["updated_at"] = now

    # Add to status history
    if item_id not in _store["status_history"]:
        _store["status_history"][item_id] = []

    _store["status_history"][item_id].append(
        {
            "status": new_status,
            "previousStatus": old_status,
            "changedBy": CURRENT_USER["id"],
            "changedAt": now,
            "notes": notes,
        }
    )

    return {
        "id": item_id,
        "status": new_status,
        "updatedAt": now,
        "updatedBy": CURRENT_USER["id"],
    }


def get_current_user() -> dict:
    """Get current user info."""
    return CURRENT_USER.copy()


def _seed() -> None:
    """Seed initial data. Idempotent - only runs once."""
    if _store["work_items"]:
        return

    # Create clients
    clients = [
        {"id": str(uuid.uuid4()), "name": "Blue Wave"},
        {"id": str(uuid.uuid4()), "name": "Apex Global"},
        {"id": str(uuid.uuid4()), "name": "Meridian Corp"},
    ]
    for client in clients:
        _store["clients"][client["id"]] = client

    # Create projects
    projects = [
        {
            "id": str(uuid.uuid4()),
            "name": "Technology Reinvention",
            "client_name": "Blue Wave",
            "phase": "Strategy",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "SAP S/4HANA Enhancement",
            "client_name": "Blue Wave",
            "phase": "Implementation",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "SAP S/4HANA Optimization",
            "client_name": "Apex Global",
            "phase": "Post-Implementation",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "SAP S/4HANA Future",
            "client_name": "Apex Global",
            "phase": "Strategic",
        },
        {
            "id": str(uuid.uuid4()),
            "name": "SAP S/4HANA Maintenance",
            "client_name": "Meridian Corp",
            "phase": "Maintenance",
        },
    ]
    for project in projects:
        _store["projects"][project["id"]] = project

    # Helper to find client/project IDs
    def get_client_id(name: str) -> str:
        for c in clients:
            if c["name"] == name:
                return c["id"]
        return ""

    def get_project_id(name: str) -> str:
        for p in projects:
            if p["name"] == name:
                return p["id"]
        return ""

    now = datetime.utcnow().isoformat() + "Z"

    # Work items from Figma design
    work_items_data = [
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Profile and Insights",
            "task": "Review",
            "status": "Review",
        },
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Profile and Insights",
            "task": "Approval",
            "status": "Approval",
        },
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Strategy Development",
            "task": "Input Required",
            "status": "Input Required",
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "Feedback Phase / Analysis",
            "task": "Approval",
            "status": "Approval",
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "Implementation Review",
            "task": "Review",
            "status": "Review",
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Post-Implementation / Review",
            "task": "Performance Testing",
            "status": "Input Required",
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Performance Testing",
            "task": "Review",
            "status": "Review",
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Future",
            "step": "Strategic Phase / Future Planning",
            "task": "Input Required",
            "status": "Input Required",
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Maintenance Phase / Updates",
            "task": "Approval",
            "status": "Approval",
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "Security Patching",
            "task": "Input Required",
            "status": "Input Required",
        },
        # Additional items to get 15 total
        {
            "client": "Blue Wave",
            "project": "Technology Reinvention",
            "step": "Architecture Review",
            "task": "Review",
            "status": "Review",
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Optimization",
            "step": "Data Migration",
            "task": "Approval",
            "status": "Approval",
        },
        {
            "client": "Meridian Corp",
            "project": "SAP S/4HANA Maintenance",
            "step": "System Upgrade",
            "task": "Review",
            "status": "Review",
        },
        {
            "client": "Blue Wave",
            "project": "SAP S/4HANA Enhancement",
            "step": "User Training",
            "task": "Input Required",
            "status": "Input Required",
        },
        {
            "client": "Apex Global",
            "project": "SAP S/4HANA Future",
            "step": "Roadmap Planning",
            "task": "Review",
            "status": "Review",
        },
    ]

    for item_data in work_items_data:
        item_id = str(uuid.uuid4())
        work_item = {
            "id": item_id,
            "client": item_data["client"],
            "project": item_data["project"],
            "step": item_data["step"],
            "task": item_data["task"],
            "status": item_data["status"],
            "client_id": get_client_id(item_data["client"]),
            "project_id": get_project_id(item_data["project"]),
            "assigned_to": CURRENT_USER["id"],
            "created_at": now,
            "updated_at": now,
        }
        _store["work_items"][item_id] = work_item


# Seed on module import
_seed()
