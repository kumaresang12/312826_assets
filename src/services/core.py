import uuid
from datetime import datetime
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    BenchmarkCreate, BenchmarkUpdate,
    QualityGateCreate, QualityGateUpdate
)
from src.database import get_store

_APPLICATIONS = "applications"
_BENCHMARKS = "benchmarks"
_QUALITY_GATES = "quality_gates"


def _is_name_unique(store: dict[str, Any], name: str, exclude_id: Optional[str] = None) -> bool:
    """Check if application name is unique (case-insensitive)."""
    name_lower = name.lower()
    for app_id, app in store[_APPLICATIONS].items():
        if app["name"].lower() == name_lower and app_id != exclude_id:
            return False
    return True


def _calculate_benchmark_result(
    python_response_time_p95: float,
    python_throughput: float,
    java_throughput: float,
    python_error_rate: float
) -> str:
    """Calculate benchmark result based on SLO criteria."""
    throughput_ratio = (python_throughput / java_throughput * 100) if java_throughput > 0 else 0
    
    if (python_response_time_p95 <= 500 and 
        throughput_ratio >= 95 and 
        python_error_rate < 0.1):
        return "pass"
    return "fail"


def _calculate_response_time_variance(java_p95: float, python_p95: float) -> float:
    """Calculate response time variance percentage."""
    if java_p95 == 0:
        return 0.0
    return ((python_p95 - java_p95) / java_p95) * 100


def _calculate_throughput_ratio(java_throughput: float, python_throughput: float) -> float:
    """Calculate throughput ratio percentage."""
    if java_throughput == 0:
        return 0.0
    return (python_throughput / java_throughput) * 100


def _enrich_benchmark(store: dict[str, Any], benchmark: dict) -> dict:
    """Add computed fields and application_name to benchmark."""
    app = store[_APPLICATIONS].get(benchmark["application_id"])
    benchmark["application_name"] = app["name"] if app else None
    benchmark["response_time_variance"] = _calculate_response_time_variance(
        benchmark["java_response_time_p95"],
        benchmark["python_response_time_p95"]
    )
    benchmark["throughput_ratio"] = _calculate_throughput_ratio(
        benchmark["java_throughput"],
        benchmark["python_throughput"]
    )
    return benchmark


def _enrich_quality_gate(store: dict[str, Any], gate: dict) -> dict:
    """Add application_name to quality gate."""
    app = store[_APPLICATIONS].get(gate["application_id"])
    gate["application_name"] = app["name"] if app else None
    return gate


# Application Functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    if not _is_name_unique(store, data.name):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "unit_test_coverage": None,
        "integration_test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], app_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(app_id)


def get_applications(
    store: dict[str, Any],
    search: Optional[str] = None,
    wave: Optional[int] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    # Search by name (case-insensitive partial match)
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    # Filter by wave
    if wave is not None:
        items = [i for i in items if i.get("wave") == wave]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_application(store: dict[str, Any], app_id: str, data: ApplicationUpdate) -> Optional[Any]:
    record = store[_APPLICATIONS].get(app_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check name uniqueness if name is being updated
    if "name" in update_data and update_data["name"] != record["name"]:
        if not _is_name_unique(store, update_data["name"], app_id):
            return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], app_id: str) -> bool:
    if app_id not in store[_APPLICATIONS]:
        return False
    
    # Cascade delete benchmarks
    benchmarks_to_delete = [
        bid for bid, b in store[_BENCHMARKS].items()
        if b.get("application_id") == app_id
    ]
    for bid in benchmarks_to_delete:
        del store[_BENCHMARKS][bid]
    
    # Cascade delete quality gates
    gates_to_delete = [
        gid for gid, g in store[_QUALITY_GATES].items()
        if g.get("application_id") == app_id
    ]
    for gid in gates_to_delete:
        del store[_QUALITY_GATES][gid]
    
    del store[_APPLICATIONS][app_id]
    return True


# Benchmark Functions
def create_benchmark(store: dict[str, Any], data: BenchmarkCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-calculate result based on SLO criteria
    result = _calculate_benchmark_result(
        data.python_response_time_p95,
        data.python_throughput,
        data.java_throughput,
        data.python_error_rate
    )
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "result": result,
        "executed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_BENCHMARKS][record_id] = record
    return _enrich_benchmark(store, record.copy())


def get_benchmark(store: dict[str, Any], benchmark_id: str) -> Optional[dict]:
    record = store[_BENCHMARKS].get(benchmark_id)
    if not record:
        return None
    return _enrich_benchmark(store, record.copy())


def get_benchmarks(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    test_type: Optional[str] = None,
    result: Optional[str] = None,
    sort_by: str = "executed_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_benchmark(store, b.copy()) for b in store[_BENCHMARKS].values()]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by test_type
    if test_type:
        items = [i for i in items if i.get("test_type") == test_type]
    
    # Filter by result
    if result:
        items = [i for i in items if i.get("result") == result]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_benchmark(store: dict[str, Any], benchmark_id: str, data: BenchmarkUpdate) -> Optional[dict]:
    record = store[_BENCHMARKS].get(benchmark_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate result if metrics changed and result not explicitly set
    if "result" not in update_data:
        record["result"] = _calculate_benchmark_result(
            record["python_response_time_p95"],
            record["python_throughput"],
            record["java_throughput"],
            record["python_error_rate"]
        )
    
    record["updated_at"] = datetime.utcnow()
    return _enrich_benchmark(store, record.copy())


def delete_benchmark(store: dict[str, Any], benchmark_id: str) -> bool:
    if benchmark_id not in store[_BENCHMARKS]:
        return False
    del store[_BENCHMARKS][benchmark_id]
    return True


# Quality Gate Functions
def create_quality_gate(store: dict[str, Any], data: QualityGateCreate) -> Optional[dict]:
    # Verify application exists
    if data.application_id not in store[_APPLICATIONS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "decided_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_QUALITY_GATES][record_id] = record
    return _enrich_quality_gate(store, record.copy())


def get_quality_gate(store: dict[str, Any], gate_id: str) -> Optional[dict]:
    record = store[_QUALITY_GATES].get(gate_id)
    if not record:
        return None
    return _enrich_quality_gate(store, record.copy())


def get_quality_gates(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    gate_type: Optional[str] = None,
    decision: Optional[str] = None,
    sort_by: str = "decided_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_quality_gate(store, g.copy()) for g in store[_QUALITY_GATES].values()]
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Filter by gate_type
    if gate_type:
        items = [i for i in items if i.get("gate_type") == gate_type]
    
    # Filter by decision
    if decision:
        items = [i for i in items if i.get("decision") == decision]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_quality_gate(store: dict[str, Any], gate_id: str, data: QualityGateUpdate) -> Optional[dict]:
    record = store[_QUALITY_GATES].get(gate_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_quality_gate(store, record.copy())


def delete_quality_gate(store: dict[str, Any], gate_id: str) -> bool:
    if gate_id not in store[_QUALITY_GATES]:
        return False
    del store[_QUALITY_GATES][gate_id]
    return True


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    apps = list(store[_APPLICATIONS].values())
    benchmarks = list(store[_BENCHMARKS].values())
    quality_gates = list(store[_QUALITY_GATES].values())
    
    total_applications = len(apps)
    
    # Applications by status
    status_counts = {
        "not_started": 0,
        "in_progress": 0,
        "dev_complete": 0,
        "cutover_ready": 0,
        "in_hypercare": 0,
        "completed": 0
    }
    for app in apps:
        status = app.get("status", "not_started")
        if status in status_counts:
            status_counts[status] += 1
    
    # Applications by wave
    wave_counts = {
        "wave_1": 0,
        "wave_2": 0,
        "wave_3": 0,
        "wave_4": 0,
        "wave_5": 0
    }
    for app in apps:
        wave = app.get("wave")
        if wave and 1 <= wave <= 5:
            wave_counts[f"wave_{wave}"] += 1
    
    # Benchmark pass rate (excluding pending)
    non_pending_benchmarks = [b for b in benchmarks if b.get("result") != "pending"]
    pass_count = sum(1 for b in non_pending_benchmarks if b.get("result") == "pass")
    benchmark_pass_rate = (pass_count / len(non_pending_benchmarks) * 100) if non_pending_benchmarks else 0.0
    
    # Recent quality gates (5 most recent by decided_at)
    sorted_gates = sorted(
        quality_gates,
        key=lambda g: g.get("decided_at") or datetime.min,
        reverse=True
    )[:5]
    recent_gates = [_enrich_quality_gate(store, g.copy()) for g in sorted_gates]
    
    # Average test coverage
    coverage_values = []
    for app in apps:
        unit_cov = app.get("unit_test_coverage")
        int_cov = app.get("integration_test_coverage")
        if unit_cov is not None:
            coverage_values.append(unit_cov)
        if int_cov is not None:
            coverage_values.append(int_cov)
    avg_test_coverage = sum(coverage_values) / len(coverage_values) if coverage_values else 0.0
    
    return {
        "total_applications": total_applications,
        "applications_by_status": status_counts,
        "applications_by_wave": wave_counts,
        "benchmark_pass_rate": round(benchmark_pass_rate, 2),
        "recent_quality_gates": recent_gates,
        "avg_test_coverage": round(avg_test_coverage, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_APPLICATIONS]:
        return  # Already seeded
    
    # Create sample applications
    from src.schemas import ApplicationCreate
    
    app1_data = ApplicationCreate(
        name="Payment Processing Service",
        description="Core payment gateway handling credit card transactions",
        wave=1,
        java_version="11",
        target_python_version="3.11",
        repository_url="https://github.com/company/payment-service",
        team_lead="Sarah Chen",
        status="in_progress"
    )
    app1 = create_application(store, app1_data)
    if app1:
        app1["unit_test_coverage"] = 85.5
        app1["integration_test_coverage"] = 72.3
    
    app2_data = ApplicationCreate(
        name="User Authentication API",
        description="OAuth2 and JWT token management service",
        wave=1,
        java_version="17",
        target_python_version="3.11",
        repository_url="https://github.com/company/auth-api",
        team_lead="Michael Rodriguez",
        status="dev_complete"
    )
    app2 = create_application(store, app2_data)
    if app2:
        app2["unit_test_coverage"] = 92.1
        app2["integration_test_coverage"] = 88.7
    
    app3_data = ApplicationCreate(
        name="Inventory Management System",
        description="Real-time inventory tracking and warehouse management",
        wave=2,
        java_version="8",
        target_python_version="3.10",
        repository_url="https://github.com/company/inventory-mgmt",
        team_lead="Emily Watson",
        status="not_started"
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        name="Reporting Analytics Engine",
        description="Business intelligence and report generation service",
        wave=3,
        java_version="11",
        target_python_version="3.11",
        repository_url="https://github.com/company/analytics-engine",
        team_lead="David Kim",
        status="cutover_ready"
    )
    app4 = create_application(store, app4_data)
    if app4:
        app4["unit_test_coverage"] = 78.9
        app4["integration_test_coverage"] = 65.4
    
    app5_data = ApplicationCreate(
        name="Notification Service",
        description="Email, SMS, and push notification delivery system",
        wave=2,
        java_version="11",
        target_python_version="3.11",
        repository_url="https://github.com/company/notification-svc",
        team_lead="Lisa Park",
        status="completed"
    )
    app5 = create_application(store, app5_data)
    if app5:
        app5["unit_test_coverage"] = 95.2
        app5["integration_test_coverage"] = 91.8
    
    # Create sample benchmarks
    if app1:
        benchmark1 = BenchmarkCreate(
            application_id=app1["id"],
            test_type="load",
            java_response_time_p95=120.5,
            python_response_time_p95=135.2,
            java_throughput=1500.0,
            python_throughput=1480.0,
            java_error_rate=0.02,
            python_error_rate=0.03,
            notes="Initial load test comparison - Python within acceptable variance"
        )
        create_benchmark(store, benchmark1)
    
    if app2:
        benchmark2 = BenchmarkCreate(
            application_id=app2["id"],
            test_type="stress",
            java_response_time_p95=450.0,
            python_response_time_p95=420.0,
            java_throughput=800.0,
            python_throughput=820.0,
            java_error_rate=0.05,
            python_error_rate=0.04,
            notes="Python outperforming Java under stress conditions"
        )
        create_benchmark(store, benchmark2)
    
    if app4:
        benchmark3 = BenchmarkCreate(
            application_id=app4["id"],
            test_type="endurance",
            java_response_time_p95=200.0,
            python_response_time_p95=195.0,
            java_throughput=1200.0,
            python_throughput=1250.0,
            java_error_rate=0.01,
            python_error_rate=0.01,
            notes="72-hour endurance test completed successfully"
        )
        create_benchmark(store, benchmark3)
    
    if app5:
        benchmark4 = BenchmarkCreate(
            application_id=app5["id"],
            test_type="load",
            java_response_time_p95=85.0,
            python_response_time_p95=78.0,
            java_throughput=2000.0,
            python_throughput=2150.0,
            java_error_rate=0.01,
            python_error_rate=0.01,
            notes="Post-migration benchmark - exceeds all SLO targets"
        )
        create_benchmark(store, benchmark4)
    
    # Create sample quality gates
    if app1:
        gate1 = QualityGateCreate(
            application_id=app1["id"],
            gate_type="wave_readiness",
            decision="go",
            decided_by="Architecture Review Board",
            evidence_summary="Code analysis complete. Dependencies mapped. Team trained on Python 3.11 features.",
            blockers=None
        )
        create_quality_gate(store, gate1)
    
    if app2:
        gate2 = QualityGateCreate(
            application_id=app2["id"],
            gate_type="dev_completion",
            decision="go",
            decided_by="Tech Lead Committee",
            evidence_summary="All unit tests passing. Code coverage above 90%. Security scan clean.",
            blockers=None
        )
        create_quality_gate(store, gate2)
        
        gate3 = QualityGateCreate(
            application_id=app2["id"],
            gate_type="pre_cutover",
            decision="pending",
            decided_by="Operations Team",
            evidence_summary="Performance testing in progress. Monitoring dashboards configured.",
            blockers="Awaiting final load test results"
        )
        create_quality_gate(store, gate3)
    
    if app4:
        gate4 = QualityGateCreate(
            application_id=app4["id"],
            gate_type="pre_cutover",
            decision="go",
            decided_by="Release Management",
            evidence_summary="All benchmarks passing. Rollback plan documented. Team on standby.",
            blockers=None
        )
        create_quality_gate(store, gate4)
    
    if app5:
        gate5 = QualityGateCreate(
            application_id=app5["id"],
            gate_type="handover",
            decision="go",
            decided_by="Project Steering Committee",
            evidence_summary="30-day hypercare complete. No P1 incidents. Knowledge transfer to support team done.",
            blockers=None
        )
        create_quality_gate(store, gate5)