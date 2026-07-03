"""Core business logic for Migration Tracker API."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    DeveloperCreate, DeveloperUpdate,
    MigrationNoteCreate
)

_COMPONENTS = "components"
_DEVELOPERS = "developers"
_MIGRATION_NOTES = "migration_notes"


# Helper functions
def _get_developer_name(store: dict[str, Any], developer_id: Optional[str]) -> Optional[str]:
    """Get developer name by ID."""
    if not developer_id:
        return None
    developer = store[_DEVELOPERS].get(developer_id)
    return developer["name"] if developer else None


def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    """Get component name by ID."""
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


def _count_assigned_components(store: dict[str, Any], developer_id: str) -> int:
    """Count components assigned to a developer."""
    return sum(
        1 for c in store[_COMPONENTS].values()
        if c.get("assigned_to") == developer_id
    )


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    """Add computed fields to component."""
    enriched = dict(component)
    enriched["assigned_developer_name"] = _get_developer_name(store, component.get("assigned_to"))
    return enriched


def _enrich_developer(store: dict[str, Any], developer: dict) -> dict:
    """Add computed fields to developer."""
    enriched = dict(developer)
    enriched["assigned_components_count"] = _count_assigned_components(store, developer["id"])
    return enriched


def _enrich_migration_note(store: dict[str, Any], note: dict) -> dict:
    """Add computed fields to migration note."""
    enriched = dict(note)
    enriched["component_name"] = _get_component_name(store, note["component_id"])
    return enriched


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    # Validate assigned_to exists if provided
    if data.assigned_to and data.assigned_to not in store[_DEVELOPERS]:
        return {"error": "Developer not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    component = store[_COMPONENTS].get(component_id)
    if not component:
        return None
    return _enrich_component(store, component)


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    component_type: Optional[str] = None,
    priority: Optional[str] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Component type filter
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    # Priority filter
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Assigned to filter
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: str(i.get("name", "")).lower(), reverse=reverse)
    elif sort_by == "estimated_hours":
        items.sort(key=lambda i: float(i.get("estimated_hours", 0)), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched = [_enrich_component(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    """Update a component."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assigned_to exists if provided
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[_DEVELOPERS]:
            return {"error": "Developer not found"}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade to migration notes."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete migration notes
    notes_to_delete = [
        note_id for note_id, note in store[_MIGRATION_NOTES].items()
        if note.get("component_id") == component_id
    ]
    for note_id in notes_to_delete:
        del store[_MIGRATION_NOTES][note_id]
    
    del store[_COMPONENTS][component_id]
    return True


# Developer functions
def create_developer(store: dict[str, Any], data: DeveloperCreate) -> dict:
    """Create a new developer."""
    # Check email uniqueness
    for dev in store[_DEVELOPERS].values():
        if dev.get("email", "").lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DEVELOPERS][record_id] = record
    return _enrich_developer(store, record)


def get_developer(store: dict[str, Any], developer_id: str) -> Optional[dict]:
    """Get a developer by ID."""
    developer = store[_DEVELOPERS].get(developer_id)
    if not developer:
        return None
    return _enrich_developer(store, developer)


def get_developers(
    store: dict[str, Any],
    search: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get developers with filtering, sorting, and pagination."""
    items = list(store[_DEVELOPERS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Active filter
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: str(i.get("name", "")).lower(), reverse=reverse)
    elif sort_by == "email":
        items.sort(key=lambda i: str(i.get("email", "")).lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched = [_enrich_developer(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_developer(store: dict[str, Any], developer_id: str, data: DeveloperUpdate) -> Optional[dict]:
    """Update a developer."""
    record = store[_DEVELOPERS].get(developer_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data:
        for dev_id, dev in store[_DEVELOPERS].items():
            if dev_id != developer_id and dev.get("email", "").lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_developer(store, record)


def delete_developer(store: dict[str, Any], developer_id: str) -> bool:
    """Delete a developer and unassign components."""
    if developer_id not in store[_DEVELOPERS]:
        return False
    
    # Unassign components
    for component in store[_COMPONENTS].values():
        if component.get("assigned_to") == developer_id:
            component["assigned_to"] = None
            component["updated_at"] = datetime.utcnow()
    
    del store[_DEVELOPERS][developer_id]
    return True


# Migration Note functions
def create_migration_note(store: dict[str, Any], data: MigrationNoteCreate) -> dict:
    """Create a new migration note."""
    # Validate component exists
    if data.component_id not in store[_COMPONENTS]:
        return {"error": "Component not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store[_MIGRATION_NOTES][record_id] = record
    return _enrich_migration_note(store, record)


def get_migration_notes(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    note_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get migration notes with filtering, sorting, and pagination."""
    items = list(store[_MIGRATION_NOTES].values())
    
    # Component filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Note type filter
    if note_type:
        items = [i for i in items if i.get("note_type") == note_type]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich items
    enriched = [_enrich_migration_note(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_migration_note(store: dict[str, Any], note_id: str) -> bool:
    """Delete a migration note."""
    if note_id not in store[_MIGRATION_NOTES]:
        return False
    del store[_MIGRATION_NOTES][note_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    components = list(store[_COMPONENTS].values())
    developers = list(store[_DEVELOPERS].values())
    
    total_components = len(components)
    pending_count = sum(1 for c in components if c.get("status") == "pending")
    in_progress_count = sum(1 for c in components if c.get("status") == "in_progress")
    completed_count = sum(1 for c in components if c.get("status") == "completed")
    blocked_count = sum(1 for c in components if c.get("status") == "blocked")
    
    total_estimated_hours = sum(float(c.get("estimated_hours", 0)) for c in components)
    total_actual_hours = sum(
        float(c.get("actual_hours", 0))
        for c in components
        if c.get("actual_hours") is not None
    )
    
    completion_percentage = (
        (completed_count / total_components) * 100
        if total_components > 0
        else 0.0
    )
    
    active_developers = sum(1 for d in developers if d.get("is_active", True))
    
    return {
        "total_components": total_components,
        "pending_count": pending_count,
        "in_progress_count": in_progress_count,
        "completed_count": completed_count,
        "blocked_count": blocked_count,
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
        "completion_percentage": round(completion_percentage, 2),
        "active_developers": active_developers,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[_DEVELOPERS]:
        return  # Already seeded
    
    # Create developers
    dev1_id = str(uuid.uuid4())
    dev2_id = str(uuid.uuid4())
    dev3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[_DEVELOPERS][dev1_id] = {
        "id": dev1_id,
        "name": "Alice Chen",
        "email": "alice.chen@example.com",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DEVELOPERS][dev2_id] = {
        "id": dev2_id,
        "name": "Bob Martinez",
        "email": "bob.martinez@example.com",
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DEVELOPERS][dev3_id] = {
        "id": dev3_id,
        "name": "Carol Williams",
        "email": "carol.williams@example.com",
        "is_active": False,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create components
    comp1_id = str(uuid.uuid4())
    comp2_id = str(uuid.uuid4())
    comp3_id = str(uuid.uuid4())
    comp4_id = str(uuid.uuid4())
    comp5_id = str(uuid.uuid4())
    
    store[_COMPONENTS][comp1_id] = {
        "id": comp1_id,
        "name": "Dashboard Page",
        "angular_path": "src/app/pages/dashboard/dashboard.component.ts",
        "react_path": "src/pages/Dashboard/Dashboard.tsx",
        "component_type": "page",
        "status": "completed",
        "priority": "critical",
        "estimated_hours": 40.0,
        "actual_hours": 38.5,
        "assigned_to": dev1_id,
        "description": "Main dashboard page with analytics widgets and overview charts",
        "dependencies": "ChartWidget, StatsCard, DataTable",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp2_id] = {
        "id": comp2_id,
        "name": "User Profile Feature",
        "angular_path": "src/app/features/user-profile/user-profile.component.ts",
        "react_path": None,
        "component_type": "feature",
        "status": "in_progress",
        "priority": "high",
        "estimated_hours": 24.0,
        "actual_hours": 12.0,
        "assigned_to": dev2_id,
        "description": "User profile management with avatar upload and settings",
        "dependencies": "AvatarUploader, FormFields",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp3_id] = {
        "id": comp3_id,
        "name": "Navigation Header",
        "angular_path": "src/app/layout/header/header.component.ts",
        "react_path": "src/components/layout/Header/Header.tsx",
        "component_type": "layout",
        "status": "completed",
        "priority": "critical",
        "estimated_hours": 16.0,
        "actual_hours": 14.0,
        "assigned_to": dev1_id,
        "description": "Main navigation header with responsive menu",
        "dependencies": "NavMenu, SearchBar, UserDropdown",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp4_id] = {
        "id": comp4_id,
        "name": "Data Table Component",
        "angular_path": "src/app/shared/data-table/data-table.component.ts",
        "react_path": None,
        "component_type": "shared",
        "status": "pending",
        "priority": "medium",
        "estimated_hours": 32.0,
        "actual_hours": None,
        "assigned_to": None,
        "description": "Reusable data table with sorting, filtering, and pagination",
        "dependencies": "Pagination, SortIcon, FilterDropdown",
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][comp5_id] = {
        "id": comp5_id,
        "name": "Authentication Module",
        "angular_path": "src/app/features/auth/auth.module.ts",
        "react_path": None,
        "component_type": "feature",
        "status": "blocked",
        "priority": "critical",
        "estimated_hours": 48.0,
        "actual_hours": 8.0,
        "assigned_to": dev2_id,
        "description": "Complete authentication flow with OAuth integration",
        "dependencies": "LoginForm, RegisterForm, OAuthButtons",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create migration notes
    note1_id = str(uuid.uuid4())
    note2_id = str(uuid.uuid4())
    note3_id = str(uuid.uuid4())
    note4_id = str(uuid.uuid4())
    
    store[_MIGRATION_NOTES][note1_id] = {
        "id": note1_id,
        "component_id": comp1_id,
        "note_type": "decision",
        "content": "Decided to use Recharts instead of Chart.js for better React integration",
        "created_at": now,
    }
    
    store[_MIGRATION_NOTES][note2_id] = {
        "id": note2_id,
        "component_id": comp2_id,
        "note_type": "todo",
        "content": "Need to implement avatar cropping functionality before upload",
        "created_at": now,
    }
    
    store[_MIGRATION_NOTES][note3_id] = {
        "id": note3_id,
        "component_id": comp5_id,
        "note_type": "issue",
        "content": "Blocked: Waiting for backend team to update OAuth endpoints for React app",
        "created_at": now,
    }
    
    store[_MIGRATION_NOTES][note4_id] = {
        "id": note4_id,
        "component_id": comp3_id,
        "note_type": "info",
        "content": "Used React Router NavLink for active state styling instead of custom logic",
        "created_at": now,
    }