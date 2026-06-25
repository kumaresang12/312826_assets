import uuid
from datetime import datetime, date
from typing import Any, Optional

from src.schemas import (
    ComponentCreate, ComponentUpdate,
    TestRunCreate,
    WaveCreate, WaveUpdate
)

_COMPONENTS = "components"
_TEST_RUNS = "test_runs"
_WAVES = "waves"


# Component functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> Optional[dict]:
    # Check for duplicate name (case-insensitive)
    name_lower = data.name.lower()
    for comp in store[_COMPONENTS].values():
        if comp["name"].lower() == name_lower:
            return None  # Duplicate name
    
    # Validate wave_id if provided
    if data.wave_id and data.wave_id not in store[_WAVES]:
        return {"error": "wave_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "test_coverage": None,
        "visual_parity_score": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_COMPONENTS][record_id] = record
    return record


def get_components(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    wave: Optional[int] = None,
    library: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_COMPONENTS].values())
    
    # Search by name (case-insensitive partial match)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by wave_number
    if wave:
        items = [i for i in items if i.get("wave_number") == wave]
    
    # Filter by source_library
    if library:
        items = [i for i in items if i.get("source_library") == library]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("name"), str) else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    return store[_COMPONENTS].get(component_id)


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[_COMPONENTS].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate wave_id if being changed
    if "wave_id" in update_data and update_data["wave_id"]:
        if update_data["wave_id"] not in store[_WAVES]:
            return {"error": "wave_not_found"}
    
    # angular_path and source_library are immutable - remove if present
    update_data.pop("angular_path", None)
    update_data.pop("source_library", None)
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[_COMPONENTS]:
        return False
    
    # Cascade delete all related test runs
    test_run_ids_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RUNS].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_run_ids_to_delete:
        del store[_TEST_RUNS][tr_id]
    
    del store[_COMPONENTS][component_id]
    return True


# TestRun functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> Optional[dict]:
    # Validate component exists
    component = store[_COMPONENTS].get(data.component_id)
    if not component:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "run_date": now,
        "component_name": component.get("name"),
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RUNS][record_id] = record
    
    # Update component test_coverage if unit test with coverage
    if data.test_type == "unit" and data.coverage_percent is not None:
        component["test_coverage"] = data.coverage_percent
        component["updated_at"] = now
    
    # Update component visual_parity_score if visual test with pixel_diff
    if data.test_type == "visual" and data.pixel_diff_percent is not None:
        component["visual_parity_score"] = 100 - data.pixel_diff_percent
        component["updated_at"] = now
    
    return record


def get_test_runs(
    store: dict[str, Any],
    component_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_TEST_RUNS].values())
    
    # Add component_name to each item
    for item in items:
        comp = store[_COMPONENTS].get(item.get("component_id"))
        item["component_name"] = comp.get("name") if comp else None
    
    # Filter by component_id
    if component_id:
        items = [i for i in items if i.get("component_id") == component_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by == "run_date" else 0
        return val
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    record = store[_TEST_RUNS].get(test_run_id)
    if record:
        comp = store[_COMPONENTS].get(record.get("component_id"))
        record["component_name"] = comp.get("name") if comp else None
    return record


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[_TEST_RUNS]:
        return False
    del store[_TEST_RUNS][test_run_id]
    return True


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> Optional[dict]:
    # Check for duplicate wave_number
    for wave in store[_WAVES].values():
        if wave["wave_number"] == data.wave_number:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_end_date": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_WAVES][record_id] = record
    
    # Add computed fields
    record["component_count"] = 0
    record["migrated_count"] = 0
    
    return record


def get_waves(store: dict[str, Any]) -> dict:
    items = []
    for wave in store[_WAVES].values():
        wave_copy = dict(wave)
        # Compute component_count and migrated_count
        components = [c for c in store[_COMPONENTS].values() if c.get("wave_id") == wave["id"]]
        wave_copy["component_count"] = len(components)
        wave_copy["migrated_count"] = sum(1 for c in components if c.get("status") in ("migrated", "verified"))
        items.append(wave_copy)
    
    return {
        "items": items,
        "total": len(items),
    }


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    wave_copy = dict(record)
    # Compute component_count and migrated_count
    components = [c for c in store[_COMPONENTS].values() if c.get("wave_id") == wave_id]
    wave_copy["component_count"] = len(components)
    wave_copy["migrated_count"] = sum(1 for c in components if c.get("status") in ("migrated", "verified"))
    
    return wave_copy


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[_WAVES].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # wave_number is immutable
    update_data.pop("wave_number", None)
    
    # If status changes to completed and actual_end_date not set, auto-set it
    if update_data.get("status") == "completed" and not record.get("actual_end_date"):
        if "actual_end_date" not in update_data or update_data["actual_end_date"] is None:
            update_data["actual_end_date"] = date.today()
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Add computed fields
    wave_copy = dict(record)
    components = [c for c in store[_COMPONENTS].values() if c.get("wave_id") == wave_id]
    wave_copy["component_count"] = len(components)
    wave_copy["migrated_count"] = sum(1 for c in components if c.get("status") in ("migrated", "verified"))
    
    return wave_copy


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[_WAVES]:
        return False
    
    # Set wave_id to None on all related components
    for comp in store[_COMPONENTS].values():
        if comp.get("wave_id") == wave_id:
            comp["wave_id"] = None
            comp["updated_at"] = datetime.utcnow()
    
    del store[_WAVES][wave_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    components = list(store[_COMPONENTS].values())
    total = len(components)
    
    # Count by status
    migrated = sum(1 for c in components if c.get("status") == "migrated")
    verified = sum(1 for c in components if c.get("status") == "verified")
    in_progress = sum(1 for c in components if c.get("status") == "in_progress")
    pending = sum(1 for c in components if c.get("status") == "pending")
    
    # Calculate averages (null-safe)
    coverage_values = [c.get("test_coverage") for c in components if c.get("test_coverage") is not None]
    avg_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0
    
    parity_values = [c.get("visual_parity_score") for c in components if c.get("visual_parity_score") is not None]
    avg_parity = sum(parity_values) / len(parity_values) if parity_values else 0.0
    
    # Coverage target met
    coverage_target_met = avg_coverage >= 80
    
    # Waves summary
    waves_summary = []
    for wave in store[_WAVES].values():
        wave_components = [c for c in components if c.get("wave_id") == wave["id"]]
        wave_total = len(wave_components)
        wave_migrated = sum(1 for c in wave_components if c.get("status") in ("migrated", "verified"))
        progress = (wave_migrated / wave_total * 100) if wave_total > 0 else 0.0
        
        waves_summary.append({
            "wave_number": wave["wave_number"],
            "name": wave["name"],
            "status": wave["status"],
            "total": wave_total,
            "migrated": wave_migrated,
            "progress_percent": round(progress, 2),
        })
    
    # Sort waves by wave_number
    waves_summary.sort(key=lambda w: w["wave_number"])
    
    return {
        "total_components": total,
        "migrated_components": migrated,
        "verified_components": verified,
        "in_progress_components": in_progress,
        "pending_components": pending,
        "average_coverage": round(avg_coverage, 2),
        "average_visual_parity": round(avg_parity, 2),
        "coverage_target_met": coverage_target_met,
        "waves_summary": waves_summary,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_WAVES]:
        return  # Already seeded
    
    # Create waves
    wave1 = create_wave(store, WaveCreate(
        wave_number=1,
        name="Foundation Components",
        description="Core UI components and utilities",
        status="completed",
        start_date=date(2024, 1, 15),
        target_end_date=date(2024, 3, 31),
    ))
    if wave1:
        wave1["actual_end_date"] = date(2024, 3, 28)
    
    wave2 = create_wave(store, WaveCreate(
        wave_number=2,
        name="Form Components",
        description="Input fields, forms, and validation",
        status="active",
        start_date=date(2024, 4, 1),
        target_end_date=date(2024, 6, 30),
    ))
    
    wave3 = create_wave(store, WaveCreate(
        wave_number=3,
        name="Data Display Components",
        description="Tables, charts, and data visualization",
        status="planned",
        start_date=date(2024, 7, 1),
        target_end_date=date(2024, 9, 30),
    ))
    
    # Create components
    comp1 = create_component(store, ComponentCreate(
        name="Button",
        description="Primary button component with variants",
        source_library="@angular/material",
        angular_path="src/app/shared/button/button.component.ts",
        react_path="src/components/Button/Button.tsx",
        status="verified",
        wave_number=1,
        wave_id=wave1["id"] if wave1 else None,
        complexity="low",
    ))
    if comp1 and not isinstance(comp1, dict) or (isinstance(comp1, dict) and "error" not in comp1):
        comp1["test_coverage"] = 95.5
        comp1["visual_parity_score"] = 98.2
    
    comp2 = create_component(store, ComponentCreate(
        name="Input Field",
        description="Text input with validation support",
        source_library="@angular/material",
        angular_path="src/app/shared/input/input.component.ts",
        react_path="src/components/Input/Input.tsx",
        status="migrated",
        wave_number=2,
        wave_id=wave2["id"] if wave2 else None,
        complexity="medium",
    ))
    if comp2 and not isinstance(comp2, dict) or (isinstance(comp2, dict) and "error" not in comp2):
        comp2["test_coverage"] = 88.0
        comp2["visual_parity_score"] = 95.0
    
    comp3 = create_component(store, ComponentCreate(
        name="Dropdown Select",
        description="Select dropdown with search and multi-select",
        source_library="ng-select",
        angular_path="src/app/shared/dropdown/dropdown.component.ts",
        status="in_progress",
        wave_number=2,
        wave_id=wave2["id"] if wave2 else None,
        complexity="high",
        notes="Complex component with many edge cases",
    ))
    
    comp4 = create_component(store, ComponentCreate(
        name="Data Table",
        description="Sortable, filterable data table",
        source_library="@angular/cdk",
        angular_path="src/app/shared/table/table.component.ts",
        status="pending",
        wave_number=3,
        wave_id=wave3["id"] if wave3 else None,
        complexity="high",
    ))
    
    comp5 = create_component(store, ComponentCreate(
        name="Modal Dialog",
        description="Accessible modal dialog component",
        source_library="@angular/material",
        angular_path="src/app/shared/modal/modal.component.ts",
        react_path="src/components/Modal/Modal.tsx",
        status="verified",
        wave_number=1,
        wave_id=wave1["id"] if wave1 else None,
        complexity="medium",
    ))
    if comp5 and not isinstance(comp5, dict) or (isinstance(comp5, dict) and "error" not in comp5):
        comp5["test_coverage"] = 92.0
        comp5["visual_parity_score"] = 97.5
    
    # Create test runs
    if comp1 and isinstance(comp1, dict) and "id" in comp1:
        create_test_run(store, TestRunCreate(
            component_id=comp1["id"],
            test_type="unit",
            result="passed",
            coverage_percent=95.5,
            tests_passed=48,
            tests_failed=0,
            tests_skipped=2,
            duration_seconds=12,
        ))
        
        create_test_run(store, TestRunCreate(
            component_id=comp1["id"],
            test_type="visual",
            result="passed",
            pixel_diff_percent=1.8,
            tests_passed=5,
            tests_failed=0,
            tests_skipped=0,
            duration_seconds=45,
        ))
    
    if comp2 and isinstance(comp2, dict) and "id" in comp2:
        create_test_run(store, TestRunCreate(
            component_id=comp2["id"],
            test_type="unit",
            result="passed",
            coverage_percent=88.0,
            tests_passed=35,
            tests_failed=2,
            tests_skipped=1,
            duration_seconds=8,
        ))
        
        create_test_run(store, TestRunCreate(
            component_id=comp2["id"],
            test_type="accessibility",
            result="passed",
            tests_passed=12,
            tests_failed=0,
            tests_skipped=0,
            duration_seconds=5,
        ))
    
    if comp3 and isinstance(comp3, dict) and "id" in comp3:
        create_test_run(store, TestRunCreate(
            component_id=comp3["id"],
            test_type="unit",
            result="failed",
            coverage_percent=45.0,
            tests_passed=20,
            tests_failed=8,
            tests_skipped=3,
            duration_seconds=15,
            error_log="TypeError: Cannot read property 'value' of undefined at line 145",
        ))