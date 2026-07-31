"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import date, datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    DefectCreate,
    DefectUpdate,
    PhaseCreate,
    PhaseUpdate,
)

_PHASES = "phases"
_COMPONENTS = "components"
_DEFECTS = "defects"


# Phase Functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> dict:
    """Create a new phase."""
    # Validate phase_number is unique
    for phase in store[_PHASES].values():
        if phase["phase_number"] == data.phase_number:
            return {"error": f"Phase number {data.phase_number} already exists"}

    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "End date must be greater than or equal to start date"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "phase_number": data.phase_number,
        "name": data.name,
        "description": data.description,
        "target_components": data.target_components,
        "completed_components": 0,
        "target_coverage": data.target_coverage,
        "status": "not_started",
        "start_date": data.start_date,
        "end_date": data.end_date,
        "created_at": now,
        "updated_at": now,
    }
    store[_PHASES][record_id] = record
    return record


def list_phases(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "phase_number",
    order: str = "asc",
) -> list[dict]:
    """List all phases with optional filtering and sorting."""
    items = list(store[_PHASES].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by == "phase_number":
        items.sort(key=lambda i: i.get("phase_number", 0), reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda i: i.get("start_date") or date.min, reverse=reverse)

    return items


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    """Get a phase by ID."""
    return store[_PHASES].get(phase_id)


def update_phase(
    store: dict[str, Any], phase_id: str, data: PhaseUpdate
) -> Optional[dict]:
    """Update a phase."""
    record = store[_PHASES].get(phase_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate end_date >= start_date if either is being updated
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("end_date", record["end_date"])
    if new_end < new_start:
        return {"error": "End date must be greater than or equal to start date"}

    for field, value in update_data.items():
        if field != "phase_number":  # phase_number is immutable
            record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_phase(store: dict[str, Any], phase_id: str) -> Optional[bool | dict]:
    """Delete a phase."""
    if phase_id not in store[_PHASES]:
        return None

    # Check if components reference this phase
    for component in store[_COMPONENTS].values():
        if component.get("phase_id") == phase_id:
            return {"error": "Cannot delete phase with associated components"}

    del store[_PHASES][phase_id]
    return True


# Component Functions
def _get_phase_name(store: dict[str, Any], phase_id: str) -> str:
    """Get phase name by ID."""
    phase = store[_PHASES].get(phase_id)
    return phase["name"] if phase else ""


def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    # Validate phase_id exists
    if data.phase_id not in store[_PHASES]:
        return {"error": f"Phase with ID {data.phase_id} not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "phase_id": data.phase_id,
        "complexity": data.complexity,
        "status": "pending",
        "estimated_hours": data.estimated_hours,
        "actual_hours": None,
        "test_coverage": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record

    # Return with phase_name
    return {**record, "phase_name": _get_phase_name(store, data.phase_id)}


def list_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    phase_id: Optional[str] = None,
    status: Optional[str] = None,
    complexity: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[_COMPONENTS].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by phase_id
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]

    # Sort
    reverse = order == "desc"
    if sort_by == "name":
        items.sort(key=lambda i: i.get("name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "complexity":
        complexity_order = {"low": 1, "medium": 2, "high": 3}
        items.sort(
            key=lambda i: complexity_order.get(i.get("complexity", ""), 0),
            reverse=reverse,
        )
    elif sort_by == "created_at":
        items.sort(
            key=lambda i: i.get("created_at") or datetime.min, reverse=reverse
        )

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Add phase_name to each item
    result_items = [
        {**item, "phase_name": _get_phase_name(store, item.get("phase_id", ""))}
        for item in paginated
    ]

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a component by ID."""
    record = store[_COMPONENTS].get(component_id)
    if record is None:
        return None
    return {**record, "phase_name": _get_phase_name(store, record.get("phase_id", ""))}


def update_component(
    store: dict[str, Any], component_id: str, data: ComponentUpdate
) -> Optional[dict]:
    """Update a component."""
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate phase_id if provided
    if "phase_id" in update_data:
        if update_data["phase_id"] not in store[_PHASES]:
            return {"error": f"Phase with ID {update_data['phase_id']} not found"}

    # Track status change for phase completed_components
    old_status = record.get("status")
    new_status = update_data.get("status", old_status)

    for field, value in update_data.items():
        if field != "angular_path":  # angular_path is immutable after creation
            record[field] = value

    record["updated_at"] = datetime.utcnow()

    # Update phase completed_components if status changed
    phase_id = record.get("phase_id")
    if phase_id and phase_id in store[_PHASES]:
        phase = store[_PHASES][phase_id]
        if old_status != "completed" and new_status == "completed":
            phase["completed_components"] = phase.get("completed_components", 0) + 1
        elif old_status == "completed" and new_status != "completed":
            phase["completed_components"] = max(
                0, phase.get("completed_components", 0) - 1
            )

    return {**record, "phase_name": _get_phase_name(store, record.get("phase_id", ""))}


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component."""
    if component_id not in store[_COMPONENTS]:
        return False

    record = store[_COMPONENTS][component_id]

    # Update phase completed_components if component was completed
    phase_id = record.get("phase_id")
    if phase_id and phase_id in store[_PHASES]:
        phase = store[_PHASES][phase_id]
        if record.get("status") == "completed":
            phase["completed_components"] = max(
                0, phase.get("completed_components", 0) - 1
            )

    # Set component_id to NULL for related defects
    for defect in store[_DEFECTS].values():
        if defect.get("component_id") == component_id:
            defect["component_id"] = None

    del store[_COMPONENTS][component_id]
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate next defect number."""
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def _get_component_name(store: dict[str, Any], component_id: Optional[str]) -> Optional[str]:
    """Get component name by ID."""
    if not component_id:
        return None
    component = store[_COMPONENTS].get(component_id)
    return component["name"] if component else None


def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    """Create a new defect."""
    # Validate component_id if provided
    if data.component_id and data.component_id not in store[_COMPONENTS]:
        return {"error": f"Component with ID {data.component_id} not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        "title": data.title,
        "description": data.description,
        "component_id": data.component_id,
        "severity": data.severity,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record

    return {
        **record,
        "component_name": _get_component_name(store, data.component_id),
    }


def list_defects(
    store: dict[str, Any],
    search: Optional[str] = None,
    component_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List defects with filtering, sorting, and pagination."""
    items = list(store[_DEFECTS].values())

    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]

    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    if sort_by == "defect_number":
        items.sort(key=lambda i: i.get("defect_number", ""), reverse=reverse)
    elif sort_by == "severity":
        severity_order = {"p0": 0, "p1": 1, "p2": 2, "p3": 3}
        items.sort(
            key=lambda i: severity_order.get(i.get("severity", ""), 99),
            reverse=reverse,
        )
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(
            key=lambda i: i.get("created_at") or datetime.min, reverse=reverse
        )

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Add component_name to each item
    result_items = [
        {
            **item,
            "component_name": _get_component_name(store, item.get("component_id")),
        }
        for item in paginated
    ]

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get a defect by ID."""
    record = store[_DEFECTS].get(defect_id)
    if record is None:
        return None
    return {
        **record,
        "component_name": _get_component_name(store, record.get("component_id")),
    }


def update_defect(
    store: dict[str, Any], defect_id: str, data: DefectUpdate
) -> Optional[dict]:
    """Update a defect."""
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate component_id if provided
    if "component_id" in update_data and update_data["component_id"]:
        if update_data["component_id"] not in store[_COMPONENTS]:
            return {"error": f"Component with ID {update_data['component_id']} not found"}

    for field, value in update_data.items():
        if field != "defect_number":  # defect_number is immutable
            record[field] = value

    record["updated_at"] = datetime.utcnow()

    return {
        **record,
        "component_name": _get_component_name(store, record.get("component_id")),
    }


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    phases = list(store[_PHASES].values())

    total_components = len(components)
    completed_components = sum(1 for c in components if c.get("status") == "completed")
    in_progress_components = sum(
        1 for c in components if c.get("status") == "in_progress"
    )
    pending_components = sum(1 for c in components if c.get("status") == "pending")

    # Calculate overall progress
    overall_progress_percent = (
        (completed_components / total_components * 100) if total_components > 0 else 0.0
    )

    # Defect stats
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    p0_defects = sum(1 for d in defects if d.get("severity") == "p0")

    # Average test coverage
    coverages = [
        c.get("test_coverage")
        for c in components
        if c.get("test_coverage") is not None
    ]
    average_test_coverage = sum(coverages) / len(coverages) if coverages else 0.0

    # Find current phase (first in_progress, or first not_started if none in progress)
    current_phase_number = None
    current_phase_name = None

    # Sort phases by phase_number
    sorted_phases = sorted(phases, key=lambda p: p.get("phase_number", 0))

    for phase in sorted_phases:
        if phase.get("status") == "in_progress":
            current_phase_number = phase.get("phase_number")
            current_phase_name = phase.get("name")
            break

    if current_phase_number is None:
        for phase in sorted_phases:
            if phase.get("status") == "not_started":
                current_phase_number = phase.get("phase_number")
                current_phase_name = phase.get("name")
                break

    return {
        "total_components": total_components,
        "completed_components": completed_components,
        "in_progress_components": in_progress_components,
        "pending_components": pending_components,
        "overall_progress_percent": round(overall_progress_percent, 2),
        "open_defects": open_defects,
        "p0_defects": p0_defects,
        "average_test_coverage": round(average_test_coverage, 2),
        "current_phase_number": current_phase_number,
        "current_phase_name": current_phase_name,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_PHASES]:
        return  # Already seeded

    today = date.today()

    # Create phases
    phase1_data = PhaseCreate(
        phase_number=1,
        name="Foundation Setup",
        description="Set up React project structure, build configuration, and core dependencies",
        target_components=15,
        target_coverage=80.0,
        start_date=today - timedelta(days=30),
        end_date=today - timedelta(days=10),
    )
    phase1 = create_phase(store, phase1_data)

    phase2_data = PhaseCreate(
        phase_number=2,
        name="Shared Components",
        description="Migrate common UI components and establish component library",
        target_components=25,
        target_coverage=85.0,
        start_date=today - timedelta(days=10),
        end_date=today + timedelta(days=20),
    )
    phase2 = create_phase(store, phase2_data)

    phase3_data = PhaseCreate(
        phase_number=3,
        name="Feature Modules",
        description="Migrate main feature modules including dashboard and reporting",
        target_components=40,
        target_coverage=90.0,
        start_date=today + timedelta(days=21),
        end_date=today + timedelta(days=60),
    )
    phase3 = create_phase(store, phase3_data)

    # Update phase1 to completed and phase2 to in_progress
    update_phase(store, phase1["id"], PhaseUpdate(status="completed"))
    update_phase(store, phase2["id"], PhaseUpdate(status="in_progress"))

    # Create components
    comp1_data = ComponentCreate(
        name="HeaderNavigation",
        angular_path="src/app/shared/header/header.component.ts",
        react_path="src/components/shared/Header/Header.tsx",
        phase_id=phase1["id"],
        complexity="medium",
        estimated_hours=16.0,
        notes="Main navigation header with responsive menu",
    )
    comp1 = create_component(store, comp1_data)
    update_component(
        store,
        comp1["id"],
        ComponentUpdate(status="completed", actual_hours=14.5, test_coverage=92.0),
    )

    comp2_data = ComponentCreate(
        name="SidebarMenu",
        angular_path="src/app/shared/sidebar/sidebar.component.ts",
        react_path="src/components/shared/Sidebar/Sidebar.tsx",
        phase_id=phase1["id"],
        complexity="high",
        estimated_hours=24.0,
        notes="Collapsible sidebar with nested menu items",
    )
    comp2 = create_component(store, comp2_data)
    update_component(
        store,
        comp2["id"],
        ComponentUpdate(status="completed", actual_hours=28.0, test_coverage=88.0),
    )

    comp3_data = ComponentCreate(
        name="DataTable",
        angular_path="src/app/shared/data-table/data-table.component.ts",
        phase_id=phase2["id"],
        complexity="high",
        estimated_hours=32.0,
        notes="Generic data table with sorting, filtering, and pagination",
    )
    comp3 = create_component(store, comp3_data)
    update_component(
        store,
        comp3["id"],
        ComponentUpdate(status="in_progress", actual_hours=18.0, test_coverage=45.0),
    )

    comp4_data = ComponentCreate(
        name="FormInput",
        angular_path="src/app/shared/forms/form-input/form-input.component.ts",
        phase_id=phase2["id"],
        complexity="low",
        estimated_hours=8.0,
        notes="Reusable form input with validation",
    )
    comp4 = create_component(store, comp4_data)
    update_component(store, comp4["id"], ComponentUpdate(status="testing", test_coverage=78.0))

    comp5_data = ComponentCreate(
        name="DashboardWidget",
        angular_path="src/app/features/dashboard/widget/widget.component.ts",
        phase_id=phase3["id"],
        complexity="medium",
        estimated_hours=20.0,
        notes="Configurable dashboard widget container",
    )
    create_component(store, comp5_data)

    # Create defects
    defect1_data = DefectCreate(
        title="DataTable sorting breaks with null values",
        description="When sorting columns that contain null values, the table throws an error and stops rendering. Need to handle null comparisons in the sort function.",
        component_id=comp3["id"],
        severity="p1",
        reported_by="John Developer",
    )
    defect1 = create_defect(store, defect1_data)
    update_defect(
        store,
        defect1["id"],
        DefectUpdate(status="in_progress", assigned_to="Jane Engineer"),
    )

    defect2_data = DefectCreate(
        title="Header menu does not close on mobile",
        description="The mobile hamburger menu stays open after clicking a navigation link. Need to add click handler to close menu on route change.",
        component_id=comp1["id"],
        severity="p2",
        reported_by="QA Team",
    )
    defect2 = create_defect(store, defect2_data)
    update_defect(
        store,
        defect2["id"],
        DefectUpdate(
            status="resolved",
            assigned_to="John Developer",
            resolution_notes="Added useEffect hook to close menu on location change",
        ),
    )

    defect3_data = DefectCreate(
        title="FormInput validation message flickers",
        description="Validation error messages appear and disappear rapidly when typing quickly. Likely a debounce issue with the validation logic.",
        component_id=comp4["id"],
        severity="p2",
        reported_by="UX Designer",
    )
    create_defect(store, defect3_data)

    defect4_data = DefectCreate(
        title="Critical: Application crashes on login timeout",
        description="When the authentication token expires, the entire application crashes instead of redirecting to login. This is a P0 issue affecting all users.",
        severity="p0",
        reported_by="Production Support",
    )
    create_defect(store, defect4_data)