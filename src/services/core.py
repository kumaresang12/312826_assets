import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate
)

WAVES_COLLECTION = "waves"
COMPONENTS_COLLECTION = "components"
DEFECTS_COLLECTION = "defects"


# Helper to get component count for a wave
def _get_component_count(store: dict[str, Any], wave_id: str) -> int:
    return sum(1 for c in store[COMPONENTS_COLLECTION].values() if c.get("wave_id") == wave_id)


# Helper to get defect count for a component
def _get_defect_count(store: dict[str, Any], component_id: str) -> int:
    return sum(1 for d in store[DEFECTS_COLLECTION].values() if d.get("component_id") == component_id)


# Helper to get wave name
def _get_wave_name(store: dict[str, Any], wave_id: str) -> str:
    wave = store[WAVES_COLLECTION].get(wave_id)
    return wave["name"] if wave else ""


# Helper to get component name
def _get_component_name(store: dict[str, Any], component_id: str) -> str:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    return component["name"] if component else ""


# Helper to generate defect number
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[DEFECTS_COLLECTION])
    return f"DEF-{count + 1:03d}"


# Wave CRUD
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Check for duplicate name
    for wave in store[WAVES_COLLECTION].values():
        if wave["name"].lower() == data.name.lower():
            return {"error": "Wave name must be unique"}
    
    # Validate date constraints
    if data.target_end_date < data.start_date:
        return {"error": "target_end_date must be >= start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "progress": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    
    result = dict(record)
    result["component_count"] = 0
    return result


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    result = dict(record)
    result["component_count"] = _get_component_count(store, wave_id)
    return result


def get_waves(store: dict[str, Any], status: str = None, sort_by: str = "start_date",
              order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[WAVES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "progress":
        items.sort(key=lambda i: i.get("progress", 0), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda i: i.get("start_date") or date.min, reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add component_count to each item
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        item_copy["component_count"] = _get_component_count(store, item["id"])
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check date constraints
    new_start = update_data.get("start_date", record["start_date"])
    new_end = update_data.get("target_end_date", record["target_end_date"])
    if new_end < new_start:
        return {"error": "target_end_date must be >= start_date"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["component_count"] = _get_component_count(store, wave_id)
    return result


def delete_wave(store: dict[str, Any], wave_id: str) -> Optional[bool]:
    if wave_id not in store[WAVES_COLLECTION]:
        return None
    
    # Check if wave has components
    component_count = _get_component_count(store, wave_id)
    if component_count > 0:
        return {"error": "Cannot delete wave with associated components. Reassign or delete components first."}
    
    del store[WAVES_COLLECTION][wave_id]
    return True


# Component CRUD
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Validate wave exists
    if data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found"}
    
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
    result["wave_name"] = _get_wave_name(store, data.wave_id)
    result["defect_count"] = 0
    return result


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, record["wave_id"])
    result["defect_count"] = _get_defect_count(store, component_id)
    return result


def get_components(store: dict[str, Any], search: str = None, wave_id: str = None,
                   component_type: str = None, status: str = None, sort_by: str = "name",
                   order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Filter by search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by component_type
    if component_type:
        items = [i for i in items if i.get("component_type") == component_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "test_coverage":
        items.sort(key=lambda i: i.get("test_coverage", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add wave_name and defect_count to each item
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        item_copy["wave_name"] = _get_wave_name(store, item["wave_id"])
        item_copy["defect_count"] = _get_defect_count(store, item["id"])
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new wave_id if provided
    if "wave_id" in update_data and update_data["wave_id"] not in store[WAVES_COLLECTION]:
        return {"error": "Wave not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["wave_name"] = _get_wave_name(store, record["wave_id"])
    result["defect_count"] = _get_defect_count(store, component_id)
    return result


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete associated defects
    defects_to_delete = [d_id for d_id, d in store[DEFECTS_COLLECTION].items() if d.get("component_id") == component_id]
    for d_id in defects_to_delete:
        del store[DEFECTS_COLLECTION][d_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


# Defect CRUD
def create_defect(store: dict[str, Any], data: DefectCreate) -> dict:
    # Validate component exists
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return {"error": "Component not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[DEFECTS_COLLECTION][record_id] = record
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, data.component_id)
    return result


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if not record:
        return None
    result = dict(record)
    result["component_name"] = _get_component_name(store, record["component_id"])
    return result


def get_defects(store: dict[str, Any], search: str = None, component_id: str = None,
                severity: str = None, status: str = None, sort_by: str = "created_at",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DEFECTS_COLLECTION].values())
    
    # Filter by search
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("title", "")).lower()]
    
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
    reverse = (order == "desc")
    if sort_by == "created_at":
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by, "")).lower(), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add component_name to each item
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        item_copy["component_name"] = _get_component_name(store, item["component_id"])
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[DEFECTS_COLLECTION].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new component_id if provided
    if "component_id" in update_data and update_data["component_id"] not in store[COMPONENTS_COLLECTION]:
        return {"error": "Component not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["component_name"] = _get_component_name(store, record["component_id"])
    return result


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[DEFECTS_COLLECTION]:
        return False
    del store[DEFECTS_COLLECTION][defect_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    waves = list(store[WAVES_COLLECTION].values())
    components = list(store[COMPONENTS_COLLECTION].values())
    defects = list(store[DEFECTS_COLLECTION].values())
    
    total_waves = len(waves)
    active_waves = sum(1 for w in waves if w.get("status") == "in_progress")
    total_components = len(components)
    migrated_components = sum(1 for c in components if c.get("status") in ["migrated", "verified"])
    verified_components = sum(1 for c in components if c.get("status") == "verified")
    
    # Calculate overall progress as average of wave progress
    if waves:
        overall_progress = sum(w.get("progress", 0) for w in waves) / len(waves)
    else:
        overall_progress = 0.0
    
    # Calculate average test coverage
    if components:
        average_test_coverage = sum(c.get("test_coverage", 0) for c in components) / len(components)
    else:
        average_test_coverage = 0.0
    
    open_defects = sum(1 for d in defects if d.get("status") == "open")
    critical_defects = sum(1 for d in defects if d.get("severity") == "critical")
    
    return {
        "total_waves": total_waves,
        "active_waves": active_waves,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "verified_components": verified_components,
        "overall_progress": round(overall_progress, 2),
        "average_test_coverage": round(average_test_coverage, 2),
        "open_defects": open_defects,
        "critical_defects": critical_defects,
    }


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    if store[WAVES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        name="Wave 1 - Core Components",
        description="Migration of core UI components including buttons, inputs, and modals",
        start_date=today - timedelta(days=30),
        target_end_date=today + timedelta(days=30),
        status="in_progress"
    )
    wave1 = create_wave(store, wave1_data)
    wave1_id = wave1["id"]
    store[WAVES_COLLECTION][wave1_id]["progress"] = 45
    
    wave2_data = WaveCreate(
        name="Wave 2 - Dashboard Components",
        description="Migration of dashboard and analytics components",
        start_date=today + timedelta(days=31),
        target_end_date=today + timedelta(days=90),
        status="planned"
    )
    wave2 = create_wave(store, wave2_data)
    wave2_id = wave2["id"]
    
    wave3_data = WaveCreate(
        name="Wave 3 - Forms and Validation",
        description="Migration of form components and validation logic",
        start_date=today + timedelta(days=91),
        target_end_date=today + timedelta(days=150),
        status="planned"
    )
    wave3 = create_wave(store, wave3_data)
    wave3_id = wave3["id"]
    
    # Create components
    comp1_data = ComponentCreate(
        name="ButtonComponent",
        angular_path="src/app/shared/components/button/button.component.ts",
        react_path="src/components/ui/Button.tsx",
        component_type="presentational",
        wave_id=wave1_id,
        status="verified",
        test_coverage=95.5,
        notes="Fully migrated with all variants"
    )
    comp1 = create_component(store, comp1_data)
    comp1_id = comp1["id"]
    
    comp2_data = ComponentCreate(
        name="ModalService",
        angular_path="src/app/core/services/modal.service.ts",
        react_path="src/hooks/useModal.ts",
        component_type="service",
        wave_id=wave1_id,
        status="migrated",
        test_coverage=80.0,
        notes="Converted to React hook pattern"
    )
    comp2 = create_component(store, comp2_data)
    comp2_id = comp2["id"]
    
    comp3_data = ComponentCreate(
        name="InputComponent",
        angular_path="src/app/shared/components/input/input.component.ts",
        component_type="presentational",
        wave_id=wave1_id,
        status="in_progress",
        test_coverage=45.0,
        notes="Working on validation states"
    )
    comp3 = create_component(store, comp3_data)
    comp3_id = comp3["id"]
    
    comp4_data = ComponentCreate(
        name="DashboardContainer",
        angular_path="src/app/features/dashboard/dashboard.container.ts",
        component_type="container",
        wave_id=wave2_id,
        status="pending",
        test_coverage=0.0
    )
    create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        name="DateFormatPipe",
        angular_path="src/app/shared/pipes/date-format.pipe.ts",
        component_type="pipe",
        wave_id=wave1_id,
        status="pending",
        test_coverage=0.0
    )
    create_component(store, comp5_data)
    
    # Create defects
    defect1_data = DefectCreate(
        title="Button hover state not matching design",
        description="The hover state on the migrated Button component has a slightly different shade of blue compared to the original Angular version. This affects brand consistency.",
        severity="low",
        component_id=comp1_id,
        status="open"
    )
    create_defect(store, defect1_data)
    
    defect2_data = DefectCreate(
        title="Modal z-index conflict with toast notifications",
        description="When a modal is open and a toast notification appears, the toast is rendered behind the modal overlay. This prevents users from seeing important notifications.",
        severity="high",
        component_id=comp2_id,
        status="in_progress",
        resolution_notes="Investigating z-index stacking context"
    )
    create_defect(store, defect2_data)
    
    defect3_data = DefectCreate(
        title="Input validation not triggering on blur",
        description="Form validation messages are not appearing when the user tabs out of a required field. The validation only fires on form submit.",
        severity="critical",
        component_id=comp3_id,
        status="open"
    )
    create_defect(store, defect3_data)
    
    defect4_data = DefectCreate(
        title="Button loading state animation jittery",
        description="The loading spinner animation on the Button component has visible frame drops on Safari browsers.",
        severity="medium",
        component_id=comp1_id,
        status="resolved",
        resolution_notes="Switched to CSS animation instead of JS-based animation"
    )
    create_defect(store, defect4_data)