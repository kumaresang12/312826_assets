"""Core business logic using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    DefectCreate, DefectUpdate,
)

COMPONENTS_COLLECTION = "components"
TEAM_MEMBERS_COLLECTION = "team_members"
DEFECTS_COLLECTION = "defects"


# Helper functions
def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    if not assignee_id:
        return None
    team_member = store[TEAM_MEMBERS_COLLECTION].get(assignee_id)
    return team_member["name"] if team_member else None


def _get_component_name(store: dict[str, Any], component_id: str) -> str:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else "Unknown"


def _is_overdue(component: dict) -> bool:
    if component.get("status") == "completed":
        return False
    due_date = component.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[DEFECTS_COLLECTION])
    return f"DEF-{count + 1:03d}"


def _compute_team_member_stats(store: dict[str, Any], member_id: str) -> tuple[int, int]:
    components = store[COMPONENTS_COLLECTION].values()
    assigned_count = sum(1 for c in components if c.get("assignee_id") == member_id)
    completed_points = sum(
        c.get("story_points", 0) for c in components
        if c.get("assignee_id") == member_id and c.get("status") == "completed"
    )
    return assigned_count, completed_points


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Validate assignee_id if provided
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
        return {"error": "Team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    
    # Return with computed fields
    return {
        **record,
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
        "is_overdue": _is_overdue(record),
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    return {
        **record,
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
        "is_overdue": _is_overdue(record),
    }


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    assignee_id: Optional[str] = None,
    complexity: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "due_date":
        items.sort(key=lambda i: i.get(sort_by) or date.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "assignee_name": _get_assignee_name(store, item.get("assignee_id")),
            "is_overdue": _is_overdue(item),
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assignee_id if being updated
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "Team member not found"}
    
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
        "is_overdue": _is_overdue(record),
    }


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete related defects
    defects_to_delete = [
        d_id for d_id, d in store[DEFECTS_COLLECTION].items()
        if d.get("component_id") == component_id
    ]
    for d_id in defects_to_delete:
        del store[DEFECTS_COLLECTION][d_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    # Check email uniqueness
    for member in store[TEAM_MEMBERS_COLLECTION].values():
        if member.get("email") == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    
    return {
        **record,
        "assigned_components_count": 0,
        "completed_story_points": 0,
    }


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    assigned_count, completed_points = _compute_team_member_stats(store, member_id)
    
    return {
        **record,
        "assigned_components_count": assigned_count,
        "completed_story_points": completed_points,
    }


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    react_experience: Optional[bool] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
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
    
    # Filter by react_experience
    if react_experience is not None:
        items = [i for i in items if i.get("react_experience") == react_experience]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    result_items = []
    for item in paginated:
        assigned_count, completed_points = _compute_team_member_stats(store, item["id"])
        result_items.append({
            **item,
            "assigned_components_count": assigned_count,
            "completed_story_points": completed_points,
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data and update_data["email"] != record.get("email"):
        for member in store[TEAM_MEMBERS_COLLECTION].values():
            if member.get("email") == update_data["email"] and member["id"] != member_id:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field not in ["id", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    assigned_count, completed_points = _compute_team_member_stats(store, member_id)
    
    return {
        **record,
        "assigned_components_count": assigned_count,
        "completed_story_points": completed_points,
    }


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    # Set assignee_id to NULL on related components
    for component in store[COMPONENTS_COLLECTION].values():
        if component.get("assignee_id") == member_id:
            component["assignee_id"] = None
            component["updated_at"] = datetime.utcnow()
    
    # Set assignee_id to NULL on related defects
    for defect in store[DEFECTS_COLLECTION].values():
        if defect.get("assignee_id") == member_id:
            defect["assignee_id"] = None
            defect["updated_at"] = datetime.utcnow()
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    # Validate component_id
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return {"error": "Component not found"}
    
    # Validate assignee_id if provided
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS_COLLECTION]:
        return {"error": "Team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS_COLLECTION][record_id] = record
    
    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if not record:
        return None
    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
    }


def get_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[DEFECTS_COLLECTION].values())
    
    # Search by title or description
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
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "severity":
        severity_order = {"p0": 0, "p1": 1, "p2": 2, "p3": 3}
        items.sort(key=lambda i: severity_order.get(i.get("severity", "p3"), 4), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "component_name": _get_component_name(store, item["component_id"]),
            "assignee_name": _get_assignee_name(store, item.get("assignee_id")),
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate component_id if being updated
    if "component_id" in update_data:
        if update_data["component_id"] not in store[COMPONENTS_COLLECTION]:
            return {"error": "Component not found"}
    
    # Validate assignee_id if being updated
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS_COLLECTION]:
            return {"error": "Team member not found"}
    
    for field, value in update_data.items():
        if field not in ["id", "defect_number", "created_at"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
        "assignee_name": _get_assignee_name(store, record.get("assignee_id")),
    }


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[DEFECTS_COLLECTION]:
        return False
    del store[DEFECTS_COLLECTION][defect_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    defects = list(store[DEFECTS_COLLECTION].values())
    team_members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    # Components by status
    components_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "completed": 0,
        "blocked": 0,
    }
    for c in components:
        status = c.get("status", "pending")
        if status in components_by_status:
            components_by_status[status] += 1
    
    # Components by phase
    components_by_phase = {
        "phase_1": 0,
        "phase_2a": 0,
        "phase_2b": 0,
        "phase_2c": 0,
        "phase_3a": 0,
        "phase_3b": 0,
    }
    for c in components:
        phase = c.get("phase")
        if phase in components_by_phase:
            components_by_phase[phase] += 1
    
    # Story points
    total_story_points = sum(c.get("story_points", 0) for c in components)
    completed_story_points = sum(
        c.get("story_points", 0) for c in components
        if c.get("status") == "completed"
    )
    
    # Completion percentage
    completion_percentage = 0.0
    if total_story_points > 0:
        completion_percentage = round((completed_story_points / total_story_points) * 100, 2)
    
    # Defects by severity
    defects_by_severity = {"p0": 0, "p1": 0, "p2": 0, "p3": 0}
    for d in defects:
        severity = d.get("severity")
        if severity in defects_by_severity:
            defects_by_severity[severity] += 1
    
    # Open defects
    open_statuses = ["open", "investigating", "in_progress"]
    open_defects = sum(1 for d in defects if d.get("status") in open_statuses)
    
    # Overdue components
    overdue_count = sum(1 for c in components if _is_overdue(c))
    
    # Average test coverage
    coverages = [c.get("test_coverage") for c in components if c.get("test_coverage") is not None]
    average_test_coverage = None
    if coverages:
        average_test_coverage = round(sum(coverages) / len(coverages), 2)
    
    return {
        "total_components": len(components),
        "components_by_status": components_by_status,
        "components_by_phase": components_by_phase,
        "total_story_points": total_story_points,
        "completed_story_points": completed_story_points,
        "completion_percentage": completion_percentage,
        "total_defects": len(defects),
        "open_defects": open_defects,
        "defects_by_severity": defects_by_severity,
        "team_members_count": len(team_members),
        "overdue_components_count": overdue_count,
        "average_test_coverage": average_test_coverage,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[TEAM_MEMBERS_COLLECTION]:
        return  # Already seeded
    
    # Create team members
    tm1_data = TeamMemberCreate(
        name="Alice Johnson",
        email="alice.johnson@company.com",
        role="lead",
        react_experience=True,
        start_date=date.today() - timedelta(days=365),
        skills="React, TypeScript, Angular, Architecture"
    )
    tm1 = create_team_member(store, tm1_data)
    
    tm2_data = TeamMemberCreate(
        name="Bob Smith",
        email="bob.smith@company.com",
        role="engineer",
        react_experience=True,
        start_date=date.today() - timedelta(days=180),
        skills="React, JavaScript, CSS, Testing"
    )
    tm2 = create_team_member(store, tm2_data)
    
    tm3_data = TeamMemberCreate(
        name="Carol Williams",
        email="carol.williams@contractor.com",
        role="contractor",
        react_experience=False,
        start_date=date.today() - timedelta(days=90),
        end_date=date.today() + timedelta(days=180),
        skills="Angular, TypeScript, Node.js"
    )
    tm3 = create_team_member(store, tm3_data)
    
    tm4_data = TeamMemberCreate(
        name="David Brown",
        email="david.brown@consulting.com",
        role="consultant",
        react_experience=True,
        start_date=date.today() - timedelta(days=30),
        skills="React, Performance Optimization, Migration Strategy"
    )
    tm4 = create_team_member(store, tm4_data)
    
    # Create components
    c1_data = ComponentCreate(
        name="UserProfileComponent",
        description="User profile display and edit functionality",
        angular_path="src/app/components/user-profile",
        phase="phase_1",
        complexity="medium",
        story_points=8,
        assignee_id=tm1["id"],
        due_date=date.today() + timedelta(days=14),
        notes="Core user component, high priority"
    )
    c1 = create_component(store, c1_data)
    
    c2_data = ComponentCreate(
        name="DashboardComponent",
        description="Main dashboard with analytics widgets",
        angular_path="src/app/components/dashboard",
        phase="phase_2a",
        complexity="high",
        story_points=13,
        assignee_id=tm2["id"],
        due_date=date.today() + timedelta(days=30),
        notes="Complex state management needed"
    )
    c2 = create_component(store, c2_data)
    
    c3_data = ComponentCreate(
        name="NavigationComponent",
        description="Main navigation sidebar",
        angular_path="src/app/components/navigation",
        phase="phase_1",
        complexity="low",
        story_points=3,
        assignee_id=tm3["id"],
        due_date=date.today() - timedelta(days=7),
        notes="Simple conversion, mostly template changes"
    )
    c3 = create_component(store, c3_data)
    
    c4_data = ComponentCreate(
        name="DataTableComponent",
        description="Reusable data table with sorting and filtering",
        angular_path="src/app/components/data-table",
        phase="phase_2b",
        complexity="critical",
        story_points=21,
        assignee_id=tm1["id"],
        due_date=date.today() + timedelta(days=45),
        notes="Used across many pages, needs careful testing"
    )
    c4 = create_component(store, c4_data)
    
    c5_data = ComponentCreate(
        name="AuthService",
        description="Authentication service with OAuth support",
        angular_path="src/app/services/auth",
        phase="phase_1",
        complexity="high",
        story_points=8,
        due_date=date.today() + timedelta(days=21),
        notes="Security critical, requires thorough review"
    )
    c5 = create_component(store, c5_data)
    
    # Update some component statuses
    update_component(store, c1["id"], ComponentUpdate(status="in_progress", test_coverage=45.5))
    update_component(store, c3["id"], ComponentUpdate(status="completed", test_coverage=92.0, react_path="src/components/Navigation"))
    
    # Create defects
    d1_data = DefectCreate(
        title="Navigation links not working after migration",
        description="After migrating NavigationComponent, some links redirect to wrong pages",
        severity="p1",
        component_id=c3["id"],
        assignee_id=tm3["id"],
        steps_to_reproduce="1. Log in\n2. Click on Settings link\n3. Observe redirect",
        expected_behavior="Should navigate to /settings page",
        actual_behavior="Navigates to /home page instead"
    )
    create_defect(store, d1_data)
    
    d2_data = DefectCreate(
        title="User profile image not loading",
        description="Profile images fail to load with 404 error in React version",
        severity="p2",
        component_id=c1["id"],
        assignee_id=tm1["id"],
        steps_to_reproduce="1. Navigate to user profile\n2. Check profile image area",
        expected_behavior="User avatar should display",
        actual_behavior="Broken image icon shown"
    )
    create_defect(store, d2_data)
    
    d3_data = DefectCreate(
        title="Dashboard performance regression",
        description="Dashboard takes 5+ seconds to load after migration",
        severity="p0",
        component_id=c2["id"],
        assignee_id=tm4["id"],
        steps_to_reproduce="1. Navigate to dashboard\n2. Measure load time",
        expected_behavior="Dashboard loads in under 2 seconds",
        actual_behavior="Dashboard takes 5-7 seconds to fully render"
    )
    create_defect(store, d3_data)
    
    d4_data = DefectCreate(
        title="Data table sorting inconsistent",
        description="Date column sorting shows wrong order",
        severity="p3",
        component_id=c4["id"],
        steps_to_reproduce="1. Open data table\n2. Click date column header to sort",
        expected_behavior="Dates sorted chronologically",
        actual_behavior="Dates sorted alphabetically"
    )
    create_defect(store, d4_data)