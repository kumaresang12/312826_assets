import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    PhaseUpdate
)
from src.database import get_store


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Validate assigned_to_id exists if provided
    if data.assigned_to_id:
        if data.assigned_to_id not in store["team_members"]:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "test_coverage": None,
        "lighthouse_score": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store["components"][record_id] = record
    return _enrich_component(store, record)


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store["components"].get(component_id)
    if record is None:
        return None
    return _enrich_component(store, record)


def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority: str = None,
    phase: int = None,
    assigned_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["components"].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by phase
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with assigned_to_name
    enriched = [_enrich_component(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store["components"].get(component_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assigned_to_id exists if provided
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store["team_members"]:
            return "team_member_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store["components"]:
        return False
    del store["components"][component_id]
    return True


def _enrich_component(store: dict[str, Any], record: dict) -> dict:
    enriched = dict(record)
    assigned_to_id = record.get("assigned_to_id")
    if assigned_to_id and assigned_to_id in store["team_members"]:
        enriched["assigned_to_name"] = store["team_members"][assigned_to_id]["name"]
    else:
        enriched["assigned_to_name"] = None
    return enriched


# Team Member Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Any:
    # Check email uniqueness
    for member in store["team_members"].values():
        if member["email"].lower() == data.email.lower():
            return "email_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store["team_members"][record_id] = record
    return _enrich_team_member(store, record)


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store["team_members"].get(member_id)
    if record is None:
        return None
    return _enrich_team_member(store, record)


def get_team_members(
    store: dict[str, Any],
    search: str = None,
    role: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["team_members"].values())
    
    # Search by name or email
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
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with component counts
    enriched = [_enrich_team_member(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[Any]:
    record = store["team_members"].get(member_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing
    if "email" in update_data and update_data["email"]:
        for mid, member in store["team_members"].items():
            if mid != member_id and member["email"].lower() == update_data["email"].lower():
                return "email_exists"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_team_member(store, record)


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store["team_members"]:
        return False
    
    # Set assigned_to_id to NULL for all components assigned to this member
    for component in store["components"].values():
        if component.get("assigned_to_id") == member_id:
            component["assigned_to_id"] = None
    
    del store["team_members"][member_id]
    return True


def _enrich_team_member(store: dict[str, Any], record: dict) -> dict:
    enriched = dict(record)
    member_id = record["id"]
    
    components_assigned = 0
    components_completed = 0
    
    for component in store["components"].values():
        if component.get("assigned_to_id") == member_id:
            components_assigned += 1
            if component.get("status") == "completed":
                components_completed += 1
    
    enriched["components_assigned"] = components_assigned
    enriched["components_completed"] = components_completed
    return enriched


# Phase Functions
def list_phases(store: dict[str, Any]) -> dict:
    items = list(store["phases"].values())
    items.sort(key=lambda x: x.get("phase_number", 0))
    
    # Enrich with completed_components
    enriched = [_enrich_phase(store, item) for item in items]
    
    return {"items": enriched}


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    record = store["phases"].get(phase_id)
    if record is None:
        return None
    return _enrich_phase(store, record)


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    record = store["phases"].get(phase_id)
    if record is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_phase(store, record)


def _enrich_phase(store: dict[str, Any], record: dict) -> dict:
    enriched = dict(record)
    phase_number = record.get("phase_number")
    
    completed_components = 0
    for component in store["components"].values():
        if component.get("phase") == phase_number and component.get("status") == "completed":
            completed_components += 1
    
    enriched["completed_components"] = completed_components
    return enriched


# Dashboard Stats Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store["components"].values())
    team_members = list(store["team_members"].values())
    phases = list(store["phases"].values())
    
    total_components = len(components)
    completed_components = sum(1 for c in components if c.get("status") == "completed")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    pending_components = sum(1 for c in components if c.get("status") == "pending")
    
    completion_percentage = (completed_components / total_components * 100) if total_components > 0 else 0.0
    
    # Current phase - find the phase that is in_progress, or the lowest not_started
    current_phase = 0
    for phase in sorted(phases, key=lambda x: x.get("phase_number", 0)):
        if phase.get("status") == "in_progress":
            current_phase = phase.get("phase_number", 0)
            break
        if phase.get("status") == "not_started" and current_phase == 0:
            current_phase = phase.get("phase_number", 0)
    
    # Budget calculations
    total_budget = sum(p.get("budget_allocated", 0) for p in phases)
    budget_spent = sum(p.get("budget_spent", 0) for p in phases)
    budget_remaining = total_budget - budget_spent
    
    # Average lighthouse score and test coverage from completed components
    completed_with_lighthouse = [c for c in components if c.get("status") == "completed" and c.get("lighthouse_score") is not None]
    completed_with_coverage = [c for c in components if c.get("status") == "completed" and c.get("test_coverage") is not None]
    
    average_lighthouse_score = None
    if completed_with_lighthouse:
        average_lighthouse_score = sum(c["lighthouse_score"] for c in completed_with_lighthouse) / len(completed_with_lighthouse)
    
    average_test_coverage = None
    if completed_with_coverage:
        average_test_coverage = sum(c["test_coverage"] for c in completed_with_coverage) / len(completed_with_coverage)
    
    # Team stats
    team_size = len(team_members)
    average_skill_level = 0.0
    if team_members:
        average_skill_level = sum(m.get("skill_level", 0) for m in team_members) / len(team_members)
    
    # Components by status
    components_by_status = {}
    for c in components:
        status = c.get("status", "pending")
        components_by_status[status] = components_by_status.get(status, 0) + 1
    
    # Components by priority
    components_by_priority = {}
    for c in components:
        priority = c.get("priority", "P3")
        components_by_priority[priority] = components_by_priority.get(priority, 0) + 1
    
    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "pending_components": pending_components,
        "completion_percentage": round(completion_percentage, 2),
        "current_phase": current_phase,
        "total_budget": total_budget,
        "budget_spent": budget_spent,
        "budget_remaining": budget_remaining,
        "average_lighthouse_score": round(average_lighthouse_score, 2) if average_lighthouse_score is not None else None,
        "average_test_coverage": round(average_test_coverage, 2) if average_test_coverage is not None else None,
        "team_size": team_size,
        "average_skill_level": round(average_skill_level, 2),
        "components_by_status": components_by_status,
        "components_by_priority": components_by_priority,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store["team_members"] or store["components"] or store["phases"]:
        return
    
    now = datetime.utcnow()
    
    # Create team members
    team_members = [
        {
            "id": str(uuid.uuid4()),
            "name": "Sarah Chen",
            "email": "sarah.chen@company.com",
            "role": "architect",
            "skill_level": 9.5,
            "fte_allocation": 1.0,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Michael Rodriguez",
            "email": "michael.rodriguez@company.com",
            "role": "senior_developer",
            "skill_level": 8.5,
            "fte_allocation": 1.0,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Emily Johnson",
            "email": "emily.johnson@company.com",
            "role": "mid_developer",
            "skill_level": 7.0,
            "fte_allocation": 0.8,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "David Kim",
            "email": "david.kim@company.com",
            "role": "junior_developer",
            "skill_level": 5.5,
            "fte_allocation": 1.0,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Lisa Martinez",
            "email": "lisa.martinez@company.com",
            "role": "qa_lead",
            "skill_level": 8.0,
            "fte_allocation": 0.5,
            "created_at": now,
            "updated_at": now,
        },
    ]
    
    for member in team_members:
        store["team_members"][member["id"]] = member
    
    # Create phases
    phases = [
        {
            "id": str(uuid.uuid4()),
            "phase_number": 0,
            "name": "Setup & Planning",
            "description": "Project setup, tooling configuration, and migration planning",
            "status": "completed",
            "start_date": date.today() - timedelta(days=60),
            "end_date": date.today() - timedelta(days=45),
            "budget_allocated": 50000.0,
            "budget_spent": 48000.0,
            "target_components": 5,
            "test_coverage": 95.0,
            "lighthouse_score": 92,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "phase_number": 1,
            "name": "Core Components",
            "description": "Migration of core shared components and utilities",
            "status": "in_progress",
            "start_date": date.today() - timedelta(days=44),
            "end_date": None,
            "budget_allocated": 120000.0,
            "budget_spent": 65000.0,
            "target_components": 25,
            "test_coverage": 82.5,
            "lighthouse_score": 88,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "phase_number": 2,
            "name": "Feature Modules",
            "description": "Migration of main feature modules and pages",
            "status": "not_started",
            "start_date": None,
            "end_date": None,
            "budget_allocated": 200000.0,
            "budget_spent": 0.0,
            "target_components": 50,
            "test_coverage": None,
            "lighthouse_score": None,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "phase_number": 3,
            "name": "Integration & Testing",
            "description": "End-to-end integration and comprehensive testing",
            "status": "not_started",
            "start_date": None,
            "end_date": None,
            "budget_allocated": 80000.0,
            "budget_spent": 0.0,
            "target_components": 15,
            "test_coverage": None,
            "lighthouse_score": None,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "phase_number": 4,
            "name": "Deployment & Cleanup",
            "description": "Production deployment and legacy code cleanup",
            "status": "not_started",
            "start_date": None,
            "end_date": None,
            "budget_allocated": 50000.0,
            "budget_spent": 0.0,
            "target_components": 10,
            "test_coverage": None,
            "lighthouse_score": None,
            "created_at": now,
            "updated_at": now,
        },
    ]
    
    for phase in phases:
        store["phases"][phase["id"]] = phase
    
    # Get member IDs for assignment
    member_ids = list(store["team_members"].keys())
    
    # Create components
    components = [
        {
            "id": str(uuid.uuid4()),
            "name": "ButtonComponent",
            "description": "Primary button component with various variants",
            "angular_path": "src/app/shared/components/button/button.component.ts",
            "react_path": "src/components/ui/Button.tsx",
            "status": "completed",
            "priority": "P0",
            "phase": 0,
            "estimated_hours": 8.0,
            "actual_hours": 6.5,
            "assigned_to_id": member_ids[0],
            "test_coverage": 98.0,
            "lighthouse_score": 95,
            "notes": "Migrated with full accessibility support",
            "created_at": now - timedelta(days=50),
            "updated_at": now - timedelta(days=45),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "InputFieldComponent",
            "description": "Form input field with validation",
            "angular_path": "src/app/shared/components/input-field/input-field.component.ts",
            "react_path": "src/components/ui/InputField.tsx",
            "status": "completed",
            "priority": "P0",
            "phase": 0,
            "estimated_hours": 12.0,
            "actual_hours": 14.0,
            "assigned_to_id": member_ids[1],
            "test_coverage": 92.0,
            "lighthouse_score": 90,
            "notes": "Added react-hook-form integration",
            "created_at": now - timedelta(days=48),
            "updated_at": now - timedelta(days=42),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "NavigationComponent",
            "description": "Main navigation menu and sidebar",
            "angular_path": "src/app/core/components/navigation/navigation.component.ts",
            "react_path": "src/components/layout/Navigation.tsx",
            "status": "in_progress",
            "priority": "P0",
            "phase": 1,
            "estimated_hours": 24.0,
            "actual_hours": 16.0,
            "assigned_to_id": member_ids[0],
            "test_coverage": 75.0,
            "lighthouse_score": None,
            "notes": "Working on responsive mobile menu",
            "created_at": now - timedelta(days=30),
            "updated_at": now - timedelta(days=2),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "DataTableComponent",
            "description": "Sortable and filterable data table",
            "angular_path": "src/app/shared/components/data-table/data-table.component.ts",
            "react_path": None,
            "status": "in_progress",
            "priority": "P1",
            "phase": 1,
            "estimated_hours": 40.0,
            "actual_hours": 20.0,
            "assigned_to_id": member_ids[1],
            "test_coverage": 60.0,
            "lighthouse_score": None,
            "notes": "Implementing virtualization for large datasets",
            "created_at": now - timedelta(days=25),
            "updated_at": now - timedelta(days=1),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "ModalDialogComponent",
            "description": "Reusable modal dialog with animations",
            "angular_path": "src/app/shared/components/modal-dialog/modal-dialog.component.ts",
            "react_path": None,
            "status": "pending",
            "priority": "P1",
            "phase": 1,
            "estimated_hours": 16.0,
            "actual_hours": None,
            "assigned_to_id": member_ids[2],
            "test_coverage": None,
            "lighthouse_score": None,
            "notes": None,
            "created_at": now - timedelta(days=20),
            "updated_at": now - timedelta(days=20),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "UserProfileComponent",
            "description": "User profile page and settings",
            "angular_path": "src/app/features/user/components/profile/profile.component.ts",
            "react_path": None,
            "status": "pending",
            "priority": "P2",
            "phase": 2,
            "estimated_hours": 32.0,
            "actual_hours": None,
            "assigned_to_id": None,
            "test_coverage": None,
            "lighthouse_score": None,
            "notes": "Blocked by authentication service migration",
            "created_at": now - timedelta(days=15),
            "updated_at": now - timedelta(days=15),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "DashboardComponent",
            "description": "Main dashboard with charts and widgets",
            "angular_path": "src/app/features/dashboard/components/dashboard/dashboard.component.ts",
            "react_path": None,
            "status": "pending",
            "priority": "P1",
            "phase": 2,
            "estimated_hours": 48.0,
            "actual_hours": None,
            "assigned_to_id": None,
            "test_coverage": None,
            "lighthouse_score": None,
            "notes": "Requires chart library selection for React",
            "created_at": now - timedelta(days=10),
            "updated_at": now - timedelta(days=10),
        },
        {
            "id": str(uuid.uuid4()),
            "name": "NotificationService",
            "description": "Toast notifications and alerts service",
            "angular_path": "src/app/core/services/notification.service.ts",
            "react_path": "src/hooks/useNotification.ts",
            "status": "testing",
            "priority": "P0",
            "phase": 1,
            "estimated_hours": 8.0,
            "actual_hours": 10.0,
            "assigned_to_id": member_ids[3],
            "test_coverage": 88.0,
            "lighthouse_score": 92,
            "notes": "Using react-hot-toast, verifying all notification types",
            "created_at": now - timedelta(days=18),
            "updated_at": now - timedelta(days=3),
        },
    ]
    
    for component in components:
        store["components"][component["id"]] = component