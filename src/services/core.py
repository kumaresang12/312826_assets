"""Core business logic and in-memory CRUD operations."""
import uuid
import re
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import JobCreate, JobUpdate


_JOBS = "jobs"
_EXECUTIONS = "executions"
_METRICS = "metrics"

# Execution counter for generating sequential execution numbers
_execution_counter = 0


def _validate_cron(cron_expression: str) -> bool:
    """Basic cron expression validation."""
    parts = cron_expression.strip().split()
    if len(parts) < 5 or len(parts) > 6:
        return False
    return True


def _compute_next_run(cron_expression: str) -> datetime:
    """Compute next run time from cron expression (simplified)."""
    return datetime.utcnow() + timedelta(hours=1)


def _next_execution_number(store: dict[str, Any]) -> str:
    """Generate next execution number."""
    global _execution_counter
    _execution_counter += 1
    return f"EXE-{_execution_counter:06d}"


# Job functions
def create_job(store: dict[str, Any], data: JobCreate) -> Optional[dict]:
    """Create a new job configuration."""
    # Check for duplicate name
    for job in store[_JOBS].values():
        if job["name"].lower() == data.name.lower():
            return None

    if not _validate_cron(data.schedule_cron):
        return None

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_run_at": None,
        "next_run_at": _compute_next_run(data.schedule_cron),
        "created_at": now,
        "updated_at": now,
    }
    store[_JOBS][record_id] = record
    return record


def get_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    """Get a single job by ID."""
    return store[_JOBS].get(job_id)


def get_jobs(
    store: dict[str, Any],
    search: Optional[str] = None,
    job_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of jobs with filtering."""
    items = list(store[_JOBS].values())

    # Search filter
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("description", "") or "").lower()
        ]

    # Job type filter
    if job_type:
        items = [i for i in items if i.get("job_type") == job_type]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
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


def update_job(store: dict[str, Any], job_id: str, data: JobUpdate) -> Optional[Any]:
    """Update an existing job."""
    record = store[_JOBS].get(job_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)

    # Check for duplicate name if name is being updated
    if "name" in update_data:
        for job in store[_JOBS].values():
            if job["id"] != job_id and job["name"].lower() == update_data["name"].lower():
                return "duplicate"

    # Validate cron if being updated
    if "schedule_cron" in update_data:
        if not _validate_cron(update_data["schedule_cron"]):
            return None
        record["next_run_at"] = _compute_next_run(update_data["schedule_cron"])

    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_job(store: dict[str, Any], job_id: str) -> bool:
    """Delete a job and cascade delete executions and metrics."""
    if job_id not in store[_JOBS]:
        return False

    # Delete related executions
    execution_ids_to_delete = [
        exec_id for exec_id, execution in store[_EXECUTIONS].items()
        if execution.get("job_id") == job_id
    ]
    for exec_id in execution_ids_to_delete:
        del store[_EXECUTIONS][exec_id]

    # Delete related metrics
    metric_ids_to_delete = [
        metric_id for metric_id, metric in store[_METRICS].items()
        if metric.get("job_id") == job_id
    ]
    for metric_id in metric_ids_to_delete:
        del store[_METRICS][metric_id]

    del store[_JOBS][job_id]
    return True


def trigger_job(
    store: dict[str, Any],
    job_id: str,
    parameters: Optional[dict[str, Any]] = None,
) -> Optional[Any]:
    """Trigger a job execution."""
    job = store[_JOBS].get(job_id)
    if not job:
        return None

    if job.get("status") != "active":
        return "inactive"

    execution_id = str(uuid.uuid4())
    now = datetime.utcnow()

    execution = {
        "id": execution_id,
        "job_id": job_id,
        "job_name": job["name"],
        "execution_number": _next_execution_number(store),
        "status": "pending",
        "trigger_type": "manual",
        "started_at": now,
        "completed_at": None,
        "duration_seconds": None,
        "records_processed": None,
        "error_message": None,
        "runtime_parameters": parameters,
        "peak_memory_gb": None,
        "avg_cpu_percent": None,
        "throughput_records_per_sec": None,
        "worker_count": None,
        "logs": [],
        "created_at": now,
        "updated_at": now,
    }

    store[_EXECUTIONS][execution_id] = execution

    # Update job's last_run_at
    job["last_run_at"] = now
    job["updated_at"] = now

    return execution


# Execution functions
def get_execution(store: dict[str, Any], execution_id: str) -> Optional[dict]:
    """Get a single execution by ID."""
    return store[_EXECUTIONS].get(execution_id)


def get_executions(
    store: dict[str, Any],
    job_id: Optional[str] = None,
    status: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    sort_by: str = "started_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of executions with filtering."""
    items = list(store[_EXECUTIONS].values())

    # Job ID filter
    if job_id:
        items = [i for i in items if i.get("job_id") == job_id]

    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]

    # Date range filters
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
            items = [
                i for i in items
                if i.get("started_at") and i.get("started_at") >= start_dt
            ]
        except ValueError:
            pass

    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            items = [
                i for i in items
                if i.get("started_at") and i.get("started_at") <= end_dt
            ]
        except ValueError:
            pass

    # Sort
    reverse = order == "desc"

    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(sort_by, str) else 0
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def cancel_execution(store: dict[str, Any], execution_id: str) -> Optional[Any]:
    """Cancel a running or pending execution."""
    execution = store[_EXECUTIONS].get(execution_id)
    if not execution:
        return None

    if execution["status"] not in ["pending", "running"]:
        return "invalid_status"

    now = datetime.utcnow()
    execution["status"] = "cancelled"
    execution["completed_at"] = now
    execution["updated_at"] = now

    if execution.get("started_at"):
        duration = (now - execution["started_at"]).total_seconds()
        execution["duration_seconds"] = int(duration)

    return execution


