import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate,
    QualityGateCreate
)
from src.database import get_store

_COMPONENTS = "components"
_DEFECTS = "defects"
_QUALITY_GATES = "quality_gates"


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for duplicate name (case-insensitive)
    name_lower = data.name.lower()
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == name_lower:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "not_started",
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def get_components(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: str = None,
    priority: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search by name (case-insensitive)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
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
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[Any]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data and update_data["name"]:
        name_lower = update_data["name"].lower()
        for comp_id, comp in store[_COMPONENTS].items():
            if comp_id != component_id and comp["name"].lower() == name_lower:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete defects
    defects_to_delete = [
        d_id for d_id, d in store[_DEFECTS].items()
        if d.get("component_id") == component_id
    ]
    for d_id in defects_to_delete:
        del store[_DEFECTS][d_id]
    
    # Cascade delete quality gates
    qgs_to_delete = [
        qg_id for qg_id, qg in store[_QUALITY_GATES].items()
        if qg.get("component_id") == component_id
    ]
    for qg_id in qgs_to_delete:
        del store[_QUALITY_GATES][qg_id]
    
    del store[_COMPONENTS][component_id]
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def _get_component_name(store: dict[str, Any], component_id: str) -> Optional[str]:
    comp = store[_COMPONENTS].get(component_id)
    return comp["name"] if comp else None


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Validate component exists
    if data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "status": "open",
        "resolution_notes": None,
        "component_name": _get_component_name(store, data.component_id),
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if defect:
        defect["component_name"] = _get_component_name(store, defect.get("component_id"))
    return defect


def get_defects(
    store: dict[str, Any],
    search: str = None,
    severity: str = None,
    status: str = None,
    component_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())
    
    # Add component_name to each item
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
    
    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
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
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["component_name"] = _get_component_name(store, record.get("component_id"))
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Quality Gate Functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreate) -> Optional[dict]:
    # Validate component exists
    if data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "component_name": _get_component_name(store, data.component_id),
        "checked_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_GATES][record_id] = record
    return record


def get_quality_gate(store: dict[str, Any], quality_gate_id: str) -> Optional[dict]:
    qg = store[_QUALITY_GATES].get(quality_gate_id)
    if qg:
        qg["component_name"] = _get_component_name(store, qg.get("component_id"))
    return qg


