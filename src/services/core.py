import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TeamMemberCreate, TeamMemberUpdate,
    IssueCreate, IssueUpdate,
    ComponentsByStatus, ComponentsByPhase
)
from src.database import get_store

COMPONENTS_COLLECTION = "components"
TEAM_MEMBERS_COLLECTION = "team_members"
ISSUES_COLLECTION = "issues"


def _get_team_member_name(store: dict[str, Any], member_id: Optional[str]) -> Optional[str]:
    if not member_id:
        return None
    member = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    return member["name"] if member else None


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    if not component_id:
        return None
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else None


def _is_component_overdue(component: dict) -> bool:
    if component.get("status") == "completed":
        return False
    due_date = component.get("due_date")
    if not due_date:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _count_assigned_components(store: dict[str, Any], member_id: str) -> int:
    count = 0
    for comp in store[COMPONENTS_COLLECTION].values():
        if comp.get("assigned_to") == member_id:
            count += 1
    return count


def _next_issue_number(store: dict[str, Any]) -> str:
    count = len(store[ISSUES_COLLECTION])
    return f"ISS-{count + 1:03d}"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    if data.assigned_to:
        if data.assigned_to not in store[TEAM_MEMBERS_COLLECTION]:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to"))
    result["is_overdue"] = _is_component_overdue(record)
    
    return result


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    result = dict(record)
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to"))
    result["is_overdue"] = _is_component_overdue(record)
    
    return result


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[int] = None,
    priority: Optional[str] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if phase is not None:
        items = [i for i in items if i.get("phase") == phase]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        if isinstance(val, date):
            return val.isoformat()
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        enriched = dict(item)
        enriched["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to"))
        enriched["is_overdue"] = _is_component_overdue(item)
        result_items.append(enriched)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Union[dict, str]]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[TEAM_MEMBERS_COLLECTION]:
            return "assigned_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to"))
    result["is_overdue"] = _is_component_overdue(record)
    
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    for issue in store[ISSUES_COLLECTION].values():
        if issue.get("component_id") == component_id:
            issue["component_id"] = None
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Team Member functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Union[dict, str]:
    email_lower = data.email.lower()
    for member in store[TEAM_MEMBERS_COLLECTION].values():
        if member.get("email", "").lower() == email_lower:
            return "email_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEAM_MEMBERS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["assigned_components_count"] = 0
    
    return result


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    result = dict(record)
    result["assigned_components_count"] = _count_assigned_components(store, member_id)
    
    return result


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower() or search_lower in str(i.get("email", "")).lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        enriched = dict(item)
        enriched["assigned_components_count"] = _count_assigned_components(store, item["id"])
        result_items.append(enriched)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[Union[dict, str]]:
    record = store[TEAM_MEMBERS_COLLECTION].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        email_lower = update_data["email"].lower()
        for mid, member in store[TEAM_MEMBERS_COLLECTION].items():
            if mid != member_id and member.get("email", "").lower() == email_lower:
                return "email_exists"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["assigned_components_count"] = _count_assigned_components(store, member_id)
    
    return result


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    if member_id not in store[TEAM_MEMBERS_COLLECTION]:
        return False
    
    for component in store[COMPONENTS_COLLECTION].values():
        if component.get("assigned_to") == member_id:
            component["assigned_to"] = None
    
    for issue in store[ISSUES_COLLECTION].values():
        if issue.get("assigned_to") == member_id:
            issue["assigned_to"] = None
    
    del store[TEAM_MEMBERS_COLLECTION][member_id]
    return True