# Metric functions
def get_metrics(
    store: dict[str, Any],
    job_id: Optional[str] = None,
    metric_type: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get paginated list of metrics with filtering."""
    items = list(store[_METRICS].values())

    # Job ID filter
    if job_id:
        items = [i for i in items if i.get("job_id") == job_id]

    # Metric type filter
    if metric_type:
        items = [i for i in items if i.get("metric_type") == metric_type]

    # Date range filters
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date)
            items = [
                i for i in items
                if i.get("recorded_at") and i.get("recorded_at") >= start_dt
            ]
        except ValueError:
            pass

    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date)
            end_dt = end_dt.replace(hour=23, minute=59, second=59)
            items = [
                i for i in items
                if i.get("recorded_at") and i.get("recorded_at") <= end_dt
            ]
        except ValueError:
            pass

    # Sort by recorded_at descending by default
    items.sort(key=lambda i: i.get("recorded_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_metrics_summary(store: dict[str, Any], period: str = "week") -> dict:
    """Get aggregated metrics summary."""
    now = datetime.utcnow()

    # Calculate period start date
    if period == "day":
        period_start = now - timedelta(days=1)
    elif period == "week":
        period_start = now - timedelta(weeks=1)
    else:  # month
        period_start = now - timedelta(days=30)

    # Count jobs
    jobs = list(store[_JOBS].values())
    total_jobs = len(jobs)
    active_jobs = len([j for j in jobs if j.get("status") == "active"])

    # Count executions within period
    executions = [
        e for e in store[_EXECUTIONS].values()
        if e.get("created_at") and e.get("created_at") >= period_start
    ]
    total_executions = len(executions)
    successful_executions = len([e for e in executions if e.get("status") == "completed"])
    failed_executions = len([e for e in executions if e.get("status") == "failed"])

    # Calculate success rate
    success_rate = 0.0
    if total_executions > 0:
        success_rate = (successful_executions / total_executions) * 100

    # Calculate metric variances
    metrics = [
        m for m in store[_METRICS].values()
        if m.get("recorded_at") and m.get("recorded_at") >= period_start
    ]

    throughput_variances = [
        m.get("variance_percent", 0) for m in metrics
        if m.get("metric_type") == "throughput" and m.get("variance_percent") is not None
    ]
    latency_variances = [
        m.get("variance_percent", 0) for m in metrics
        if m.get("metric_type") == "latency" and m.get("variance_percent") is not None
    ]
    memory_variances = [
        m.get("variance_percent", 0) for m in metrics
        if m.get("metric_type") == "memory" and m.get("variance_percent") is not None
    ]

    avg_throughput_parity = sum(throughput_variances) / len(throughput_variances) if throughput_variances else 0.0
    avg_latency_variance = sum(latency_variances) / len(latency_variances) if latency_variances else 0.0
    avg_memory_overhead = sum(memory_variances) / len(memory_variances) if memory_variances else 0.0

    return {
        "total_jobs": total_jobs,
        "active_jobs": active_jobs,
        "total_executions": total_executions,
        "successful_executions": successful_executions,
        "failed_executions": failed_executions,
        "success_rate_percent": round(success_rate, 2),
        "avg_throughput_parity_percent": round(avg_throughput_parity, 2),
        "avg_latency_variance_percent": round(avg_latency_variance, 2),
        "avg_memory_overhead_percent": round(avg_memory_overhead, 2),
        "period": period,
    }


def _create_metric(
    store: dict[str, Any],
    execution_id: str,
    job_id: str,
    job_name: str,
    metric_type: str,
    value: float,
    unit: str,
    baseline_value: Optional[float] = None,
) -> dict:
    """Create a metric record."""
    metric_id = str(uuid.uuid4())
    now = datetime.utcnow()

    variance_percent = None
    if baseline_value and baseline_value != 0:
        variance_percent = round(((value - baseline_value) / baseline_value) * 100, 2)

    metric = {
        "id": metric_id,
        "execution_id": execution_id,
        "job_id": job_id,
        "job_name": job_name,
        "metric_type": metric_type,
        "value": value,
        "unit": unit,
        "baseline_value": baseline_value,
        "variance_percent": variance_percent,
        "recorded_at": now,
        "created_at": now,
    }

    store[_METRICS][metric_id] = metric
    return metric


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    global _execution_counter
    store = get_store()

    if store[_JOBS]:
        return  # Already seeded

    now = datetime.utcnow()

    # Create sample jobs
    job1_id = str(uuid.uuid4())
    job1 = {
        "id": job1_id,
        "name": "Daily Sales ETL",
        "description": "Extract, transform, and load daily sales data from multiple sources",
        "job_type": "ETL",
        "schedule_cron": "0 2 * * *",
        "timeout_minutes": 120,
        "max_retries": 3,
        "parallelism": 8,
        "memory_limit_gb": 32,
        "configuration": {"source": "sales_db", "target": "data_warehouse"},
        "status": "active",
        "last_run_at": now - timedelta(hours=22),
        "next_run_at": now + timedelta(hours=2),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(hours=22),
    }
    store[_JOBS][job1_id] = job1

    job2_id = str(uuid.uuid4())
    job2 = {
        "id": job2_id,
        "name": "Weekly Revenue Aggregation",
        "description": "Aggregate revenue metrics across all regions for weekly reporting",
        "job_type": "AGGREGATION",
        "schedule_cron": "0 6 * * 0",
        "timeout_minutes": 180,
        "max_retries": 2,
        "parallelism": 16,
        "memory_limit_gb": 64,
        "configuration": {"regions": ["NA", "EU", "APAC"], "granularity": "weekly"},
        "status": "active",
        "last_run_at": now - timedelta(days=5),
        "next_run_at": now + timedelta(days=2),
        "created_at": now - timedelta(days=60),
        "updated_at": now - timedelta(days=5),
    }
    store[_JOBS][job2_id] = job2

    job3_id = str(uuid.uuid4())
    job3 = {
        "id": job3_id,
        "name": "Customer Behavior Analytics",
        "description": "Analyze customer purchasing patterns and generate insights",
        "job_type": "ANALYTICS",
        "schedule_cron": "0 4 * * *",
        "timeout_minutes": 240,
        "max_retries": 1,
        "parallelism": 24,
        "memory_limit_gb": 128,
        "configuration": {"model": "clustering", "features": ["purchase_history", "demographics"]},
        "status": "active",
        "last_run_at": now - timedelta(hours=20),
        "next_run_at": now + timedelta(hours=4),
        "created_at": now - timedelta(days=15),
        "updated_at": now - timedelta(hours=20),
    }
    store[_JOBS][job3_id] = job3

    job4_id = str(uuid.uuid4())
    job4 = {
        "id": job4_id,
        "name": "Legacy Data Migration",
        "description": "Migrate historical data from legacy systems",
        "job_type": "ETL",
        "schedule_cron": "0 0 1 * *",
        "timeout_minutes": 480,
        "max_retries": 5,
        "parallelism": 4,
        "memory_limit_gb": 16,
        "configuration": {"source_system": "legacy_crm", "batch_size": 10000},
        "status": "inactive",
        "last_run_at": now - timedelta(days=35),
        "next_run_at": None,
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=35),
    }
    store[_JOBS][job4_id] = job4

    # Create sample executions
    _execution_counter = 0

    exec1_id = str(uuid.uuid4())
    _execution_counter += 1
    exec1 = {
        "id": exec1_id,
        "job_id": job1_id,
        "job_name": "Daily Sales ETL",
        "execution_number": f"EXE-{_execution_counter:06d}",
        "status": "completed",
        "trigger_type": "scheduled",
        "started_at": now - timedelta(hours=22),
        "completed_at": now - timedelta(hours=21, minutes=30),
        "duration_seconds": 1800,
        "records_processed": 1250000,
        "error_message": None,
        "runtime_parameters": None,
        "peak_memory_gb": 28.5,
        "avg_cpu_percent": 72.3,
        "throughput_records_per_sec": 694.4,
        "worker_count": 8,
        "logs": [
            "Starting Daily Sales ETL job",
            "Connected to source database",
            "Extracted 1,250,000 records",
            "Transform phase completed",
            "Loaded data to warehouse",
            "Job completed successfully",
        ],
        "created_at": now - timedelta(hours=22),
        "updated_at": now - timedelta(hours=21, minutes=30),
    }
    store[_EXECUTIONS][exec1_id] = exec1

    exec2_id = str(uuid.uuid4())
    _execution_counter += 1
    exec2 = {
        "id": exec2_id,
        "job_id": job1_id,
        "job_name": "Daily Sales ETL",
        "execution_number": f"EXE-{_execution_counter:06d}",
        "status": "completed",
        "trigger_type": "scheduled",
        "started_at": now - timedelta(days=1, hours=22),
        "completed_at": now - timedelta(days=1, hours=21, minutes=45),
        "duration_seconds": 2700,
        "records_processed": 1180000,
        "error_message": None,
        "runtime_parameters": None,
        "peak_memory_gb": 26.8,
        "avg_cpu_percent": 68.5,
        "throughput_records_per_sec": 437.0,
        "worker_count": 8,
        "logs": [
            "Starting Daily Sales ETL job",
            "Connected to source database",
            "Extracted 1,180,000 records",
            "Transform phase completed",
            "Loaded data to warehouse",
            "Job completed successfully",
        ],
        "created_at": now - timedelta(days=1, hours=22),
        "updated_at": now - timedelta(days=1, hours=21, minutes=45),
    }
    store[_EXECUTIONS][exec2_id] = exec2

    exec3_id = str(uuid.uuid4())
    _execution_counter += 1
    exec3 = {
        "id": exec3_id,
        "job_id": job2_id,
        "job_name": "Weekly Revenue Aggregation",
        "execution_number": f"EXE-{_execution_counter:06d}",
        "status": "completed",
        "trigger_type": "scheduled",
        "started_at": now - timedelta(days=5),
        "completed_at": now - timedelta(days=5) + timedelta(hours=2, minutes=15),
        "duration_seconds": 8100,
        "records_processed": 5600000,
        "error_message": None,
        "runtime_parameters": None,
        "peak_memory_gb": 58.2,
        "avg_cpu_percent": 85.1,
        "throughput_records_per_sec": 691.4,
        "worker_count": 16,
        "logs": [
            "Starting Weekly Revenue Aggregation",
            "Processing NA region",
            "Processing EU region",
            "Processing APAC region",
            "Aggregation completed",
            "Writing results to output",
            "Job completed successfully",
        ],
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5) + timedelta(hours=2, minutes=15),
    }
    store[_EXECUTIONS][exec3_id] = exec3

    exec4_id = str(uuid.uuid4())
    _execution_counter += 1
    exec4 = {
        "id": exec4_id,
        "job_id": job3_id,
        "job_name": "Customer Behavior Analytics",
        "execution_number": f"EXE-{_execution_counter:06d}",
        "status": "running",
        "trigger_type": "scheduled",
        "started_at": now - timedelta(minutes=45),
        "completed_at": None,
        "duration_seconds": None,
        "records_processed": 2500000,
        "error_message": None,
        "runtime_parameters": None,
        "peak_memory_gb": 95.3,
        "avg_cpu_percent": 92.7,
        "throughput_records_per_sec": 925.9,
        "worker_count": 24,
        "logs": [
            "Starting Customer Behavior Analytics",
            "Loading customer data",
            "Processing 2,500,000 records",
            "Running clustering algorithm",
        ],
        "created_at": now - timedelta(minutes=45),
        "updated_at": now - timedelta(minutes=5),
    }
    store[_EXECUTIONS][exec4_id] = exec4

    exec5_id = str(uuid.uuid4())
    _execution_counter += 1
    exec5 = {
        "id": exec5_id,
        "job_id": job1_id,
        "job_name": "Daily Sales ETL",
        "execution_number": f"EXE-{_execution_counter:06d}",
        "status": "failed",
        "trigger_type": "manual",
        "started_at": now - timedelta(days=3, hours=10),
        "completed_at": now - timedelta(days=3, hours=9, minutes=45),
        "duration_seconds": 900,
        "records_processed": 450000,
        "error_message": "Connection timeout to source database after 3 retries",
        "runtime_parameters": {"force_full_refresh": True},
        "peak_memory_gb": 12.4,
        "avg_cpu_percent": 35.2,
        "throughput_records_per_sec": 500.0,
        "worker_count": 8,
        "logs": [
            "Starting Daily Sales ETL job (manual trigger)",
            "Force full refresh enabled",
            "Connected to source database",
            "Extracted 450,000 records",
            "Connection lost to source database",
            "Retry 1 of 3...",
            "Retry 2 of 3...",
            "Retry 3 of 3...",
            "Job failed: Connection timeout",
        ],
        "created_at": now - timedelta(days=3, hours=10),
        "updated_at": now - timedelta(days=3, hours=9, minutes=45),
    }
    store[_EXECUTIONS][exec5_id] = exec5

    # Create sample metrics
    _create_metric(
        store, exec1_id, job1_id, "Daily Sales ETL",
        "throughput", 694.4, "records/sec", 700.0
    )
    _create_metric(
        store, exec1_id, job1_id, "Daily Sales ETL",
        "latency", 1800.0, "seconds", 1850.0
    )
    _create_metric(
        store, exec1_id, job1_id, "Daily Sales ETL",
        "memory", 28.5, "GB", 30.0
    )
    _create_metric(
        store, exec1_id, job1_id, "Daily Sales ETL",
        "cpu", 72.3, "percent", 75.0
    )

    _create_metric(
        store, exec2_id, job1_id, "Daily Sales ETL",
        "throughput", 437.0, "records/sec", 700.0
    )
    _create_metric(
        store, exec2_id, job1_id, "Daily Sales ETL",
        "latency", 2700.0, "seconds", 1850.0
    )
    _create_metric(
        store, exec2_id, job1_id, "Daily Sales ETL",
        "memory", 26.8, "GB", 30.0
    )
    _create_metric(
        store, exec2_id, job1_id, "Daily Sales ETL",
        "cpu", 68.5, "percent", 75.0
    )

    _create_metric(
        store, exec3_id, job2_id, "Weekly Revenue Aggregation",
        "throughput", 691.4, "records/sec", 650.0
    )
    _create_metric(
        store, exec3_id, job2_id, "Weekly Revenue Aggregation",
        "latency", 8100.0, "seconds", 8500.0
    )
    _create_metric(
        store, exec3_id, job2_id, "Weekly Revenue Aggregation",
        "memory", 58.2, "GB", 60.0
    )
    _create_metric(
        store, exec3_id, job2_id, "Weekly Revenue Aggregation",
        "cpu", 85.1, "percent", 80.0
    )