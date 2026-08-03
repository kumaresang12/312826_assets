import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    DefectCreate, DefectUpdate
)

_WAVES = "waves"
_COMPONENTS = "components"
_DEFECTS = "defects"


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> Optional[dict]:
    # Check unique name
    for wave in store[_WAVES].values():
        if wave["name"].lower() == data.name.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "module_name": data.module_name,
        "description": data.description,
        "total_components": data.total_components,
        "migrated_components": 0,
        "duration_weeks": data.duration_weeks,
        "risk_level": data.risk_level,
        "status": "pending",
        "progress_percent": 0,
        "rollout_percent": 0,
        "start_date": data.start_date,
        "end_date": None,
        "feature_flag_name": data.feature_flag_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    return record


def list_waves(
    store: dict[str, Any],
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    sort_by: str = "start_date",
    order: str = "asc"
) -> list[dict]:
    items = list(store[_WAVES].values())
    
    if status:
        items = [w for w in items if w.get("status") == status]
    
    if risk_level:
        items = [w for w in items if w.get("risk_level") == risk_level]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["progress_percent", "rollout_percent", "total_components"]:
                return -999999 if reverse else 999999
            return "" if reverse else "zzzzz"
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    return items


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    return store[_WAVES].get(wave_id)


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[Any]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate end_date >= start_date
    new_start = update_data.get("start_date", record.get("start_date"))
    new_end = update_data.get("end_date", record.get("end_date"))
    if new_start and new_end and new_end < new_start:
        return "validation_error"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[_WAVES]:
        return False
    
    # Cascade delete components and their defects
    component_ids_to_delete = [
        c["id"] for c in store[_COMPONENTS].values() 
        if c.get("wave_id") == wave_id
    ]
    
    for comp_id in component_ids_to_delete:
        # Delete defects for this component
        defect_ids_to_delete = [
            d["id"] for d in store[_DEFECTS].values() 
            if d.get("component_id") == comp_id
        ]
        for def_id in defect_ids_to_delete:
            del store[_DEFECTS][def_id]
        
        del store[_COMPONENTS][comp_id]
    
    del store[_WAVES][wave_id]
    return True


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Verify wave exists
    wave = store[_WAVES].get(data.wave_id)
    if not wave:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "wave_id": data.wave_id,
        "wave_name": wave["name"],
        "angular_path": data.angular_path,
        "react_path": data.react_path,
        "status": "not_started",
        "complexity": data.complexity or "moderate",
        "has_state_management": data.has_state_management or False,
        "unit_coverage": None,
        "integration_coverage": None,
        "e2e_coverage": None,
        "lighthouse_score": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def list_components(
    store: dict[str, Any],
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    if wave_id:
        items = [c for c in items if c.get("wave_id") == wave_id]
    
    if status:
        items = [c for c in items if c.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in str(c.get("name", "")).lower()]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if not reverse else "zzzzz"
        if isinstance(val, datetime):
            return val
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[_COMPONENTS].get(component_id)
    if not component:
        return None
    
    # Ensure wave_name is present
    wave = store[_WAVES].get(component.get("wave_id"))
    if wave:
        component["wave_name"] = wave["name"]
    
    return component


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    old_status = record.get("status")
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update wave's migrated_components and progress if status changed to 'verified'
    new_status = update_data.get("status")
    if new_status == "verified" and old_status != "verified":
        wave_id = record.get("wave_id")
        wave = store[_WAVES].get(wave_id)
        if wave:
            wave["migrated_components"] = wave.get("migrated_components", 0) + 1
            if wave["total_components"] > 0:
                wave["progress_percent"] = int((wave["migrated_components"] / wave["total_components"]) * 100)
            wave["updated_at"] = datetime.utcnow()
    
    # If status changed from 'verified' to something else, decrement
    if old_status == "verified" and new_status and new_status != "verified":
        wave_id = record.get("wave_id")
        wave = store[_WAVES].get(wave_id)
        if wave:
            wave["migrated_components"] = max(0, wave.get("migrated_components", 0) - 1)
            if wave["total_components"] > 0:
                wave["progress_percent"] = int((wave["migrated_components"] / wave["total_components"]) * 100)
            wave["updated_at"] = datetime.utcnow()
    
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    component = store[_COMPONENTS][component_id]
    wave_id = component.get("wave_id")
    was_verified = component.get("status") == "verified"
    
    # Cascade delete defects
    defect_ids_to_delete = [
        d["id"] for d in store[_DEFECTS].values() 
        if d.get("component_id") == component_id
    ]
    for def_id in defect_ids_to_delete:
        del store[_DEFECTS][def_id]
    
    del store[_COMPONENTS][component_id]
    
    # Update wave counts
    wave = store[_WAVES].get(wave_id)
    if wave and was_verified:
        wave["migrated_components"] = max(0, wave.get("migrated_components", 0) - 1)
        if wave["total_components"] > 0:
            wave["progress_percent"] = int((wave["migrated_components"] / wave["total_components"]) * 100)
        wave["updated_at"] = datetime.utcnow()
    
    return True


# Defect Functions
def _next_defect_number(store: dict[str, Any]) -> str:
    count = len(store[_DEFECTS])
    return f"DEF-{count + 1:03d}"


def create_defect(store: dict[str, Any], data: DefectCreate) -> Optional[dict]:
    # Verify component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None
    
    wave_id = component.get("wave_id")
    wave = store[_WAVES].get(wave_id)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "defect_number": _next_defect_number(store),
        "title": data.title,
        "description": data.description,
        "component_id": data.component_id,
        "component_name": component["name"],
        "wave_id": wave_id,
        "wave_name": wave["name"] if wave else "",
        "severity": data.severity,
        "status": "open",
        "reporter": data.reporter,
        "assignee": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DEFECTS][record_id] = record
    return record


