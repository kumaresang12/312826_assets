import uuid
from datetime import datetime, timedelta
from typing import Any, Optional, Union

from src.schemas import (
    ValidationRunCreate,
    ValidationRunUpdate,
    PerformanceTestCreate,
    PerformanceTestUpdate,
    CutoverEventCreate,
    CutoverEventUpdate,
)

_VALIDATION_RUNS = "validation_runs"
_PERFORMANCE_TESTS = "performance_tests"
_CUTOVER_EVENTS = "cutover_events"


def _next_run_number(store: dict[str, Any]) -> str:
    count = len(store[_VALIDATION_RUNS])
    return f"VR-{count + 1:04d}"


def _next_test_number(store: dict[str, Any]) -> str:
    count = len(store[_PERFORMANCE_TESTS])
    return f"PT-{count + 1:04d}"


def _next_event_number(store: dict[str, Any]) -> str:
    count = len(store[_CUTOVER_EVENTS])
    return f"CO-{count + 1:04d}"


# ValidationRun functions
def create_validation_run(store: dict[str, Any], data: ValidationRunCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "run_number": _next_run_number(store),
        "name": data.name,
        "validation_type": data.validation_type,
        "status": "pending",
        "description": data.description,
        "target_components": data.target_components or [],
        "expected_record_count": data.expected_record_count,
        "actual_record_count": None,
        "discrepancy_count": None,
        "pass_rate_percent": None,
        "started_at": None,
        "completed_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_VALIDATION_RUNS][record_id] = record
    return record


def get_validation_run(store: dict[str, Any], run_id: str) -> Optional[dict]:
    return store[_VALIDATION_RUNS].get(run_id)


def get_validation_runs(
    store: dict[str, Any],
    status: Optional[str] = None,
    validation_type: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_VALIDATION_RUNS].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if validation_type:
        items = [i for i in items if i.get("validation_type") == validation_type]

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_validation_run(
    store: dict[str, Any], run_id: str, data: ValidationRunUpdate
) -> Optional[Union[dict, str]]:
    record = store[_VALIDATION_RUNS].get(run_id)
    if not record:
        return None
    if record.get("status") == "running":
        return "running"

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_validation_run(store: dict[str, Any], run_id: str) -> Optional[Union[bool, str]]:
    record = store[_VALIDATION_RUNS].get(run_id)
    if not record:
        return None
    if record.get("status") == "running":
        return "running"
    del store[_VALIDATION_RUNS][run_id]
    return True


def cancel_validation_run(store: dict[str, Any], run_id: str) -> Optional[Union[dict, str]]:
    record = store[_VALIDATION_RUNS].get(run_id)
    if not record:
        return None
    if record.get("status") not in ["pending", "running"]:
        return "invalid_status"
    record["status"] = "cancelled"
    record["updated_at"] = datetime.utcnow()
    return record


# PerformanceTest functions
def create_performance_test(store: dict[str, Any], data: PerformanceTestCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "test_number": _next_test_number(store),
        "name": data.name,
        "description": data.description,
        "status": "pending",
        "concurrent_users": data.concurrent_users,
        "duration_seconds": data.duration_seconds,
        "target_latency_ms": data.target_latency_ms,
        "target_throughput_rps": data.target_throughput_rps,
        "p50_latency_ms": None,
        "p95_latency_ms": None,
        "p99_latency_ms": None,
        "throughput_rps": None,
        "error_rate_percent": None,
        "total_requests": None,
        "failed_requests": None,
        "latency_target_met": None,
        "throughput_target_met": None,
        "started_at": None,
        "completed_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PERFORMANCE_TESTS][record_id] = record
    return record


def get_performance_test(store: dict[str, Any], test_id: str) -> Optional[dict]:
    return store[_PERFORMANCE_TESTS].get(test_id)


def get_performance_tests(
    store: dict[str, Any],
    status: Optional[str] = None,
    target_met: Optional[bool] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_PERFORMANCE_TESTS].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if target_met is not None:
        items = [
            i for i in items
            if i.get("latency_target_met") == target_met or i.get("throughput_target_met") == target_met
        ]

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    reverse = order == "desc"
    if sort_by in ["p99_latency_ms", "throughput_rps"]:
        items.sort(key=lambda i: i.get(sort_by) if i.get(sort_by) is not None else -1, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_performance_test(
    store: dict[str, Any], test_id: str, data: PerformanceTestUpdate
) -> Optional[Union[dict, str]]:
    record = store[_PERFORMANCE_TESTS].get(test_id)
    if not record:
        return None
    if record.get("status") == "running":
        return "running"

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_performance_test(store: dict[str, Any], test_id: str) -> Optional[Union[bool, str]]:
    record = store[_PERFORMANCE_TESTS].get(test_id)
    if not record:
        return None
    if record.get("status") == "running":
        return "running"
    del store[_PERFORMANCE_TESTS][test_id]
    return True


# CutoverEvent functions
def create_cutover_event(store: dict[str, Any], data: CutoverEventCreate) -> Union[dict, str]:
    now = datetime.utcnow()
    min_schedule_time = now + timedelta(hours=1)
    if data.scheduled_at < min_schedule_time:
        return "invalid_schedule"

    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "event_number": _next_event_number(store),
        "name": data.name,
        "description": data.description,
        "status": "scheduled",
        "scheduled_at": data.scheduled_at,
        "started_at": None,
        "completed_at": None,
        "downtime_window_minutes": data.downtime_window_minutes,
        "actual_downtime_minutes": None,
        "rollback_deadline_minutes": data.rollback_deadline_minutes,
        "rollback_reason": None,
        "data_reconciliation_status": None,
        "records_validated": None,
        "records_discrepant": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_CUTOVER_EVENTS][record_id] = record
    return record


def get_cutover_event(store: dict[str, Any], event_id: str) -> Optional[dict]:
    return store[_CUTOVER_EVENTS].get(event_id)


def get_cutover_events(
    store: dict[str, Any],
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_CUTOVER_EVENTS].values())

    if status:
        items = [i for i in items if i.get("status") == status]

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_cutover_event(
    store: dict[str, Any], event_id: str, data: CutoverEventUpdate
) -> Optional[Union[dict, str]]:
    record = store[_CUTOVER_EVENTS].get(event_id)
    if not record:
        return None
    if record.get("status") in ["in_progress", "completed"]:
        return "invalid_status"

    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_cutover_event(store: dict[str, Any], event_id: str) -> Optional[Union[bool, str]]:
    record = store[_CUTOVER_EVENTS].get(event_id)
    if not record:
        return None
    if record.get("status") == "in_progress":
        return "in_progress"
    del store[_CUTOVER_EVENTS][event_id]
    return True


def start_cutover_event(store: dict[str, Any], event_id: str) -> Optional[Union[dict, str]]:
    record = store[_CUTOVER_EVENTS].get(event_id)
    if not record:
        return None
    if record.get("status") != "scheduled":
        return "invalid_status"
    record["status"] = "in_progress"
    record["started_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


def rollback_cutover_event(
    store: dict[str, Any], event_id: str, reason: str
) -> Optional[Union[dict, str]]:
    record = store[_CUTOVER_EVENTS].get(event_id)
    if not record:
        return None
    if record.get("status") != "in_progress":
        return "invalid_status"
    now = datetime.utcnow()
    record["status"] = "rolled_back"
    record["rollback_reason"] = reason
    record["completed_at"] = now
    if record.get("started_at"):
        diff = now - record["started_at"]
        record["actual_downtime_minutes"] = int(diff.total_seconds() / 60)
    record["updated_at"] = now
    return record


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    validation_runs = list(store[_VALIDATION_RUNS].values())
    performance_tests = list(store[_PERFORMANCE_TESTS].values())
    cutover_events = list(store[_CUTOVER_EVENTS].values())

    total_validation_runs = len(validation_runs)
    passed_validations = sum(1 for v in validation_runs if v.get("status") == "passed")
    failed_validations = sum(1 for v in validation_runs if v.get("status") == "failed")
    running_validations = sum(1 for v in validation_runs if v.get("status") == "running")

    total_performance_tests = len(performance_tests)
    tests_meeting_targets = sum(
        1 for t in performance_tests
        if t.get("latency_target_met") is True and t.get("throughput_target_met") is True
    )

    completed_tests = [
        t for t in performance_tests
        if t.get("status") == "completed" and t.get("completed_at")
    ]
    completed_tests.sort(key=lambda t: t.get("completed_at") or datetime.min, reverse=True)

    latest_p99_latency_ms = None
    latest_throughput_rps = None
    if completed_tests:
        latest_test = completed_tests[0]
        latest_p99_latency_ms = latest_test.get("p99_latency_ms")
        latest_throughput_rps = latest_test.get("throughput_rps")

    total_cutover_events = len(cutover_events)
    completed_cutovers = sum(1 for c in cutover_events if c.get("status") == "completed")
    rollbacks_count = sum(1 for c in cutover_events if c.get("status") == "rolled_back")

    scheduled_cutovers = [
        c for c in cutover_events
        if c.get("status") == "scheduled" and c.get("scheduled_at")
    ]
    scheduled_cutovers.sort(key=lambda c: c.get("scheduled_at") or datetime.max)
    next_scheduled_cutover = scheduled_cutovers[0].get("scheduled_at") if scheduled_cutovers else None

    # Calculate overall readiness percent
    validation_score = 0.0
    if total_validation_runs > 0:
        validation_score = (passed_validations / total_validation_runs) * 40.0

    performance_score = 0.0
    if total_performance_tests > 0:
        performance_score = (tests_meeting_targets / total_performance_tests) * 40.0

    cutover_score = 0.0
    if total_cutover_events > 0:
        cutover_score = (completed_cutovers / total_cutover_events) * 20.0

    overall_readiness_percent = round(validation_score + performance_score + cutover_score, 2)

    return {
        "total_validation_runs": total_validation_runs,
        "passed_validations": passed_validations,
        "failed_validations": failed_validations,
        "running_validations": running_validations,
        "total_performance_tests": total_performance_tests,
        "tests_meeting_targets": tests_meeting_targets,
        "latest_p99_latency_ms": latest_p99_latency_ms,
        "latest_throughput_rps": latest_throughput_rps,
        "total_cutover_events": total_cutover_events,
        "completed_cutovers": completed_cutovers,
        "rollbacks_count": rollbacks_count,
        "next_scheduled_cutover": next_scheduled_cutover,
        "overall_readiness_percent": overall_readiness_percent,
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store

    store = get_store()

    if store[_VALIDATION_RUNS]:
        return

    now = datetime.utcnow()

    # Seed validation runs
    vr1_id = str(uuid.uuid4())
    store[_VALIDATION_RUNS][vr1_id] = {
        "id": vr1_id,
        "run_number": "VR-0001",
        "name": "User Data Reconciliation",
        "validation_type": "data_reconciliation",
        "status": "passed",
        "description": "Validate user records between Java and FastAPI systems",
        "target_components": ["user-service", "auth-service"],
        "expected_record_count": 150000,
        "actual_record_count": 150000,
        "discrepancy_count": 0,
        "pass_rate_percent": 100.0,
        "started_at": now - timedelta(hours=2),
        "completed_at": now - timedelta(hours=1),
        "error_message": None,
        "created_at": now - timedelta(hours=3),
        "updated_at": now - timedelta(hours=1),
    }

    vr2_id = str(uuid.uuid4())
    store[_VALIDATION_RUNS][vr2_id] = {
        "id": vr2_id,
        "run_number": "VR-0002",
        "name": "Order Processing Feature Parity",
        "validation_type": "feature_parity",
        "status": "running",
        "description": "Verify all order processing features work identically",
        "target_components": ["order-service", "payment-service"],
        "expected_record_count": None,
        "actual_record_count": None,
        "discrepancy_count": None,
        "pass_rate_percent": None,
        "started_at": now - timedelta(minutes=30),
        "completed_at": None,
        "error_message": None,
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(minutes=30),
    }

    vr3_id = str(uuid.uuid4())
    store[_VALIDATION_RUNS][vr3_id] = {
        "id": vr3_id,
        "run_number": "VR-0003",
        "name": "Inventory Integration Test",
        "validation_type": "integration",
        "status": "failed",
        "description": "Test integration with inventory management system",
        "target_components": ["inventory-service"],
        "expected_record_count": 50000,
        "actual_record_count": 49850,
        "discrepancy_count": 150,
        "pass_rate_percent": 99.7,
        "started_at": now - timedelta(days=1),
        "completed_at": now - timedelta(days=1) + timedelta(hours=1),
        "error_message": "150 records failed checksum validation",
        "created_at": now - timedelta(days=1, hours=1),
        "updated_at": now - timedelta(days=1) + timedelta(hours=1),
    }

    vr4_id = str(uuid.uuid4())
    store[_VALIDATION_RUNS][vr4_id] = {
        "id": vr4_id,
        "run_number": "VR-0004",
        "name": "API Load Test Validation",
        "validation_type": "load_test",
        "status": "pending",
        "description": "Validate system behavior under load",
        "target_components": ["api-gateway", "cache-layer"],
        "expected_record_count": None,
        "actual_record_count": None,
        "discrepancy_count": None,
        "pass_rate_percent": None,
        "started_at": None,
        "completed_at": None,
        "error_message": None,
        "created_at": now - timedelta(minutes=15),
        "updated_at": now - timedelta(minutes=15),
    }

    # Seed performance tests
    pt1_id = str(uuid.uuid4())
    store[_PERFORMANCE_TESTS][pt1_id] = {
        "id": pt1_id,
        "test_number": "PT-0001",
        "name": "Peak Load Simulation",
        "description": "Simulate peak traffic during Black Friday sale",
        "status": "completed",
        "concurrent_users": 5000,
        "duration_seconds": 1800,
        "target_latency_ms": 210,
        "target_throughput_rps": 650,
        "p50_latency_ms": 85.5,
        "p95_latency_ms": 165.2,
        "p99_latency_ms": 198.7,
        "throughput_rps": 720.5,
        "error_rate_percent": 0.02,
        "total_requests": 1296900,
        "failed_requests": 259,
        "latency_target_met": True,
        "throughput_target_met": True,
        "started_at": now - timedelta(hours=6),
        "completed_at": now - timedelta(hours=5, minutes=30),
        "error_message": None,
        "created_at": now - timedelta(hours=7),
        "updated_at": now - timedelta(hours=5, minutes=30),
    }

    pt2_id = str(uuid.uuid4())
    store[_PERFORMANCE_TESTS][pt2_id] = {
        "id": pt2_id,
        "test_number": "PT-0002",
        "name": "Sustained Load Test",
        "description": "24-hour sustained load test at normal traffic levels",
        "status": "running",
        "concurrent_users": 1000,
        "duration_seconds": 3600,
        "target_latency_ms": 210,
        "target_throughput_rps": 650,
        "p50_latency_ms": None,
        "p95_latency_ms": None,
        "p99_latency_ms": None,
        "throughput_rps": None,
        "error_rate_percent": None,
        "total_requests": None,
        "failed_requests": None,
        "latency_target_met": None,
        "throughput_target_met": None,
        "started_at": now - timedelta(minutes=45),
        "completed_at": None,
        "error_message": None,
        "created_at": now - timedelta(hours=1),
        "updated_at": now - timedelta(minutes=45),
    }

    pt3_id = str(uuid.uuid4())
    store[_PERFORMANCE_TESTS][pt3_id] = {
        "id": pt3_id,
        "test_number": "PT-0003",
        "name": "Stress Test - Maximum Capacity",
        "description": "Determine system breaking point",
        "status": "completed",
        "concurrent_users": 8000,
        "duration_seconds": 600,
        "target_latency_ms": 210,
        "target_throughput_rps": 650,
        "p50_latency_ms": 245.8,
        "p95_latency_ms": 512.3,
        "p99_latency_ms": 890.2,
        "throughput_rps": 580.3,
        "error_rate_percent": 2.5,
        "total_requests": 348180,
        "failed_requests": 8704,
        "latency_target_met": False,
        "throughput_target_met": False,
        "started_at": now - timedelta(days=2),
        "completed_at": now - timedelta(days=2) + timedelta(minutes=10),
        "error_message": "System degradation observed above 6000 concurrent users",
        "created_at": now - timedelta(days=2, hours=1),
        "updated_at": now - timedelta(days=2) + timedelta(minutes=10),
    }

    pt4_id = str(uuid.uuid4())
    store[_PERFORMANCE_TESTS][pt4_id] = {
        "id": pt4_id,
        "test_number": "PT-0004",
        "name": "API Response Time Baseline",
        "description": "Establish baseline performance metrics",
        "status": "pending",
        "concurrent_users": 500,
        "duration_seconds": 300,
        "target_latency_ms": 210,
        "target_throughput_rps": 650,
        "p50_latency_ms": None,
        "p95_latency_ms": None,
        "p99_latency_ms": None,
        "throughput_rps": None,
        "error_rate_percent": None,
        "total_requests": None,
        "failed_requests": None,
        "latency_target_met": None,
        "throughput_target_met": None,
        "started_at": None,
        "completed_at": None,
        "error_message": None,
        "created_at": now - timedelta(minutes=30),
        "updated_at": now - timedelta(minutes=30),
    }

    # Seed cutover events
    ce1_id = str(uuid.uuid4())
    store[_CUTOVER_EVENTS][ce1_id] = {
        "id": ce1_id,
        "event_number": "CO-0001",
        "name": "User Service Migration",
        "description": "Migrate user authentication and profile services",
        "status": "completed",
        "scheduled_at": now - timedelta(days=7),
        "started_at": now - timedelta(days=7, hours=-2),
        "completed_at": now - timedelta(days=7, hours=-3, minutes=-45),
        "downtime_window_minutes": 120,
        "actual_downtime_minutes": 105,
        "rollback_deadline_minutes": 30,
        "rollback_reason": None,
        "data_reconciliation_status": "passed",
        "records_validated": 150000,
        "records_discrepant": 0,
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=7, hours=-3, minutes=-45),
    }

    ce2_id = str(uuid.uuid4())
    store[_CUTOVER_EVENTS][ce2_id] = {
        "id": ce2_id,
        "event_number": "CO-0002",
        "name": "Order Processing Migration",
        "description": "Migrate order and payment processing systems",
        "status": "scheduled",
        "scheduled_at": now + timedelta(days=3),
        "started_at": None,
        "completed_at": None,
        "downtime_window_minutes": 180,
        "actual_downtime_minutes": None,
        "rollback_deadline_minutes": 45,
        "rollback_reason": None,
        "data_reconciliation_status": None,
        "records_validated": None,
        "records_discrepant": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }

    ce3_id = str(uuid.uuid4())
    store[_CUTOVER_EVENTS][ce3_id] = {
        "id": ce3_id,
        "event_number": "CO-0003",
        "name": "Inventory System Migration - Attempt 1",
        "description": "First attempt at inventory system migration",
        "status": "rolled_back",
        "scheduled_at": now - timedelta(days=3),
        "started_at": now - timedelta(days=3, hours=-2),
        "completed_at": now - timedelta(days=3, hours=-2, minutes=-35),
        "downtime_window_minutes": 90,
        "actual_downtime_minutes": 35,
        "rollback_deadline_minutes": 30,
        "rollback_reason": "Data synchronization failures detected in warehouse records",
        "data_reconciliation_status": "failed",
        "records_validated": 48500,
        "records_discrepant": 1500,
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=3, hours=-2, minutes=-35),
    }

    ce4_id = str(uuid.uuid4())
    store[_CUTOVER_EVENTS][ce4_id] = {
        "id": ce4_id,
        "event_number": "CO-0004",
        "name": "Inventory System Migration - Attempt 2",
        "description": "Second attempt after fixing synchronization issues",
        "status": "scheduled",
        "scheduled_at": now + timedelta(days=10),
        "started_at": None,
        "completed_at": None,
        "downtime_window_minutes": 120,
        "actual_downtime_minutes": None,
        "rollback_deadline_minutes": 30,
        "rollback_reason": None,
        "data_reconciliation_status": None,
        "records_validated": None,
        "records_discrepant": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }