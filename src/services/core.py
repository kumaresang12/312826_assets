import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    ComponentCreate, ComponentUpdate,
    IssueCreate, IssueUpdate
)
from src.database import get_store


# Phase Functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> dict:
    # Validate date constraints
    if data.planned_end_date < data.planned_start_date:
        return {"error": "validation_error", "message": "planned_end_date must be >= planned_start_date"}
    
    # Check phase_number uniqueness
    for phase in store["phases"].values():
        if phase["phase_number"] == data.phase_number:
            return {"error": "validation_error", "message": f"Phase number {data.phase_number} already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "actual_start_date": None,
        "actual_end_date": None,
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["phases"][record_id] = record
    return _enrich_phase(store, record)


def list_phases(store: dict[str, Any], status: Optional[str] = None,
                sort_by: str = "phase_number", order: str = "asc") -> list:
    items = list(store["phases"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return (1, "")
        return (0, val)
    
    items.sort(key=sort_key, reverse=reverse)
    
    return [_enrich_phase(store, item) for item in items]


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    record = store["phases"].get(phase_id)
    if record is None:
        return None
    return _enrich_phase(store, record)


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    record = store["phases"].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate date constraints if updating dates
    planned_start = update_data.get("planned_start_date", record["planned_start_date"])
    planned_end = update_data.get("planned_end_date", record["planned_end_date"])
    if planned_end < planned_start:
        return {"error": "validation_error", "message": "planned_end_date must be >= planned_start_date"}
    
    actual_start = update_data.get("actual_start_date", record.get("actual_start_date"))
    actual_end = update_data.get("actual_end_date", record.get("actual_end_date"))
    if actual_start and actual_end and actual_end < actual_start:
        return {"error": "validation_error", "message": "actual_end_date must be >= actual_start_date"}
    
    for field, value in update_data.items():
        if field != "phase_number":  # phase_number is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_phase(store, record)


def delete_phase(store: dict[str, Any], phase_id: str) -> bool:
    if phase_id not in store["phases"]:
        return False
    
    # Set phase_id to NULL on associated components
    for component in store["components"].values():
        if component.get("phase_id") == phase_id:
            component["phase_id"] = None
    
    # Set phase_id to NULL on associated issues
    for issue in store["issues"].values():
        if issue.get("phase_id") == phase_id:
            issue["phase_id"] = None
    
    del store["phases"][phase_id]
    return True


def _enrich_phase(store: dict[str, Any], phase: dict) -> dict:
    # Count migrated components for this phase
    migrated_count = sum(
        1 for c in store["components"].values()
        if c.get("phase_id") == phase["id"] and c.get("status") in ("migrated", "testing", "verified")
    )
    return {**phase, "migrated_components": migrated_count}


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Validate phase_id if provided
    if data.phase_id and data.phase_id not in store["phases"]:
        return {"error": "not_found", "message": "Phase not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "actual_hours": None,
        "test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store["components"][record_id] = record
    return _enrich_component(store, record)


def list_components(store: dict[str, Any], phase_id: Optional[str] = None,
                    status: Optional[str] = None, complexity: Optional[str] = None,
                    search: Optional[str] = None, sort_by: str = "name",
                    order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["components"].values())
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return (1, "")
        if isinstance(val, datetime):
            return (0, val)
        return (0, str(val).lower())
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_component(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store["components"].get(component_id)
    if record is None:
        return None
    return _enrich_component(store, record)


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store["components"].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new phase_id if provided
    if "phase_id" in update_data and update_data["phase_id"]:
        if update_data["phase_id"] not in store["phases"]:
            return {"error": "not_found", "message": "Phase not found"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store["components"]:
        return False
    
    # Set component_id to NULL on associated issues
    for issue in store["issues"].values():
        if issue.get("component_id") == component_id:
            issue["component_id"] = None
    
    del store["components"][component_id]
    return True


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    # Get phase name
    phase_name = None
    if component.get("phase_id"):
        phase = store["phases"].get(component["phase_id"])
        if phase:
            phase_name = phase.get("name")
    
    # Count open issues for this component
    open_issues_count = sum(
        1 for i in store["issues"].values()
        if i.get("component_id") == component["id"] and i.get("status") in ("open", "in_progress")
    )
    
    return {**component, "phase_name": phase_name, "open_issues_count": open_issues_count}


# Issue Functions
def _next_issue_number(store: dict[str, Any]) -> str:
    if not store["issues"]:
        return "ISS-001"
    
    max_num = 0
    for issue in store["issues"].values():
        issue_num = issue.get("issue_number", "ISS-000")
        try:
            num = int(issue_num.split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            pass
    
    return f"ISS-{max_num + 1:03d}"


def create_issue(store: dict[str, Any], data: IssueCreate) -> dict:
    # Validate component_id if provided
    if data.component_id and data.component_id not in store["components"]:
        return {"error": "not_found", "message": "Component not found"}
    
    # Validate phase_id if provided
    if data.phase_id and data.phase_id not in store["phases"]:
        return {"error": "not_found", "message": "Phase not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "issue_number": _next_issue_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["issues"][record_id] = record
    return _enrich_issue(store, record)


def list_issues(store: dict[str, Any], component_id: Optional[str] = None,
                phase_id: Optional[str] = None, severity: Optional[str] = None,
                status: Optional[str] = None, search: Optional[str] = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["issues"].values())
    
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return (1, "")
        if isinstance(val, datetime):
            return (0, val)
        return (0, str(val).lower())
    
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_issue(store, item) for item in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_issue(store: dict[str, Any], issue_id: str) -> Optional[dict]:
    record = store["issues"].get(issue_id)
    if record is None:
        return None
    return _enrich_issue(store, record)


def update_issue(store: dict[str, Any], issue_id: str, data: IssueUpdate) -> Optional[dict]:
    record = store["issues"].get(issue_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate component_id if provided
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store["components"]:
            return {"error": "not_found", "message": "Component not found"}
    
    # Validate phase_id if provided
    if "phase_id" in update_data and update_data["phase_id"]:
        if update_data["phase_id"] not in store["phases"]:
            return {"error": "not_found", "message": "Phase not found"}
    
    # Auto-set resolved_at when status changes to resolved or closed
    if "status" in update_data and update_data["status"] in ("resolved", "closed"):
        if not update_data.get("resolved_at") and not record.get("resolved_at"):
            update_data["resolved_at"] = datetime.utcnow()
    
    for field, value in update_data.items():
        if field != "issue_number":  # issue_number is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_issue(store, record)


def delete_issue(store: dict[str, Any], issue_id: str) -> bool:
    if issue_id not in store["issues"]:
        return False
    del store["issues"][issue_id]
    return True


def _enrich_issue(store: dict[str, Any], issue: dict) -> dict:
    # Get component name
    component_name = None
    if issue.get("component_id"):
        component = store["components"].get(issue["component_id"])
        if component:
            component_name = component.get("name")
    
    # Get phase name
    phase_name = None
    if issue.get("phase_id"):
        phase = store["phases"].get(issue["phase_id"])
        if phase:
            phase_name = phase.get("name")
    
    return {**issue, "component_name": component_name, "phase_name": phase_name}


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    components = list(store["components"].values())
    phases = list(store["phases"].values())
    issues = list(store["issues"].values())
    
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") in ("migrated", "testing", "verified"))
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    pending_components = sum(1 for c in components if c.get("status") == "pending")
    
    overall_progress_percent = round((migrated_components / total_components * 100), 1) if total_components > 0 else 0.0
    
    total_phases = len(phases)
    completed_phases = sum(1 for p in phases if p.get("status") == "completed")
    
    # Find current phase (first in_progress phase by phase_number)
    in_progress_phases = [p for p in phases if p.get("status") == "in_progress"]
    in_progress_phases.sort(key=lambda p: p.get("phase_number", 0))
    
    current_phase_name = None
    current_phase_progress = None
    if in_progress_phases:
        current_phase = in_progress_phases[0]
        current_phase_name = current_phase.get("name")
        current_phase_progress = current_phase.get("progress_percent")
    
    open_issues_count = sum(1 for i in issues if i.get("status") in ("open", "in_progress"))
    p0_issues_count = sum(1 for i in issues if i.get("severity") == "p0" and i.get("status") in ("open", "in_progress"))
    p1_issues_count = sum(1 for i in issues if i.get("severity") == "p1" and i.get("status") in ("open", "in_progress"))
    
    total_estimated_hours = sum(c.get("estimated_hours", 0) or 0 for c in components)
    total_actual_hours = sum(c.get("actual_hours", 0) or 0 for c in components)
    
    coverages = [c.get("test_coverage") for c in components if c.get("test_coverage") is not None]
    average_test_coverage = round(sum(coverages) / len(coverages), 1) if coverages else None
    
    return {
        "total_components": total_components,
        "migrated_components": migrated_components,
        "in_progress_components": in_progress_components,
        "pending_components": pending_components,
        "overall_progress_percent": overall_progress_percent,
        "total_phases": total_phases,
        "completed_phases": completed_phases,
        "current_phase_name": current_phase_name,
        "current_phase_progress": current_phase_progress,
        "open_issues_count": open_issues_count,
        "p0_issues_count": p0_issues_count,
        "p1_issues_count": p1_issues_count,
        "total_estimated_hours": total_estimated_hours,
        "total_actual_hours": total_actual_hours,
        "average_test_coverage": average_test_coverage
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["phases"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create phases
    phase1 = create_phase(store, PhaseCreate(
        name="Foundation & Core Services",
        phase_number=1,
        description="Migration of core services, state management, and authentication modules",
        planned_start_date=today - timedelta(days=60),
        planned_end_date=today - timedelta(days=30),
        target_components=15
    ))
    
    phase2 = create_phase(store, PhaseCreate(
        name="Shared Components Library",
        phase_number=2,
        description="Migration of reusable UI components and design system",
        planned_start_date=today - timedelta(days=30),
        planned_end_date=today + timedelta(days=15),
        target_components=25
    ))
    
    phase3 = create_phase(store, PhaseCreate(
        name="Feature Modules - Part 1",
        phase_number=3,
        description="Migration of user management, dashboard, and reporting features",
        planned_start_date=today + timedelta(days=15),
        planned_end_date=today + timedelta(days=60),
        target_components=20
    ))
    
    phase4 = create_phase(store, PhaseCreate(
        name="Feature Modules - Part 2",
        phase_number=4,
        description="Migration of remaining feature modules and integrations",
        planned_start_date=today + timedelta(days=60),
        planned_end_date=today + timedelta(days=105),
        target_components=18
    ))
    
    # Update phase statuses
    update_phase(store, phase1["id"], PhaseUpdate(
        status="completed",
        actual_start_date=today - timedelta(days=62),
        actual_end_date=today - timedelta(days=28),
        progress_percent=100
    ))
    
    update_phase(store, phase2["id"], PhaseUpdate(
        status="in_progress",
        actual_start_date=today - timedelta(days=28),
        progress_percent=65
    ))
    
    # Create components
    comp1 = create_component(store, ComponentCreate(
        name="AuthService",
        angular_path="src/app/core/services/auth.service.ts",
        react_path="src/services/auth.ts",
        complexity="high",
        phase_id=phase1["id"],
        description="Authentication service handling OAuth2 and JWT tokens",
        dependencies=["HttpClient", "TokenStorage"],
        estimated_hours=40
    ))
    update_component(store, comp1["id"], ComponentUpdate(
        status="verified",
        actual_hours=38,
        test_coverage=92.5
    ))
    
    comp2 = create_component(store, ComponentCreate(
        name="DataTableComponent",
        angular_path="src/app/shared/components/data-table/data-table.component.ts",
        react_path="src/components/DataTable/DataTable.tsx",
        complexity="critical",
        phase_id=phase2["id"],
        description="Reusable data table with sorting, filtering, and pagination",
        dependencies=["PaginationService", "FilterPipe"],
        estimated_hours=80
    ))
    update_component(store, comp2["id"], ComponentUpdate(
        status="migrated",
        actual_hours=72,
        test_coverage=88.0
    ))
    
    comp3 = create_component(store, ComponentCreate(
        name="NavigationMenuComponent",
        angular_path="src/app/shared/components/navigation-menu/navigation-menu.component.ts",
        react_path="src/components/NavigationMenu/NavigationMenu.tsx",
        complexity="medium",
        phase_id=phase2["id"],
        description="Main navigation menu with role-based visibility",
        dependencies=["AuthService", "RouteGuard"],
        estimated_hours=24
    ))
    update_component(store, comp3["id"], ComponentUpdate(
        status="testing",
        actual_hours=26,
        test_coverage=78.5
    ))
    
    comp4 = create_component(store, ComponentCreate(
        name="UserProfileComponent",
        angular_path="src/app/features/user/profile/profile.component.ts",
        complexity="medium",
        phase_id=phase2["id"],
        description="User profile management including avatar upload",
        dependencies=["UserService", "FileUploadService"],
        estimated_hours=32
    ))
    update_component(store, comp4["id"], ComponentUpdate(
        status="in_progress",
        actual_hours=18
    ))
    
    comp5 = create_component(store, ComponentCreate(
        name="DashboardWidgetComponent",
        angular_path="src/app/features/dashboard/widgets/widget.component.ts",
        complexity="high",
        phase_id=phase3["id"],
        description="Configurable dashboard widget container",
        dependencies=["ChartService", "DataTableComponent"],
        estimated_hours=48
    ))
    
    # Create issues
    create_issue(store, IssueCreate(
        title="DataTable sorting not working with custom comparators",
        description="Custom sorting functions are not being applied correctly when migrating the Angular sorting pipe to React hooks",
        severity="p1",
        component_id=comp2["id"],
        phase_id=phase2["id"],
        assignee="Sarah Chen",
        root_cause="The useCallback dependency array was missing the comparator function"
    ))
    
    create_issue(store, IssueCreate(
        title="Navigation menu flickering on route change",
        description="The navigation menu briefly shows loading state when navigating between routes",
        severity="p2",
        component_id=comp3["id"],
        phase_id=phase2["id"],
        assignee="Mike Johnson"
    ))
    
    issue3 = create_issue(store, IssueCreate(
        title="Authentication token refresh race condition",
        description="Multiple concurrent requests can trigger multiple token refresh calls",
        severity="p0",
        component_id=comp1["id"],
        phase_id=phase1["id"],
        assignee="Sarah Chen",
        root_cause="Missing mutex/lock mechanism during token refresh"
    ))
    update_issue(store, issue3["id"], IssueUpdate(
        status="resolved",
        resolution="Implemented a token refresh queue with Promise-based locking mechanism"
    ))
    
    create_issue(store, IssueCreate(
        title="File upload progress indicator missing",
        description="The avatar upload in UserProfile doesn't show progress feedback",
        severity="p3",
        component_id=comp4["id"],
        phase_id=phase2["id"]
    ))