"""Core business logic for Migration Tracker API."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    IncidentCreate, IncidentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
)
from src.database import get_store

_COMPONENTS = "components"
_INCIDENTS = "incidents"
_TEAM_MEMBERS = "team_members"


# Helper functions
def _get_team_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    """Get team member name by ID."""
    if not member_id:
        return None
    member = store[_TEAM_MEMBERS].get(member_id)
    return member["name"] if member else None


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    """Get component name by ID."""
    if not component_id:
        return None
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


def _count_components_migrated(store: dict[str, Any], member_id: str) -> int:
    """Count components migrated/verified by a team member."""
    count = 0
    for component in store[_COMPONENTS].values():
        if component.get("assigned_to_id") == member_id and component.get("status") in ("migrated", "verified"):
            count += 1
    return count


def _next_incident_number(store: dict[str, Any]) -> str:
    """Generate next incident number as INC-NNN."""
    count = len(store[_INCIDENTS])
    return f"INC-{count + 1:03d}"


def _check_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if component name is unique."""
    for comp_id, comp in store[_COMPONENTS].items():
        if comp["name"].lower() == name.lower() and comp_id != exclude_id:
            return False
    return True


def _check_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if team member email is unique."""
    for member_id, member in store[_TEAM_MEMBERS].items():
        if member["email"].lower() == email.lower() and member_id != exclude_id:
            return False
    return True


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    # Check name uniqueness
    if not _check_name_unique(store, data.name):
        return {"error": "name_exists"}
    
    # Validate assigned_to_id if provided
    if data.assigned_to_id and data.assigned_to_id not in store[_TEAM_MEMBERS]:
        return {"error": "team_member_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "migrated_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COMPONENTS][record_id] = record
    
    # Add joined field
    result = {**record}
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    result = {**record}
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    phase: Optional[int] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all components with filtering and pagination."""
    items = list(store[_COMPONENTS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add joined fields
    result_items = []
    for item in paginated:
        result = {**item}
        result["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to_id"))
        result_items.append(result)
    
    return {
        "items": result_items,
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
    
    # Check name uniqueness if name is being updated
    if "name" in update_data and not _check_name_unique(store, update_data["name"], component_id):
        return {"error": "name_exists"}
    
    # Validate assigned_to_id if provided
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "team_member_not_found"}
    
    # Check if status changed to migrated or verified
    old_status = record.get("status")
    new_status = update_data.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set migrated_at if status changed to migrated or verified and not already set
    if new_status in ("migrated", "verified") and old_status not in ("migrated", "verified"):
        if not record.get("migrated_at"):
            record["migrated_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Add joined field
    result = {**record}
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Set component_id to NULL in related incidents
    for incident in store[_INCIDENTS].values():
        if incident.get("component_id") == component_id:
            incident["component_id"] = None
    
    del store[_COMPONENTS][component_id]
    return True


# Incident functions
def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    """Create a new incident."""
    # Validate component_id if provided
    if data.component_id and data.component_id not in store[_COMPONENTS]:
        return {"error": "component_not_found"}
    
    # Validate reported_by_id if provided
    if data.reported_by_id and data.reported_by_id not in store[_TEAM_MEMBERS]:
        return {"error": "team_member_not_found"}
    
    # Validate assigned_to_id if provided
    if data.assigned_to_id and data.assigned_to_id not in store[_TEAM_MEMBERS]:
        return {"error": "team_member_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        **data.model_dump(),
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_INCIDENTS][record_id] = record
    
    # Add joined fields
    result = {**record}
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["reported_by_name"] = _get_team_member_name(store, record.get("reported_by_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    """Get an incident by ID."""
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    result = {**record}
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["reported_by_name"] = _get_team_member_name(store, record.get("reported_by_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def get_incidents(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all incidents with filtering and pagination."""
    items = list(store[_INCIDENTS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("title"), str) else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add joined fields
    result_items = []
    for item in paginated:
        result = {**item}
        result["component_name"] = _get_component_name(store, item.get("component_id"))
        result["reported_by_name"] = _get_team_member_name(store, item.get("reported_by_id"))
        result["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to_id"))
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    """Update an incident."""
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate component_id if provided
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return {"error": "component_not_found"}
    
    # Validate reported_by_id if provided
    if "reported_by_id" in update_data and update_data["reported_by_id"]:
        if update_data["reported_by_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "team_member_not_found"}
    
    # Validate assigned_to_id if provided
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "team_member_not_found"}
    
    # Check if status changed to resolved or closed
    old_status = record.get("status")
    new_status = update_data.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set resolved_at if status changed to resolved or closed and not already set
    if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
        if not record.get("resolved_at"):
            record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    # Add joined fields
    result = {**record}
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["reported_by_name"] = _get_team_member_name(store, record.get("reported_by_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    """Delete an incident."""
    if incident_id not in store[_INCIDENTS]:
        return False
    
    del store[_INCIDENTS][incident_id]
    return True


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    # Check email uniqueness
    if not _check_email_unique(store, data.email):
        return {"error": "email_exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][record_id] = record
    
    # Add computed field
    result = {**record}
    result["components_migrated"] = _count_components_migrated(store, record_id)
    return result


def get_team_member(store: dict[str, Any], team_member_id: str) -> Optional[dict]:
    """Get a team member by ID."""
    record = store[_TEAM_MEMBERS].get(team_member_id)
    if not record:
        return None
    
    result = {**record}
    result["components_migrated"] = _count_components_migrated(store, team_member_id)
    return result


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all team members with filtering and pagination."""
    items = list(store[_TEAM_MEMBERS].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Add computed field before sorting
    items_with_computed = []
    for item in items:
        result = {**item}
        result["components_migrated"] = _count_components_migrated(store, item["id"])
        items_with_computed.append(result)
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else 0
        return val
    
    items_with_computed.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items_with_computed)
    start = (page - 1) * page_size
    paginated = items_with_computed[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], team_member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    record = store[_TEAM_MEMBERS].get(team_member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data and not _check_email_unique(store, update_data["email"], team_member_id):
        return {"error": "email_exists"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    result = {**record}
    result["components_migrated"] = _count_components_migrated(store, team_member_id)
    return result


def delete_team_member(store: dict[str, Any], team_member_id: str) -> bool:
    """Delete a team member."""
    if team_member_id not in store[_TEAM_MEMBERS]:
        return False
    
    # Set assigned_to_id to NULL in related components
    for component in store[_COMPONENTS].values():
        if component.get("assigned_to_id") == team_member_id:
            component["assigned_to_id"] = None
    
    # Set assigned_to_id and reported_by_id to NULL in related incidents
    for incident in store[_INCIDENTS].values():
        if incident.get("assigned_to_id") == team_member_id:
            incident["assigned_to_id"] = None
        if incident.get("reported_by_id") == team_member_id:
            incident["reported_by_id"] = None
    
    del store[_TEAM_MEMBERS][team_member_id]
    return True


# Dashboard function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get migration dashboard summary statistics."""
    components = list(store[_COMPONENTS].values())
    incidents = list(store[_INCIDENTS].values())
    team_members = list(store[_TEAM_MEMBERS].values())
    
    total_components = len(components)
    components_pending = sum(1 for c in components if c.get("status") == "pending")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_migrated = sum(1 for c in components if c.get("status") == "migrated")
    components_verified = sum(1 for c in components if c.get("status") == "verified")
    
    migration_percentage = 0.0
    if total_components > 0:
        migration_percentage = ((components_migrated + components_verified) / total_components) * 100
    
    open_incidents = sum(1 for i in incidents if i.get("status") in ("open", "investigating"))
    p1_incidents = sum(1 for i in incidents if i.get("severity") == "P1" and i.get("status") in ("open", "investigating"))
    p2_incidents = sum(1 for i in incidents if i.get("severity") == "P2" and i.get("status") in ("open", "investigating"))
    
    active_members = [m for m in team_members if m.get("is_active")]
    team_avg_proficiency = 0.0
    if active_members:
        team_avg_proficiency = sum(m.get("react_proficiency", 0) for m in active_members) / len(active_members)
    
    total_training_hours = sum(m.get("training_hours_completed", 0) for m in team_members)
    
    return {
        "total_components": total_components,
        "components_pending": components_pending,
        "components_in_progress": components_in_progress,
        "components_migrated": components_migrated,
        "components_verified": components_verified,
        "migration_percentage": round(migration_percentage, 2),
        "open_incidents": open_incidents,
        "p1_incidents": p1_incidents,
        "p2_incidents": p2_incidents,
        "team_avg_proficiency": round(team_avg_proficiency, 2),
        "total_training_hours": total_training_hours,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if store is empty
    if store[_TEAM_MEMBERS] or store[_COMPONENTS] or store[_INCIDENTS]:
        return
    
    # Create team members first (needed for FK references)
    team_members_data = [
        TeamMemberCreate(
            name="Sarah Chen",
            email="sarah.chen@company.com",
            role="architect",
            react_proficiency=95,
            training_hours_completed=120,
            is_active=True,
        ),
        TeamMemberCreate(
            name="Michael Rodriguez",
            email="michael.rodriguez@company.com",
            role="senior_dev",
            react_proficiency=85,
            training_hours_completed=80,
            is_active=True,
        ),
        TeamMemberCreate(
            name="Emily Watson",
            email="emily.watson@company.com",
            role="mid_dev",
            react_proficiency=65,
            training_hours_completed=40,
            is_active=True,
        ),
        TeamMemberCreate(
            name="James Park",
            email="james.park@company.com",
            role="devops",
            react_proficiency=45,
            training_hours_completed=20,
            is_active=True,
        ),
        TeamMemberCreate(
            name="Lisa Thompson",
            email="lisa.thompson@consultancy.com",
            role="consultant",
            react_proficiency=90,
            training_hours_completed=100,
            is_active=True,
        ),
    ]
    
    created_members = []
    for data in team_members_data:
        result = create_team_member(store, data)
        created_members.append(result)
    
    # Create components
    components_data = [
        ComponentCreate(
            name="UserProfileComponent",
            description="Main user profile page with account settings and preferences",
            angular_path="src/app/user/profile/profile.component.ts",
            react_path="src/components/user/Profile.tsx",
            status="migrated",
            priority="critical",
            phase=2,
            complexity_score=7,
            test_coverage=85.5,
            assigned_to_id=created_members[0]["id"],
            notes="Successfully migrated with full test coverage",
        ),
        ComponentCreate(
            name="DashboardWidgetComponent",
            description="Reusable dashboard widget container",
            angular_path="src/app/dashboard/widget/widget.component.ts",
            react_path="src/components/dashboard/Widget.tsx",
            status="verified",
            priority="high",
            phase=2,
            complexity_score=5,
            test_coverage=92.0,
            assigned_to_id=created_members[1]["id"],
            notes="Verified and deployed to production",
        ),
        ComponentCreate(
            name="NavigationMenuComponent",
            description="Main navigation sidebar with role-based access",
            angular_path="src/app/shared/navigation/navigation.component.ts",
            status="in_progress",
            priority="critical",
            phase=3,
            complexity_score=8,
            test_coverage=45.0,
            assigned_to_id=created_members[2]["id"],
            notes="Working on role-based rendering logic",
        ),
        ComponentCreate(
            name="DataTableComponent",
            description="Generic data table with sorting, filtering, and pagination",
            angular_path="src/app/shared/data-table/data-table.component.ts",
            status="pending",
            priority="high",
            phase=3,
            complexity_score=9,
            assigned_to_id=created_members[1]["id"],
            notes="Complex component - needs thorough planning",
        ),
        ComponentCreate(
            name="FormValidationService",
            description="Centralized form validation service",
            angular_path="src/app/core/services/form-validation.service.ts",
            status="pending",
            priority="medium",
            phase=4,
            complexity_score=6,
            notes="Will convert to custom React hooks",
        ),
    ]
    
    created_components = []
    for data in components_data:
        result = create_component(store, data)
        created_components.append(result)
    
    # Create incidents
    incidents_data = [
        IncidentCreate(
            title="Navigation menu breaks on mobile viewport",
            description="After migrating NavigationMenuComponent, the responsive behavior stopped working correctly on mobile devices. Menu items overlap when viewport width is less than 768px.",
            severity="P2",
            status="investigating",
            component_id=created_components[2]["id"],
            reported_by_id=created_members[3]["id"],
            assigned_to_id=created_members[2]["id"],
            notes="Investigating CSS flex container issues",
        ),
        IncidentCreate(
            title="Memory leak in Dashboard Widget",
            description="Performance monitoring detected memory leak in DashboardWidgetComponent. Memory usage increases by ~5MB per hour when dashboard is open. Suspected cause: unsubscribed observables in Angular code not properly cleaned up during React migration.",
            severity="P1",
            status="open",
            component_id=created_components[1]["id"],
            reported_by_id=created_members[0]["id"],
            assigned_to_id=created_members[1]["id"],
            root_cause="Missing cleanup in useEffect hooks",
        ),
        IncidentCreate(
            title="User profile save button disabled incorrectly",
            description="Save button remains disabled even when form is valid and has changes. Regression introduced during React migration.",
            severity="P3",
            status="resolved",
            component_id=created_components[0]["id"],
            reported_by_id=created_members[2]["id"],
            assigned_to_id=created_members[0]["id"],
            root_cause="Form dirty state not properly tracked in React state",
            resolution="Implemented useFormState custom hook to properly track form changes",
        ),
        IncidentCreate(
            title="Build pipeline fails for Phase 3 components",
            description="Jenkins pipeline for Phase 3 React components fails with TypeScript strict mode errors. Need to update tsconfig.json settings.",
            severity="P2",
            status="closed",
            reported_by_id=created_members[3]["id"],
            assigned_to_id=created_members[3]["id"],
            root_cause="Incompatible TypeScript configuration between Angular and React projects",
            resolution="Created separate tsconfig for React migration with appropriate strict settings",
        ),
    ]
    
    for data in incidents_data:
        create_incident(store, data)