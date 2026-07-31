"""Core business logic for the Migration Tracker API."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    IssueCreate, IssueUpdate,
    TeamMemberCreate, TeamMemberUpdate,
)
from src.database import get_store

_MODULES = "modules"
_ISSUES = "issues"
_TEAM_MEMBERS = "team_members"


# Helper functions
def _get_team_member_name(store: dict[str, Any], team_member_id: Optional[str]) -> Optional[str]:
    """Get team member name by ID."""
    if not team_member_id:
        return None
    member = store[_TEAM_MEMBERS].get(team_member_id)
    return member.get("name") if member else None


def _get_module_name(store: dict[str, Any], module_id: str) -> Optional[str]:
    """Get module name by ID."""
    module = store[_MODULES].get(module_id)
    return module.get("name") if module else None


def _next_issue_number(store: dict[str, Any]) -> str:
    """Generate next sequential issue number."""
    count = len(store[_ISSUES])
    return f"ISS-{count + 1:03d}"


def _is_module_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if module name is unique (case-insensitive)."""
    name_lower = name.lower()
    for module_id, module in store[_MODULES].items():
        if module_id == exclude_id:
            continue
        if module.get("name", "").lower() == name_lower:
            return False
    return True


def _is_email_unique(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    """Check if email is unique (case-insensitive)."""
    email_lower = email.lower()
    for member_id, member in store[_TEAM_MEMBERS].items():
        if member_id == exclude_id:
            continue
        if member.get("email", "").lower() == email_lower:
            return False
    return True


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new module."""
    # Check unique name
    if not _is_module_name_unique(store, data.name):
        return None
    
    # Verify assigned_to_id if provided
    if data.assigned_to_id and data.assigned_to_id not in store[_TEAM_MEMBERS]:
        return {"error": "team_member_not_found", "message": "Assigned team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "phase": data.phase,
        "status": data.status,
        "progress": data.progress,
        "assigned_to_id": data.assigned_to_id,
        "target_date": data.target_date,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["assigned_to_name"] = _get_team_member_name(store, data.assigned_to_id)
    
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    # Add computed field
    result = dict(record)
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    phase: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List modules with filtering, sorting, and pagination."""
    items = list(store[_MODULES].values())
    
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
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "progress":
        items.sort(key=lambda i: i.get(sort_by, 0) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    result_items = []
    for item in paginated:
        result = dict(item)
        result["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to_id"))
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    """Update a module."""
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique name if updating
    if "name" in update_data and not _is_module_name_unique(store, update_data["name"], module_id):
        return {"error": "duplicate_name", "message": "Module with this name already exists"}
    
    # Verify assigned_to_id if provided
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "team_member_not_found", "message": "Assigned team member not found"}
    
    # Update fields
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set progress to 100 when status is completed
    if record.get("status") == "completed":
        record["progress"] = 100
    
    record["updated_at"] = datetime.utcnow()
    
    # Add computed field
    result = dict(record)
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete a module and cascade to related issues."""
    if module_id not in store[_MODULES]:
        return False
    
    # Delete related issues
    issues_to_delete = [
        issue_id for issue_id, issue in store[_ISSUES].items()
        if issue.get("module_id") == module_id
    ]
    for issue_id in issues_to_delete:
        del store[_ISSUES][issue_id]
    
    del store[_MODULES][module_id]
    return True


# Issue Functions
def create_issue(store: dict[str, Any], data: IssueCreate) -> Optional[dict]:
    """Create a new issue."""
    # Verify module exists
    if data.module_id not in store[_MODULES]:
        return {"error": "module_not_found", "message": "Module not found"}
    
    # Verify assigned_to_id if provided
    if data.assigned_to_id and data.assigned_to_id not in store[_TEAM_MEMBERS]:
        return {"error": "team_member_not_found", "message": "Assigned team member not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    issue_number = _next_issue_number(store)
    
    record = {
        "id": record_id,
        "issue_number": issue_number,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": data.status,
        "module_id": data.module_id,
        "assigned_to_id": data.assigned_to_id,
        "resolution_notes": data.resolution_notes,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add computed fields
    record["module_name"] = _get_module_name(store, data.module_id)
    record["assigned_to_name"] = _get_team_member_name(store, data.assigned_to_id)
    
    store[_ISSUES][record_id] = record
    return record


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    """Get an issue by ID."""
    record = store[_ISSUES].get(issue_id)
    if not record:
        return None
    
    # Add computed fields
    result = dict(record)
    result["module_name"] = _get_module_name(store, record.get("module_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def get_issues(
    store: dict[str, Any],
    search: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    module_id: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List issues with filtering, sorting, and pagination."""
    items = list(store[_ISSUES].values())
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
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
        result = dict(item)
        result["module_name"] = _get_module_name(store, item.get("module_id"))
        result["assigned_to_name"] = _get_team_member_name(store, item.get("assigned_to_id"))
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[dict]:
    """Update an issue."""
    record = store[_ISSUES].get(issue_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify assigned_to_id if provided
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store[_TEAM_MEMBERS]:
            return {"error": "team_member_not_found", "message": "Assigned team member not found"}
    
    # Update fields (module_id is immutable)
    for field, value in update_data.items():
        if field != "module_id":  # module_id is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    result = dict(record)
    result["module_name"] = _get_module_name(store, record.get("module_id"))
    result["assigned_to_name"] = _get_team_member_name(store, record.get("assigned_to_id"))
    return result


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    """Delete an issue."""
    if issue_id not in store[_ISSUES]:
        return False
    del store[_ISSUES][issue_id]
    return True


# TeamMember Functions
def create_team_member(store: dict[str, Any], data: TeamMemberCreate) -> Optional[dict]:
    """Create a new team member."""
    # Check unique email
    if not _is_email_unique(store, data.email):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "email": data.email,
        "role": data.role,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_TEAM_MEMBERS][record_id] = record
    return record