def get_quality_gates(
    store: dict[str, Any],
    component_id: str = None,
    gate_type: str = None,
    passed: bool = None,
    sort_by: str = "checked_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_QUALITY_GATES].values())
    
    # Add component_name to each item
    for item in items:
        item["component_name"] = _get_component_name(store, item.get("component_id"))
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by gate_type
    if gate_type:
        items = [i for i in items if i.get("gate_type") == gate_type]
    
    # Filter by passed
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]
    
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
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def delete_quality_gate(store: dict[str, Any], quality_gate_id: str) -> bool:
    if quality_gate_id not in store[_QUALITY_GATES]:
        return False
    del store[_QUALITY_GATES][quality_gate_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    quality_gates = list(store[_QUALITY_GATES].values())
    
    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_not_started = sum(1 for c in components if c.get("status") == "not_started")
    
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "p0_critical")
    
    quality_gates_passed = sum(1 for qg in quality_gates if qg.get("passed") is True)
    quality_gates_failed = sum(1 for qg in quality_gates if qg.get("passed") is False)
    
    # Calculate average unit test coverage across completed components
    completed_with_coverage = [
        c.get("unit_test_coverage") for c in components
        if c.get("status") == "completed" and c.get("unit_test_coverage") is not None
    ]
    avg_unit_test_coverage = None
    if completed_with_coverage:
        avg_unit_test_coverage = round(sum(completed_with_coverage) / len(completed_with_coverage), 2)
    
    return {
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_not_started": components_not_started,
        "total_defects": total_defects,
        "open_defects": open_defects,
        "critical_defects": critical_defects,
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_failed": quality_gates_failed,
        "avg_unit_test_coverage": avg_unit_test_coverage
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_COMPONENTS]:
        return  # Already seeded
    
    # Create sample components
    comp1 = ComponentCreate(
        name="User Authentication Module",
        description="Authentication and authorization components including login, logout, and session management",
        phase="core_migration",
        priority="critical",
        estimated_hours=80.0,
        assigned_to="John Smith",
        unit_test_coverage=45.5,
        notes="Dependencies on legacy auth service need to be addressed"
    )
    created_comp1 = create_component(store, comp1)
    
    comp2 = ComponentCreate(
        name="Dashboard Analytics Widget",
        description="Real-time analytics dashboard with charts and graphs",
        phase="feature_migration",
        priority="high",
        estimated_hours=40.0,
        assigned_to="Jane Doe",
        unit_test_coverage=72.0,
        notes="Using Recharts library for React version"
    )
    created_comp2 = create_component(store, comp2)
    
    comp3 = ComponentCreate(
        name="Navigation Header",
        description="Main navigation component with responsive design",
        phase="foundation",
        priority="critical",
        estimated_hours=24.0,
        assigned_to="Mike Johnson",
        unit_test_coverage=88.0,
        notes="Completed migration, pending final review"
    )
    created_comp3 = create_component(store, comp3)
    if created_comp3:
        update_component(store, created_comp3["id"], ComponentUpdate(status="completed", actual_hours=28.0))
    
    comp4 = ComponentCreate(
        name="Form Builder Component",
        description="Dynamic form generation with validation",
        phase="feature_migration",
        priority="medium",
        estimated_hours=60.0,
        assigned_to="Sarah Williams",
        unit_test_coverage=35.0,
        notes="Complex validation logic to port"
    )
    created_comp4 = create_component(store, comp4)
    if created_comp4:
        update_component(store, created_comp4["id"], ComponentUpdate(status="in_progress", actual_hours=15.0))
    
    comp5 = ComponentCreate(
        name="Legacy Report Exporter",
        description="PDF and Excel export functionality",
        phase="decommission",
        priority="low",
        estimated_hours=16.0,
        assigned_to="Tom Brown",
        unit_test_coverage=None,
        notes="Will be replaced by new reporting service"
    )
    create_component(store, comp5)
    
    # Create sample defects
    if created_comp1:
        defect1 = DefectCreate(
            title="Login button unresponsive on mobile Safari",
            description="Users report the login button does not respond to taps on iOS Safari browsers",
            severity="p1_high",
            component_id=created_comp1["id"],
            assigned_to="John Smith",
            steps_to_reproduce="1. Open app on iOS Safari\n2. Navigate to login page\n3. Tap login button"
        )
        create_defect(store, defect1)
        
        defect2 = DefectCreate(
            title="Session timeout not working correctly",
            description="Sessions are not expiring after the configured timeout period",
            severity="p0_critical",
            component_id=created_comp1["id"],
            assigned_to="John Smith",
            steps_to_reproduce="1. Login to app\n2. Wait for timeout period\n3. Observe session still active"
        )
        create_defect(store, defect2)
    
    if created_comp2:
        defect3 = DefectCreate(
            title="Chart rendering lag with large datasets",
            description="Performance degrades significantly when rendering charts with more than 1000 data points",
            severity="p2_medium",
            component_id=created_comp2["id"],
            assigned_to="Jane Doe",
            steps_to_reproduce="1. Load dashboard with 1000+ records\n2. Observe chart loading time"
        )
        create_defect(store, defect3)
    
    if created_comp4:
        defect4 = DefectCreate(
            title="Form validation messages not clearing",
            description="Error messages persist after correcting invalid input",
            severity="p3_low",
            component_id=created_comp4["id"],
            assigned_to="Sarah Williams",
            steps_to_reproduce="1. Submit form with invalid data\n2. Correct the data\n3. Error message remains"
        )
        created_defect4 = create_defect(store, defect4)
        if created_defect4:
            update_defect(store, created_defect4["id"], DefectUpdate(
                status="resolved",
                resolution_notes="Fixed validation state reset on input change"
            ))
    
    # Create sample quality gates
    if created_comp3:
        qg1 = QualityGateCreate(
            component_id=created_comp3["id"],
            gate_type="pre_migration",
            passed=True,
            unit_test_coverage=75.0,
            integration_test_coverage=60.0,
            lighthouse_score=85,
            bundle_size_kb=145,
            notes="All pre-migration criteria met"
        )
        create_quality_gate(store, qg1)
        
        qg2 = QualityGateCreate(
            component_id=created_comp3["id"],
            gate_type="code_complete",
            passed=True,
            unit_test_coverage=88.0,
            integration_test_coverage=72.0,
            lighthouse_score=92,
            bundle_size_kb=138,
            notes="Code review completed, all feedback addressed"
        )
        create_quality_gate(store, qg2)
        
        qg3 = QualityGateCreate(
            component_id=created_comp3["id"],
            gate_type="production_readiness",
            passed=True,
            unit_test_coverage=88.0,
            integration_test_coverage=75.0,
            lighthouse_score=94,
            bundle_size_kb=135,
            notes="Ready for production deployment"
        )
        create_quality_gate(store, qg3)
    
    if created_comp1:
        qg4 = QualityGateCreate(
            component_id=created_comp1["id"],
            gate_type="pre_migration",
            passed=True,
            unit_test_coverage=45.5,
            integration_test_coverage=30.0,
            lighthouse_score=78,
            bundle_size_kb=220,
            notes="Baseline established"
        )
        create_quality_gate(store, qg4)
    
    if created_comp4:
        qg5 = QualityGateCreate(
            component_id=created_comp4["id"],
            gate_type="code_complete",
            passed=False,
            unit_test_coverage=35.0,
            integration_test_coverage=20.0,
            lighthouse_score=65,
            bundle_size_kb=180,
            notes="Coverage below threshold, needs additional tests"
        )
        create_quality_gate(store, qg5)