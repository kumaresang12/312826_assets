import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ComponentCreate, ComponentUpdate,
    TestResultCreate
)
from src.database import get_store


# Collection keys
WAVES_COLLECTION = "waves"
COMPONENTS_COLLECTION = "components"
TEST_RESULTS_COLLECTION = "test_results"


# Wave Functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": True, "status_code": 422, "message": "end_date must be >= start_date"}
    
    # Check unique name
    for wave in store[WAVES_COLLECTION].values():
        if wave["name"].lower() == data.name.lower():
            return {"error": True, "status_code": 422, "message": "Wave name must be unique"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[WAVES_COLLECTION][record_id] = record
    return _enrich_wave(store, record)


def get_waves(store: dict[str, Any], status: str = None, sort_by: str = "start_date",
              order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[WAVES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [w for w in items if w.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "start_date":
        items.sort(key=lambda w: w.get("start_date") or date.min, reverse=reverse)
    elif sort_by == "end_date":
        items.sort(key=lambda w: w.get("end_date") or date.min, reverse=reverse)
    elif sort_by == "name":
        items.sort(key=lambda w: w.get("name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda w: w.get("status", ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_wave(store, w) for w in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_wave(store: dict[str, Any], wave_id: str) -> Optional[dict]:
    wave = store[WAVES_COLLECTION].get(wave_id)
    if not wave:
        return None
    return _enrich_wave(store, wave)


def update_wave(store: dict[str, Any], wave_id: str, data: WaveUpdate) -> Optional[dict]:
    record = store[WAVES_COLLECTION].get(wave_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check date validation
    start_date = update_data.get("start_date", record["start_date"])
    end_date = update_data.get("end_date", record["end_date"])
    if end_date < start_date:
        return {"error": True, "status_code": 422, "message": "end_date must be >= start_date"}
    
    # Check unique name if name is being updated
    if "name" in update_data:
        for wid, wave in store[WAVES_COLLECTION].items():
            if wid != wave_id and wave["name"].lower() == update_data["name"].lower():
                return {"error": True, "status_code": 422, "message": "Wave name must be unique"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store[WAVES_COLLECTION]:
        return False
    
    # Disassociate components
    for component in store[COMPONENTS_COLLECTION].values():
        if component.get("wave_id") == wave_id:
            component["wave_id"] = None
            component["updated_at"] = datetime.utcnow()
    
    del store[WAVES_COLLECTION][wave_id]
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields to wave."""
    migrated_statuses = {"migrated", "testing", "verified"}
    migrated_count = sum(
        1 for c in store[COMPONENTS_COLLECTION].values()
        if c.get("wave_id") == wave["id"] and c.get("status") in migrated_statuses
    )
    return {**wave, "migrated_component_count": migrated_count}


# Component Functions
def create_component(store: dict[str, Any], data: ComponentCreate) -> dict:
    # Verify wave exists if wave_id provided
    if data.wave_id and data.wave_id not in store[WAVES_COLLECTION]:
        return {"error": True, "status_code": 404, "message": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "actual_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[COMPONENTS_COLLECTION][record_id] = record
    return _enrich_component(store, record)


def get_components(store: dict[str, Any], search: str = None, wave_id: str = None,
                   status: str = None, complexity: str = None, sort_by: str = "name",
                   order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[COMPONENTS_COLLECTION].values())
    
    # Search
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    # Filters
    if wave_id:
        items = [c for c in items if c.get("wave_id") == wave_id]
    if status:
        items = [c for c in items if c.get("status") == status]
    if complexity:
        items = [c for c in items if c.get("complexity") == complexity]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda c: c.get("name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda c: c.get("status", ""), reverse=reverse)
    elif sort_by == "complexity":
        complexity_order = {"low": 1, "medium": 2, "high": 3}
        items.sort(key=lambda c: complexity_order.get(c.get("complexity"), 0), reverse=reverse)
    elif sort_by == "created_at":
        items.sort(key=lambda c: c.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_component(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_component(store: dict[str, Any], component_id: str) -> Optional[dict]:
    component = store[COMPONENTS_COLLECTION].get(component_id)
    if not component:
        return None
    return _enrich_component(store, component)


def update_component(store: dict[str, Any], component_id: str, data: ComponentUpdate) -> Optional[dict]:
    record = store[COMPONENTS_COLLECTION].get(component_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify wave exists if wave_id provided
    if "wave_id" in update_data and update_data["wave_id"]:
        if update_data["wave_id"] not in store[WAVES_COLLECTION]:
            return {"error": True, "status_code": 404, "message": "Wave not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_component(store, record)


def delete_component(store: dict[str, Any], component_id: str) -> bool:
    if component_id not in store[COMPONENTS_COLLECTION]:
        return False
    
    # Cascade delete test results
    test_result_ids_to_delete = [
        tr_id for tr_id, tr in store[TEST_RESULTS_COLLECTION].items()
        if tr.get("component_id") == component_id
    ]
    for tr_id in test_result_ids_to_delete:
        del store[TEST_RESULTS_COLLECTION][tr_id]
    
    del store[COMPONENTS_COLLECTION][component_id]
    return True


def _enrich_component(store: dict[str, Any], component: dict) -> dict:
    """Add computed fields to component."""
    wave_name = None
    if component.get("wave_id"):
        wave = store[WAVES_COLLECTION].get(component["wave_id"])
        if wave:
            wave_name = wave.get("name")
    return {**component, "wave_name": wave_name}


# TestResult Functions
def create_test_result(store: dict[str, Any], data: TestResultCreate) -> dict:
    # Verify component exists
    if data.component_id not in store[COMPONENTS_COLLECTION]:
        return {"error": True, "status_code": 404, "message": "Component not found"}
    
    # Validate passed_tests <= total_tests
    if data.passed_tests > data.total_tests:
        return {"error": True, "status_code": 422, "message": "passed_tests must be <= total_tests"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    run_date = data.run_date if data.run_date else now
    
    record = {
        "id": record_id,
        "component_id": data.component_id,
        "test_type": data.test_type,
        "total_tests": data.total_tests,
        "passed_tests": data.passed_tests,
        "coverage_percent": data.coverage_percent,
        "run_date": run_date,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[TEST_RESULTS_COLLECTION][record_id] = record
    return _enrich_test_result(store, record)


def get_test_results(store: dict[str, Any], component_id: str = None, test_type: str = None,
                     passed: bool = None, sort_by: str = "run_date", order: str = "desc",
                     page: int = 1, page_size: int = 20) -> dict:
    items = list(store[TEST_RESULTS_COLLECTION].values())
    
    # Filters
    if component_id:
        items = [tr for tr in items if tr.get("component_id") == component_id]
    if test_type:
        items = [tr for tr in items if tr.get("test_type") == test_type]
    if passed is not None:
        items = [tr for tr in items if (tr.get("passed_tests") == tr.get("total_tests")) == passed]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "run_date":
        items.sort(key=lambda tr: tr.get("run_date") or datetime.min, reverse=reverse)
    elif sort_by == "coverage_percent":
        items.sort(key=lambda tr: tr.get("coverage_percent") or 0, reverse=reverse)
    elif sort_by == "test_type":
        items.sort(key=lambda tr: tr.get("test_type", ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = [_enrich_test_result(store, tr) for tr in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    test_result = store[TEST_RESULTS_COLLECTION].get(test_result_id)
    if not test_result:
        return None
    return _enrich_test_result(store, test_result)


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[TEST_RESULTS_COLLECTION]:
        return False
    del store[TEST_RESULTS_COLLECTION][test_result_id]
    return True


def _enrich_test_result(store: dict[str, Any], test_result: dict) -> dict:
    """Add computed fields to test result."""
    component_name = None
    component = store[COMPONENTS_COLLECTION].get(test_result.get("component_id"))
    if component:
        component_name = component.get("name")
    
    failed_tests = test_result.get("total_tests", 0) - test_result.get("passed_tests", 0)
    passed = test_result.get("passed_tests", 0) == test_result.get("total_tests", 0)
    
    return {
        **test_result,
        "component_name": component_name,
        "failed_tests": failed_tests,
        "passed": passed
    }


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store[WAVES_COLLECTION].values())
    components = list(store[COMPONENTS_COLLECTION].values())
    test_results = list(store[TEST_RESULTS_COLLECTION].values())
    
    total_waves = len(waves)
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")
    
    total_components = len(components)
    components_migrated = sum(1 for c in components if c.get("status") == "migrated")
    components_verified = sum(1 for c in components if c.get("status") == "verified")
    components_pending = sum(1 for c in components if c.get("status") == "pending")
    
    # Overall progress: (migrated + verified) / total * 100
    if total_components > 0:
        overall_progress = ((components_migrated + components_verified) / total_components) * 100
    else:
        overall_progress = 0.0
    
    # Coverage averages by test type
    def avg_coverage(test_type: str) -> float:
        coverages = [
            tr.get("coverage_percent") for tr in test_results
            if tr.get("test_type") == test_type and tr.get("coverage_percent") is not None
        ]
        return sum(coverages) / len(coverages) if coverages else 0.0
    
    avg_unit_coverage = avg_coverage("unit")
    avg_integration_coverage = avg_coverage("integration")
    avg_e2e_coverage = avg_coverage("e2e")
    
    # Hours totals
    total_estimated_hours = sum(c.get("estimated_hours") or 0 for c in components)
    total_actual_hours = sum(c.get("actual_hours") or 0 for c in components)
    
    return {
        "total_waves": total_waves,
        "waves_completed": waves_completed,
        "waves_in_progress": waves_in_progress,
        "total_components": total_components,
        "components_migrated": components_migrated,
        "components_verified": components_verified,
        "components_pending": components_pending,
        "overall_progress_percent": round(overall_progress, 2),
        "avg_unit_coverage": round(avg_unit_coverage, 2),
        "avg_integration_coverage": round(avg_integration_coverage, 2),
        "avg_e2e_coverage": round(avg_e2e_coverage, 2),
        "total_estimated_hours": round(total_estimated_hours, 2),
        "total_actual_hours": round(total_actual_hours, 2)
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[WAVES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store[WAVES_COLLECTION][wave1_id] = {
        "id": wave1_id,
        "name": "Wave 1 - Core Components",
        "description": "Migration of foundational UI components including buttons, inputs, and modals",
        "start_date": today - timedelta(days=60),
        "end_date": today - timedelta(days=30),
        "status": "completed",
        "target_component_count": 10,
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave2_id] = {
        "id": wave2_id,
        "name": "Wave 2 - Data Display",
        "description": "Migration of tables, charts, and data visualization components",
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=30),
        "status": "in_progress",
        "target_component_count": 15,
        "created_at": now,
        "updated_at": now,
    }
    
    store[WAVES_COLLECTION][wave3_id] = {
        "id": wave3_id,
        "name": "Wave 3 - Forms & Validation",
        "description": "Migration of form components and validation logic",
        "start_date": today + timedelta(days=30),
        "end_date": today + timedelta(days=90),
        "status": "planned",
        "target_component_count": 20,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create components
    component1_id = str(uuid.uuid4())
    component2_id = str(uuid.uuid4())
    component3_id = str(uuid.uuid4())
    component4_id = str(uuid.uuid4())
    component5_id = str(uuid.uuid4())
    
    store[COMPONENTS_COLLECTION][component1_id] = {
        "id": component1_id,
        "name": "ButtonComponent",
        "angular_path": "src/app/shared/components/button/button.component.ts",
        "react_path": "src/components/Button/Button.tsx",
        "complexity": "low",
        "status": "verified",
        "wave_id": wave1_id,
        "estimated_hours": 4.0,
        "actual_hours": 3.5,
        "notes": "Straightforward migration with minimal dependencies",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS_COLLECTION][component2_id] = {
        "id": component2_id,
        "name": "ModalComponent",
        "angular_path": "src/app/shared/components/modal/modal.component.ts",
        "react_path": "src/components/Modal/Modal.tsx",
        "complexity": "medium",
        "status": "verified",
        "wave_id": wave1_id,
        "estimated_hours": 8.0,
        "actual_hours": 10.0,
        "notes": "Required extra work for portal rendering",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS_COLLECTION][component3_id] = {
        "id": component3_id,
        "name": "DataTableComponent",
        "angular_path": "src/app/shared/components/data-table/data-table.component.ts",
        "react_path": "src/components/DataTable/DataTable.tsx",
        "complexity": "high",
        "status": "in_progress",
        "wave_id": wave2_id,
        "estimated_hours": 24.0,
        "actual_hours": 12.0,
        "notes": "Complex sorting and filtering logic being migrated",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS_COLLECTION][component4_id] = {
        "id": component4_id,
        "name": "ChartComponent",
        "angular_path": "src/app/shared/components/chart/chart.component.ts",
        "react_path": None,
        "complexity": "high",
        "status": "pending",
        "wave_id": wave2_id,
        "estimated_hours": 20.0,
        "actual_hours": None,
        "notes": "Will switch from ng2-charts to recharts",
        "created_at": now,
        "updated_at": now,
    }
    
    store[COMPONENTS_COLLECTION][component5_id] = {
        "id": component5_id,
        "name": "FormFieldComponent",
        "angular_path": "src/app/shared/components/form-field/form-field.component.ts",
        "react_path": None,
        "complexity": "medium",
        "status": "pending",
        "wave_id": wave3_id,
        "estimated_hours": 12.0,
        "actual_hours": None,
        "notes": "Will use react-hook-form for validation",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create test results
    test_result1_id = str(uuid.uuid4())
    test_result2_id = str(uuid.uuid4())
    test_result3_id = str(uuid.uuid4())
    test_result4_id = str(uuid.uuid4())
    
    store[TEST_RESULTS_COLLECTION][test_result1_id] = {
        "id": test_result1_id,
        "component_id": component1_id,
        "test_type": "unit",
        "total_tests": 25,
        "passed_tests": 25,
        "coverage_percent": 95.5,
        "run_date": now - timedelta(days=5),
        "notes": "All unit tests passing",
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEST_RESULTS_COLLECTION][test_result2_id] = {
        "id": test_result2_id,
        "component_id": component1_id,
        "test_type": "integration",
        "total_tests": 10,
        "passed_tests": 10,
        "coverage_percent": 88.0,
        "run_date": now - timedelta(days=3),
        "notes": "Integration tests completed",
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEST_RESULTS_COLLECTION][test_result3_id] = {
        "id": test_result3_id,
        "component_id": component2_id,
        "test_type": "unit",
        "total_tests": 40,
        "passed_tests": 38,
        "coverage_percent": 82.0,
        "run_date": now - timedelta(days=2),
        "notes": "Two edge case tests failing, investigating",
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEST_RESULTS_COLLECTION][test_result4_id] = {
        "id": test_result4_id,
        "component_id": component3_id,
        "test_type": "unit",
        "total_tests": 60,
        "passed_tests": 45,
        "coverage_percent": 65.0,
        "run_date": now - timedelta(days=1),
        "notes": "Migration in progress, increasing coverage",
        "created_at": now,
        "updated_at": now,
    }