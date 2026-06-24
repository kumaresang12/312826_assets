import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    BenchmarkCreate,
    IncidentCreate, IncidentUpdate
)
from src.database import get_store

APPLICATIONS_COLLECTION = "applications"
BENCHMARKS_COLLECTION = "benchmarks"
INCIDENTS_COLLECTION = "incidents"

# Global counter for incident numbers
_incident_counter = 0


def _next_incident_number(store: dict[str, Any]) -> str:
    global _incident_counter
    _incident_counter += 1
    return f"INC-{_incident_counter:04d}"


def _compute_benchmark_status(benchmark_type: str, improvement_percentage: float) -> str:
    """Determine benchmark status based on type and improvement percentage."""
    if benchmark_type == "api_response":
        if improvement_percentage >= 15:
            return "passed"
        elif improvement_percentage >= -10:
            return "within_threshold"
        else:
            return "failed"
    elif benchmark_type == "batch_job":
        if improvement_percentage >= 30:
            return "passed"
        elif improvement_percentage >= -10:
            return "within_threshold"
        else:
            return "failed"
    else:
        # memory_usage, cpu_usage - use api_response thresholds as default
        if improvement_percentage >= 15:
            return "passed"
        elif improvement_percentage >= -10:
            return "within_threshold"
        else:
            return "failed"


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> Optional[dict]:
    # Check for unique name (case-insensitive)
    name_lower = data.name.lower()
    for app in store[APPLICATIONS_COLLECTION].values():
        if app["name"].lower() == name_lower:
            return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "description": data.description,
        "java_loc": data.java_loc,
        "python_loc": None,
        "status": "pending",
        "priority": data.priority,
        "target_completion_date": data.target_completion_date,
        "assigned_team": data.assigned_team,
        "test_coverage_target": data.test_coverage_target,
        "current_test_coverage": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS_COLLECTION].get(application_id)


def get_applications(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    priority: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())

    # Search by name or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by priority
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            return "" if isinstance(value, str) else datetime.min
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
        "total_pages": total_pages
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[Any]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    
    # Check for name uniqueness if name is being updated
    if "name" in update_data and update_data["name"]:
        name_lower = update_data["name"].lower()
        for app_id, app in store[APPLICATIONS_COLLECTION].items():
            if app_id != application_id and app["name"].lower() == name_lower:
                return "name_conflict"

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[APPLICATIONS_COLLECTION]:
        return False

    # Cascade delete benchmarks
    benchmarks_to_delete = [
        bid for bid, b in store[BENCHMARKS_COLLECTION].items()
        if b.get("application_id") == application_id
    ]
    for bid in benchmarks_to_delete:
        del store[BENCHMARKS_COLLECTION][bid]

    # Cascade delete incidents
    incidents_to_delete = [
        iid for iid, inc in store[INCIDENTS_COLLECTION].items()
        if inc.get("application_id") == application_id
    ]
    for iid in incidents_to_delete:
        del store[INCIDENTS_COLLECTION][iid]

    del store[APPLICATIONS_COLLECTION][application_id]
    return True


# Benchmark functions
def create_benchmark(store: dict[str, Any], data: BenchmarkCreate) -> dict:
    app = store[APPLICATIONS_COLLECTION].get(data.application_id)
    application_name = app["name"] if app else "Unknown"

    # Compute improvement percentage
    if data.java_baseline_ms > 0:
        improvement_percentage = ((data.java_baseline_ms - data.python_result_ms) / data.java_baseline_ms) * 100
    else:
        improvement_percentage = 0.0

    # Compute status
    status = _compute_benchmark_status(data.benchmark_type, improvement_percentage)

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "application_name": application_name,
        "benchmark_type": data.benchmark_type,
        "endpoint_or_job_name": data.endpoint_or_job_name,
        "java_baseline_ms": data.java_baseline_ms,
        "python_result_ms": data.python_result_ms,
        "improvement_percentage": round(improvement_percentage, 2),
        "status": status,
        "notes": data.notes,
        "created_at": now,
    }
    store[BENCHMARKS_COLLECTION][record_id] = record
    return record


def get_benchmark(store: dict[str, Any], benchmark_id: str) -> Optional[dict]:
    benchmark = store[BENCHMARKS_COLLECTION].get(benchmark_id)
    if not benchmark:
        return None
    
    # Ensure application_name is set
    app = store[APPLICATIONS_COLLECTION].get(benchmark.get("application_id"))
    benchmark["application_name"] = app["name"] if app else "Unknown"
    return benchmark


def get_benchmarks(
    store: dict[str, Any],
    application_id: str = None,
    benchmark_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[BENCHMARKS_COLLECTION].values())

    # Update application names
    for item in items:
        app = store[APPLICATIONS_COLLECTION].get(item.get("application_id"))
        item["application_name"] = app["name"] if app else "Unknown"

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Filter by benchmark_type
    if benchmark_type:
        items = [i for i in items if i.get("benchmark_type") == benchmark_type]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            if sort_by in ["created_at"]:
                return datetime.min
            elif sort_by == "improvement_percentage":
                return 0.0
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
        "total_pages": total_pages
    }


