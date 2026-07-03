import uuid
from datetime import datetime
from typing import Any, Optional
from src.schemas import (
    PhaseRequest, PhaseUpdate,
    ComponentRequest, ComponentUpdate,
    TeamMemberRequest, TeamMemberUpdate,
    PhaseSummary, TeamUtilization
)

_PHASES_COLLECTION = "phases"
_COMPONENTS_COLLECTION = "components"
_TEAM_MEMBERS_COLLECTION = "team_members"

# Phase functions
def create_phase(store: dict[str, Any], data: PhaseRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "completed_components": 0,
        "completion_percentage": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PHASES_COLLECTION][record_id] = record
    return record

def get_phases(store: dict[str, Any], status_filter: str = None) -> list[dict]:
    phases = list(store[_PHASES_COLLECTION].values())
    
    if status_filter:
        phases = [p for p in phases if p.get("status") == status_filter]
    
    # Calculate completion stats for each phase
    for phase in phases:
        _update_phase_completion(store, phase)
    
    return phases

def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    phase = store[_PHASES_COLLECTION].get(phase_id)
    if phase:
        _update_phase_completion(store, phase)
    return phase

def update_phase(store: dict[str, Any], phase_id: str, data: PhaseRequest) -> Optional[dict]:
    record = store[_PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    _update_phase_completion(store, record)
    return record

def delete_phase(store: dict[str, Any], phase_id: str) -> bool:
    if phase_id not in store[_PHASES_COLLECTION]:
        return False
    
    # Cascade delete related components
    components_to_delete = [
        comp_id for comp_id, comp in store[_COMPONENTS_COLLECTION].items()
        if comp.get("phase_id") == phase_id
    ]
    for comp_id in components_to_delete:
        del store[_COMPONENTS_COLLECTION][comp_id]
    
    del store[_PHASES_COLLECTION][phase_id]
    return True

def _update_phase_completion(store: dict[str, Any], phase: dict) -> None:
    """Update computed fields for a phase based on its components."""
    phase_id = phase["id"]
    components = [
        comp for comp in store[_COMPONENTS_COLLECTION].values()
        if comp.get("phase_id") == phase_id
    ]
    
    completed_count = sum(1 for comp in components if comp.get("status") == "completed")
    target = phase.get("target_components", 1)
    
    phase["completed_components"] = completed_count
    phase["completion_percentage"] = min(100.0, (completed_count / target) * 100.0)

# Component functions
def create_component(store: dict[str, Any], data: ComponentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS_COLLECTION][record_id] = record
    
    # Update phase completion
    phase = store[_PHASES_COLLECTION].get(data.phase_id)
    if phase:
        _update_phase_completion(store, phase)
    
    return _enrich_component(store, record)

def get_components(store: dict[str, Any], phase_id: str = None, status: str = None,
                  priority: str = None, search: str = None, sort_by: str = "created_at",
                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS_COLLECTION].values())
    
    # Apply filters
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower() or
               search_lower in str(i.get("description", "")).lower()
        ]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", ""), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "priority":
        priority_order = {"low": 1, "medium": 2, "high": 3, "critical": 4}
        items.sort(key=lambda i: priority_order.get(i.get("priority", "low"), 0), reverse=reverse)
    elif sort_by == "completion_percentage":
        items.sort(key=lambda i: i.get("completion_percentage", 0), reverse=reverse)
    else:  # created_at
        items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Enrich with related data
    enriched = [_enrich_component(store, comp) for comp in paginated]
    
    return {
        "data": enriched,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "pages": (total + page_size - 1) // page_size
        }
    }

def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[_COMPONENTS_COLLECTION].get(component_id)
    if component:
        return _enrich_component(store, component)
    return None

