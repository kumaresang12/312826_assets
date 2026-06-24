import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    QualityGateCreate, QualityGateUpdate
)


# Wave operations
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate wave_number uniqueness
    for wave in store["waves"].values():
        if wave["wave_number"] == data.wave_number:
            return {"error": "validation", "message": f"Wave number {data.wave_number} already exists"}
    
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "validation", "message": "end_date must be >= start_date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "wave_number": data.wave_number,
        "description": data.description,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    return _enrich_wave(store, record)


def list_waves(store: dict[str, Any], status: Optional[str] = None,
               sort_by: str = "wave_number", order: str = "asc") -> list:
    items = list(store["waves"].values())
    
    # Filter by status
    if status:
        items = [w for w in items if w.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "wave_number":
        items.sort(key=lambda w: w.get("wave_number", 0), reverse=reverse)
    elif sort_by == "start_date":
        items.sort(key=lambda w: w.get("start_date") or date.min, reverse=reverse)
    elif sort_by == "end_date":
        items.sort(key=lambda w: w.get("end_date") or date.min, reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda w: w.get("status", ""), reverse=reverse)
    
    return [_enrich_wave(store, w) for w in items]


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None
    return _enrich_wave(store, record)


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store["waves"].get(wave_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    # Calculate effective dates for validation
    new_start = updates.get("start_date", record["start_date"])
    new_end = updates.get("end_date", record["end_date"])
    
    # Validate end_date >= start_date
    if new_end < new_start:
        return {"error": "validation", "message": "end_date must be >= start_date"}
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store["waves"]:
        return False
    
    # Cascade delete components
    components_to_delete = [c_id for c_id, c in store["components"].items() if c["wave_id"] == wave_id]
    for c_id in components_to_delete:
        delete_component(store, c_id)
    
    # Cascade delete quality gates directly associated with wave
    qg_to_delete = [qg_id for qg_id, qg in store["quality_gates"].items() if qg["wave_id"] == wave_id]
    for qg_id in qg_to_delete:
        if qg_id in store["quality_gates"]:
            del store["quality_gates"][qg_id]
    
    del store["waves"][wave_id]
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    component_count = sum(1 for c in store["components"].values() if c["wave_id"] == wave["id"])
    return {**wave, "component_count": component_count}


# Component operations
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Verify wave exists
    if data.wave_id not in store["waves"]:
        return {"error": "not_found", "message": f"Wave {data.wave_id} not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "wave_id": data.wave_id,
        "description": data.description,
        "original_language": data.original_language,
        "target_language": data.target_language,
        "status": data.status,
        "test_coverage": data.test_coverage,
        "defect_count": data.defect_count,
        "lines_of_code": data.lines_of_code,
        "created_at": now,
        "updated_at": now,
    }
    store["components"][record_id] = record
    return _enrich_component(store, record)


def list_components(store: dict[str, Any], wave_id: Optional[str] = None,
                    status: Optional[str] = None, search: Optional[str] = None,
                    sort_by: str = "name", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["components"].values())
    
    # Filter by wave_id
    if wave_id:
        items = [c for c in items if c["wave_id"] == wave_id]
    
    # Filter by status
    if status:
        items = [c for c in items if c["status"] == status]
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda c: c.get("name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda c: c.get("status", ""), reverse=reverse)
    elif sort_by == "test_coverage":
        items.sort(key=lambda c: c.get("test_coverage", 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_component(store, c) for c in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    record = store["components"].get(component_id)
    if not record:
        return None
    return _enrich_component(store, record)


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store["components"].get(component_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    # Verify new wave_id exists if changed
    if "wave_id" in updates and updates["wave_id"] not in store["waves"]:
        return {"error": "not_found", "message": f"Wave {updates['wave_id']} not found"}
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store["components"]:
        return False
    
    # Cascade delete quality gates
    qg_to_delete = [qg_id for qg_id, qg in store["quality_gates"].items() if qg["component_id"] == component_id]
    for qg_id in qg_to_delete:
        del store["quality_gates"][qg_id]
    
    del store["components"][component_id]
    return True


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    wave = store["waves"].get(component["wave_id"])
    wave_name = wave["name"] if wave else None
    
    # Calculate defect density
    defect_density = None
    lines_of_code = component.get("lines_of_code")
    defect_count = component.get("defect_count", 0)
    if lines_of_code and lines_of_code > 0:
        defect_density = round(defect_count / (lines_of_code / 1000), 4)
    
    return {**component, "wave_name": wave_name, "defect_density": defect_density}


# Quality Gate operations
def create_quality_gate(store: dict[str, Any], data: QualityGateCreate) -> dict:
    # Verify wave exists
    if data.wave_id not in store["waves"]:
        return {"error": "not_found", "message": f"Wave {data.wave_id} not found"}
    
    # Verify component exists
    if data.component_id not in store["components"]:
        return {"error": "not_found", "message": f"Component {data.component_id} not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    assessed_at = None
    if data.result != "pending":
        assessed_at = now
    
    record = {
        "id": record_id,
        "wave_id": data.wave_id,
        "component_id": data.component_id,
        "gate_type": data.gate_type,
        "result": data.result,
        "threshold_value": data.threshold_value,
        "actual_value": data.actual_value,
        "notes": data.notes,
        "assessed_at": assessed_at,
        "created_at": now,
        "updated_at": now,
    }
    store["quality_gates"][record_id] = record
    return _enrich_quality_gate(store, record)


def list_quality_gates(store: dict[str, Any], wave_id: Optional[str] = None,
                       component_id: Optional[str] = None, result_filter: Optional[str] = None,
                       sort_by: str = "assessed_at", order: str = "desc",
                       page: int = 1, page_size: int = 20) -> dict:
    items = list(store["quality_gates"].values())
    
    # Filter by wave_id
    if wave_id:
        items = [qg for qg in items if qg["wave_id"] == wave_id]
    
    # Filter by component_id
    if component_id:
        items = [qg for qg in items if qg["component_id"] == component_id]
    
    # Filter by result
    if result_filter:
        items = [qg for qg in items if qg["result"] == result_filter]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "assessed_at":
        items.sort(key=lambda qg: qg.get("assessed_at") or datetime.min, reverse=reverse)
    elif sort_by == "result":
        items.sort(key=lambda qg: qg.get("result", ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_quality_gate(store, qg) for qg in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_quality_gate(store: dict[str, Any], quality_gate_id: str) -> Optional[dict]:
    record = store["quality_gates"].get(quality_gate_id)
    if not record:
        return None
    return _enrich_quality_gate(store, record)


def update_quality_gate(store: dict[str, Any], quality_gate_id: str, data: QualityGateUpdate) -> Optional[dict]:
    record = store["quality_gates"].get(quality_gate_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    old_result = record.get("result")
    
    for field, value in updates.items():
        record[field] = value
    
    # Update assessed_at when result changes from pending
    new_result = record.get("result")
    if old_result == "pending" and new_result in ("pass", "fail"):
        record["assessed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_quality_gate(store, record)


def delete_quality_gate(store: dict[str, Any], quality_gate_id: str) -> bool:
    if quality_gate_id not in store["quality_gates"]:
        return False
    del store["quality_gates"][quality_gate_id]
    return True


def _enrich_quality_gate(store: dict[str, Any], quality_gate: dict) -> dict:
    wave = store["waves"].get(quality_gate["wave_id"])
    wave_name = wave["name"] if wave else None
    
    component = store["components"].get(quality_gate["component_id"])
    component_name = component["name"] if component else None
    
    return {**quality_gate, "wave_name": wave_name, "component_name": component_name}


# Dashboard operations
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store["waves"].values())
    components = list(store["components"].values())
    quality_gates = list(store["quality_gates"].values())
    
    total_waves = len(waves)
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")
    
    total_components = len(components)
    components_completed = sum(1 for c in components if c.get("status") == "completed")
    components_in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    components_failed = sum(1 for c in components if c.get("status") == "failed")
    
    # Calculate average test coverage
    if total_components > 0:
        total_coverage = sum(c.get("test_coverage", 0) for c in components)
        average_test_coverage = round(total_coverage / total_components, 2)
    else:
        average_test_coverage = 0.0
    
    total_quality_gates = len(quality_gates)
    quality_gates_passed = sum(1 for qg in quality_gates if qg.get("result") == "pass")
    quality_gates_failed = sum(1 for qg in quality_gates if qg.get("result") == "fail")
    quality_gates_pending = sum(1 for qg in quality_gates if qg.get("result") == "pending")
    
    return {
        "total_waves": total_waves,
        "waves_completed": waves_completed,
        "waves_in_progress": waves_in_progress,
        "total_components": total_components,
        "components_completed": components_completed,
        "components_in_progress": components_in_progress,
        "components_failed": components_failed,
        "average_test_coverage": average_test_coverage,
        "total_quality_gates": total_quality_gates,
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_failed": quality_gates_failed,
        "quality_gates_pending": quality_gates_pending,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["waves"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_data = WaveCreate(
        name="Foundation Wave",
        wave_number=1,
        description="Core infrastructure and utility functions migration",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=30),
        status="completed"
    )
    wave1 = create_wave(store, wave1_data)
    
    wave2_data = WaveCreate(
        name="Data Layer Wave",
        wave_number=2,
        description="Database access layer and ORM migration",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=30),
        status="in_progress"
    )
    wave2 = create_wave(store, wave2_data)
    
    wave3_data = WaveCreate(
        name="Business Logic Wave",
        wave_number=3,
        description="Core business logic and algorithms migration",
        start_date=today + timedelta(days=31),
        end_date=today + timedelta(days=90),
        status="not_started"
    )
    wave3 = create_wave(store, wave3_data)
    
    wave4_data = WaveCreate(
        name="API Layer Wave",
        wave_number=4,
        description="REST API endpoints and controllers migration",
        start_date=today + timedelta(days=91),
        end_date=today + timedelta(days=150),
        status="not_started"
    )
    wave4 = create_wave(store, wave4_data)
    
    # Create components for Wave 1 (completed)
    comp1_data = ComponentCreate(
        name="String Utilities",
        wave_id=wave1["id"],
        description="String manipulation and formatting utilities",
        original_language="cpp",
        target_language="python",
        status="completed",
        test_coverage=98.5,
        defect_count=2,
        lines_of_code=1500
    )
    comp1 = create_component(store, comp1_data)
    
    comp2_data = ComponentCreate(
        name="Date Time Handler",
        wave_id=wave1["id"],
        description="Date and time parsing and formatting",
        original_language="cpp",
        target_language="python",
        status="completed",
        test_coverage=96.0,
        defect_count=1,
        lines_of_code=800
    )
    comp2 = create_component(store, comp2_data)
    
    # Create components for Wave 2 (in progress)
    comp3_data = ComponentCreate(
        name="Connection Pool Manager",
        wave_id=wave2["id"],
        description="Database connection pooling",
        original_language="cpp",
        target_language="python",
        status="testing",
        test_coverage=85.0,
        defect_count=3,
        lines_of_code=2000
    )
    comp3 = create_component(store, comp3_data)
    
    comp4_data = ComponentCreate(
        name="Query Builder",
        wave_id=wave2["id"],
        description="SQL query construction and optimization",
        original_language="cpp",
        target_language="python",
        status="in_progress",
        test_coverage=45.0,
        defect_count=0,
        lines_of_code=3500
    )
    comp4 = create_component(store, comp4_data)
    
    comp5_data = ComponentCreate(
        name="Result Mapper",
        wave_id=wave2["id"],
        description="ORM-style result set mapping",
        original_language="cpp",
        target_language="python",
        status="pending",
        test_coverage=0.0,
        defect_count=0,
        lines_of_code=1200
    )
    comp5 = create_component(store, comp5_data)
    
    # Create quality gates
    qg1_data = QualityGateCreate(
        wave_id=wave1["id"],
        component_id=comp1["id"],
        gate_type="functional_parity",
        result="pass",
        threshold_value=100.0,
        actual_value=100.0,
        notes="All 45 unit tests passing with identical outputs"
    )
    create_quality_gate(store, qg1_data)
    
    qg2_data = QualityGateCreate(
        wave_id=wave1["id"],
        component_id=comp1["id"],
        gate_type="test_coverage",
        result="pass",
        threshold_value=95.0,
        actual_value=98.5,
        notes="Exceeded coverage threshold"
    )
    create_quality_gate(store, qg2_data)
    
    qg3_data = QualityGateCreate(
        wave_id=wave1["id"],
        component_id=comp2["id"],
        gate_type="performance",
        result="pass",
        threshold_value=100.0,
        actual_value=95.0,
        notes="5% faster than C++ implementation"
    )
    create_quality_gate(store, qg3_data)
    
    qg4_data = QualityGateCreate(
        wave_id=wave2["id"],
        component_id=comp3["id"],
        gate_type="test_coverage",
        result="pending",
        threshold_value=95.0,
        actual_value=85.0,
        notes="Need to add more edge case tests"
    )
    create_quality_gate(store, qg4_data)
    
    qg5_data = QualityGateCreate(
        wave_id=wave2["id"],
        component_id=comp3["id"],
        gate_type="defect_density",
        result="fail",
        threshold_value=1.0,
        actual_value=1.5,
        notes="3 defects found in 2000 LOC - needs attention"
    )
    create_quality_gate(store, qg5_data)