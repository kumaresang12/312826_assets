import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate
)
from src.database import get_store

_PHASES = "phases"
_COMPONENTS = "components"
_DEFECTS = "defects"


# Helper to get component count for a phase
def _get_component_count(store: dict[str, Any], phase_id: str) -> int:
    return sum(1 for c in store[_COMPONENTS].values() if c.get("phase_id") == phase_id)


# Helper to get defect count for a component
def _get_defect_count(store: dict[str, Any], component_id: str) -> int:
    return sum(1 for d in store[_DEFECTS].values() if d.get("component_id") == component_id)


# Helper to get phase name
def _get_phase_name(store: dict[str, Any], phase_id: str) -> str:
    phase = store[_PHASES].get(phase_id)
    return phase["name"] if phase else ""


# Helper to get component name
def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    if not component_id:
        return None
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


# Helper to generate next defect number
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


# Phase functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> dict:
    # Validate phase_number uniqueness
    for existing in store[_PHASES].values():
        if existing["phase_number"] == data.phase_number:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Phase number must be unique")
    
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_PHASES][record_id] = record
    
    result = dict(record)
    result["component_count"] = 0
    return result


def list_phases(store: dict[str, Any], status: Optional[str] = None,
                sort_by: str = "phase_number", order: str = "asc") -> list:
    items = list(store[_PHASES].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Add component_count to each phase
    result = []
    for item in items:
        phase_data = dict(item)
        phase_data["component_count"] = _get_component_count(store, item["id"])
        result.append(phase_data)
    
    return result


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    record = store[_PHASES].get(phase_id)
    if not record:
        return None
    result = dict(record)
    result["component_count"] = _get_component_count(store, phase_id)
    return result


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    record = store[_PHASES].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Get the dates that will be applied
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    
    # Validate end_date >= start_date if dates are being modified
    if new_end < new_start:
        from fastapi import HTTPException
        raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["component_count"] = _get_component_count(store, phase_id)
    return result


def delete_phase(store: dict[str, Any], phase_id: str) -> Tuple[bool, Optional[str]]:
    if phase_id not in store[_PHASES]:
        return False, "not_found"
    
    # Check for associated components
    component_count = _get_component_count(store, phase_id)
    if component_count > 0:
        return False, "has_components"
    
    del store[_PHASES][phase_id]
    return True, None


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Validate phase_id exists
    if data.phase_id not in store[_PHASES]:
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
    
    result = dict(record)
    result["phase_name"] = _get_phase_name(store, data.phase_id)
    result["defect_count"] = 0
    return result


def list_components(store: dict[str, Any], search: Optional[str] = None,
                    phase_id: Optional[str] = None, status: Optional[str] = None,
                    component_type: Optional[str] = None, sort_by: str = "name",
                    order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by phase_id
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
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
    
    # Add computed fields
    result_items = []
    for item in paginated:
        comp_data = dict(item)
        comp_data["phase_name"] = _get_phase_name(store, item["phase_id"])
        comp_data["defect_count"] = _get_defect_count(store, item["id"])
        result_items.append(comp_data)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    result = dict(record)
    result["phase_name"] = _get_phase_name(store, record["phase_id"])
    result["defect_count"] = _get_defect_count(store, component_id)
    return result


def update_component(store: dict[str, Any], component_id: str,
                     data: ComponentUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None, "component_not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate phase_id if provided
    if "phase_id" in update_data and update_data["phase_id"] not in store[_PHASES]:
        return None, "phase_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["phase_name"] = _get_phase_name(store, record["phase_id"])
    result["defect_count"] = _get_defect_count(store, component_id)
    return result, None


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Set component_id to NULL on associated defects
    for defect in store[_DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None
            defect["updated_at"] = datetime.utcnow()
    
    del store[_COMPONENTS][component_id]
    return True


# Defect functions
def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Validate component_id if provided
    if data.component_id and data.component_id not in store[_COMPONENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)
    
    record = {
        "id": record_id,
        "defect_number": defect_number,
        **data.model_dump(),
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, data.component_id)
    return result


def list_defects(store: dict[str, Any], search: Optional[str] = None,
                 component_id: Optional[str] = None, priority: Optional[str] = None,
                 status: Optional[str] = None, sort_by: str = "created_at",
                 order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DEFECTS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if sort_by in ["defect_number", "title", "priority", "status"] else datetime.min
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    result_items = []
    for item in paginated:
        defect_data = dict(item)
        defect_data["component_name"] = _get_component_name(store, item.get("component_id"))
        result_items.append(defect_data)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    return result


def update_defect(store: dict[str, Any], defect_id: str,
                  data: DefectUpdate) -> Tuple[Optional[dict], Optional[str]]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None, "defect_not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate component_id if provided
    if "component_id" in update_data and update_data["component_id"] is not None:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return None, "component_not_found"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record.get("component_id"))
    return result, None


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    phases = list(store[_PHASES].values())
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    
    # Phase stats
    total_phases = len(phases)
    completed_phases = sum(1 for p in phases if p.get("status") == "completed")
    
    # Find current phase (first in_progress by phase_number)
    in_progress_phases = [p for p in phases if p.get("status") == "in_progress"]
    in_progress_phases.sort(key=lambda p: p.get("phase_number", 0))
    current_phase = in_progress_phases[0] if in_progress_phases else None
    current_phase_name = current_phase["name"] if current_phase else None
    current_phase_progress = current_phase["progress_percent"] if current_phase else None
    
    # Component stats
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") in ["migrated", "testing", "verified"])
    pending_components = sum(1 for c in components if c.get("status") == "pending")
    in_progress_components = sum(1 for c in components if c.get("status") == "in_progress")
    
    # Defect stats
    total_defects = len(defects)
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    p0_defects = sum(1 for d in defects if d.get("priority") == "p0")
    p1_defects = sum(1 for d in defects if d.get("priority") == "p1")
    
    # Overall progress (weighted average of phase progress)
    if total_phases > 0:
        overall_progress_percent = sum(p.get("progress_percent", 0) for p in phases) // total_phases
    else:
        overall_progress_percent = 0
    
    return {
        "total_phases": total_phases,
        "completed_phases": completed_phases,
        "current_phase_name": current_phase_name,
        "current_phase_progress": current_phase_progress,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "pending_components": pending_components,
        "in_progress_components": in_progress_components,
        "total_defects": total_defects,
        "open_defects": open_defects,
        "p0_defects": p0_defects,
        "p1_defects": p1_defects,
        "overall_progress_percent": overall_progress_percent
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_PHASES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create phases
    phase1_data = PhaseCreate(
        phase_number=1,
        name="Foundation & Setup",
        description="Set up React project structure, build tools, and shared utilities",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        status="completed",
        progress_percent=100
    )
    phase1 = create_phase(store, phase1_data)
    
    phase2_data = PhaseCreate(
        phase_number=2,
        name="Shared Components",
        description="Migrate shared UI components like buttons, inputs, modals",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=15),
        status="in_progress",
        progress_percent=65
    )
    phase2 = create_phase(store, phase2_data)
    
    phase3_data = PhaseCreate(
        phase_number=3,
        name="Feature Modules",
        description="Migrate core feature modules and business logic",
        start_date=today + timedelta(days=15),
        end_date=today + timedelta(days=60),
        status="not_started",
        progress_percent=0
    )
    phase3 = create_phase(store, phase3_data)
    
    phase4_data = PhaseCreate(
        phase_number=4,
        name="Integration & Testing",
        description="Full integration testing and performance optimization",
        start_date=today + timedelta(days=60),
        end_date=today + timedelta(days=90),
        status="not_started",
        progress_percent=0
    )
    phase4 = create_phase(store, phase4_data)
    
    # Create components
    comp1_data = ComponentCreate(
        name="Button",
        angular_path="src/app/shared/components/button",
        react_path="src/components/ui/Button",
        component_type="shared",
        status="verified",
        phase_id=phase2["id"],
        test_coverage=95,
        notes="Migrated with full accessibility support"
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        name="Modal",
        angular_path="src/app/shared/components/modal",
        react_path="src/components/ui/Modal",
        component_type="shared",
        status="migrated",
        phase_id=phase2["id"],
        test_coverage=80,
        notes="Portal-based implementation for proper z-index handling"
    )
    comp2 = create_component(store, comp2_data)
    
    comp3_data = ComponentCreate(
        name="DataTable",
        angular_path="src/app/shared/components/data-table",
        react_path="src/components/ui/DataTable",
        component_type="presentational",
        status="in_progress",
        phase_id=phase2["id"],
        test_coverage=45,
        notes="Working on virtualization for large datasets"
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        name="UserDashboard",
        angular_path="src/app/features/dashboard/user-dashboard",
        react_path="src/features/dashboard/UserDashboard",
        component_type="container",
        status="pending",
        phase_id=phase3["id"],
        test_coverage=0,
        notes="Depends on DataTable and Chart components"
    )
    comp4 = create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        name="FormInput",
        angular_path="src/app/shared/components/form-input",
        react_path="src/components/ui/FormInput",
        component_type="shared",
        status="testing",
        phase_id=phase2["id"],
        test_coverage=70,
        notes="React Hook Form integration complete"
    )
    comp5 = create_component(store, comp5_data)
    
    # Create defects
    defect1_data = DefectCreate(
        title="Modal close button not accessible via keyboard",
        description="The close button in the Modal component cannot be focused using Tab key navigation",
        component_id=comp2["id"],
        priority="p1",
        status="in_progress",
        assignee="Sarah Chen",
        reproduction_steps="1. Open any modal\n2. Press Tab key\n3. Focus does not reach the close button"
    )
    create_defect(store, defect1_data)
    
    defect2_data = DefectCreate(
        title="DataTable sorting flickers on large datasets",
        description="When sorting columns with more than 500 rows, there is visible flickering",
        component_id=comp3["id"],
        priority="p2",
        status="open",
        assignee="Mike Johnson",
        reproduction_steps="1. Load DataTable with 500+ rows\n2. Click on column header to sort\n3. Observe flickering"
    )
    create_defect(store, defect2_data)
    
    defect3_data = DefectCreate(
        title="FormInput validation message not announced by screen reader",
        description="Error messages are not being announced to assistive technologies",
        component_id=comp5["id"],
        priority="p1",
        status="open",
        assignee="Sarah Chen",
        reproduction_steps="1. Focus on FormInput with screen reader active\n2. Submit invalid data\n3. Error message appears but is not announced"
    )
    create_defect(store, defect3_data)
    
    defect4_data = DefectCreate(
        title="Button component hover state inconsistent in Safari",
        description="The hover state background color appears slightly different in Safari compared to Chrome",
        component_id=comp1["id"],
        priority="p3",
        status="resolved",
        assignee="Alex Kim",
        reproduction_steps="1. Open Button component in Safari and Chrome side by side\n2. Hover over the button\n3. Compare background colors",
        resolution_notes="Fixed by using CSS custom properties for color values"
    )
    # Update the defect to add resolution_notes
    defect4 = create_defect(store, defect4_data)
    store[_DEFECTS][defect4["id"]]["resolution_notes"] = "Fixed by using CSS custom properties for color values"
    store[_DEFECTS][defect4["id"]]["status"] = "resolved"