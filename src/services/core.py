"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    MigrationWaveCreate,
    MigrationWaveUpdate,
    ComponentCreate,
    ComponentUpdate,
    DefectCreate,
    DefectUpdate,
)

MIGRATION_WAVES = "migration_waves"
COMPONENTS = "components"
DEFECTS = "defects"


# Helper functions
def _get_component_count(store: dict[str, Any], wave_id: str) -> int:
    """Count components belonging to a wave."""
    return sum(
        1 for c in store[COMPONENTS].values() if c.get("wave_id") == wave_id
    )


def _get_defect_count(store: dict[str, Any], component_id: str) -> int:
    """Count defects belonging to a component."""
    return sum(
        1 for d in store[DEFECTS].values() if d.get("component_id") == component_id
    )


def _get_wave_name(store: dict[str, Any], wave_id: str) -> str:
    """Get the name of a wave by ID."""
    wave = store[MIGRATION_WAVES].get(wave_id)
    return wave.get("name", "") if wave else ""


def _get_component_name(store: dict[str, Any], component_id: str) -> str:
    """Get the name of a component by ID."""
    component = store[COMPONENTS].get(component_id)
    return component.get("name", "") if component else ""


def _next_defect_number(store: dict[str, Any]) -> str:
    """Generate the next defect number."""
    count = len(store[DEFECTS])
    return f"DEF-{count + 1:03d}"


# Migration Wave CRUD
def create_migration_wave(store: dict[str, Any], data: MigrationWaveCreate) -> dict:
    """Create a new migration wave."""
    # Validate dates
    if data.target_end_date < data.start_date:
        return {"error": "target_end_date must be >= start_date"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "start_date": data.start_date,
        "target_end_date": data.target_end_date,
        "actual_end_date": None,
        "status": data.status,
        "risk_level": data.risk_level,
        "created_at": now,
        "updated_at": now,
    }
    store[MIGRATION_WAVES][record_id] = record

    return {
        **record,
        "component_count": 0,
    }


def get_migration_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    """Get a specific migration wave by ID."""
    record = store[MIGRATION_WAVES].get(wave_id)
    if not record:
        return None

    return {
        **record,
        "component_count": _get_component_count(store, wave_id),
    }


def get_migration_waves(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List migration waves with filtering, sorting, and pagination."""
    items = list(store[MIGRATION_WAVES].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by risk_level
    if risk_level:
        items = [i for i in items if i.get("risk_level") == risk_level]

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (date, datetime)):
            return val.isoformat()
        return str(val)

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Add component_count to each item
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "component_count": _get_component_count(store, item["id"]),
        })

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_migration_wave(
    store: dict[str, Any], wave_id: str, data: MigrationWaveUpdate
) -> Optional[dict]:
    """Update a migration wave."""
    record = store[MIGRATION_WAVES].get(wave_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate dates if being updated
    start_date = update_data.get("start_date", record.get("start_date"))
    target_end_date = update_data.get("target_end_date", record.get("target_end_date"))
    actual_end_date = update_data.get("actual_end_date", record.get("actual_end_date"))

    if target_end_date and start_date and target_end_date < start_date:
        return {"error": "target_end_date must be >= start_date"}

    if actual_end_date and start_date and actual_end_date < start_date:
        return {"error": "actual_end_date must be >= start_date"}

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()

    return {
        **record,
        "component_count": _get_component_count(store, wave_id),
    }


def delete_migration_wave(store: dict[str, Any], wave_id: str) -> bool:
    """Delete a migration wave and cascade delete its components and defects."""
    if wave_id not in store[MIGRATION_WAVES]:
        return False

    # Get components belonging to this wave
    component_ids = [
        c["id"] for c in store[COMPONENTS].values() if c.get("wave_id") == wave_id
    ]

    # Delete defects for each component
    for component_id in component_ids:
        defect_ids = [
            d["id"]
            for d in store[DEFECTS].values()
            if d.get("component_id") == component_id
        ]
        for defect_id in defect_ids:
            del store[DEFECTS][defect_id]

    # Delete components
    for component_id in component_ids:
        del store[COMPONENTS][component_id]

    # Delete the wave
    del store[MIGRATION_WAVES][wave_id]
    return True


# Component CRUD
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    """Create a new component."""
    # Verify wave exists
    if data.wave_id not in store[MIGRATION_WAVES]:
        return {"error": "Migration wave not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "component_type": data.component_type,
        "legacy_path": data.legacy_path,
        "wave_id": data.wave_id,
        "status": data.status,
        "priority": data.priority,
        "analytics_integrated": data.analytics_integrated,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS][record_id] = record

    return {
        **record,
        "wave_name": _get_wave_name(store, data.wave_id),
        "defect_count": 0,
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    """Get a specific component by ID."""
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None

    return {
        **record,
        "wave_name": _get_wave_name(store, record["wave_id"]),
        "defect_count": _get_defect_count(store, component_id),
    }


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    component_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List components with filtering, sorting, and pagination."""
    items = list(store[COMPONENTS].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]

    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (date, datetime)):
            return val.isoformat()
        if isinstance(val, int):
            return val
        return str(val)

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Add computed fields to each item
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "wave_name": _get_wave_name(store, item["wave_id"]),
            "defect_count": _get_defect_count(store, item["id"]),
        })

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_component(
    store: dict[str, Any], component_id: str, data: ComponentUpdate
) -> Optional[dict]:
    """Update a component."""
    record = store[COMPONENTS].get(component_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # If wave_id is being changed, verify new wave exists
    if "wave_id" in update_data and update_data["wave_id"] not in store[MIGRATION_WAVES]:
        return {"error": "Migration wave not found"}

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()

    return {
        **record,
        "wave_name": _get_wave_name(store, record["wave_id"]),
        "defect_count": _get_defect_count(store, component_id),
    }


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    """Delete a component and cascade delete its defects."""
    if component_id not in store[COMPONENTS]:
        return False

    # Delete defects for this component
    defect_ids = [
        d["id"]
        for d in store[DEFECTS].values()
        if d.get("component_id") == component_id
    ]
    for defect_id in defect_ids:
        del store[DEFECTS][defect_id]

    # Delete the component
    del store[COMPONENTS][component_id]
    return True


# Defect CRUD
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    """Create a new defect."""
    # Verify component exists
    if data.component_id not in store[COMPONENTS]:
        return {"error": "Component not found"}

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    defect_number = _next_defect_number(store)

    record = {
        "id": record_id,
        "defect_number": defect_number,
        "title": data.title,
        "description": data.description,
        "component_id": data.component_id,
        "severity": data.severity,
        "status": data.status,
        "reported_by": data.reported_by,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS][record_id] = record

    return {
        **record,
        "component_name": _get_component_name(store, data.component_id),
    }


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    """Get a specific defect by ID."""
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None

    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
    }