# Issue functions
def create_issue(store: dict[str, Any], data: IssueCreate) -> Union[dict, str]:
    if data.component_id:
        if data.component_id not in store[COMPONENTS_COLLECTION]:
            return "component_not_found"
    
    if data.assigned_to:
        if data.assigned_to not in store[TEAM_MEMBERS_COLLECTION]:
            return "assigned_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    issue_number = _next_issue_number(store)
    
    record = {
        "id": record_id,
        "issue_number": issue_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    
    store[ISSUES_COLLECTION][record_id] = record
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to"))
    
    return result


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    record = store[ISSUES_COLLECTION].get(issue_id)
    if not record:
        return None
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to"))
    
    return result


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    component_id: Optional[str] = None,
    assigned_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ISSUES_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower() or search_lower in str(i.get("description", "")).lower()]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, datetime):
            return val.isoformat()
        return str(val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        enriched = dict(item)
        enriched["component_name"] = _get_component_name(store, item.get("component_id"))
        enriched["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to"))
        result_items.append(enriched)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[Union[dict, str]]:
    record = store[ISSUES_COLLECTION].get(issue_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[COMPONENTS_COLLECTION]:
            return "component_not_found"
    
    if "assigned_to" in update_data and update_data["assigned_to"]:
        if update_data["assigned_to"] not in store[TEAM_MEMBERS_COLLECTION]:
            return "assigned_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to"))
    
    return result


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store[ISSUES_COLLECTION]:
        return False
    
    del store[ISSUES_COLLECTION][issue_id]
    return True