def get_benchmarks_for_application(store: dict[str, Any], application_id: str) -> dict:
    items = [
        b for b in store[BENCHMARKS_COLLECTION].values()
        if b.get("application_id") == application_id
    ]
    
    # Update application names
    for item in items:
        app = store[APPLICATIONS_COLLECTION].get(item.get("application_id"))
        item["application_name"] = app["name"] if app else "Unknown"

    return {"items": items}


def delete_benchmark(store: dict[str, Any], benchmark_id: str) -> bool:
    if benchmark_id not in store[BENCHMARKS_COLLECTION]:
        return False
    del store[BENCHMARKS_COLLECTION][benchmark_id]
    return True


# Incident functions
def create_incident(store: dict[str, Any], data: IncidentCreate) -> dict:
    app = store[APPLICATIONS_COLLECTION].get(data.application_id)
    application_name = app["name"] if app else "Unknown"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    incident_number = _next_incident_number(store)
    
    record = {
        "id": record_id,
        "incident_number": incident_number,
        "application_id": data.application_id,
        "application_name": application_name,
        "title": data.title,
        "description": data.description,
        "severity": data.severity,
        "status": "open",
        "reported_by": data.reported_by,
        "assigned_to": None,
        "resolution_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[INCIDENTS_COLLECTION][record_id] = record
    return record


def get_incident(store: dict[str, Any], incident_id: str) -> Optional[dict]:
    incident = store[INCIDENTS_COLLECTION].get(incident_id)
    if not incident:
        return None
    
    # Ensure application_name is set
    app = store[APPLICATIONS_COLLECTION].get(incident.get("application_id"))
    incident["application_name"] = app["name"] if app else "Unknown"
    return incident


def get_incidents(
    store: dict[str, Any],
    application_id: str = None,
    severity: str = None,
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[INCIDENTS_COLLECTION].values())

    # Update application names
    for item in items:
        app = store[APPLICATIONS_COLLECTION].get(item.get("application_id"))
        item["application_name"] = app["name"] if app else "Unknown"

    # Search by title or description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("title", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]

    # Filter by severity
    if severity:
        items = [i for i in items if i.get("severity") == severity]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = (order == "desc")
    
    def get_sort_key(item):
        value = item.get(sort_by)
        if value is None:
            if sort_by in ["created_at"]:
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
        "total_pages": total_pages
    }