def get_defects(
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
    items = list(store[DEFECTS].values())

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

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

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        if isinstance(val, (date, datetime)):
            return val.isoformat()
        return str(val)

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Add component_name to each item
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "component_name": _get_component_name(store, item["component_id"]),
        })

    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_defect(
    store: dict[str, Any], defect_id: str, data: DefectUpdate
) -> Optional[dict]:
    """Update a defect."""
    record = store[DEFECTS].get(defect_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # If component_id is being changed, verify new component exists
    if (
        "component_id" in update_data
        and update_data["component_id"] not in store[COMPONENTS]
    ):
        return {"error": "Component not found"}

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()

    return {
        **record,
        "component_name": _get_component_name(store, record["component_id"]),
    }


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    """Delete a defect."""
    if defect_id not in store[DEFECTS]:
        return False

    del store[DEFECTS][defect_id]
    return True


# Dashboard
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    """Get aggregated dashboard statistics."""
    waves = list(store[MIGRATION_WAVES].values())
    components = list(store[COMPONENTS].values())
    defects = list(store[DEFECTS].values())

    return {
        "total_waves": len(waves),
        "waves_in_progress": sum(1 for w in waves if w.get("status") == "in_progress"),
        "waves_completed": sum(1 for w in waves if w.get("status") == "completed"),
        "total_components": len(components),
        "components_completed": sum(
            1 for c in components if c.get("status") == "completed"
        ),
        "components_blocked": sum(
            1 for c in components if c.get("status") == "blocked"
        ),
        "analytics_integrated_count": sum(
            1 for c in components if c.get("analytics_integrated") is True
        ),
        "total_defects": len(defects),
        "open_defects": sum(1 for d in defects if d.get("status") == "open"),
        "critical_defects": sum(1 for d in defects if d.get("severity") == "critical"),
        "high_risk_waves": sum(
            1 for w in waves if w.get("risk_level") in ["high", "critical"]
        ),
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store[MIGRATION_WAVES]:
        return  # Already seeded

    today = date.today()

    # Create migration waves
    wave1_data = MigrationWaveCreate(
        name="Dashboard Components Wave",
        description="Migration of all dashboard-related UI components to React 18",
        start_date=today - timedelta(days=30),
        target_end_date=today + timedelta(days=60),
        status="in_progress",
        risk_level="medium",
    )
    wave1 = create_migration_wave(store, wave1_data)

    wave2_data = MigrationWaveCreate(
        name="User Management Wave",
        description="User profile, settings, and authentication components migration",
        start_date=today - timedelta(days=14),
        target_end_date=today + timedelta(days=45),
        status="in_progress",
        risk_level="high",
    )
    wave2 = create_migration_wave(store, wave2_data)

    wave3_data = MigrationWaveCreate(
        name="Reporting Module Wave",
        description="Analytics and reporting components with complex charts",
        start_date=today + timedelta(days=30),
        target_end_date=today + timedelta(days=90),
        status="planned",
        risk_level="critical",
    )
    wave3 = create_migration_wave(store, wave3_data)

    wave4_data = MigrationWaveCreate(
        name="Navigation Refactor Wave",
        description="Main navigation, sidebar, and menu components",
        start_date=today - timedelta(days=60),
        target_end_date=today - timedelta(days=10),
        status="completed",
        risk_level="low",
    )
    wave4 = create_migration_wave(store, wave4_data)

    # Create components
    comp1_data = ComponentCreate(
        name="MainDashboard",
        description="Primary dashboard view with KPI cards and charts",
        component_type="page",
        legacy_path="/src/legacy/dashboard/MainDashboard.js",
        wave_id=wave1["id"],
        status="in_progress",
        priority=5,
        analytics_integrated=True,
    )
    comp1 = create_component(store, comp1_data)

    comp2_data = ComponentCreate(
        name="KPICard",
        description="Reusable KPI display widget",
        component_type="widget",
        legacy_path="/src/legacy/components/KPICard.js",
        wave_id=wave1["id"],
        status="completed",
        priority=3,
        analytics_integrated=True,
    )
    comp2 = create_component(store, comp2_data)

    comp3_data = ComponentCreate(
        name="UserProfileForm",
        description="User profile edit form with validation",
        component_type="form",
        legacy_path="/src/legacy/user/ProfileForm.js",
        wave_id=wave2["id"],
        status="testing",
        priority=4,
        analytics_integrated=False,
    )
    comp3 = create_component(store, comp3_data)

    comp4_data = ComponentCreate(
        name="UserDataTable",
        description="Paginated user listing with sorting and filtering",
        component_type="table",
        legacy_path="/src/legacy/user/UserTable.js",
        wave_id=wave2["id"],
        status="blocked",
        priority=4,
        analytics_integrated=False,
    )
    comp4 = create_component(store, comp4_data)

    comp5_data = ComponentCreate(
        name="SideNavigation",
        description="Main sidebar navigation component",
        component_type="navigation",
        legacy_path="/src/legacy/nav/Sidebar.js",
        wave_id=wave4["id"],
        status="completed",
        priority=5,
        analytics_integrated=True,
    )
    create_component(store, comp5_data)

    # Create defects
    defect1_data = DefectCreate(
        title="Dashboard chart not rendering on Firefox",
        description="The main chart component fails to render on Firefox 115+. Appears to be a D3.js compatibility issue with the new React wrapper.",
        component_id=comp1["id"],
        severity="high",
        status="in_progress",
        reported_by="John Smith",
    )
    create_defect(store, defect1_data)

    defect2_data = DefectCreate(
        title="KPI card tooltip positioning incorrect",
        description="Tooltip appears off-screen when hovering over KPI cards near the edge of the viewport.",
        component_id=comp2["id"],
        severity="low",
        status="open",
        reported_by="Alice Johnson",
    )
    create_defect(store, defect2_data)

    defect3_data = DefectCreate(
        title="Form validation not triggering on blur",
        description="Email field validation only runs on submit, should also validate on blur as per UX requirements.",
        component_id=comp3["id"],
        severity="medium",
        status="open",
        reported_by="Bob Williams",
    )
    create_defect(store, defect3_data)

    defect4_data = DefectCreate(
        title="Table pagination breaks with large datasets",
        description="Performance degradation and eventual crash when loading more than 10,000 rows. Memory leak suspected.",
        component_id=comp4["id"],
        severity="critical",
        status="open",
        reported_by="Carol Davis",
    )
    create_defect(store, defect4_data)

    defect5_data = DefectCreate(
        title="Accessibility: Missing ARIA labels on interactive elements",
        description="Screen reader users cannot properly navigate the dashboard due to missing ARIA labels on several interactive elements.",
        component_id=comp1["id"],
        severity="high",
        status="resolved",
        reported_by="Eva Martinez",
    )
    create_defect(store, defect5_data)