def get_team_member(store: dict[str, Any], member_id: str) -> Optional[dict]:
    """Get a team member by ID."""
    return store[_TEAM_MEMBERS].get(member_id)


def get_team_members(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List team members with filtering, sorting, and pagination."""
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
    reverse = (order == "desc")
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
    }


def update_team_member(store: dict[str, Any], member_id: str, data: TeamMemberUpdate) -> Optional[dict]:
    """Update a team member."""
    record = store[_TEAM_MEMBERS].get(member_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check unique email if updating
    if "email" in update_data and not _is_email_unique(store, update_data["email"], member_id):
        return {"error": "duplicate_email", "message": "Team member with this email already exists"}
    
    # Update fields
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_team_member(store: dict[str, Any], member_id: str) -> bool:
    """Delete a team member and set assigned_to_id to NULL on related records."""
    if member_id not in store[_TEAM_MEMBERS]:
        return False
    
    # Set assigned_to_id to NULL on related modules
    for module in store[_MODULES].values():
        if module.get("assigned_to_id") == member_id:
            module["assigned_to_id"] = None
    
    # Set assigned_to_id to NULL on related issues
    for issue in store[_ISSUES].values():
        if issue.get("assigned_to_id") == member_id:
            issue["assigned_to_id"] = None
    
    del store[_TEAM_MEMBERS][member_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    modules = list(store[_MODULES].values())
    issues = list(store[_ISSUES].values())
    team_members = list(store[_TEAM_MEMBERS].values())
    
    total_modules = len(modules)
    modules_completed = sum(1 for m in modules if m.get("status") == "completed")
    modules_in_progress = sum(1 for m in modules if m.get("status") == "in_progress")
    
    # Overall progress (average of all module progress)
    overall_progress = 0
    if total_modules > 0:
        overall_progress = sum(m.get("progress", 0) for m in modules) // total_modules
    
    open_issues = sum(1 for i in issues if i.get("status") == "open")
    critical_issues = sum(1 for i in issues if i.get("severity") == "critical")
    
    # Team size (active members only)
    team_size = sum(1 for t in team_members if t.get("is_active", True))
    
    # Per-phase progress averages
    def phase_progress(phase_name: str) -> int:
        phase_modules = [m for m in modules if m.get("phase") == phase_name]
        if not phase_modules:
            return 0
        return sum(m.get("progress", 0) for m in phase_modules) // len(phase_modules)
    
    return {
        "total_modules": total_modules,
        "modules_completed": modules_completed,
        "modules_in_progress": modules_in_progress,
        "overall_progress": overall_progress,
        "open_issues": open_issues,
        "critical_issues": critical_issues,
        "team_size": team_size,
        "phase_1_progress": phase_progress("phase_1"),
        "phase_2_progress": phase_progress("phase_2"),
        "phase_3_progress": phase_progress("phase_3"),
        "phase_4_progress": phase_progress("phase_4"),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[_TEAM_MEMBERS]:
        return
    
    # Create team members
    tm1 = create_team_member(store, TeamMemberCreate(
        name="Sarah Chen",
        email="sarah.chen@company.com",
        role="senior_developer",
        is_active=True
    ))
    
    tm2 = create_team_member(store, TeamMemberCreate(
        name="Michael Rodriguez",
        email="michael.rodriguez@company.com",
        role="mid_developer",
        is_active=True
    ))
    
    tm3 = create_team_member(store, TeamMemberCreate(
        name="Emily Thompson",
        email="emily.thompson@company.com",
        role="qa_engineer",
        is_active=True
    ))
    
    tm4 = create_team_member(store, TeamMemberCreate(
        name="David Kim",
        email="david.kim@company.com",
        role="devops_engineer",
        is_active=True
    ))
    
    tm5 = create_team_member(store, TeamMemberCreate(
        name="Jessica Martinez",
        email="jessica.martinez@company.com",
        role="product_owner",
        is_active=True
    ))
    
    # Create modules
    today = date.today()
    
    m1 = create_module(store, ModuleCreate(
        name="User Authentication",
        description="Migration of login, registration, and password reset functionality",
        phase="phase_1",
        status="completed",
        progress=100,
        assigned_to_id=tm1["id"] if tm1 else None,
        target_date=today - timedelta(days=14)
    ))
    
    m2 = create_module(store, ModuleCreate(
        name="Dashboard Components",
        description="Main dashboard widgets and analytics display components",
        phase="phase_2",
        status="in_progress",
        progress=65,
        assigned_to_id=tm2["id"] if tm2 else None,
        target_date=today + timedelta(days=21)
    ))
    
    m3 = create_module(store, ModuleCreate(
        name="User Profile Management",
        description="Profile settings, avatar upload, and preferences",
        phase="phase_2",
        status="testing",
        progress=85,
        assigned_to_id=tm1["id"] if tm1 else None,
        target_date=today + timedelta(days=7)
    ))
    
    m4 = create_module(store, ModuleCreate(
        name="Reporting Module",
        description="Report generation and export functionality",
        phase="phase_3",
        status="not_started",
        progress=0,
        assigned_to_id=None,
        target_date=today + timedelta(days=60)
    ))
    
    m5 = create_module(store, ModuleCreate(
        name="Admin Panel",
        description="Administrative controls and user management",
        phase="phase_4",
        status="not_started",
        progress=0,
        assigned_to_id=None,
        target_date=today + timedelta(days=90)
    ))
    
    # Create issues
    create_issue(store, IssueCreate(
        title="State management inconsistency in dashboard",
        description="Redux state not syncing properly with React Query cache",
        severity="high",
        status="in_progress",
        module_id=m2["id"] if m2 else list(store[_MODULES].keys())[0],
        assigned_to_id=tm2["id"] if tm2 else None,
        resolution_notes=None
    ))
    
    create_issue(store, IssueCreate(
        title="Avatar upload fails on mobile browsers",
        description="File upload component throws error on iOS Safari",
        severity="medium",
        status="open",
        module_id=m3["id"] if m3 else list(store[_MODULES].keys())[0],
        assigned_to_id=tm1["id"] if tm1 else None,
        resolution_notes=None
    ))
    
    create_issue(store, IssueCreate(
        title="Memory leak in chart components",
        description="Dashboard charts not properly cleaning up on unmount causing memory issues",
        severity="critical",
        status="open",
        module_id=m2["id"] if m2 else list(store[_MODULES].keys())[0],
        assigned_to_id=tm2["id"] if tm2 else None,
        resolution_notes=None
    ))
    
    create_issue(store, IssueCreate(
        title="Unit tests failing after React 18 upgrade",
        description="Testing library compatibility issues with concurrent rendering",
        severity="low",
        status="resolved",
        module_id=m1["id"] if m1 else list(store[_MODULES].keys())[0],
        assigned_to_id=tm3["id"] if tm3 else None,
        resolution_notes="Updated testing-library to v14 and adjusted async tests"
    ))
    
    create_issue(store, IssueCreate(
        title="CSS module naming conflicts",
        description="Migrated styles clashing with legacy Angular styles in hybrid mode",
        severity="medium",
        status="closed",
        module_id=m1["id"] if m1 else list(store[_MODULES].keys())[0],
        assigned_to_id=tm1["id"] if tm1 else None,
        resolution_notes="Implemented BEM naming convention and added module prefixes"
    ))