# Dashboard function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store[COMPONENTS_COLLECTION].values())
    issues = list(store[ISSUES_COLLECTION].values())
    team_members = list(store[TEAM_MEMBERS_COLLECTION].values())
    
    total_components = len(components)
    
    by_status = {"pending": 0, "in_progress": 0, "testing": 0, "completed": 0, "blocked": 0}
    for comp in components:
        status = comp.get("status", "pending")
        if status in by_status:
            by_status[status] += 1
    
    by_phase = {"phase_0": 0, "phase_1": 0, "phase_2": 0, "phase_3": 0, "phase_4": 0}
    for comp in components:
        phase = comp.get("phase", 0)
        key = f"phase_{phase}"
        if key in by_phase:
            by_phase[key] += 1
    
    total_issues = len(issues)
    open_issues = sum(1 for issue in issues if issue.get("status") == "open")
    p0_p1_issues = sum(1 for issue in issues if issue.get("severity") in ["p0", "p1"] and issue.get("status") not in ["resolved", "closed"])
    
    team_members_count = len(team_members)
    
    coverages = [comp.get("test_coverage") for comp in components if comp.get("test_coverage") is not None]
    average_test_coverage = sum(coverages) / len(coverages) if coverages else 0.0
    
    overdue_components_count = sum(1 for comp in components if _is_component_overdue(comp))
    
    total_estimated_hours = sum(comp.get("estimated_hours") or 0 for comp in components)
    total_actual_hours = sum(comp.get("actual_hours") or 0 for comp in components)
    
    return {
        "total_components": total_components,
        "components_by_status": ComponentsByStatus(**by_status),
        "components_by_phase": ComponentsByPhase(**by_phase),
        "total_issues": total_issues,
        "open_issues": open_issues,
        "p0_p1_issues": p0_p1_issues,
        "team_members_count": team_members_count,
        "average_test_coverage": round(average_test_coverage, 2),
        "overdue_components_count": overdue_components_count,
        "total_estimated_hours": round(total_estimated_hours, 2),
        "total_actual_hours": round(total_actual_hours, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[TEAM_MEMBERS_COLLECTION]:
        return
    
    member1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="migration_lead",
        allocation_percentage=100,
        skills="React, TypeScript, Angular, Architecture"
    ))
    
    member2 = create_team_member(store, TeamMemberCreate(
        name="Marcus Johnson",
        email="marcus.johnson@company.com",
        role="senior_engineer",
        allocation_percentage=80,
        skills="React, Redux, Testing, Performance Optimization"
    ))
    
    member3 = create_team_member(store, TeamMemberCreate(
        name="Emily Rodriguez",
        email="emily.rodriguez@company.com",
        role="mid_engineer",
        allocation_percentage=100,
        skills="React, TypeScript, CSS-in-JS"
    ))
    
    member4 = create_team_member(store, TeamMemberCreate(
        name="Alex Kim",
        email="alex.kim@company.com",
        role="qa_engineer",
        allocation_percentage=50,
        skills="E2E Testing, Jest, Cypress, Accessibility"
    ))
    
    member1_id = member1["id"] if isinstance(member1, dict) else None
    member2_id = member2["id"] if isinstance(member2, dict) else None
    member3_id = member3["id"] if isinstance(member3, dict) else None
    
    comp1 = create_component(store, ComponentCreate(
        name="Header Navigation",
        description="Main application header with navigation menu and user dropdown",
        angular_path="src/app/components/header",
        react_path="src/components/Header",
        phase=3,
        priority="critical",
        status="testing",
        estimated_hours=40.0,
        actual_hours=35.0,
        assigned_to=member2_id,
        due_date=date.today() + timedelta(days=7),
        test_coverage=85.5,
        notes="Most functionality migrated, need to verify mobile responsiveness"
    ))
    
    comp2 = create_component(store, ComponentCreate(
        name="User Dashboard",
        description="Main user dashboard with widgets and activity feed",
        angular_path="src/app/pages/dashboard",
        react_path="src/pages/Dashboard",
        phase=2,
        priority="high",
        status="in_progress",
        estimated_hours=80.0,
        actual_hours=45.0,
        assigned_to=member3_id,
        due_date=date.today() + timedelta(days=14),
        test_coverage=60.0,
        notes="Widget components being migrated individually"
    ))
    
    comp3 = create_component(store, ComponentCreate(
        name="Authentication Module",
        description="Login, logout, password reset, and session management",
        angular_path="src/app/auth",
        react_path="src/features/auth",
        phase=4,
        priority="critical",
        status="completed",
        estimated_hours=60.0,
        actual_hours=55.0,
        assigned_to=member1_id,
        due_date=date.today() - timedelta(days=7),
        test_coverage=95.0,
        notes="Migration complete and deployed to production"
    ))
    
    comp4 = create_component(store, ComponentCreate(
        name="Data Table Component",
        description="Reusable data table with sorting, filtering, and pagination",
        angular_path="src/app/shared/data-table",
        phase=1,
        priority="medium",
        status="pending",
        estimated_hours=50.0,
        due_date=date.today() + timedelta(days=30),
        test_coverage=0.0,
        notes="Evaluating React table libraries"
    ))
    
    comp5 = create_component(store, ComponentCreate(
        name="Settings Page",
        description="User settings and preferences management",
        angular_path="src/app/pages/settings",
        phase=0,
        priority="low",
        status="blocked",
        estimated_hours=30.0,
        due_date=date.today() - timedelta(days=5),
        notes="Blocked waiting for API changes from backend team"
    ))
    
    comp1_id = comp1["id"] if comp1 else None
    comp2_id = comp2["id"] if comp2 else None
    comp5_id = comp5["id"] if comp5 else None
    
    create_issue(store, IssueCreate(
        title="Memory leak in Header component",
        description="React DevTools shows increasing memory usage when navigating between pages. Suspect useEffect cleanup issue.",
        severity="p1",
        status="investigating",
        component_id=comp1_id,
        assigned_to=member2_id
    ))
    
    create_issue(store, IssueCreate(
        title="Dashboard widgets not loading on slow connections",
        description="Users on 3G networks report widgets timing out. Need to implement progressive loading.",
        severity="p2",
        status="open",
        component_id=comp2_id,
        assigned_to=member3_id
    ))
    
    create_issue(store, IssueCreate(
        title="Settings API endpoint changes",
        description="Backend team needs to update API endpoints before Settings page migration can proceed",
        severity="p0",
        status="open",
        component_id=comp5_id,
        assigned_to=member1_id
    ))
    
    create_issue(store, IssueCreate(
        title="TypeScript strict mode errors",
        description="Multiple type errors appearing after enabling strict mode. Need to fix before merge.",
        severity="p2",
        status="resolved",
        resolution="Fixed all strict mode errors and updated tsconfig"
    ))
    
    create_issue(store, IssueCreate(
        title="Unit test coverage below threshold",
        description="Several migrated components have less than 80% test coverage",
        severity="p3",
        status="open"
    ))