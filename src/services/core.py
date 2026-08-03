import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PhaseCreate, PhaseUpdate,
    ModuleCreate, ModuleUpdate,
    TestRunCreate
)
from src.database import get_store

PHASES_COLLECTION = "phases"
MODULES_COLLECTION = "modules"
TEST_RUNS_COLLECTION = "test_runs"


# Phase Functions
def create_phase(store: dict[str, Any], data: PhaseCreate) -> dict:
    # Validate phase_number is unique
    for phase in store[PHASES_COLLECTION].values():
        if phase["phase_number"] == data.phase_number:
            return {
                "error": True,
                "status_code": 400,
                "message": f"Phase number {data.phase_number} already exists"
            }
    
    # Validate dates
    if data.planned_end_date < data.planned_start_date:
        return {
            "error": True,
            "status_code": 400,
            "message": "planned_end_date must be >= planned_start_date"
        }
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "phase_number": data.phase_number,
        "name": data.name,
        "description": data.description,
        "planned_start_date": data.planned_start_date,
        "planned_end_date": data.planned_end_date,
        "actual_start_date": None,
        "actual_end_date": None,
        "status": data.status or "not_started",
        "created_at": now,
        "updated_at": now,
    }
    store[PHASES_COLLECTION][record_id] = record
    
    # Add module_count
    result = dict(record)
    result["module_count"] = _get_module_count(store, record_id)
    return result


