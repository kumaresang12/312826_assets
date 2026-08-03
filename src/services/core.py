"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    TeamMemberCreate,
    TeamMemberUpdate,
    IssueCreate,
    IssueUpdate,
)
from src.database import get_store

COMPONENTS = "components"
TEAM_MEMBERS = "team_members"
ISSUES = "issues"


# Helper functions
def _get_team_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    """Get team member name by ID."""
    if not member_id:
        return None
    member = store[TEAM_MEMBERS].get(member_id)
    return member["name"] if member else None


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    """Get component name by ID."""
    if not component_id:
        return None
    component = store[COMPONENTS].get(component_id)
    return component["name"] if component else None


def _count_components_assigned(store: dict[str, Any], member_id: str) -> int:
    """Count components assigned to a team member."""
    count = 0
    for component in store[COMPONENTS].values():
        if component.get("assigned_to_id") == member_id:
            count += 1
    return count


def _next_issue_number(store: dict[str, Any]) -> str:
    """Generate next issue number."""
    count = len(store[ISSUES])
    return f"ISS-{count + 1:03d}"


def _component_name_exists(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if component name already exists."""
    for comp_id, comp in store[COMPONENTS].items():
        if comp["name"].lower() == name.lower() and comp_id != exclude_id:
            return True
    return False


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email already exists."""
    for member_id, member in store[TEAM_MEMBERS].items():
        if member["email"].lower() == email.lower() and member_id != exclude_id:
            return True
    return False


# Component CRUD
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    if _component_name_exists(store, data.name):
        return {"error": "name_exists"}
    
    if data.assigned_to_id and data.assigned_to_id not in store[TEAM_MEMBERS]:
        return {"error": "assignee_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "status": "pending",
        "wave": data.wave,
        "category": data.category,
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "test_coverage": data.test_coverage if data.test_coverage is not None else 0,
        "rollout_percentage": 0,
        "assigned_to_id": data.assigned_to_id,
        "assigned_to_name": _get_team_member_name(store, data.assigned_to_id),
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    record = store[COMPONENTS].get(component_id)
    if record:
        record["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return record


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all components with filtering and pagination."""
    items = list(store[COMPONENTS].values())
    
    # Add assigned_to_name
    for item in items:
        item["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to_id"))
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Wave filter
    if wave:
        items = [i for i in items if i.get("wave") == wave]
    
    # Category filter
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    """Update a component."""
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if being changed
    if "name" in update_data and update_data["name"]:
        if _component_name_exists(store, update_data["name"], exclude_id=component_id):
            return {"error": "name_exists"}
    
    # Check assignee exists if being changed
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store[TEAM_MEMBERS]:
            return {"error": "assignee_not_found"}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component."""
    if component_id not in store[COMPONENTS]:
        return False
    
    # Set component_id to None in related issues
    for issue in store[ISSUES].values():
        if issue.get("component_id") == component_id:
            issue["component_id"] = None
            issue["component_name"] = None
    
    del store[COMPONENTS][component_id]
    return True


# Team Member CRUD
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    if _email_exists(store, data.email):
        return {"error": "email_exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "proficiency": data.proficiency if data.proficiency else "angular_only",
        "training_hours": data.training_hours if data.training_hours is not None else 0,
        "components_assigned": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[TEAM_MEMBERS][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a team member by ID."""
    record = store[TEAM_MEMBERS].get(member_id)
    if record:
        record["components_assigned"] = _count_components_assigned(store, member_id)
    return record


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    proficiency: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get all team members with filtering and pagination."""
    items = list(store[TEAM_MEMBERS].values())
    
    # Update components_assigned for each member
    for item in items:
        item["components_assigned"] = _count_components_assigned(store, item["id"])
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Role filter
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Proficiency filter
    if proficiency:
        items = [i for i in items if i.get("proficiency") == proficiency]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    record = store[TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being changed
    if "email" in update_data and update_data["email"]:
        if _email_exists(store, update_data["email"], exclude_id=member_id):
            return {"error": "email_exists"}
    
    for field, value in update_data.items():
        if field not in ("id", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["components_assigned"] = _count_components_assigned(store, member_id)
    
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member."""
    if member_id not in store[TEAM_MEMBERS]:
        return False
    
    # Set assigned_to_id to None in related components
    for component in store[COMPONENTS].values():
        if component.get("assigned_to_id") == member_id:
            component["assigned_to_id"] = None
            component["assigned_to_name"] = None
    
    # Set assignee_id to None in related issues
    for issue in store[ISSUES].values():
        if issue.get("assignee_id") == member_id:
            issue["assignee_id"] = None
            issue["assignee_name"] = None
    
    del store[TEAM_MEMBERS][member_id]
    return True


# Issue CRUD
def create_issue(store: dict[str, Any], data: IssueCreate) -> dict:
    """Create a new issue."""
    if data.component_id and data.component_id not in store[COMPONENTS]:
        return {"error": "component_not_found"}
    
    if data.assignee_id and data.assignee_id not in store[TEAM_MEMBERS]:
        return {"error": "assignee_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "component_id": data.component_id,
        "component_name": _get_component_name(store, data.component_id),
        "assignee_id": data.assignee_id,
        "assignee_name": _get_team_member_name(store, data.assignee_id),
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ISSUES][record_id] = record
    return record


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    """Get an issue by ID."""
    record = store[ISSUES].get(issue_id)
    if record:
        record["component_name"] = _get_component_name(store, record.get("component_id"))
        record["assignee_name"] = _get_team_member_name(store, record.get("assignee_id"))
    return record


def get_issues(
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
    """Get all issues with filtering and pagination."""
    items = list(store[ISSUES].values())
    
    # Update joined names
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
        item["assignee_name"] = _get_team_member_name(store, item.get("assignee_id"))
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
    # Severity filter
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Component filter
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Assignee filter
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[dict]:
    """Update an issue."""
    record = store[ISSUES].get(issue_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check component exists if being changed
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[COMPONENTS]:
            return {"error": "component_not_found"}
    
    # Check assignee exists if being changed
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[TEAM_MEMBERS]:
            return {"error": "assignee_not_found"}
    
    for field, value in update_data.items():
        if field not in ("id", "issue_number", "created_at"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    record["assignee_name"] = _get_team_member_name(store, record.get("assignee_id"))
    
    return record


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    """Delete an issue."""
    if issue_id not in store[ISSUES]:
        return False
    del store[ISSUES][issue_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    components = list(store[COMPONENTS].values())
    team_members = list(store[TEAM_MEMBERS].values())
    issues = list(store[ISSUES].values())
    
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") == "migrated")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    pending_components = sum(1 for c in components if c.get("status") == "pending")
    
    migration_percentage = (migrated_components / total_components * 100) if total_components > 0 else 0
    
    test_coverages = [c.get("test_coverage", 0) for c in components]
    average_test_coverage = sum(test_coverages) / len(test_coverages) if test_coverages else 0
    
    open_issues = sum(1 for i in issues if i.get("status") == "open")
    critical_issues = sum(1 for i in issues if i.get("severity") == "critical")
    
    team_size = len(team_members)
    react_proficient_count = sum(
        1 for m in team_members
        if m.get("proficiency") in ("react_proficient", "react_expert")
    )
    
    training_hours = [m.get("training_hours", 0) for m in team_members]
    average_training_hours = sum(training_hours) / len(training_hours) if training_hours else 0
    
    components_by_wave = {
        "foundation": sum(1 for c in components if c.get("wave") == "foundation"),
        "coexistence": sum(1 for c in components if c.get("wave") == "coexistence"),
        "acceleration": sum(1 for c in components if c.get("wave") == "acceleration"),
        "completion": sum(1 for c in components if c.get("wave") == "completion"),
    }
    
    components_by_status = {
        "pending": sum(1 for c in components if c.get("status") == "pending"),
        "in_progress": sum(1 for c in components if c.get("status") == "in_progress"),
        "testing": sum(1 for c in components if c.get("status") == "testing"),
        "migrated": sum(1 for c in components if c.get("status") == "migrated"),
        "decommissioned": sum(1 for c in components if c.get("status") == "decommissioned"),
    }
    
    return {
        "total_components": total_components,
        "migrated_components": migrated_components,
        "in_progress_components": in_progress_components,
        "pending_components": pending_components,
        "migration_percentage": round(migration_percentage, 2),
        "average_test_coverage": round(average_test_coverage, 2),
        "open_issues": open_issues,
        "critical_issues": critical_issues,
        "team_size": team_size,
        "react_proficient_count": react_proficient_count,
        "average_training_hours": round(average_training_hours, 2),
        "components_by_wave": components_by_wave,
        "components_by_status": components_by_status,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[TEAM_MEMBERS]:
        return  # Already seeded
    
    # Create team members
    team_member_1 = create_team_member(
        store,
        TeamMemberCreate(
            name="Sarah Chen",
            email="sarah.chen@company.com",
            role="tech_lead",
            proficiency="react_expert",
            training_hours=120,
        ),
    )
    
    team_member_2 = create_team_member(
        store,
        TeamMemberCreate(
            name="Michael Rodriguez",
            email="michael.rodriguez@company.com",
            role="developer",
            proficiency="react_proficient",
            training_hours=80,
        ),
    )
    
    team_member_3 = create_team_member(
        store,
        TeamMemberCreate(
            name="Emily Johnson",
            email="emily.johnson@company.com",
            role="developer",
            proficiency="learning_react",
            training_hours=40,
        ),
    )
    
    team_member_4 = create_team_member(
        store,
        TeamMemberCreate(
            name="David Kim",
            email="david.kim@company.com",
            role="qa_engineer",
            proficiency="react_proficient",
            training_hours=60,
        ),
    )
    
    team_member_5 = create_team_member(
        store,
        TeamMemberCreate(
            name="Jessica Martinez",
            email="jessica.martinez@company.com",
            role="devops_engineer",
            proficiency="angular_only",
            training_hours=20,
        ),
    )
    
    # Create components
    component_1 = create_component(
        store,
        ComponentCreate(
            name="User Authentication Module",
            description="Core authentication system handling login, logout, and session management",
            wave="foundation",
            category="critical_path",
            angular_path="src/app/auth",
            react_path="src/features/auth",
            test_coverage=85.5,
            assigned_to_id=team_member_1["id"],
        ),
    )
    
    component_2 = create_component(
        store,
        ComponentCreate(
            name="Dashboard Analytics Widget",
            description="Real-time analytics display with charts and metrics",
            wave="coexistence",
            category="high_traffic",
            angular_path="src/app/dashboard/analytics",
            react_path="src/features/dashboard/analytics",
            test_coverage=72.0,
            assigned_to_id=team_member_2["id"],
        ),
    )
    
    component_3 = create_component(
        store,
        ComponentCreate(
            name="Product Catalog Browser",
            description="Browse and filter product listings with pagination",
            wave="acceleration",
            category="high_traffic",
            angular_path="src/app/products/catalog",
            react_path="src/features/products/catalog",
            test_coverage=68.0,
            assigned_to_id=team_member_3["id"],
        ),
    )
    
    component_4 = create_component(
        store,
        ComponentCreate(
            name="User Settings Panel",
            description="User preferences and account settings management",
            wave="completion",
            category="medium_traffic",
            angular_path="src/app/settings",
            react_path="src/features/settings",
            test_coverage=45.0,
            assigned_to_id=team_member_2["id"],
        ),
    )
    
    component_5 = create_component(
        store,
        ComponentCreate(
            name="Help Documentation Viewer",
            description="Inline help and documentation viewer component",
            wave="completion",
            category="low_traffic",
            angular_path="src/app/help",
            test_coverage=30.0,
        ),
    )
    
    # Update some components to different statuses
    update_component(store, component_1["id"], ComponentUpdate(status="migrated", rollout_percentage=100))
    update_component(store, component_2["id"], ComponentUpdate(status="in_progress", rollout_percentage=50))
    update_component(store, component_3["id"], ComponentUpdate(status="testing", rollout_percentage=25))
    
    # Create issues
    create_issue(
        store,
        IssueCreate(
            title="State management migration causing race conditions",
            description="When migrating NgRx to Redux, observed race conditions in async actions affecting dashboard updates",
            severity="critical",
            component_id=component_2["id"],
            assignee_id=team_member_1["id"],
        ),
    )
    
    create_issue(
        store,
        IssueCreate(
            title="CSS-in-JS performance degradation",
            description="Styled-components causing slower render times compared to original SCSS in catalog component",
            severity="high",
            component_id=component_3["id"],
            assignee_id=team_member_2["id"],
        ),
    )
    
    create_issue(
        store,
        IssueCreate(
            title="Unit test coverage below threshold",
            description="Product catalog component has insufficient test coverage after migration",
            severity="medium",
            component_id=component_3["id"],
            assignee_id=team_member_4["id"],
        ),
    )
    
    create_issue(
        store,
        IssueCreate(
            title="TypeScript strict mode compatibility",
            description="Several legacy type definitions need updating for strict mode in settings panel",
            severity="low",
            component_id=component_4["id"],
            assignee_id=team_member_3["id"],
        ),
    )
    
    create_issue(
        store,
        IssueCreate(
            title="CI/CD pipeline needs React build step",
            description="Current pipeline only builds Angular artifacts, need to add React build configuration",
            severity="high",
            assignee_id=team_member_5["id"],
        ),
    )