def list_defects(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    wave_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DEFECTS].values())
    
    if component_id:
        items = [d for d in items if d.get("component_id") == component_id]
    
    if wave_id:
        items = [d for d in items if d.get("wave_id") == wave_id]
    
    if severity:
        items = [d for d in items if d.get("severity") == severity]
    
    if status:
        items = [d for d in items if d.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [d for d in items if search_lower in str(d.get("title", "")).lower()]
    
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if not reverse else "zzzzz"
        if isinstance(val, datetime):
            return val
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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


def get_defect(store: dict[str, Any], defect_id: str) -> Optional[dict]:
    defect = store[_DEFECTS].get(defect_id)
    if not defect:
        return None
    
    # Ensure component_name and wave_name are present
    component = store[_COMPONENTS].get(defect.get("component_id"))
    if component:
        defect["component_name"] = component["name"]
        wave = store[_WAVES].get(component.get("wave_id"))
        if wave:
            defect["wave_name"] = wave["name"]
    
    return defect


def update_defect(store: dict[str, Any], defect_id: str, data: DefectUpdate) -> Optional[dict]:
    record = store[_DEFECTS].get(defect_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_defect(store: dict[str, Any], defect_id: str) -> bool:
    if defect_id not in store[_DEFECTS]:
        return False
    del store[_DEFECTS][defect_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store[_WAVES].values())
    components = list(store[_COMPONENTS].values())
    defects = list(store[_DEFECTS].values())
    
    total_waves = len(waves)
    completed_waves = len([w for w in waves if w.get("status") == "completed"])
    
    total_components = len(components)
    migrated_components = len([c for c in components if c.get("status") == "verified"])
    
    overall_progress = 0
    if total_components > 0:
        overall_progress = int((migrated_components / total_components) * 100)
    
    # Calculate average coverage metrics
    unit_coverages = [c["unit_coverage"] for c in components if c.get("unit_coverage") is not None]
    avg_unit = sum(unit_coverages) / len(unit_coverages) if unit_coverages else 0.0
    
    integration_coverages = [c["integration_coverage"] for c in components if c.get("integration_coverage") is not None]
    avg_integration = sum(integration_coverages) / len(integration_coverages) if integration_coverages else 0.0
    
    e2e_coverages = [c["e2e_coverage"] for c in components if c.get("e2e_coverage") is not None]
    avg_e2e = sum(e2e_coverages) / len(e2e_coverages) if e2e_coverages else 0.0
    
    lighthouse_scores = [c["lighthouse_score"] for c in components if c.get("lighthouse_score") is not None]
    avg_lighthouse = int(sum(lighthouse_scores) / len(lighthouse_scores)) if lighthouse_scores else 0
    
    open_defects = len([d for d in defects if d.get("status") in ["open", "in_progress"]])
    p1_defects = len([d for d in defects if d.get("severity") == "p1" and d.get("status") in ["open", "in_progress"]])
    p2_defects = len([d for d in defects if d.get("severity") == "p2" and d.get("status") in ["open", "in_progress"]])
    
    waves_summary = [
        {
            "id": w["id"],
            "name": w["name"],
            "status": w["status"],
            "progress_percent": w["progress_percent"],
            "risk_level": w["risk_level"]
        }
        for w in waves
    ]
    
    return {
        "total_waves": total_waves,
        "completed_waves": completed_waves,
        "total_components": total_components,
        "migrated_components": migrated_components,
        "overall_progress_percent": overall_progress,
        "avg_unit_coverage": round(avg_unit, 2),
        "avg_integration_coverage": round(avg_integration, 2),
        "avg_e2e_coverage": round(avg_e2e, 2),
        "avg_lighthouse_score": avg_lighthouse,
        "open_defects_count": open_defects,
        "p1_defects_count": p1_defects,
        "p2_defects_count": p2_defects,
        "waves_summary": waves_summary
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        name="Core Components Wave",
        module_name="core",
        description="Migration of core shared components including buttons, inputs, and modals",
        total_components=15,
        duration_weeks=4,
        risk_level="low",
        start_date=today - timedelta(days=14),
        feature_flag_name="FF_CORE_REACT"
    )
    wave1 = create_wave(store, wave1_data)
    wave1["status"] = "in_progress"
    wave1["progress_percent"] = 60
    wave1["migrated_components"] = 9
    wave1["rollout_percent"] = 25
    
    wave2_data = WaveCreate(
        name="Dashboard Module Wave",
        module_name="dashboard",
        description="Full migration of the main dashboard including charts and widgets",
        total_components=8,
        duration_weeks=6,
        risk_level="medium",
        start_date=today + timedelta(days=14),
        feature_flag_name="FF_DASHBOARD_REACT"
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="User Management Wave",
        module_name="user-management",
        description="User profile, settings, and authentication components",
        total_components=12,
        duration_weeks=5,
        risk_level="high",
        start_date=today + timedelta(days=42),
        feature_flag_name="FF_USER_MGMT_REACT"
    )
    wave3 = create_wave(store, wave3_data)
    
    wave4_data = WaveCreate(
        name="Reports Module Wave",
        module_name="reports",
        description="All reporting and export functionality",
        total_components=6,
        duration_weeks=3,
        risk_level="low",
        start_date=today - timedelta(days=30),
        feature_flag_name="FF_REPORTS_REACT"
    )
    wave4 = create_wave(store, wave4_data)
    wave4["status"] = "completed"
    wave4["progress_percent"] = 100
    wave4["migrated_components"] = 6
    wave4["rollout_percent"] = 100
    wave4["end_date"] = today - timedelta(days=5)
    
    # Create components for wave1
    comp1_data = ComponentCreate(
        name="ButtonComponent",
        wave_id=wave1["id"],
        angular_path="src/app/shared/components/button/button.component.ts",
        react_path="src/components/shared/Button/Button.tsx",
        complexity="simple",
        has_state_management=False
    )
    comp1 = create_component(store, comp1_data)
    comp1["status"] = "verified"
    comp1["unit_coverage"] = 95.5
    comp1["integration_coverage"] = 88.0
    comp1["e2e_coverage"] = 75.0
    comp1["lighthouse_score"] = 98
    
    comp2_data = ComponentCreate(
        name="InputFieldComponent",
        wave_id=wave1["id"],
        angular_path="src/app/shared/components/input-field/input-field.component.ts",
        react_path="src/components/shared/InputField/InputField.tsx",
        complexity="moderate",
        has_state_management=True
    )
    comp2 = create_component(store, comp2_data)
    comp2["status"] = "testing"
    comp2["unit_coverage"] = 82.0
    comp2["integration_coverage"] = 70.0
    comp2["lighthouse_score"] = 92
    
    comp3_data = ComponentCreate(
        name="ModalComponent",
        wave_id=wave1["id"],
        angular_path="src/app/shared/components/modal/modal.component.ts",
        complexity="complex",
        has_state_management=True,
        notes="Requires portal implementation in React"
    )
    comp3 = create_component(store, comp3_data)
    comp3["status"] = "in_progress"
    
    comp4_data = ComponentCreate(
        name="DataTableComponent",
        wave_id=wave1["id"],
        angular_path="src/app/shared/components/data-table/data-table.component.ts",
        complexity="complex",
        has_state_management=True,
        notes="Consider using TanStack Table for React implementation"
    )
    comp4 = create_component(store, comp4_data)
    comp4["status"] = "not_started"
    
    # Create components for wave2
    comp5_data = ComponentCreate(
        name="DashboardContainerComponent",
        wave_id=wave2["id"],
        angular_path="src/app/dashboard/dashboard-container/dashboard-container.component.ts",
        complexity="complex",
        has_state_management=True
    )
    create_component(store, comp5_data)
    
    comp6_data = ComponentCreate(
        name="ChartWidgetComponent",
        wave_id=wave2["id"],
        angular_path="src/app/dashboard/chart-widget/chart-widget.component.ts",
        complexity="moderate",
        has_state_management=False
    )
    create_component(store, comp6_data)
    
    # Create defects
    defect1_data = DefectCreate(
        title="Button hover state not matching design specs",
        description="The hover state background color is #0056b3 instead of the specified #004494",
        component_id=comp1["id"],
        severity="p3",
        reporter="jane.smith@company.com"
    )
    defect1 = create_defect(store, defect1_data)
    defect1["status"] = "resolved"
    defect1["assignee"] = "john.doe@company.com"
    defect1["resolution_notes"] = "Updated CSS variable to use correct color value"
    
    defect2_data = DefectCreate(
        title="Input validation error message not clearing",
        description="When user corrects an invalid input, the error message persists until form submission",
        component_id=comp2["id"],
        severity="p2",
        reporter="qa.team@company.com"
    )
    defect2 = create_defect(store, defect2_data)
    defect2["status"] = "in_progress"
    defect2["assignee"] = "alice.wong@company.com"
    
    defect3_data = DefectCreate(
        title="Modal not trapping focus for accessibility",
        description="Tab navigation escapes the modal dialog, violating WCAG 2.1 requirements",
        component_id=comp3["id"],
        severity="p1",
        reporter="accessibility.team@company.com"
    )
    create_defect(store, defect3_data)
    
    defect4_data = DefectCreate(
        title="Input field label animation jittery on Safari",
        description="The floating label animation stutters on Safari 16.x when focusing the input",
        component_id=comp2["id"],
        severity="p4",
        reporter="design.team@company.com"
    )
    create_defect(store, defect4_data)