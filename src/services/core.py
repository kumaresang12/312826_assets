import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate,
)
from src.database import get_store

PHASES_COLLECTION = "phases"
COMPONENTS_COLLECTION = "components"
DEFECTS_COLLECTION = "defects"


# Helper functions
def _get_migrated_components_count(store: dict[str, Any], phase_id: str) -> int:
    """Count components that are migrated, testing, or deployed for a phase."""
    migrated_statuses = {"migrated", "testing", "deployed"}
    count = 0
    for comp in store[COMPONENTS_COLLECTION].values():
        if comp.get("phase_id") == phase_id and comp.get("status") in migrated_statuses:
            count += 1
    return count


def _calculate_progress_percentage(migrated: int, target: int) -> float:
    """Calculate progress percentage."""
    if target == 0:
        return 0.0
    return round((migrated / target) * 100, 2)


def _enrich_phase(store: dict[str, Any], phase: dict) -> dict:
    """Add computed fields to phase."""
    migrated = _get_migrated_components_count(store, phase["id"])
    target = phase.get("target_components", 0)
    return {
        **phase,
        "migrated_components": migrated,
        "progress_percentage": _calculate_progress_percentage(migrated, target),
    }


def _get_phase_name(store: dict[str, Any], phase_id: str) -> str:
    """Get phase name by ID."""
    phase = store[PHASES_COLLECTION].get(phase_id)
    return phase["name"] if phase else ""


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    """Get component name by ID."""
    if not component_id:
        return None
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else None


