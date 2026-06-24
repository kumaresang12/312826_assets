import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    WaveCreate, WaveUpdate,
    ApplicationCreate, ApplicationUpdate,
    QualityMetricCreate, QualityMetricUpdate,
)
from src.database import get_store


# Wave functions
def create_wave(store: dict[str, Any], data: WaveCreate) -> dict:
    # Validate end_date >= start_date
    if data.end_date < data.start_date:
        return {"error": "validation_error", "message": "end_date must be >= start_date"}
    
    # Check sequence_number uniqueness
    for wave in store["waves"].values():
        if wave["sequence_number"] == data.sequence_number:
            return {"error": "validation_error", "message": "sequence_number must be unique"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "planned",
        "created_at": now,
        "updated_at": now,
    }
    store["waves"][record_id] = record
    
    # Add computed field
    return _enrich_wave(store, record)


def get_waves(
    store: dict[str, Any],
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "sequence_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["waves"].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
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
    
    # Enrich with computed fields
    enriched = [_enrich_wave(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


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
    
    # Validate date constraints if dates are being updated
    new_start = updates.get("start_date", record["start_date"])
    new_end = updates.get("end_date", record["end_date"])
    if new_end < new_start:
        return {"error": "validation_error", "message": "end_date must be >= start_date"}
    
    # Check sequence_number uniqueness if being updated
    if "sequence_number" in updates:
        for other_id, wave in store["waves"].items():
            if other_id != wave_id and wave["sequence_number"] == updates["sequence_number"]:
                return {"error": "validation_error", "message": "sequence_number must be unique"}
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_wave(store, record)


def delete_wave(store: dict[str, Any], wave_id: str) -> bool:
    if wave_id not in store["waves"]:
        return False
    
    # Cascade delete applications and their quality metrics
    app_ids_to_delete = [
        app_id for app_id, app in store["applications"].items()
        if app.get("wave_id") == wave_id
    ]
    
    for app_id in app_ids_to_delete:
        # Delete quality metrics for this application
        metric_ids_to_delete = [
            m_id for m_id, metric in store["quality_metrics"].items()
            if metric.get("application_id") == app_id
        ]
        for m_id in metric_ids_to_delete:
            del store["quality_metrics"][m_id]
        
        del store["applications"][app_id]
    
    del store["waves"][wave_id]
    return True


def _enrich_wave(store: dict[str, Any], wave: dict) -> dict:
    """Add computed fields to wave."""
    application_count = sum(
        1 for app in store["applications"].values()
        if app.get("wave_id") == wave["id"]
    )
    return {**wave, "application_count": application_count}


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    # Validate wave exists
    if data.wave_id not in store["waves"]:
        return {"error": "not_found", "message": "Wave not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "test_coverage": None,
        "performance_variance": None,
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    
    return _enrich_application(store, record)


def get_applications(
    store: dict[str, Any],
    wave_id: Optional[str] = None,
    status: Optional[str] = None,
    complexity: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["applications"].values())
    
    # Filter by wave_id
    if wave_id:
        items = [i for i in items if i.get("wave_id") == wave_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by complexity
    if complexity:
        items = [i for i in items if i.get("complexity") == complexity]
    
    # Search in name and description
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "")).lower()
        ]
    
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
    
    # Enrich with computed fields
    enriched = [_enrich_application(store, i) for i in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    return _enrich_application(store, record)


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    # Validate wave exists if being updated
    if "wave_id" in updates and updates["wave_id"] not in store["waves"]:
        return {"error": "not_found", "message": "Wave not found"}
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_application(store, record)


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store["applications"]:
        return False
    
    # Cascade delete quality metrics
    metric_ids_to_delete = [
        m_id for m_id, metric in store["quality_metrics"].items()
        if metric.get("application_id") == application_id
    ]
    for m_id in metric_ids_to_delete:
        del store["quality_metrics"][m_id]
    
    del store["applications"][application_id]
    return True


def _compute_quality_gate_passed(app: dict) -> Optional[bool]:
    """
    Compute quality_gate_passed:
    TRUE if test_coverage >= 85 AND performance_variance is NULL or BETWEEN -15 AND 15
    """
    test_coverage = app.get("test_coverage")
    performance_variance = app.get("performance_variance")
    
    if test_coverage is None:
        return None
    
    coverage_ok = test_coverage >= 85
    variance_ok = performance_variance is None or (-15 <= performance_variance <= 15)
    
    return coverage_ok and variance_ok


def _enrich_application(store: dict[str, Any], app: dict) -> dict:
    """Add computed fields to application."""
    wave = store["waves"].get(app.get("wave_id"))
    wave_name = wave["name"] if wave else None
    quality_gate_passed = _compute_quality_gate_passed(app)
    
    return {
        **app,
        "wave_name": wave_name,
        "quality_gate_passed": quality_gate_passed,
    }


# Quality Metric functions
def create_quality_metric(store: dict[str, Any], data: QualityMetricCreate) -> dict:
    # Validate application exists
    if data.application_id not in store["applications"]:
        return {"error": "not_found", "message": "Application not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["quality_metrics"][record_id] = record
    
    return _enrich_quality_metric(store, record)


def get_quality_metrics(
    store: dict[str, Any],
    application_id: Optional[str] = None,
    gate_status: Optional[str] = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["quality_metrics"].values())
    
    # Filter by application_id
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    # Enrich all items first to compute gate_status
    enriched_items = [_enrich_quality_metric(store, i) for i in items]
    
    # Filter by gate_status
    if gate_status:
        enriched_items = [i for i in enriched_items if i.get("gate_status") == gate_status]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    enriched_items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def get_quality_metric(store: dict[str, Any], metric_id: str) -> Optional[dict]:
    record = store["quality_metrics"].get(metric_id)
    if not record:
        return None
    return _enrich_quality_metric(store, record)


def update_quality_metric(store: dict[str, Any], metric_id: str, data: QualityMetricUpdate) -> Optional[dict]:
    record = store["quality_metrics"].get(metric_id)
    if not record:
        return None
    
    updates = data.model_dump(exclude_unset=True)
    
    for field, value in updates.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_quality_metric(store, record)


def delete_quality_metric(store: dict[str, Any], metric_id: str) -> bool:
    if metric_id not in store["quality_metrics"]:
        return False
    del store["quality_metrics"][metric_id]
    return True


def _compute_gate_status(metric: dict) -> str:
    """
    Compute gate_status:
    - "passed" if test_coverage >= 85 AND critical_defects = 0 AND 
      (security_issues IS NULL OR security_issues = 0) AND
      (performance_variance IS NULL OR BETWEEN -15 AND 15)
    - "failed" if any hard gate fails
    - "pending" otherwise
    """
    test_coverage = metric.get("test_coverage", 0)
    critical_defects = metric.get("critical_defects", 0)
    security_issues = metric.get("security_issues")
    performance_variance = metric.get("performance_variance")
    
    # Hard gate failures
    if test_coverage < 85:
        return "failed"
    if critical_defects > 0:
        return "failed"
    if security_issues is not None and security_issues > 0:
        return "failed"
    if performance_variance is not None and (performance_variance < -15 or performance_variance > 15):
        return "failed"
    
    # All gates passed
    return "passed"


def _enrich_quality_metric(store: dict[str, Any], metric: dict) -> dict:
    """Add computed fields to quality metric."""
    app = store["applications"].get(metric.get("application_id"))
    application_name = app["name"] if app else None
    gate_status = _compute_gate_status(metric)
    
    return {
        **metric,
        "application_name": application_name,
        "gate_status": gate_status,
    }


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    waves = list(store["waves"].values())
    applications = list(store["applications"].values())
    quality_metrics = list(store["quality_metrics"].values())
    
    total_waves = len(waves)
    waves_in_progress = sum(1 for w in waves if w.get("status") == "in_progress")
    waves_completed = sum(1 for w in waves if w.get("status") == "completed")
    
    total_applications = len(applications)
    applications_completed = sum(1 for a in applications if a.get("status") == "completed")
    applications_in_progress = sum(1 for a in applications if a.get("status") == "in_progress")
    applications_failed = sum(1 for a in applications if a.get("status") == "failed")
    
    # Calculate averages
    coverages = [a.get("test_coverage") for a in applications if a.get("test_coverage") is not None]
    variances = [a.get("performance_variance") for a in applications if a.get("performance_variance") is not None]
    
    average_test_coverage = sum(coverages) / len(coverages) if coverages else None
    average_performance_variance = sum(variances) / len(variances) if variances else None
    
    # Count quality gates
    quality_gates_passed = 0
    quality_gates_failed = 0
    for metric in quality_metrics:
        status = _compute_gate_status(metric)
        if status == "passed":
            quality_gates_passed += 1
        elif status == "failed":
            quality_gates_failed += 1
    
    return {
        "total_waves": total_waves,
        "waves_in_progress": waves_in_progress,
        "waves_completed": waves_completed,
        "total_applications": total_applications,
        "applications_completed": applications_completed,
        "applications_in_progress": applications_in_progress,
        "applications_failed": applications_failed,
        "average_test_coverage": average_test_coverage,
        "average_performance_variance": average_performance_variance,
        "quality_gates_passed": quality_gates_passed,
        "quality_gates_failed": quality_gates_failed,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["waves"]:
        return  # Already seeded
    
    today = date.today()
    
    # Create waves
    wave1_id = str(uuid.uuid4())
    wave2_id = str(uuid.uuid4())
    wave3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store["waves"][wave1_id] = {
        "id": wave1_id,
        "name": "Foundation Wave",
        "description": "Core utilities and logging libraries migration",
        "sequence_number": 1,
        "start_date": today - timedelta(days=60),
        "end_date": today - timedelta(days=30),
        "status": "completed",
        "entry_criteria": "All dependencies documented",
        "exit_criteria": "100% test coverage, all integration tests passing",
        "created_at": now,
        "updated_at": now,
    }
    
    store["waves"][wave2_id] = {
        "id": wave2_id,
        "name": "Data Processing Wave",
        "description": "Data processing and ETL pipeline migration",
        "sequence_number": 2,
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=30),
        "status": "in_progress",
        "entry_criteria": "Foundation Wave completed",
        "exit_criteria": "Performance within 10% of C++ baseline",
        "created_at": now,
        "updated_at": now,
    }
    
    store["waves"][wave3_id] = {
        "id": wave3_id,
        "name": "API Services Wave",
        "description": "REST API and microservices migration",
        "sequence_number": 3,
        "start_date": today + timedelta(days=30),
        "end_date": today + timedelta(days=90),
        "status": "planned",
        "entry_criteria": "Data Processing Wave at 80% completion",
        "exit_criteria": "All API contracts validated, latency within SLA",
        "created_at": now,
        "updated_at": now,
    }
    
    # Create applications
    app1_id = str(uuid.uuid4())
    app2_id = str(uuid.uuid4())
    app3_id = str(uuid.uuid4())
    app4_id = str(uuid.uuid4())
    
    store["applications"][app1_id] = {
        "id": app1_id,
        "name": "LoggingFramework",
        "description": "Core logging and monitoring framework",
        "wave_id": wave1_id,
        "complexity": "medium",
        "cpp_lines_of_code": 15000,
        "status": "completed",
        "dependencies": "None",
        "owner": "Platform Team",
        "test_coverage": 92.5,
        "performance_variance": -3.2,
        "created_at": now,
        "updated_at": now,
    }
    
    store["applications"][app2_id] = {
        "id": app2_id,
        "name": "DataTransformer",
        "description": "ETL data transformation engine",
        "wave_id": wave2_id,
        "complexity": "high",
        "cpp_lines_of_code": 45000,
        "status": "in_progress",
        "dependencies": "LoggingFramework",
        "owner": "Data Engineering",
        "test_coverage": 78.3,
        "performance_variance": -8.5,
        "created_at": now,
        "updated_at": now,
    }
    
    store["applications"][app3_id] = {
        "id": app3_id,
        "name": "StreamProcessor",
        "description": "Real-time stream processing component",
        "wave_id": wave2_id,
        "complexity": "critical",
        "cpp_lines_of_code": 68000,
        "status": "testing",
        "dependencies": "LoggingFramework, DataTransformer",
        "owner": "Streaming Team",
        "test_coverage": 85.0,
        "performance_variance": -12.1,
        "created_at": now,
        "updated_at": now,
    }
    
    store["applications"][app4_id] = {
        "id": app4_id,
        "name": "APIGateway",
        "description": "Central API gateway service",
        "wave_id": wave3_id,
        "complexity": "high",
        "cpp_lines_of_code": 32000,
        "status": "pending",
        "dependencies": "LoggingFramework",
        "owner": "API Team",
        "test_coverage": None,
        "performance_variance": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Create quality metrics
    metric1_id = str(uuid.uuid4())
    metric2_id = str(uuid.uuid4())
    metric3_id = str(uuid.uuid4())
    
    store["quality_metrics"][metric1_id] = {
        "id": metric1_id,
        "application_id": app1_id,
        "test_coverage": 92.5,
        "critical_defects": 0,
        "high_defects": 2,
        "performance_variance": -3.2,
        "cyclomatic_complexity": 12.5,
        "linting_score": 9.2,
        "security_issues": 0,
        "notes": "Final quality gate assessment - all metrics within acceptable ranges",
        "recorded_at": now - timedelta(days=35),
        "created_at": now - timedelta(days=35),
        "updated_at": now - timedelta(days=35),
    }
    
    store["quality_metrics"][metric2_id] = {
        "id": metric2_id,
        "application_id": app2_id,
        "test_coverage": 78.3,
        "critical_defects": 1,
        "high_defects": 5,
        "performance_variance": -8.5,
        "cyclomatic_complexity": 18.7,
        "linting_score": 7.8,
        "security_issues": 0,
        "notes": "Coverage needs improvement, critical defect in edge case handling",
        "recorded_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    store["quality_metrics"][metric3_id] = {
        "id": metric3_id,
        "application_id": app3_id,
        "test_coverage": 85.0,
        "critical_defects": 0,
        "high_defects": 3,
        "performance_variance": -12.1,
        "cyclomatic_complexity": 22.3,
        "linting_score": 8.5,
        "security_issues": 0,
        "notes": "Coverage meets threshold, performance slightly under target",
        "recorded_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }