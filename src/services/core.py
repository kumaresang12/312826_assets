"""Core business logic and CRUD operations."""
import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    MigrationIssueCreate, MigrationIssueUpdate,
)

_COMPONENTS = "components"
_TEAM_MEMBERS = "team_members"
_MIGRATION_ISSUES = "migration_issues"


# Helper functions
def _get_assignee_name(store: dict[str, Any], assignee_id: Optional[str]) -> Optional[str]:
    """Get assignee name from team member ID."""
    if not assignee_id:
        return None
    member = store[_TEAM_MEMBERS].get(assignee_id)
    return member["name"] if member else None


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    """Get component name from component ID."""
    if not component_id:
        return None
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


def _get_assigned_components_count(store: dict[str, Any], member_id: str) -> int:
    """Count components assigned to a team member."""
    return sum(1 for c in store[_COMPONENTS].values() if c.get("assignee_id") == member_id)


def _next_issue_number(store: dict[str, Any]) -> str:
    """Generate next issue number in ISS-NNN format."""
    count = len(store[_MIGRATION_ISSUES])
    return f"ISS-{count + 1:03d}"


def _check_duplicate_component_name(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if component name already exists."""
    for comp_id, comp in store[_COMPONENTS].items():
        if comp["name"].lower() == name.lower() and comp_id != exclude_id:
            return True
    return False


def _check_duplicate_email(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email already exists."""
    for member_id, member in store[_TEAM_MEMBERS].items():
        if member["email"].lower() == email.lower() and member_id != exclude_id:
            return True
    return False


# Component CRUD
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    """Create a new component."""
    # Check for duplicate name
    if _check_duplicate_component_name(store, data.name):
        return {"error": "duplicate_name"}
    
    # Validate assignee_id if provided
    if data.assignee_id and data.assignee_id not in store[_TEAM_MEMBERS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    
    # Add assignee_name to response
    result = record.copy()
    result["assignee_name"] = _get_assignee_name(store, record.get("assignee_id"))
    return result


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    result = record.copy()
    result["assignee_name"] = _get_assignee_name(store, record.get("assignee_id"))
    return result


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    complexity: Optional[str] = None,
    phase: Optional[int] = None,
    assignee_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering and pagination."""
    items = list(store[_COMPONENTS].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Filter by phase
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by assignee_id
    if assignee_id:
        items = [i for i in items if i.get("assignee_id") == assignee_id]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add assignee_name to each item
    result_items = []
    for item in paginated:
        item_copy = item.copy()
        item_copy["assignee_name"] = _get_assignee_name(store, item.get("assignee_id"))
        result_items.append(item_copy)
    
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
    
    # Check for duplicate name if name is being updated
    if "name" in update_data and update_data["name"]:
        if _check_duplicate_component_name(store, update_data["name"], component_id):
            return {"error": "duplicate_name"}
    
    # Validate assignee_id if provided
    if "assignee_id" in update_data and update_data["assignee_id"]:
        if update_data["assignee_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "assignee_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = record.copy()
    result["assignee_name"] = _get_assignee_name(store, record.get("assignee_id"))
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component."""
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Set component_id to None in related migration issues
    for issue in store[_MIGRATION_ISSUES].values():
        if issue.get("component_id") == component_id:
            issue["component_id"] = None
    
    del store[_COMPONENTS][component_id]
    return True


# TeamMember CRUD
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> dict:
    """Create a new team member."""
    # Check for duplicate email
    if _check_duplicate_email(store, data.email):
        return {"error": "duplicate_email"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEAM_MEMBERS][record_id] = record
    
    result = record.copy()
    result["assigned_components_count"] = 0
    return result


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a team member by ID."""
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    result = record.copy()
    result["assigned_components_count"] = _get_assigned_components_count(store, member_id)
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
    """List team members with filtering and pagination."""
    items = list(store[_TEAM_MEMBERS].values())
    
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
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add assigned_components_count to each item
    result_items = []
    for item in paginated:
        item_copy = item.copy()
        item_copy["assigned_components_count"] = _get_assigned_components_count(store, item["id"])
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate email if email is being updated
    if "email" in update_data and update_data["email"]:
        if _check_duplicate_email(store, update_data["email"], member_id):
            return {"error": "duplicate_email"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = record.copy()
    result["assigned_components_count"] = _get_assigned_components_count(store, member_id)
    return result


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member."""
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    # Set assignee_id to None in related components
    for component in store[_COMPONENTS].values():
        if component.get("assignee_id") == member_id:
            component["assignee_id"] = None
    
    del store[_TEAM_MEMBERS][member_id]
    return True


# MigrationIssue CRUD
def create_migration_issue(store: dict[str, Any], data: MigrationIssueCreate) -> Optional[dict]:
    """Create a new migration issue."""
    # Validate component_id if provided
    if data.component_id and data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_MIGRATION_ISSUES][record_id] = record
    
    result = record.copy()
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    return result


def get_migration_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    """Get a migration issue by ID."""
    record = store[_MIGRATION_ISSUES].get(issue_id)
    if not record:
        return None
    result = record.copy()
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    return result


def get_migration_issues(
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
    """List migration issues with filtering and pagination."""
    items = list(store[_MIGRATION_ISSUES].values())
    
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
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add component_name to each item
    result_items = []
    for item in paginated:
        item_copy = item.copy()
        item_copy["component_name"] = _get_component_name(store, item.get("component_id"))
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_issue(store: dict[str, Any], issue_id: str, data: MigrationIssueUpdate) -> Optional[dict]:
    """Update a migration issue."""
    record = store[_MIGRATION_ISSUES].get(issue_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate component_id if provided
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return {"error": "component_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = record.copy()
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    return result


def delete_migration_issue(store: dict[str, Any], issue_id: str) -> bool:
    """Delete a migration issue."""
    if issue_id not in store[_MIGRATION_ISSUES]:
        return False
    del store[_MIGRATION_ISSUES][issue_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get migration dashboard statistics."""
    components = list(store[_COMPONENTS].values())
    issues = list(store[_MIGRATION_ISSUES].values())
    members = list(store[_TEAM_MEMBERS].values())
    
    total_components = len(components)
    completed_components = sum(1 for c in components if c.get("status") == "completed")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    blocked_components = sum(1 for c in components if c.get("status") == "blocked")
    pending_components = sum(1 for c in components if c.get("status") == "pending")
    testing_components = sum(1 for c in components if c.get("status") == "testing")
    
    # Calculate average test coverage (excluding nulls)
    coverages = [c.get("test_coverage") for c in components if c.get("test_coverage") is not None]
    average_test_coverage = sum(coverages) / len(coverages) if coverages else 0.0
    
    open_issues = sum(1 for i in issues if i.get("status") == "open")
    critical_issues = sum(
        1 for i in issues
        if i.get("severity") == "critical" and i.get("status") != "closed"
    )
    
    team_size = sum(1 for m in members if m.get("is_active", True))
    
    completion_percentage = (completed_components / total_components * 100) if total_components > 0 else 0.0
    
    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "blocked_components": blocked_components,
        "pending_components": pending_components,
        "testing_components": testing_components,
        "average_test_coverage": round(average_test_coverage, 2),
        "open_issues": open_issues,
        "critical_issues": critical_issues,
        "team_size": team_size,
        "completion_percentage": round(completion_percentage, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_TEAM_MEMBERS]:
        return  # Already seeded
    
    # Create team members
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="senior_engineer",
        react_proficiency=5,
        is_active=True
    ))
    
    member2 = create_team_member(store, TeamMemberCreate(
        name="Marcus Johnson",
        email="marcus.johnson@company.com",
        role="mid_level_engineer",
        react_proficiency=3,
        is_active=True
    ))
    
    member3 = create_team_member(store, TeamMemberCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@company.com",
        role="qa_engineer",
        react_proficiency=2,
        is_active=True
    ))
    
    member4 = create_team_member(store, TeamMemberCreate(
        name="David Kim",
        email="david.kim@company.com",
        role="devops_engineer",
        react_proficiency=4,
        is_active=True
    ))
    
    # Create components
    comp1 = create_component(store, ComponentCreate(
        name="UserDashboard",
        description="Main user dashboard component with analytics widgets",
        angular_path="src/app/components/user-dashboard",
        react_path="src/components/UserDashboard",
        complexity="complex",
        status="completed",
        phase=1,
        assignee_id=member1["id"],
        test_coverage=85,
        notes="Successfully migrated with full test coverage"
    ))
    
    comp2 = create_component(store, ComponentCreate(
        name="NavigationSidebar",
        description="Main navigation sidebar with nested menu items",
        angular_path="src/app/components/navigation-sidebar",
        react_path="src/components/NavigationSidebar",
        complexity="medium",
        status="in_progress",
        phase=2,
        assignee_id=member2["id"],
        test_coverage=45,
        notes="Working on responsive behavior"
    ))
    
    comp3 = create_component(store, ComponentCreate(
        name="DataTableGrid",
        description="Reusable data table with sorting, filtering, and pagination",
        angular_path="src/app/components/data-table-grid",
        complexity="very_complex",
        status="blocked",
        phase=2,
        assignee_id=member1["id"],
        test_coverage=20,
        notes="Blocked by third-party library compatibility issue"
    ))
    
    comp4 = create_component(store, ComponentCreate(
        name="AuthenticationForm",
        description="Login and registration forms with validation",
        angular_path="src/app/components/authentication-form",
        react_path="src/components/AuthenticationForm",
        complexity="medium",
        status="testing",
        phase=1,
        assignee_id=member3["id"],
        test_coverage=70,
        notes="In QA review"
    ))
    
    comp5 = create_component(store, ComponentCreate(
        name="NotificationSystem",
        description="Real-time notification system with toast messages",
        angular_path="src/app/components/notification-system",
        complexity="complex",
        status="pending",
        phase=3,
        test_coverage=None,
        notes="Scheduled for Phase 3"
    ))
    
    # Create migration issues
    create_migration_issue(store, MigrationIssueCreate(
        title="NgRx to Redux migration strategy needed",
        description="Need to define the approach for migrating NgRx state management to Redux Toolkit",
        severity="high",
        status="open",
        component_id=comp3["id"],
        resolution=None
    ))
    
    create_migration_issue(store, MigrationIssueCreate(
        title="RxJS Observable patterns in React",
        description="Several components use complex RxJS patterns that need equivalent React hooks",
        severity="medium",
        status="in_progress",
        component_id=comp2["id"],
        resolution=None
    ))
    
    create_migration_issue(store, MigrationIssueCreate(
        title="AG Grid license compatibility",
        description="AG Grid Angular license may not cover React usage, need to verify",
        severity="critical",
        status="open",
        component_id=comp3["id"],
        resolution=None
    ))
    
    create_migration_issue(store, MigrationIssueCreate(
        title="Form validation library mismatch",
        description="Angular reactive forms need to be converted to React Hook Form",
        severity="low",
        status="resolved",
        component_id=comp4["id"],
        resolution="Used React Hook Form with Yup validation schema"
    ))