def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate next defect number."""
    count = len(store[DEFECTS_COLLECTION])
    return f"DEF-{count + 1:03d}"


# Phase functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> dict:
    """Create a new phase."""
    # Validate phase_number uniqueness
    for phase in store[PHASES_COLLECTION].values():
        if phase.get("phase_number") == data.phase_number:
            return {"error": "duplicate_phase_number"}
    
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "invalid_dates"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[PHASES_COLLECTION][record_id] = record
    return _enrich_phase(store, record)


def get_phases(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "phase_number",
    order: str = "asc",
) -> list[dict]:
    """List all phases with optional filtering and sorting."""
    items = list(store[PHASES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Enrich with computed fields
    return [_enrich_phase(store, item) for item in items]


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    """Get a phase by ID."""
    phase = store[PHASES_COLLECTION].get(phase_id)
    if not phase:
        return None
    return _enrich_phase(store, phase)


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    """Update a phase."""
    record = store[PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if being updated
    new_start = update_data.get("start_date", record.get("start_date"))
    new_end = update_data.get("end_date", record.get("end_date"))
    if new_end < new_start:
        return {"error": "invalid_dates"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_phase(store, record)


def delete_phase(store: dict[str, Any], phase_id: str) -> Optional[bool]:
    """Delete a phase."""
    if phase_id not in store[PHASES_COLLECTION]:
        return None
    
    # Check if any components reference this phase
    for comp in store[COMPONENTS_COLLECTION].values():
        if comp.get("phase_id") == phase_id:
            return {"error": "has_components"}
    
    del store[PHASES_COLLECTION][phase_id]
    return True


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    # Verify phase exists
    if data.phase_id not in store[PHASES_COLLECTION]:
        return {"error": "phase_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    
    return {
        **record,
        "phase_name": _get_phase_name(store, record["phase_id"]),
    }


def get_components(
    store: dict[str, Any],
    phase_id: Optional[str] = None,
    status: Optional[str] = None,
    component_type: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Filter by phase_id
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with phase_name
    enriched = [
        {**item, "phase_name": _get_phase_name(store, item["phase_id"])}
        for item in paginated
    ]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return None
    return {
        **component,
        "phase_name": _get_phase_name(store, component["phase_id"]),
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    """Update a component."""
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new phase exists if phase_id is being updated
    if "phase_id" in update_data and update_data["phase_id"] not in store[PHASES_COLLECTION]:
        return {"error": "phase_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "phase_name": _get_phase_name(store, record["phase_id"]),
    }


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component."""
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Set component_id to None for associated defects
    for defect in store[DEFECTS_COLLECTION].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    """Create a new defect."""
    # Verify component exists if provided
    if data.component_id and data.component_id not in store[COMPONENTS_COLLECTION]:
        return {"error": "component_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS_COLLECTION][record_id] = record
    
    return {
        **record,
        "component_name": _get_component_name(store, record.get("component_id")),
    }


def get_defects(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List defects with filtering, sorting, and pagination."""
    items = list(store[DEFECTS_COLLECTION].values())
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with component_name
    enriched = [
        {**item, "component_name": _get_component_name(store, item.get("component_id"))}
        for item in paginated
    ]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get a defect by ID."""
    defect = store[DEFECTS_COLLECTION].get(defect_id)
    if not defect:
        return None
    return {
        **defect,
        "component_name": _get_component_name(store, defect.get("component_id")),
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    """Update a defect."""
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new component exists if component_id is being updated
    if "component_id" in update_data:
        if update_data["component_id"] and update_data["component_id"] not in store[COMPONENTS_COLLECTION]:
            return {"error": "component_not_found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "component_name": _get_component_name(store, record.get("component_id")),
    }


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[DEFECTS_COLLECTION]:
        return False
    del store[DEFECTS_COLLECTION][defect_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get dashboard summary metrics."""
    phases = list(store[PHASES_COLLECTION].values())
    components = list(store[COMPONENTS_COLLECTION].values())
    defects = list(store[DEFECTS_COLLECTION].values())
    
    total_phases = len(phases)
    completed_phases = sum(1 for p in phases if p.get("status") == "completed")
    
    total_components = len(components)
    migrated_statuses = {"migrated", "testing", "deployed"}
    migrated_components = sum(1 for c in components if c.get("status") in migrated_statuses)
    
    # Overall progress
    overall_progress = 0.0
    if total_components > 0:
        overall_progress = round((migrated_components / total_components) * 100, 2)
    
    # Average test coverage
    average_test_coverage = 0.0
    if components:
        total_coverage = sum(c.get("test_coverage", 0) for c in components)
        average_test_coverage = round(total_coverage / len(components), 2)
    
    # Defect counts
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    p0_defects = sum(1 for d in defects if d.get("severity") == "p0" and d.get("status") in ["open", "in_progress"])
    p1_defects = sum(1 for d in defects if d.get("severity") == "p1" and d.get("status") in ["open", "in_progress"])
    
    return {
        "total_phases": total_phases,
        "completed_phases": completed_phases,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "overall_progress": overall_progress,
        "average_test_coverage": average_test_coverage,
        "open_defects": open_defects,
        "p0_defects": p0_defects,
        "p1_defects": p1_defects,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PHASES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create phases
    phase1 = create_phase(store, PhaseCreate(
        phase_number=1,
        name="Foundation Setup",
        description="Initial React infrastructure and shared components setup",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        status="completed",
        target_components=10,
    ))
    
    phase2 = create_phase(store, PhaseCreate(
        phase_number=2,
        name="Core Components Migration",
        description="Migration of core UI components including buttons, forms, and modals",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        status="in_progress",
        target_components=25,
    ))
    
    phase3 = create_phase(store, PhaseCreate(
        phase_number=3,
        name="Feature Modules Migration",
        description="Migration of feature-specific modules and pages",
        start_date=today + timedelta(days=30),
        end_date=today + timedelta(days=90),
        status="not_started",
        target_components=40,
    ))
    
    phase4 = create_phase(store, PhaseCreate(
        phase_number=4,
        name="Testing & QA",
        description="Comprehensive testing and quality assurance phase",
        start_date=today + timedelta(days=90),
        end_date=today + timedelta(days=120),
        status="not_started",
        target_components=15,
    ))
    
    # Get phase IDs
    phase1_id = phase1["id"]
    phase2_id = phase2["id"]
    
    # Create components
    comp1 = create_component(store, ComponentCreate(
        name="Button",
        component_type="atom",
        phase_id=phase1_id,
        angular_path="src/app/shared/components/button",
        react_path="src/components/atoms/Button",
        status="deployed",
        test_coverage=95.5,
        notes="Base button component with all variants migrated",
    ))
    
    comp2 = create_component(store, ComponentCreate(
        name="InputField",
        component_type="atom",
        phase_id=phase1_id,
        angular_path="src/app/shared/components/input",
        react_path="src/components/atoms/InputField",
        status="deployed",
        test_coverage=88.0,
    ))
    
    comp3 = create_component(store, ComponentCreate(
        name="SearchBar",
        component_type="molecule",
        phase_id=phase2_id,
        angular_path="src/app/shared/components/search-bar",
        react_path="src/components/molecules/SearchBar",
        status="migrated",
        test_coverage=72.5,
        notes="Search functionality working, needs accessibility improvements",
    ))
    
    comp4 = create_component(store, ComponentCreate(
        name="DataTable",
        component_type="organism",
        phase_id=phase2_id,
        angular_path="src/app/shared/components/data-table",
        react_path="src/components/organisms/DataTable",
        status="in_progress",
        test_coverage=45.0,
        notes="Sorting and filtering implemented, pagination in progress",
    ))
    
    comp5 = create_component(store, ComponentCreate(
        name="UserDashboard",
        component_type="page",
        phase_id=phase2_id,
        angular_path="src/app/pages/user-dashboard",
        react_path="src/pages/UserDashboard",
        status="pending",
        test_coverage=0.0,
    ))
    
    # Create defects
    create_defect(store, DefectCreate(
        title="DataTable pagination breaks on large datasets",
        description="When loading more than 1000 rows, the pagination component throws an error and table becomes unresponsive",
        component_id=comp4["id"],
        severity="p1",
        status="open",
        assignee="John Smith",
    ))
    
    create_defect(store, DefectCreate(
        title="SearchBar debounce not working correctly",
        description="The search debounce timeout is not being properly cleared on component unmount, causing memory leaks",
        component_id=comp3["id"],
        severity="p2",
        status="in_progress",
        assignee="Jane Doe",
        root_cause="useEffect cleanup function not implemented",
    ))
    
    create_defect(store, DefectCreate(
        title="Button focus state accessibility issue",
        description="Focus ring not visible in high contrast mode",
        component_id=comp1["id"],
        severity="p2",
        status="resolved",
        assignee="Bob Johnson",
        root_cause="CSS focus-visible selector not supported in older browsers",
        resolution="Added polyfill and fallback styles",
    ))
    
    create_defect(store, DefectCreate(
        title="Critical: Form validation bypassed",
        description="Users can submit forms without required fields in certain edge cases",
        severity="p0",
        status="open",
        assignee="Alice Williams",
    ))