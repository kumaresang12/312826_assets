import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TestResultCreate,
    IncidentCreate, IncidentUpdate
)

MODULES_COLLECTION = "modules"
TEST_RESULTS_COLLECTION = "test_results"
INCIDENTS_COLLECTION = "incidents"


# Module functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    # Check for duplicate name
    for module in store[MODULES_COLLECTION].values():
        if module["name"].lower() == data.name.lower():
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "progress_percent": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[MODULES_COLLECTION][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[MODULES_COLLECTION].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    phase: str = None,
    sort_by: str = "priority",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[MODULES_COLLECTION].values())

    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by phase
    if phase:
        items = [i for i in items if i.get("phase") == phase]

    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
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


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Any]:
    record = store[MODULES_COLLECTION].get(module_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for mid, module in store[MODULES_COLLECTION].items():
            if mid != module_id and module["name"].lower() == update_data["name"].lower():
                return "duplicate"

    # Auto-set progress_percent to 100 when status changes to completed
    if update_data.get("status") == "completed":
        update_data["progress_percent"] = 100

    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[MODULES_COLLECTION]:
        return False

    # Cascade delete test results
    test_results_to_delete = [
        tr_id for tr_id, tr in store[TEST_RESULTS_COLLECTION].items()
        if tr.get("module_id") == module_id
    ]
    for tr_id in test_results_to_delete:
        del store[TEST_RESULTS_COLLECTION][tr_id]

    # Nullify module_id on incidents
    for incident in store[INCIDENTS_COLLECTION].values():
        if incident.get("module_id") == module_id:
            incident["module_id"] = None
            incident["module_name"] = None

    del store[MODULES_COLLECTION][module_id]
    return True


# TestResult functions
def _get_module_name(store: dict[str, Any], module_id: str) -> Optional[str]:
    module = store[MODULES_COLLECTION].get(module_id)
    return module["name"] if module else None


def create_test_result(store: dict[str, Any], data: TestResultCreate) -> Optional[Any]:
    # Validate module exists
    module = store[MODULES_COLLECTION].get(data.module_id)
    if not module:
        return None

    # Validate test counts
    if data.passed_tests + data.failed_tests > data.total_tests:
        return "invalid_counts"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "module_name": module["name"],
        "passed": data.failed_tests == 0,
        "run_date": now,
        "created_at": now,
    }
    store[TEST_RESULTS_COLLECTION][record_id] = record
    return record


def get_test_result(store: dict[str, Any], test_result_id: str) -> Optional[dict]:
    record = store[TEST_RESULTS_COLLECTION].get(test_result_id)
    if not record:
        return None
    
    # Update module_name in case it changed
    if record.get("module_id"):
        module_name = _get_module_name(store, record["module_id"])
        record["module_name"] = module_name if module_name else "Unknown"
    
    return record


def get_test_results(
    store: dict[str, Any],
    module_id: str = None,
    test_type: str = None,
    passed: bool = None,
    sort_by: str = "run_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEST_RESULTS_COLLECTION].values())

    # Update module names
    for item in items:
        if item.get("module_id"):
            module_name = _get_module_name(store, item["module_id"])
            item["module_name"] = module_name if module_name else "Unknown"

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]

    # Filter by passed
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]

    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by == "run_date" else ""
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


def delete_test_result(store: dict[str, Any], test_result_id: str) -> bool:
    if test_result_id not in store[TEST_RESULTS_COLLECTION]:
        return False
    del store[TEST_RESULTS_COLLECTION][test_result_id]
    return True