def list_phases(
    store: dict[str, Any],
    status: Optional[str] = None,
    sort_by: str = "phase_number",
    order: str = "asc"
) -> list:
    items = list(store[PHASES_COLLECTION].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    sort_key_map = {
        "phase_number": "phase_number",
        "name": "name",
        "start_date": "planned_start_date",
        "created_at": "created_at"
    }
    sort_field = sort_key_map.get(sort_by, "phase_number")
    reverse = (order == "desc")
    items.sort(key=lambda i: (i.get(sort_field) is None, i.get(sort_field) or ""), reverse=reverse)
    
    # Add module_count to each
    result = []
    for item in items:
        item_copy = dict(item)
        item_copy["module_count"] = _get_module_count(store, item["id"])
        result.append(item_copy)
    
    return result


def get_phase(store: dict[str, Any], phase_id: str) -> Optional[dict]:
    record = store[PHASES_COLLECTION].get(phase_id)
    if record is None:
        return None
    result = dict(record)
    result["module_count"] = _get_module_count(store, phase_id)
    return result


def update_phase(store: dict[str, Any], phase_id: str, data: PhaseUpdate) -> Optional[dict]:
    record = store[PHASES_COLLECTION].get(phase_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate date constraints
    planned_start = update_data.get("planned_start_date", record["planned_start_date"])
    planned_end = update_data.get("planned_end_date", record["planned_end_date"])
    if planned_end < planned_start:
        return {
            "error": True,
            "status_code": 400,
            "message": "planned_end_date must be >= planned_start_date"
        }
    
    actual_start = update_data.get("actual_start_date", record.get("actual_start_date"))
    actual_end = update_data.get("actual_end_date", record.get("actual_end_date"))
    if actual_start and actual_end and actual_end < actual_start:
        return {
            "error": True,
            "status_code": 400,
            "message": "actual_end_date must be >= actual_start_date"
        }
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["module_count"] = _get_module_count(store, phase_id)
    return result


def delete_phase(store: dict[str, Any], phase_id: str) -> bool:
    if phase_id not in store[PHASES_COLLECTION]:
        return False
    
    # Cascade delete modules and their test runs
    module_ids_to_delete = [
        m_id for m_id, m in store[MODULES_COLLECTION].items()
        if m.get("phase_id") == phase_id
    ]
    for module_id in module_ids_to_delete:
        delete_module(store, module_id)
    
    del store[PHASES_COLLECTION][phase_id]
    return True


def _get_module_count(store: dict[str, Any], phase_id: str) -> int:
    return sum(1 for m in store[MODULES_COLLECTION].values() if m.get("phase_id") == phase_id)


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> dict:
    # Validate phase_id exists
    if data.phase_id not in store[PHASES_COLLECTION]:
        return {
            "error": True,
            "status_code": 404,
            "message": "Phase not found"
        }
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "phase_id": data.phase_id,
        "priority": data.priority,
        "angular_loc": data.angular_loc if data.angular_loc is not None else 0,
        "react_loc": 0,
        "test_coverage": 0.0,
        "status": data.status or "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES_COLLECTION][record_id] = record
    
    # Add phase_name
    result = dict(record)
    result["phase_name"] = store[PHASES_COLLECTION][data.phase_id]["name"]
    return result


def list_modules(
    store: dict[str, Any],
    phase_id: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MODULES_COLLECTION].values())
    
    # Filters
    if phase_id:
        items = [i for i in items if i.get("phase_id") == phase_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add phase_name to each
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        phase = store[PHASES_COLLECTION].get(item["phase_id"])
        item_copy["phase_name"] = phase["name"] if phase else ""
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    record = store[MODULES_COLLECTION].get(module_id)
    if record is None:
        return None
    result = dict(record)
    phase = store[PHASES_COLLECTION].get(record["phase_id"])
    result["phase_name"] = phase["name"] if phase else ""
    return result


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[dict]:
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new phase_id if provided
    if "phase_id" in update_data and update_data["phase_id"] not in store[PHASES_COLLECTION]:
        return {
            "error": True,
            "status_code": 404,
            "message": "Phase not found"
        }
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    phase = store[PHASES_COLLECTION].get(record["phase_id"])
    result["phase_name"] = phase["name"] if phase else ""
    return result


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[MODULES_COLLECTION]:
        return False
    
    # Cascade delete test runs
    test_run_ids_to_delete = [
        tr_id for tr_id, tr in store[TEST_RUNS_COLLECTION].items()
        if tr.get("module_id") == module_id
    ]
    for tr_id in test_run_ids_to_delete:
        del store[TEST_RUNS_COLLECTION][tr_id]
    
    del store[MODULES_COLLECTION][module_id]
    return True


# TestRun Functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> dict:
    # Validate module_id exists
    if data.module_id not in store[MODULES_COLLECTION]:
        return {
            "error": True,
            "status_code": 404,
            "message": "Module not found"
        }
    
    # Validate test counts
    skipped = data.skipped_tests if data.skipped_tests is not None else 0
    total_computed = data.passed_tests + data.failed_tests + skipped
    if total_computed != data.total_tests:
        return {
            "error": True,
            "status_code": 400,
            "message": f"passed_tests + failed_tests + skipped_tests ({total_computed}) must equal total_tests ({data.total_tests})"
        }
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Compute result
    if data.total_tests == skipped:
        result = "skipped"
    elif data.failed_tests == 0 and data.total_tests > 0:
        result = "passed"
    else:
        result = "failed"
    
    record = {
        "id": record_id,
        "module_id": data.module_id,
        "test_type": data.test_type,
        "total_tests": data.total_tests,
        "passed_tests": data.passed_tests,
        "failed_tests": data.failed_tests,
        "skipped_tests": skipped,
        "coverage_percent": data.coverage_percent,
        "duration_seconds": data.duration_seconds,
        "notes": data.notes,
        "result": result,
        "executed_at": now,
        "created_at": now,
    }
    store[TEST_RUNS_COLLECTION][record_id] = record
    
    # Add module_name
    response = dict(record)
    module = store[MODULES_COLLECTION].get(data.module_id)
    response["module_name"] = module["name"] if module else ""
    return response


def list_test_runs(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEST_RUNS_COLLECTION].values())
    
    # Filters
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: (i.get(sort_by) is None, i.get(sort_by) or ""), reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add module_name to each
    result_items = []
    for item in paginated:
        item_copy = dict(item)
        module = store[MODULES_COLLECTION].get(item["module_id"])
        item_copy["module_name"] = module["name"] if module else ""
        result_items.append(item_copy)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    record = store[TEST_RUNS_COLLECTION].get(test_run_id)
    if record is None:
        return None
    result = dict(record)
    module = store[MODULES_COLLECTION].get(record["module_id"])
    result["module_name"] = module["name"] if module else ""
    return result


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    if test_run_id not in store[TEST_RUNS_COLLECTION]:
        return False
    del store[TEST_RUNS_COLLECTION][test_run_id]
    return True


# Dashboard Function
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    phases = list(store[PHASES_COLLECTION].values())
    modules = list(store[MODULES_COLLECTION].values())
    test_runs = list(store[TEST_RUNS_COLLECTION].values())
    
    total_phases = len(phases)
    completed_phases = sum(1 for p in phases if p.get("status") == "completed")
    in_progress_phases = sum(1 for p in phases if p.get("status") == "in_progress")
    
    total_modules = len(modules)
    completed_modules = sum(1 for m in modules if m.get("status") == "completed")
    migrating_modules = sum(1 for m in modules if m.get("status") == "migrating")
    
    # Average test coverage
    coverages = [m.get("test_coverage", 0) for m in modules]
    average_test_coverage = sum(coverages) / len(coverages) if coverages else 0.0
    
    total_test_runs = len(test_runs)
    passed_test_runs = sum(1 for tr in test_runs if tr.get("result") == "passed")
    failed_test_runs = sum(1 for tr in test_runs if tr.get("result") == "failed")
    
    overall_progress_percent = (completed_modules / total_modules * 100) if total_modules > 0 else 0.0
    
    return {
        "total_phases": total_phases,
        "completed_phases": completed_phases,
        "in_progress_phases": in_progress_phases,
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "migrating_modules": migrating_modules,
        "average_test_coverage": round(average_test_coverage, 2),
        "total_test_runs": total_test_runs,
        "passed_test_runs": passed_test_runs,
        "failed_test_runs": failed_test_runs,
        "overall_progress_percent": round(overall_progress_percent, 2)
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[PHASES_COLLECTION]:
        return  # Already seeded
    
    today = date.today()
    
    # Create phases
    phase1 = create_phase(store, PhaseCreate(
        phase_number=0,
        name="Foundation Setup",
        description="Initial setup of React infrastructure, build tools, and shared component library",
        planned_start_date=today,
        planned_end_date=today + timedelta(days=30),
        status="completed"
    ))
    
    phase2 = create_phase(store, PhaseCreate(
        phase_number=1,
        name="Core Services Migration",
        description="Migrate core services including authentication, API clients, and state management",
        planned_start_date=today + timedelta(days=31),
        planned_end_date=today + timedelta(days=75),
        status="in_progress"
    ))
    
    phase3 = create_phase(store, PhaseCreate(
        phase_number=2,
        name="Dashboard Components",
        description="Migrate main dashboard and analytics components",
        planned_start_date=today + timedelta(days=76),
        planned_end_date=today + timedelta(days=120),
        status="not_started"
    ))
    
    phase4 = create_phase(store, PhaseCreate(
        phase_number=3,
        name="User Management",
        description="Migrate user management, profiles, and settings modules",
        planned_start_date=today + timedelta(days=121),
        planned_end_date=today + timedelta(days=165),
        status="not_started"
    ))
    
    # Create modules
    module1 = create_module(store, ModuleCreate(
        name="Authentication Service",
        description="User authentication and session management",
        phase_id=phase1["id"],
        priority="critical",
        angular_loc=2500,
        status="completed"
    ))
    store[MODULES_COLLECTION][module1["id"]]["react_loc"] = 1800
    store[MODULES_COLLECTION][module1["id"]]["test_coverage"] = 92.5
    
    module2 = create_module(store, ModuleCreate(
        name="API Client",
        description="HTTP client wrapper with interceptors and caching",
        phase_id=phase1["id"],
        priority="critical",
        angular_loc=1800,
        status="completed"
    ))
    store[MODULES_COLLECTION][module2["id"]]["react_loc"] = 1200
    store[MODULES_COLLECTION][module2["id"]]["test_coverage"] = 88.0
    
    module3 = create_module(store, ModuleCreate(
        name="State Management",
        description="Redux store setup and migration from NgRx",
        phase_id=phase2["id"],
        priority="high",
        angular_loc=3200,
        status="migrating"
    ))
    store[MODULES_COLLECTION][module3["id"]]["react_loc"] = 1500
    store[MODULES_COLLECTION][module3["id"]]["test_coverage"] = 45.0
    
    module4 = create_module(store, ModuleCreate(
        name="Form Components",
        description="Reusable form components and validation",
        phase_id=phase2["id"],
        priority="high",
        angular_loc=4500,
        status="testing"
    ))
    store[MODULES_COLLECTION][module4["id"]]["react_loc"] = 3200
    store[MODULES_COLLECTION][module4["id"]]["test_coverage"] = 72.0
    
    module5 = create_module(store, ModuleCreate(
        name="Dashboard Charts",
        description="Analytics charts and data visualization components",
        phase_id=phase3["id"],
        priority="medium",
        angular_loc=5000,
        status="pending"
    ))
    
    # Create test runs
    create_test_run(store, TestRunCreate(
        module_id=module1["id"],
        test_type="unit",
        total_tests=150,
        passed_tests=148,
        failed_tests=2,
        skipped_tests=0,
        coverage_percent=92.5,
        duration_seconds=45,
        notes="Minor failures in edge cases"
    ))
    
    create_test_run(store, TestRunCreate(
        module_id=module1["id"],
        test_type="integration",
        total_tests=35,
        passed_tests=35,
        failed_tests=0,
        skipped_tests=0,
        coverage_percent=88.0,
        duration_seconds=120
    ))
    
    create_test_run(store, TestRunCreate(
        module_id=module2["id"],
        test_type="unit",
        total_tests=85,
        passed_tests=82,
        failed_tests=3,
        skipped_tests=0,
        coverage_percent=88.0,
        duration_seconds=30
    ))
    
    create_test_run(store, TestRunCreate(
        module_id=module3["id"],
        test_type="unit",
        total_tests=60,
        passed_tests=55,
        failed_tests=5,
        skipped_tests=0,
        coverage_percent=45.0,
        duration_seconds=25,
        notes="Work in progress"
    ))
    
    create_test_run(store, TestRunCreate(
        module_id=module4["id"],
        test_type="e2e",
        total_tests=25,
        passed_tests=20,
        failed_tests=3,
        skipped_tests=2,
        coverage_percent=72.0,
        duration_seconds=300,
        notes="Some flaky tests on CI"
    ))