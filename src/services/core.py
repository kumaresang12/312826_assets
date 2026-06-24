"""Core business logic with in-memory CRUD operations."""
import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    ModuleCreate, ModuleUpdate,
    TestRunCreate, TestRunUpdate,
    IncidentCreate, IncidentUpdate,
)
from src.database import get_store

_MODULES = "modules"
_TEST_RUNS = "test_runs"
_INCIDENTS = "incidents"


# Module Functions
def create_module(store: dict[str, Any], data: ModuleCreate) -> Optional[dict]:
    """Create a new migration module."""
    # Check for unique name
    for module in store[_MODULES].values():
        if module["name"] == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "test_coverage": 0.0,
        "traffic_percentage": 0,
        "actual_effort_hours": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_MODULES][record_id] = record
    return record


def get_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get a module by ID."""
    return store[_MODULES].get(module_id)


def get_modules(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List modules with filtering, sorting, and pagination."""
    items = list(store[_MODULES].values())
    
    # Search by name
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return "" if isinstance(item.get("name"), str) else 0
        return value
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_module(store: dict[str, Any], module_id: str, data: ModuleUpdate) -> Optional[Any]:
    """Update a module."""
    record = store[_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Name is immutable after creation
    if "name" in update_data and update_data["name"] != record["name"]:
        return "name_immutable"
    
    for field, value in update_data.items():
        if field != "name":
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_module(store: dict[str, Any], module_id: str) -> Optional[Any]:
    """Delete a module."""
    if module_id not in store[_MODULES]:
        return None
    
    # Check for incidents referencing this module
    for incident in store[_INCIDENTS].values():
        if incident.get("module_id") == module_id:
            return "has_incidents"
    
    # Cascade delete test runs
    test_runs_to_delete = [
        tr_id for tr_id, tr in store[_TEST_RUNS].items()
        if tr.get("module_id") == module_id
    ]
    for tr_id in test_runs_to_delete:
        del store[_TEST_RUNS][tr_id]
    
    del store[_MODULES][module_id]
    return True


# TestRun Functions
def create_test_run(store: dict[str, Any], data: TestRunCreate) -> Optional[Any]:
    """Create a new test run."""
    # Verify module exists
    if data.module_id not in store[_MODULES]:
        return None
    
    # Validate test counts
    if data.passed_tests + data.failed_tests > data.total_tests:
        return "invalid_test_counts"
    
    module = store[_MODULES][data.module_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "module_name": module["name"],
        "result": "running",
        "executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_TEST_RUNS][record_id] = record
    return record


def get_test_run(store: dict[str, Any], test_run_id: str) -> Optional[dict]:
    """Get a test run by ID with module name."""
    record = store[_TEST_RUNS].get(test_run_id)
    if not record:
        return None
    
    # Ensure module_name is current
    module = store[_MODULES].get(record.get("module_id"))
    if module:
        record["module_name"] = module["name"]
    
    return record


def get_test_runs(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List test runs with filtering, sorting, and pagination."""
    items = list(store[_TEST_RUNS].values())
    
    # Ensure module_name is current for all items
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        if module:
            item["module_name"] = module["name"]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return datetime.min if sort_by == "executed_at" else 0
        return value
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_test_run(store: dict[str, Any], test_run_id: str, data: TestRunUpdate) -> Optional[Any]:
    """Update a test run."""
    record = store[_TEST_RUNS].get(test_run_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Apply updates temporarily to validate
    temp_record = {**record, **update_data}
    
    # Validate test counts
    passed = temp_record.get("passed_tests", 0)
    failed = temp_record.get("failed_tests", 0)
    total = temp_record.get("total_tests", 0)
    if passed + failed > total:
        return "invalid_test_counts"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_test_run(store: dict[str, Any], test_run_id: str) -> bool:
    """Delete a test run."""
    if test_run_id not in store[_TEST_RUNS]:
        return False
    del store[_TEST_RUNS][test_run_id]
    return True


# Incident Functions
def _next_incident_number(store: dict[str, Any]) -> str:
    """Generate the next incident number."""
    if not store[_INCIDENTS]:
        return "INC-0001"
    
    max_num = 0
    for incident in store[_INCIDENTS].values():
        num_str = incident.get("incident_number", "INC-0000")
        try:
            num = int(num_str.split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            continue
    
    return f"INC-{max_num + 1:04d}"


def create_incident(store: dict[str, Any], data: IncidentCreate) -> Optional[dict]:
    """Create a new incident."""
    # Verify module exists
    if data.module_id not in store[_MODULES]:
        return None
    
    module = store[_MODULES][data.module_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "incident_number": _next_incident_number(store),
        **data.model_dump(),
        "module_name": module["name"],
        "status": "open",
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_INCIDENTS][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    """Get an incident by ID with module name."""
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    # Ensure module_name is current
    module = store[_MODULES].get(record.get("module_id"))
    if module:
        record["module_name"] = module["name"]
    
    return record


def get_incidents(
    store: dict[str, Any],
    module_id: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List incidents with filtering, sorting, and pagination."""
    items = list(store[_INCIDENTS].values())
    
    # Ensure module_name is current for all items
    for item in items:
        module = store[_MODULES].get(item.get("module_id"))
        if module:
            item["module_name"] = module["name"]
    
    # Filter by module_id
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search by title
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("title", "").lower()]
    
    # Sort
    reverse = order == "desc"
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            if sort_by in ("created_at", "resolved_at"):
                return datetime.min
            return ""
        return value
    
    items.sort(key=get_sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    """Update an incident."""
    record = store[_INCIDENTS].get(incident_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set resolved_at when status changes to 'resolved'
    new_status = record.get("status")
    if new_status == "resolved" and old_status != "resolved" and record.get("resolved_at") is None:
        record["resolved_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_incident(store: dict[str, Any], incident_id: str) -> bool:
    """Delete an incident."""
    if incident_id not in store[_INCIDENTS]:
        return False
    del store[_INCIDENTS][incident_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    modules = list(store[_MODULES].values())
    test_runs = list(store[_TEST_RUNS].values())
    incidents = list(store[_INCIDENTS].values())
    
    total_modules = len(modules)
    
    # Modules by status
    modules_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "rollback": 0,
    }
    for module in modules:
        status = module.get("status")
        if status in modules_by_status:
            modules_by_status[status] += 1
    
    # Average test coverage
    if modules:
        total_coverage = sum(m.get("test_coverage", 0) for m in modules)
        average_test_coverage = round(total_coverage / len(modules), 2)
    else:
        average_test_coverage = 0.0
    
    # Incident stats
    total_incidents = len(incidents)
    open_incidents = sum(1 for i in incidents if i.get("status") == "open")
    p1_incidents = sum(1 for i in incidents if i.get("severity") == "P1")
    
    # Recent test runs (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_test_runs = sum(
        1 for tr in test_runs
        if tr.get("executed_at") and tr["executed_at"] >= seven_days_ago
    )
    
    # Overall traffic percentage (weighted by deployed modules)
    deployed_modules = [m for m in modules if m.get("status") == "deployed"]
    if deployed_modules:
        total_traffic = sum(m.get("traffic_percentage", 0) for m in deployed_modules)
        overall_traffic_percentage = round(total_traffic / len(deployed_modules), 2)
    else:
        overall_traffic_percentage = 0.0
    
    return {
        "total_modules": total_modules,
        "modules_by_status": modules_by_status,
        "average_test_coverage": average_test_coverage,
        "total_incidents": total_incidents,
        "open_incidents": open_incidents,
        "p1_incidents": p1_incidents,
        "recent_test_runs": recent_test_runs,
        "overall_traffic_percentage": overall_traffic_percentage,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_MODULES]:
        return  # Already seeded
    
    from src.schemas import ModuleCreate, TestRunCreate, IncidentCreate
    
    # Create sample modules
    module1_data = ModuleCreate(
        name="User Authentication",
        description="Core authentication module handling login, logout, and session management",
        php_path="/legacy/auth/UserAuth.php",
        python_path="/services/auth/user_auth.py",
        priority="critical",
        estimated_effort_hours=120,
        assigned_to="Alice Johnson",
    )
    module1 = create_module(store, module1_data)
    # Update to deployed status
    update_module(store, module1["id"], ModuleUpdate(
        status="deployed",
        test_coverage=95.5,
        traffic_percentage=100,
        actual_effort_hours=135,
    ))
    
    module2_data = ModuleCreate(
        name="Payment Processing",
        description="Payment gateway integration for credit cards and digital wallets",
        php_path="/legacy/payments/PaymentProcessor.php",
        python_path="/services/payments/processor.py",
        priority="critical",
        estimated_effort_hours=200,
        assigned_to="Bob Smith",
    )
    module2 = create_module(store, module2_data)
    update_module(store, module2["id"], ModuleUpdate(
        status="testing",
        test_coverage=78.3,
        traffic_percentage=25,
        actual_effort_hours=180,
    ))
    
    module3_data = ModuleCreate(
        name="Report Generator",
        description="Business intelligence report generation module",
        php_path="/legacy/reports/ReportGen.php",
        priority="high",
        estimated_effort_hours=80,
        assigned_to="Carol White",
    )
    module3 = create_module(store, module3_data)
    update_module(store, module3["id"], ModuleUpdate(
        status="in_progress",
        test_coverage=45.0,
    ))
    
    module4_data = ModuleCreate(
        name="Email Notifications",
        description="Transactional email sending service",
        php_path="/legacy/notifications/EmailService.php",
        priority="medium",
        estimated_effort_hours=40,
    )
    module4 = create_module(store, module4_data)
    
    module5_data = ModuleCreate(
        name="Inventory Management",
        description="Product inventory tracking and stock management",
        php_path="/legacy/inventory/InventoryManager.php",
        priority="high",
        estimated_effort_hours=150,
        assigned_to="David Brown",
    )
    module5 = create_module(store, module5_data)
    update_module(store, module5["id"], ModuleUpdate(
        status="in_progress",
        test_coverage=32.5,
    ))
    
    # Create sample test runs
    test_run1_data = TestRunCreate(
        module_id=module1["id"],
        test_type="unit",
        total_tests=150,
        passed_tests=148,
        failed_tests=2,
        coverage_percentage=95.5,
        notes="Minor edge case failures in password reset flow",
    )
    tr1 = create_test_run(store, test_run1_data)
    update_test_run(store, tr1["id"], TestRunUpdate(result="passed"))
    
    test_run2_data = TestRunCreate(
        module_id=module1["id"],
        test_type="integration",
        total_tests=45,
        passed_tests=45,
        failed_tests=0,
        coverage_percentage=92.0,
        p95_latency_ms=120,
        error_rate=0.1,
    )
    tr2 = create_test_run(store, test_run2_data)
    update_test_run(store, tr2["id"], TestRunUpdate(result="passed"))
    
    test_run3_data = TestRunCreate(
        module_id=module2["id"],
        test_type="unit",
        total_tests=200,
        passed_tests=185,
        failed_tests=15,
        coverage_percentage=78.3,
        notes="PCI compliance validations need review",
    )
    tr3 = create_test_run(store, test_run3_data)
    update_test_run(store, tr3["id"], TestRunUpdate(result="failed"))
    
    test_run4_data = TestRunCreate(
        module_id=module2["id"],
        test_type="security",
        total_tests=30,
        passed_tests=28,
        failed_tests=2,
        coverage_percentage=85.0,
        notes="Two SQL injection vulnerabilities identified",
    )
    tr4 = create_test_run(store, test_run4_data)
    update_test_run(store, tr4["id"], TestRunUpdate(result="failed"))
    
    test_run5_data = TestRunCreate(
        module_id=module3["id"],
        test_type="performance",
        total_tests=10,
        passed_tests=8,
        failed_tests=2,
        coverage_percentage=45.0,
        p95_latency_ms=2500,
        error_rate=5.2,
        notes="Report generation exceeds SLA under heavy load",
    )
    create_test_run(store, test_run5_data)
    
    # Create sample incidents
    incident1_data = IncidentCreate(
        title="Payment timeout during peak hours",
        description="Payment processing module timing out when transaction volume exceeds 1000 TPS",
        severity="P1",
        module_id=module2["id"],
        assigned_to="Bob Smith",
        root_cause="Connection pool exhaustion in database layer",
    )
    inc1 = create_incident(store, incident1_data)
    update_incident(store, inc1["id"], IncidentUpdate(
        status="investigating",
    ))
    
    incident2_data = IncidentCreate(
        title="Session tokens not invalidating on logout",
        description="Legacy session tokens remain valid after user logout in some edge cases",
        severity="P2",
        module_id=module1["id"],
        assigned_to="Alice Johnson",
        root_cause="Race condition in session cleanup routine",
        resolution="Implemented atomic session invalidation with Redis",
    )
    inc2 = create_incident(store, incident2_data)
    update_incident(store, inc2["id"], IncidentUpdate(
        status="resolved",
    ))
    
    incident3_data = IncidentCreate(
        title="SQL injection vulnerability in search",
        description="Payment history search endpoint vulnerable to SQL injection",
        severity="P1",
        module_id=module2["id"],
        assigned_to="Bob Smith",
    )
    create_incident(store, incident3_data)
    
    incident4_data = IncidentCreate(
        title="Report export memory leak",
        description="Large report exports causing memory exhaustion on workers",
        severity="P3",
        module_id=module3["id"],
        assigned_to="Carol White",
    )
    create_incident(store, incident4_data)