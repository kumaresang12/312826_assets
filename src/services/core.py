"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    ComponentCreate, ComponentUpdate,
    RiskCreate, RiskUpdate
)
from src.database import get_store

_PHASES = "phases"
_COMPONENTS = "components"
_RISKS = "risks"

# Severity order for sorting
SEVERITY_ORDER = {"critical": 4, "high": 3, "medium": 2, "low": 1}


# Phase Functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> dict:
    """Creates phase; validates phase_number uniqueness and end_date >= start_date."""
    # Validate phase_number uniqueness
    for existing in store[_PHASES].values():
        if existing["phase_number"] == data.phase_number:
            return {"error": "Phase number already exists", "status_code": 400}
    
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "End date must be greater than or equal to start date", "status_code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "progress_percent": 0,
        "budget_spent": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PHASES][record_id] = record
    return record


def list_phases(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "phase_number",
    order: str = "asc"
) -> list:
    """Filters by status if provided; sorts by phase_number/name/start_date/budget."""
    items = list(store[_PHASES].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "phase_number":
        items.sort(key=lambda i: i.get("phase_number", 0), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda i: i.get("start_date") or date.min, reverse=reverse)
    elif sort_by == "budget":
        items.sort(key=lambda i: i.get("budget", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("phase_number", 0), reverse=reverse)
    
    return items


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    """Returns phase by ID."""
    return store[_PHASES].get(phase_id)


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    """Partial update; phase_number is immutable; validates budget_spent <= budget."""
    record = store[_PHASES].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if both are being updated or one is in update and one exists
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end < new_start:
        return {"error": "End date must be greater than or equal to start date", "status_code": 422}
    
    # Validate budget_spent <= budget
    new_budget = update_data.get("budget", record["budget"])
    new_budget_spent = update_data.get("budget_spent", record["budget_spent"])
    if new_budget_spent > new_budget:
        return {"error": "Budget spent cannot exceed budget", "status_code": 422}
    
    for field, value in update_data.items():
        if field != "phase_number":  # phase_number is immutable
            record[field] = value
    
    # Auto-set progress to 100 if status changes to completed
    if update_data.get("status") == "completed":
        record["progress_percent"] = 100
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_phase(store: dict[str, Any], phase_id: str) -> Optional[bool]:
    """Prevents deletion if components exist for phase."""
    if phase_id not in store[_PHASES]:
        return None
    
    # Check if components exist for this phase
    for component in store[_COMPONENTS].values():
        if component.get("phase_id") == phase_id:
            return {"error": "Cannot delete phase with existing components", "status_code": 409}
    
    del store[_PHASES][phase_id]
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Creates component; verifies phase_id exists; sets status to pending."""
    # Verify phase exists
    if data.phase_id not in store[_PHASES]:
        return {"error": "Phase not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    phase = store[_PHASES].get(data.phase_id)
    phase_name = phase["name"] if phase else None
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "phase_name": phase_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def list_components(
    store: dict[str, Any],
    phase_id: Optional[str] = None,
    status: Optional[str] = None,
    component_type: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Filters by phase, status, type; searches name field; paginates results."""
    items = list(store[_COMPONENTS].values())
    
    # Enrich with phase_name
    for item in items:
        phase = store[_PHASES].get(item.get("phase_id"))
        item["phase_name"] = phase["name"] if phase else None
    
    # Filter by phase_id
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    # Search by name (case-insensitive contains)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "component_type":
        items.sort(key=lambda i: i.get("component_type", ""), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Returns component with phase_name."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    phase = store[_PHASES].get(record.get("phase_id"))
    record["phase_name"] = phase["name"] if phase else None
    return record


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    """Partial update; if phase_id changes, verify new phase exists."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new phase_id if being changed
    if "phase_id" in update_data and update_data["phase_id"]:
        if update_data["phase_id"] not in store[_PHASES]:
            return {"error": "Phase not found", "status_code": 404}
    
    for field, value in update_data.items():
        record[field] = value
    
    # Update phase_name
    phase = store[_PHASES].get(record.get("phase_id"))
    record["phase_name"] = phase["name"] if phase else None
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Hard delete; no cascade restrictions."""
    if component_id not in store[_COMPONENTS]:
        return False
    del store[_COMPONENTS][component_id]
    return True


# Risk Functions
def create_risk(store: dict[str, Any], data: RiskCreate) -> dict:
    """Creates risk; verifies phase_id exists if provided; sets status to identified."""
    # Verify phase exists if provided
    if data.phase_id and data.phase_id not in store[_PHASES]:
        return {"error": "Phase not found", "status_code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    phase = store[_PHASES].get(data.phase_id) if data.phase_id else None
    phase_name = phase["name"] if phase else None
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "identified",
        "phase_name": phase_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_RISKS][record_id] = record
    return record


def list_risks(
    store: dict[str, Any],
    phase_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "severity",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    """Filters by phase, severity, status; sorts by severity/status/created_at; paginates."""
    items = list(store[_RISKS].values())
    
    # Enrich with phase_name
    for item in items:
        phase = store[_PHASES].get(item.get("phase_id"))
        item["phase_name"] = phase["name"] if phase else None
    
    # Filter by phase_id
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "severity":
        items.sort(key=lambda i: SEVERITY_ORDER.get(i.get("severity", "low"), 0), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: SEVERITY_ORDER.get(i.get("severity", "low"), 0), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 0
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def get_risk(store: dict[str, Any], risk_id: str) -> Optional[dict]:
    """Returns risk with phase_name."""
    record = store[_RISKS].get(risk_id)
    if not record:
        return None
    
    phase = store[_PHASES].get(record.get("phase_id"))
    record["phase_name"] = phase["name"] if phase else None
    return record


def update_risk(store: dict[str, Any], risk_id: str, data: RiskUpdate) -> Optional[dict]:
    """Partial update; if phase_id changes, verify new phase exists."""
    record = store[_RISKS].get(risk_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new phase_id if being changed
    if "phase_id" in update_data and update_data["phase_id"]:
        if update_data["phase_id"] not in store[_PHASES]:
            return {"error": "Phase not found", "status_code": 404}
    
    for field, value in update_data.items():
        record[field] = value
    
    # Update phase_name
    phase = store[_PHASES].get(record.get("phase_id"))
    record["phase_name"] = phase["name"] if phase else None
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_risk(store: dict[str, Any], risk_id: str) -> bool:
    """Hard delete; no cascade restrictions."""
    if risk_id not in store[_RISKS]:
        return False
    del store[_RISKS][risk_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Aggregates migration progress metrics."""
    phases = list(store[_PHASES].values())
    components = list(store[_COMPONENTS].values())
    risks = list(store[_RISKS].values())
    
    total_phases = len(phases)
    completed_phases = sum(1 for p in phases if p.get("status") == "completed")
    
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") in ["migrated", "tested", "deployed"])
    
    total_budget = sum(p.get("budget", 0) for p in phases)
    budget_spent = sum(p.get("budget_spent", 0) for p in phases)
    
    active_risks = sum(1 for r in risks if r.get("status") in ["identified", "mitigating"])
    critical_risks = sum(1 for r in risks if r.get("severity") == "critical" and r.get("status") in ["identified", "mitigating"])
    
    # Calculate overall progress as weighted average of phase progress
    if total_phases > 0:
        total_progress = sum(p.get("progress_percent", 0) for p in phases)
        overall_progress_percent = total_progress // total_phases
    else:
        overall_progress_percent = 0
    
    return {
        "total_phases": total_phases,
        "completed_phases": completed_phases,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "total_budget": total_budget,
        "budget_spent": budget_spent,
        "active_risks": active_risks,
        "critical_risks": critical_risks,
        "overall_progress_percent": overall_progress_percent
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_PHASES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create phases
    phase1_data = PhaseCreate(
        phase_number=0,
        name="Foundation Setup",
        description="Set up React infrastructure, build tools, and establish coding standards",
        budget=50000.00,
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        key_deliverables="React project scaffold, Webpack/Vite configuration, ESLint rules, Component library foundation"
    )
    phase1 = create_phase(store, phase1_data)
    phase1_id = phase1["id"]
    # Mark as completed
    update_phase(store, phase1_id, PhaseUpdate(status="completed", progress_percent=100, budget_spent=48500.00))
    
    phase2_data = PhaseCreate(
        phase_number=1,
        name="Core Components Migration",
        description="Migrate shared UI components, form controls, and utility modules",
        budget=120000.00,
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        key_deliverables="Button, Input, Modal, Table components, Form validation hooks, API client utilities"
    )
    phase2 = create_phase(store, phase2_data)
    phase2_id = phase2["id"]
    update_phase(store, phase2_id, PhaseUpdate(status="in_progress", progress_percent=65, budget_spent=72000.00))
    
    phase3_data = PhaseCreate(
        phase_number=2,
        name="Dashboard Migration",
        description="Migrate main dashboard and analytics views with real-time updates",
        budget=85000.00,
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=90),
        key_deliverables="Dashboard layout, Chart components, Real-time data subscriptions, Filter panels"
    )
    phase3 = create_phase(store, phase3_data)
    phase3_id = phase3["id"]
    
    phase4_data = PhaseCreate(
        phase_number=3,
        name="Admin Panel Migration",
        description="Migrate administrative features, user management, and settings pages",
        budget=65000.00,
        start_date=today + timedelta(days=90),
        end_date=today + timedelta(days=150),
        key_deliverables="User management CRUD, Role permissions, System settings, Audit logs viewer"
    )
    phase4 = create_phase(store, phase4_data)
    phase4_id = phase4["id"]
    
    # Create components for Phase 1 (completed)
    comp1_data = ComponentCreate(
        name="Button",
        component_type="ui_component",
        phase_id=phase1_id,
        angular_path="src/app/shared/button/button.component.ts",
        react_path="src/components/Button/Button.tsx",
        complexity="low",
        test_coverage=95,
        notes="Includes primary, secondary, and danger variants"
    )
    comp1 = create_component(store, comp1_data)
    update_component(store, comp1["id"], ComponentUpdate(status="deployed"))
    
    comp2_data = ComponentCreate(
        name="Input Field",
        component_type="form",
        phase_id=phase1_id,
        angular_path="src/app/shared/input/input.component.ts",
        react_path="src/components/Input/Input.tsx",
        complexity="medium",
        test_coverage=90,
        notes="Supports text, email, password, and number types"
    )
    comp2 = create_component(store, comp2_data)
    update_component(store, comp2["id"], ComponentUpdate(status="deployed"))
    
    # Create components for Phase 2 (in progress)
    comp3_data = ComponentCreate(
        name="Data Table",
        component_type="ui_component",
        phase_id=phase2_id,
        angular_path="src/app/shared/data-table/data-table.component.ts",
        react_path="src/components/DataTable/DataTable.tsx",
        complexity="high",
        test_coverage=75,
        notes="Supports sorting, filtering, pagination, and row selection"
    )
    comp3 = create_component(store, comp3_data)
    update_component(store, comp3["id"], ComponentUpdate(status="tested"))
    
    comp4_data = ComponentCreate(
        name="Modal Dialog",
        component_type="ui_component",
        phase_id=phase2_id,
        angular_path="src/app/shared/modal/modal.component.ts",
        react_path="src/components/Modal/Modal.tsx",
        complexity="medium",
        test_coverage=60,
        notes="Portal-based implementation with focus trap"
    )
    comp4 = create_component(store, comp4_data)
    update_component(store, comp4["id"], ComponentUpdate(status="in_progress"))
    
    comp5_data = ComponentCreate(
        name="Navigation Menu",
        component_type="route",
        phase_id=phase2_id,
        angular_path="src/app/core/navigation/navigation.component.ts",
        react_path="src/components/Navigation/Navigation.tsx",
        complexity="medium",
        test_coverage=40,
        notes="Responsive sidebar with collapsible sections"
    )
    comp5 = create_component(store, comp5_data)
    update_component(store, comp5["id"], ComponentUpdate(status="pending"))
    
    # Create components for Phase 3 (not started)
    comp6_data = ComponentCreate(
        name="Analytics Dashboard",
        component_type="dashboard",
        phase_id=phase3_id,
        angular_path="src/app/features/analytics/analytics-dashboard.component.ts",
        react_path="src/pages/Analytics/AnalyticsDashboard.tsx",
        complexity="high",
        notes="Main analytics view with KPI cards and charts"
    )
    create_component(store, comp6_data)
    
    comp7_data = ComponentCreate(
        name="Real-time Notifications",
        component_type="realtime_module",
        phase_id=phase3_id,
        angular_path="src/app/core/notifications/notification.service.ts",
        react_path="src/services/notifications/useNotifications.ts",
        complexity="high",
        notes="WebSocket-based notification system"
    )
    create_component(store, comp7_data)
    
    # Create risks
    risk1_data = RiskCreate(
        title="Third-party library compatibility",
        description="Several Angular-specific libraries (ng-bootstrap, ngx-charts) need React alternatives that may have different APIs",
        severity="high",
        phase_id=phase2_id,
        mitigation_plan="Evaluate and select React alternatives early. Create adapter components where needed.",
        owner="Tech Lead"
    )
    risk1 = create_risk(store, risk1_data)
    update_risk(store, risk1["id"], RiskUpdate(status="mitigating"))
    
    risk2_data = RiskCreate(
        title="State management migration complexity",
        description="NgRx patterns need careful translation to Redux/Zustand. Side effects handling differs significantly.",
        severity="critical",
        phase_id=phase2_id,
        mitigation_plan="Create migration guide for state patterns. Pair programming sessions for complex reducers.",
        owner="Senior Developer"
    )
    risk2 = create_risk(store, risk2_data)
    update_risk(store, risk2["id"], RiskUpdate(status="identified"))
    
    risk3_data = RiskCreate(
        title="Team React experience gap",
        description="Two team members have limited React experience which may slow Phase 2 progress",
        severity="medium",
        phase_id=phase2_id,
        mitigation_plan="Schedule React training sessions. Assign experienced developers as mentors.",
        owner="Engineering Manager"
    )
    risk3 = create_risk(store, risk3_data)
    update_risk(store, risk3["id"], RiskUpdate(status="mitigating"))
    
    risk4_data = RiskCreate(
        title="WebSocket implementation differences",
        description="Current Angular RxJS-based WebSocket handling needs to be reimplemented with React patterns",
        severity="high",
        phase_id=phase3_id,
        mitigation_plan="Research React WebSocket libraries. Plan spike for notification system architecture.",
        owner="Tech Lead"
    )
    create_risk(store, risk4_data)
    
    risk5_data = RiskCreate(
        title="Bundle size increase",
        description="Initial React bundle may be larger due to dual framework support during transition",
        severity="low",
        mitigation_plan="Implement code splitting and lazy loading. Monitor bundle size in CI pipeline.",
        owner="DevOps Engineer"
    )
    create_risk(store, risk5_data)