def update_incident(store: dict[str, Any], incident_id: str, data: IncidentUpdate) -> Optional[dict]:
    record = store[INCIDENTS_COLLECTION].get(incident_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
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
    applications = list(store[APPLICATIONS_COLLECTION].values())
    benchmarks = list(store[BENCHMARKS_COLLECTION].values())
    incidents = list(store[INCIDENTS_COLLECTION].values())

    total_applications = len(applications)

    # Applications by status
    applications_by_status = {
        "pending": 0,
        "in_progress": 0,
        "testing": 0,
        "deployed": 0,
        "rolled_back": 0
    }
    for app in applications:
        status = app.get("status")
        if status in applications_by_status:
            applications_by_status[status] += 1

    # Average test coverage
    coverages = [
        app.get("current_test_coverage")
        for app in applications
        if app.get("current_test_coverage") is not None
    ]
    avg_test_coverage = sum(coverages) / len(coverages) if coverages else 0.0

    # Benchmark stats
    total_benchmarks = len(benchmarks)
    passed_benchmarks = sum(1 for b in benchmarks if b.get("status") == "passed")
    benchmarks_passed_percentage = (passed_benchmarks / total_benchmarks * 100) if total_benchmarks > 0 else 0.0

    # Incident stats
    open_incidents = sum(
        1 for inc in incidents
        if inc.get("status") in ["open", "investigating"]
    )
    critical_incidents = sum(
        1 for inc in incidents
        if inc.get("severity") == "critical" and inc.get("status") in ["open", "investigating"]
    )

    return {
        "total_applications": total_applications,
        "applications_by_status": applications_by_status,
        "avg_test_coverage": round(avg_test_coverage, 2),
        "total_benchmarks": total_benchmarks,
        "benchmarks_passed_percentage": round(benchmarks_passed_percentage, 2),
        "open_incidents": open_incidents,
        "critical_incidents": critical_incidents
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    global _incident_counter
    store = get_store()
    
    if store[APPLICATIONS_COLLECTION]:
        return  # Already seeded

    # Create sample applications
    from src.schemas import ApplicationCreate, BenchmarkCreate, IncidentCreate
    
    app1_data = ApplicationCreate(
        name="Payment Gateway Service",
        description="Core payment processing service handling credit card transactions",
        java_loc=45000,
        priority="critical",
        target_completion_date=date.today() + timedelta(days=90),
        assigned_team="Platform Team",
        test_coverage_target=90.0
    )
    app1 = create_application(store, app1_data)
    
    # Update app1 with progress
    app1["status"] = "in_progress"
    app1["python_loc"] = 32000
    app1["current_test_coverage"] = 72.5

    app2_data = ApplicationCreate(
        name="User Authentication Service",
        description="OAuth2 and JWT token management service",
        java_loc=28000,
        priority="high",
        target_completion_date=date.today() + timedelta(days=60),
        assigned_team="Security Team",
        test_coverage_target=95.0
    )
    app2 = create_application(store, app2_data)
    
    app2["status"] = "testing"
    app2["python_loc"] = 25500
    app2["current_test_coverage"] = 88.3

    app3_data = ApplicationCreate(
        name="Inventory Management System",
        description="Warehouse inventory tracking and reporting system",
        java_loc=62000,
        priority="medium",
        target_completion_date=date.today() + timedelta(days=120),
        assigned_team="Logistics Team",
        test_coverage_target=85.0
    )
    app3 = create_application(store, app3_data)
    
    app3["status"] = "pending"

    app4_data = ApplicationCreate(
        name="Email Notification Service",
        description="Transactional email delivery and templating service",
        java_loc=15000,
        priority="low",
        target_completion_date=date.today() + timedelta(days=45),
        assigned_team="Communications Team",
        test_coverage_target=80.0
    )
    app4 = create_application(store, app4_data)
    
    app4["status"] = "deployed"
    app4["python_loc"] = 12800
    app4["current_test_coverage"] = 92.1

    app5_data = ApplicationCreate(
        name="Report Generation Engine",
        description="Batch processing for financial and operational reports",
        java_loc=38000,
        priority="high",
        target_completion_date=date.today() + timedelta(days=75),
        assigned_team="Data Team",
        test_coverage_target=85.0
    )
    app5 = create_application(store, app5_data)
    
    app5["status"] = "in_progress"
    app5["python_loc"] = 18000
    app5["current_test_coverage"] = 65.0

    # Create sample benchmarks
    benchmark1_data = BenchmarkCreate(
        application_id=app1["id"],
        benchmark_type="api_response",
        endpoint_or_job_name="POST /api/v1/payments/process",
        java_baseline_ms=450.0,
        python_result_ms=320.0,
        notes="Async processing with FastAPI shows significant improvement"
    )
    create_benchmark(store, benchmark1_data)

    benchmark2_data = BenchmarkCreate(
        application_id=app2["id"],
        benchmark_type="api_response",
        endpoint_or_job_name="POST /api/v1/auth/token",
        java_baseline_ms=180.0,
        python_result_ms=145.0,
        notes="JWT generation slightly faster in Python"
    )
    create_benchmark(store, benchmark2_data)

    benchmark3_data = BenchmarkCreate(
        application_id=app4["id"],
        benchmark_type="batch_job",
        endpoint_or_job_name="Daily Email Campaign Processor",
        java_baseline_ms=45000.0,
        python_result_ms=28000.0,
        notes="Python async batch processing shows excellent results"
    )
    create_benchmark(store, benchmark3_data)

    benchmark4_data = BenchmarkCreate(
        application_id=app5["id"],
        benchmark_type="batch_job",
        endpoint_or_job_name="Monthly Financial Report Generator",
        java_baseline_ms=120000.0,
        python_result_ms=95000.0,
        notes="Pandas significantly faster for data aggregation"
    )
    create_benchmark(store, benchmark4_data)

    benchmark5_data = BenchmarkCreate(
        application_id=app1["id"],
        benchmark_type="memory_usage",
        endpoint_or_job_name="Payment Service Container",
        java_baseline_ms=2048.0,
        python_result_ms=1536.0,
        notes="Memory measured in MB - Python container uses 25% less memory"
    )
    create_benchmark(store, benchmark5_data)

    # Create sample incidents
    incident1_data = IncidentCreate(
        application_id=app1["id"],
        title="Connection pool exhaustion during load test",
        description="Payment service experienced connection pool exhaustion when testing with 500 concurrent users. Need to tune connection pool settings.",
        severity="high",
        reported_by="John Smith"
    )
    inc1 = create_incident(store, incident1_data)
    inc1["status"] = "investigating"
    inc1["assigned_to"] = "Maria Garcia"

    incident2_data = IncidentCreate(
        application_id=app2["id"],
        title="JWT token validation performance regression",
        description="Token validation taking 20% longer than Java baseline in certain edge cases with complex permissions",
        severity="medium",
        reported_by="Sarah Chen"
    )
    inc2 = create_incident(store, incident2_data)
    inc2["status"] = "open"

    incident3_data = IncidentCreate(
        application_id=app4["id"],
        title="Email template rendering issue",
        description="Some HTML templates with complex nested structures not rendering correctly",
        severity="low",
        reported_by="Mike Johnson"
    )
    inc3 = create_incident(store, incident3_data)
    inc3["status"] = "resolved"
    inc3["assigned_to"] = "Emily Wilson"
    inc3["resolution_notes"] = "Fixed Jinja2 template escaping logic"

    incident4_data = IncidentCreate(
        application_id=app5["id"],
        title="Critical: Report data corruption in edge case",
        description="Financial reports showing incorrect totals when date range spans fiscal year boundary",
        severity="critical",
        reported_by="David Brown"
    )
    inc4 = create_incident(store, incident4_data)
    inc4["status"] = "open"
    inc4["assigned_to"] = "Alex Turner"