# Incident functions
def _next_incident_number(store: dict[str, Any]) -> str:
    count = len(store[INCIDENTS_COLLECTION])
    return f"INC-{count + 1:03d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> Optional[dict]:
    # Validate module if provided
    module_name = None
    if data.module_id:
        module = store[MODULES_COLLECTION].get(data.module_id)
        if not module:
            return None
        module_name = module["name"]

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        **data.model_dump(),
        "module_name": module_name,
        "status": "open",
        "assigned_to": None,
        "resolution_notes": None,
        "reported_at": now,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[INCIDENTS_COLLECTION][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None
    
    # Update module_name in case it changed
    if record.get("module_id"):
        module_name = _get_module_name(store, record["module_id"])
        record["module_name"] = module_name
    
    return record


def get_incidents(
    store: dict[str, Any],
    search: str = None,
    module_id: str = None,
    severity: str = None,
    status: str = None,
    sort_by: str = "reported_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())

    # Update module names
    for item in items:
        if item.get("module_id"):
            module_name = _get_module_name(store, item["module_id"])
            item["module_name"] = module_name

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower() or
               search_lower in (i.get("description") or "").lower()
        ]

    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return datetime.min if sort_by == "reported_at" else ""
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


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[Any]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Validate module if being updated
    if "module_id" in update_data and update_data["module_id"]:
        module = store[MODULES_COLLECTION].get(update_data["module_id"])
        if not module:
            return "module_not_found"
        update_data["module_name"] = module["name"]
    elif "module_id" in update_data and update_data["module_id"] is None:
        update_data["module_name"] = None

    # Set resolved_at when status changes to resolved or closed
    old_status = record.get("status")
    new_status = update_data.get("status")
    if new_status in ("resolved", "closed") and old_status not in ("resolved", "closed"):
        if not record.get("resolved_at"):
            update_data["resolved_at"] = datetime.utcnow()

    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    if incident_id not in store[INCIDENTS_COLLECTION]:
        return False
    del store[INCIDENTS_COLLECTION][incident_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    modules = list(store[MODULES_COLLECTION].values())
    test_results = list(store[TEST_RESULTS_COLLECTION].values())
    incidents = list(store[INCIDENTS_COLLECTION].values())

    total_modules = len(modules)
    completed_modules = len([m for m in modules if m.get("status") == "completed"])
    in_progress_modules = len([m for m in modules if m.get("status") == "in_progress"])
    blocked_modules = len([m for m in modules if m.get("status") == "blocked"])

    # Overall progress percent (average of all module progress)
    overall_progress_percent = 0.0
    if total_modules > 0:
        overall_progress_percent = sum(m.get("progress_percent", 0) for m in modules) / total_modules

    # Total and migrated components
    total_components = sum(m.get("component_count", 0) for m in modules)
    migrated_components = sum(
        m.get("component_count", 0) for m in modules if m.get("status") == "completed"
    )

    # Average coverage percent from latest test result per module
    latest_coverage_by_module = {}
    for tr in test_results:
        module_id = tr.get("module_id")
        if module_id and tr.get("coverage_percent") is not None:
            existing = latest_coverage_by_module.get(module_id)
            if existing is None or tr.get("run_date", datetime.min) > existing.get("run_date", datetime.min):
                latest_coverage_by_module[module_id] = tr

    coverage_values = [tr.get("coverage_percent", 0) for tr in latest_coverage_by_module.values()]
    average_coverage_percent = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0

    # Open incidents count
    open_incidents = len([i for i in incidents if i.get("status") in ("open", "investigating")])
    p0_incidents = len([i for i in incidents if i.get("severity") == "p0" and i.get("status") in ("open", "investigating")])
    p1_incidents = len([i for i in incidents if i.get("severity") == "p1" and i.get("status") in ("open", "investigating")])

    # Latest lighthouse score from most recent performance test
    performance_tests = [tr for tr in test_results if tr.get("test_type") == "performance" and tr.get("lighthouse_score") is not None]
    latest_lighthouse_score = None
    if performance_tests:
        performance_tests.sort(key=lambda t: t.get("run_date", datetime.min), reverse=True)
        latest_lighthouse_score = performance_tests[0].get("lighthouse_score")

    return {
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "in_progress_modules": in_progress_modules,
        "blocked_modules": blocked_modules,
        "overall_progress_percent": round(overall_progress_percent, 2),
        "total_components": total_components,
        "migrated_components": migrated_components,
        "average_coverage_percent": round(average_coverage_percent, 2),
        "open_incidents": open_incidents,
        "p0_incidents": p0_incidents,
        "p1_incidents": p1_incidents,
        "latest_lighthouse_score": latest_lighthouse_score
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[MODULES_COLLECTION]:
        return  # Already seeded

    today = date.today()

    # Create modules
    from src.schemas import ModuleCreate, TestResultCreate, IncidentCreate

    module1_data = ModuleCreate(
        name="User Authentication",
        description="Login, registration, password reset, and session management",
        component_count=12,
        phase="module_migration",
        priority=1,
        target_completion_date=today + timedelta(days=30),
        owner="Sarah Chen"
    )
    module1 = create_module(store, module1_data)
    if module1:
        module1["status"] = "in_progress"
        module1["progress_percent"] = 65

    module2_data = ModuleCreate(
        name="Dashboard Analytics",
        description="Charts, metrics, and real-time data visualization",
        component_count=25,
        phase="feature_completion",
        priority=2,
        target_completion_date=today + timedelta(days=45),
        owner="Mike Johnson"
    )
    module2 = create_module(store, module2_data)
    if module2:
        module2["status"] = "testing"
        module2["progress_percent"] = 85

    module3_data = ModuleCreate(
        name="Settings Panel",
        description="User preferences, notifications, and account settings",
        component_count=8,
        phase="optimization",
        priority=3,
        target_completion_date=today + timedelta(days=60),
        owner="Emily Rodriguez"
    )
    module3 = create_module(store, module3_data)
    if module3:
        module3["status"] = "completed"
        module3["progress_percent"] = 100

    module4_data = ModuleCreate(
        name="Navigation System",
        description="Header, sidebar, breadcrumbs, and routing",
        component_count=15,
        phase="foundation",
        priority=1,
        target_completion_date=today + timedelta(days=15),
        owner="David Kim"
    )
    module4 = create_module(store, module4_data)
    if module4:
        module4["status"] = "blocked"
        module4["progress_percent"] = 40

    module5_data = ModuleCreate(
        name="Form Components",
        description="Input fields, validation, and form submission handling",
        component_count=20,
        phase="module_migration",
        priority=2,
        target_completion_date=today + timedelta(days=35),
        owner="Lisa Wang"
    )
    module5 = create_module(store, module5_data)
    if module5:
        module5["status"] = "pending"
        module5["progress_percent"] = 0

    # Create test results
    if module1:
        tr1_data = TestResultCreate(
            module_id=module1["id"],
            test_type="unit",
            total_tests=150,
            passed_tests=142,
            failed_tests=8,
            coverage_percent=78.5,
            notes="8 tests failing due to async state handling issues"
        )
        create_test_result(store, tr1_data)

        tr2_data = TestResultCreate(
            module_id=module1["id"],
            test_type="integration",
            total_tests=45,
            passed_tests=43,
            failed_tests=2,
            coverage_percent=82.0,
            notes="OAuth integration needs attention"
        )
        create_test_result(store, tr2_data)

    if module2:
        tr3_data = TestResultCreate(
            module_id=module2["id"],
            test_type="e2e",
            total_tests=30,
            passed_tests=30,
            failed_tests=0,
            coverage_percent=91.2,
            notes="All E2E tests passing"
        )
        create_test_result(store, tr3_data)

        tr4_data = TestResultCreate(
            module_id=module2["id"],
            test_type="performance",
            total_tests=10,
            passed_tests=9,
            failed_tests=1,
            lighthouse_score=87,
            bundle_size_kb=245,
            notes="One performance test failing on slow render"
        )
        create_test_result(store, tr4_data)

    if module3:
        tr5_data = TestResultCreate(
            module_id=module3["id"],
            test_type="unit",
            total_tests=80,
            passed_tests=80,
            failed_tests=0,
            coverage_percent=95.0,
            notes="Full coverage achieved"
        )
        create_test_result(store, tr5_data)

    # Create incidents
    if module1:
        inc1_data = IncidentCreate(
            module_id=module1["id"],
            title="Session timeout not working correctly",
            description="Users are not being logged out after 30 minutes of inactivity",
            severity="p1",
            reported_by="QA Team"
        )
        inc1 = create_incident(store, inc1_data)
        if inc1:
            inc1["assigned_to"] = "Sarah Chen"
            inc1["status"] = "investigating"

    if module4:
        inc2_data = IncidentCreate(
            module_id=module4["id"],
            title="Routing breaks with deep links",
            description="Direct URL access to nested routes returns 404",
            severity="p0",
            reported_by="Support Team"
        )
        inc2 = create_incident(store, inc2_data)
        if inc2:
            inc2["assigned_to"] = "David Kim"

    inc3_data = IncidentCreate(
        module_id=None,
        title="Build pipeline failing intermittently",
        description="CI/CD pipeline fails randomly with memory issues",
        severity="p2",
        reported_by="DevOps"
    )
    inc3 = create_incident(store, inc3_data)
    if inc3:
        inc3["status"] = "resolved"
        inc3["resolved_at"] = datetime.utcnow()
        inc3["resolution_notes"] = "Increased runner memory allocation"

    if module2:
        inc4_data = IncidentCreate(
            module_id=module2["id"],
            title="Chart rendering slow on mobile",
            description="Analytics charts take 5+ seconds to render on mobile devices",
            severity="p2",
            reported_by="Product Team"
        )
        create_incident(store, inc4_data)