def update_component(store: dict[str, Any], component_id: str, data: ComponentRequest) -> Optional[dict]:
    record = store[_COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    old_status = record.get("status")
    old_phase_id = record.get("phase_id")
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Auto-update completion percentage based on status
    if data.status == "completed":
        record["completion_percentage"] = 100
    
    # Update phase completion stats if phase or status changed
    if old_phase_id != data.phase_id or old_status != data.status:
        if old_phase_id:
            old_phase = store[_PHASES_COLLECTION].get(old_phase_id)
            if old_phase:
                _update_phase_completion(store, old_phase)
        
        new_phase = store[_PHASES_COLLECTION].get(data.phase_id)
        if new_phase:
            _update_phase_completion(store, new_phase)
    
    return _enrich_component(store, record)

def delete_component(store: dict[str, Any], component_id: str) -> bool:
    component = store[_COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return False
    
    phase_id = component.get("phase_id")
    del store[_COMPONENTS_COLLECTION][component_id]
    
    # Update phase completion
    if phase_id:
        phase = store[_PHASES_COLLECTION].get(phase_id)
        if phase:
            _update_phase_completion(store, phase)
    
    return True

def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    """Add related data to component record."""
    enriched = component.copy()
    
    # Add phase name
    phase = store[_PHASES_COLLECTION].get(component.get("phase_id"))
    enriched["phase_name"] = phase.get("name") if phase else None
    
    # Add assignee name
    assignee = store[_TEAM_MEMBERS_COLLECTION].get(component.get("assigned_to"))
    enriched["assignee_name"] = assignee.get("name") if assignee else None
    
    return enriched

# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "assigned_components": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS_COLLECTION][record_id] = record
    return record

def get_team_members(store: dict[str, Any], role_filter: str = None, status_filter: str = None) -> list[dict]:
    members = list(store[_TEAM_MEMBERS_COLLECTION].values())
    
    if role_filter:
        members = [m for m in members if m.get("role") == role_filter]
    
    if status_filter:
        members = [m for m in members if m.get("status") == status_filter]
    
    # Update assigned components count
    for member in members:
        _update_member_assignments(store, member)
    
    return members

def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    member = store[_TEAM_MEMBERS_COLLECTION].get(member_id)
    if member:
        _update_member_assignments(store, member)
    return member

def get_team_member_by_email(store: dict[str, Any], email: str) -> Optional[dict]:
    for member in store[_TEAM_MEMBERS_COLLECTION].values():
        if member.get("email") == email:
            return member
    return None

def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberRequest) -> Optional[dict]:
    record = store[_TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    for field, value in data.model_dump().items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    _update_member_assignments(store, record)
    return record

def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[_TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Unassign components
    for component in store[_COMPONENTS_COLLECTION].values():
        if component.get("assigned_to") == member_id:
            component["assigned_to"] = None
    
    del store[_TEAM_MEMBERS_COLLECTION][member_id]
    return True

def _update_member_assignments(store: dict[str, Any], member: dict) -> None:
    """Update assigned components count for a team member."""
    member_id = member["id"]
    assigned_count = sum(
        1 for comp in store[_COMPONENTS_COLLECTION].values()
        if comp.get("assigned_to") == member_id
    )
    member["assigned_components"] = assigned_count

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS_COLLECTION].values())
    phases = list(store[_PHASES_COLLECTION].values())
    team_members = list(store[_TEAM_MEMBERS_COLLECTION].values())
    
    total_components = len(components)
    completed_components = sum(1 for comp in components if comp.get("status") == "completed")
    in_progress_components = sum(1 for comp in components if comp.get("status") == "in_progress")
    blocked_components = sum(1 for comp in components if comp.get("status") == "blocked")
    
    overall_completion = (completed_components / total_components * 100.0) if total_components > 0 else 0.0
    
    # Update phase completion stats
    for phase in phases:
        _update_phase_completion(store, phase)
    
    phases_summary = [
        PhaseSummary(
            phase_name=phase["name"],
            status=phase["status"],
            completion_percentage=phase["completion_percentage"]
        ).model_dump()
        for phase in phases
    ]
    
    active_members = sum(1 for member in team_members if member.get("status") == "active")
    total_members = len(team_members)
    
    # Calculate utilization based on members with assignments
    assigned_members = sum(
        1 for member in team_members
        if member.get("status") == "active" and any(
            comp.get("assigned_to") == member["id"] for comp in components
        )
    )
    utilization_percentage = (assigned_members / active_members * 100.0) if active_members > 0 else 0.0
    
    team_utilization = TeamUtilization(
        active_members=active_members,
        total_members=total_members,
        utilization_percentage=utilization_percentage
    ).model_dump()
    
    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "blocked_components": blocked_components,
        "overall_completion": overall_completion,
        "phases_summary": phases_summary,
        "team_utilization": team_utilization
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    # Seed phases
    if not store[_PHASES_COLLECTION]:
        phases_data = [
            PhaseRequest(
                name="Foundation Setup",
                description="Set up React development environment and migrate core utilities",
                start_week=1,
                end_week=4,
                target_components=15,
                status="completed"
            ),
            PhaseRequest(
                name="Component Library Migration",
                description="Migrate reusable UI components from Angular to React",
                start_week=5,
                end_week=12,
                target_components=25,
                status="in_progress"
            ),
            PhaseRequest(
                name="Feature Module Migration",
                description="Migrate main application features and business logic",
                start_week=13,
                end_week=24,
                target_components=40,
                status="not_started"
            ),
            PhaseRequest(
                name="Integration & Testing",
                description="End-to-end testing and production deployment preparation",
                start_week=25,
                end_week=28,
                target_components=10,
                status="not_started"
            )
        ]
        
        for phase_data in phases_data:
            create_phase(store, phase_data)
    
    # Seed team members
    if not store[_TEAM_MEMBERS_COLLECTION]:
        team_data = [
            TeamMemberRequest(
                name="Sarah Chen",
                email="sarah.chen@company.com",
                role="architect",
                status="active",
                skills=["React", "TypeScript", "Architecture", "Migration Planning"],
                hourly_rate=85.0
            ),
            TeamMemberRequest(
                name="Mike Rodriguez",
                email="mike.rodriguez@company.com",
                role="developer",
                status="active",
                skills=["React", "Angular", "JavaScript", "CSS"],
                hourly_rate=70.0
            ),
            TeamMemberRequest(
                name="Lisa Park",
                email="lisa.park@company.com",
                role="developer",
                status="active",
                skills=["React", "Redux", "TypeScript", "Testing"],
                hourly_rate=72.0
            ),
            TeamMemberRequest(
                name="David Kumar",
                email="david.kumar@company.com",
                role="tester",
                status="active",
                skills=["Jest", "Cypress", "QA", "Automated Testing"],
                hourly_rate=65.0
            ),
            TeamMemberRequest(
                name="Amanda Foster",
                email="amanda.foster@company.com",
                role="pm",
                status="active",
                skills=["Project Management", "Agile", "Stakeholder Management"],
                hourly_rate=90.0
            )
        ]
        
        for member_data in team_data:
            create_team_member(store, member_data)
    
    # Seed components
    if not store[_COMPONENTS_COLLECTION]:
        phases = list(store[_PHASES_COLLECTION].values())
        members = list(store[_TEAM_MEMBERS_COLLECTION].values())
        
        if phases and members:
            foundation_phase = next(p for p in phases if p["name"] == "Foundation Setup")
            component_phase = next(p for p in phases if p["name"] == "Component Library Migration")
            
            architect = next(m for m in members if m["role"] == "architect")
            developer1 = next(m for m in members if m["role"] == "developer" and "Mike" in m["name"])
            developer2 = next(m for m in members if m["role"] == "developer" and "Lisa" in m["name"])
            
            components_data = [
                # Foundation phase components
                ComponentRequest(
                    name="React Project Setup",
                    type="module",
                    description="Initialize React project with TypeScript and build configuration",
                    phase_id=foundation_phase["id"],
                    assigned_to=architect["id"],
                    priority="critical",
                    status="completed",
                    estimated_hours=16,
                    actual_hours=18,
                    completion_percentage=100,
                    notes="Completed with Vite build tool and ESLint configuration"
                ),
                ComponentRequest(
                    name="Utility Functions Migration",
                    type="service",
                    description="Migrate common utility functions from Angular services",
                    phase_id=foundation_phase["id"],
                    assigned_to=developer1["id"],
                    priority="high",
                    status="completed",
                    estimated_hours=24,
                    actual_hours=22,
                    completion_percentage=100
                ),
                ComponentRequest(
                    name="API Client Setup",
                    type="service",
                    description="Set up HTTP client and API integration layer",
                    phase_id=foundation_phase["id"],
                    assigned_to=developer2["id"],
                    priority="high",
                    status="completed",
                    estimated_hours=20,
                    actual_hours=25,
                    completion_percentage=100
                ),
                # Component library phase
                ComponentRequest(
                    name="Button Component",
                    type="component",
                    description="Migrate button component with all variants and states",
                    phase_id=component_phase["id"],
                    assigned_to=developer1["id"],
                    priority="high",
                    status="completed",
                    estimated_hours=12,
                    actual_hours=10,
                    completion_percentage=100
                ),
                ComponentRequest(
                    name="Modal Component",
                    type="component",
                    description="Create reusable modal component with backdrop and animations",
                    phase_id=component_phase["id"],
                    assigned_to=developer2["id"],
                    priority="medium",
                    status="in_progress",
                    estimated_hours=16,
                    actual_hours=8,
                    completion_percentage=60,
                    notes="Working on accessibility features and keyboard navigation"
                ),
                ComponentRequest(
                    name="Form Input Components",
                    type="component",
                    description="Migrate text inputs, selects, checkboxes with validation",
                    phase_id=component_phase["id"],
                    assigned_to=developer1["id"],
                    priority="high",
                    status="testing",
                    estimated_hours=32,
                    actual_hours=28,
                    completion_percentage=90
                ),
                ComponentRequest(
                    name="Data Table Component",
                    type="component",
                    description="Complex table with sorting, filtering, and pagination",
                    phase_id=component_phase["id"],
                    assigned_to=developer2["id"],
                    priority="medium",
                    status="blocked",
                    estimated_hours=40,
                    actual_hours=15,
                    completion_percentage=25,
                    notes="Blocked pending decision on virtualization library"
                )
            ]
            
            for component_data in components_data:
                create_component(store, component_data)