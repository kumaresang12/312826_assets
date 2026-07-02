"""Core business logic with in-memory CRUD operations."""
import uuid
from datetime import datetime, date
from typing import Any, Optional, Union

from src.schemas import (
    PipelineCreate, PipelineUpdate,
    SyncJobCreate,
    TransformationRuleCreate, TransformationRuleUpdate,
)

_PIPELINES = "pipelines"
_SYNC_JOBS = "sync_jobs"
_TRANSFORMATION_RULES = "transformation_rules"
_ERROR_LOGS = "error_logs"


# Pipeline functions
def create_pipeline(store: dict[str, Any], data: PipelineCreate) -> Optional[dict]:
    # Check unique name
    for p in store[_PIPELINES].values():
        if p["name"] == data.name:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "paused",
        "last_sync_at": None,
        "records_synced": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_PIPELINES][record_id] = record
    return record


def get_pipeline(store: dict[str, Any], pipeline_id: str) -> Optional[dict]:
    return store[_PIPELINES].get(pipeline_id)


def get_pipelines(
    store: dict[str, Any],
    source_type: Optional[str] = None,
    status: Optional[str] = None,
    collection_name: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_PIPELINES].values())
    
    if source_type:
        items = [i for i in items if i.get("source_type") == source_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if collection_name:
        items = [i for i in items if i.get("target_collection") == collection_name]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_pipeline(store: dict[str, Any], pipeline_id: str, data: PipelineUpdate) -> Optional[dict]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    # name, source_type, target_collection are immutable - remove if present
    update_data.pop("name", None)
    update_data.pop("source_type", None)
    update_data.pop("target_collection", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_pipeline(store: dict[str, Any], pipeline_id: str) -> Union[str, bool]:
    if pipeline_id not in store[_PIPELINES]:
        return "not_found"
    
    # Check for running jobs
    for job in store[_SYNC_JOBS].values():
        if job.get("pipeline_id") == pipeline_id and job.get("status") == "running":
            return "has_running_jobs"
    
    # Cascade delete related entities
    jobs_to_delete = [jid for jid, j in store[_SYNC_JOBS].items() if j.get("pipeline_id") == pipeline_id]
    for jid in jobs_to_delete:
        del store[_SYNC_JOBS][jid]
    
    rules_to_delete = [rid for rid, r in store[_TRANSFORMATION_RULES].items() if r.get("pipeline_id") == pipeline_id]
    for rid in rules_to_delete:
        del store[_TRANSFORMATION_RULES][rid]
    
    logs_to_delete = [lid for lid, l in store[_ERROR_LOGS].items() if l.get("pipeline_id") == pipeline_id]
    for lid in logs_to_delete:
        del store[_ERROR_LOGS][lid]
    
    del store[_PIPELINES][pipeline_id]
    return True


def start_pipeline(store: dict[str, Any], pipeline_id: str) -> Union[str, dict]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return "not_found"
    if record.get("status") == "active":
        return "already_active"
    if record.get("status") == "error":
        # Check for unresolved errors
        has_unresolved = any(
            l.get("pipeline_id") == pipeline_id and not l.get("is_resolved")
            for l in store[_ERROR_LOGS].values()
        )
        if has_unresolved:
            return "has_unresolved_errors"
    
    record["status"] = "active"
    record["updated_at"] = datetime.utcnow()
    return record


def pause_pipeline(store: dict[str, Any], pipeline_id: str) -> Union[str, dict]:
    record = store[_PIPELINES].get(pipeline_id)
    if not record:
        return "not_found"
    if record.get("status") == "paused":
        return "already_paused"
    
    record["status"] = "paused"
    record["updated_at"] = datetime.utcnow()
    return record


# SyncJob functions
def create_sync_job(store: dict[str, Any], data: SyncJobCreate) -> Union[str, dict]:
    pipeline = store[_PIPELINES].get(data.pipeline_id)
    if not pipeline:
        return "pipeline_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "pipeline_id": data.pipeline_id,
        "pipeline_name": pipeline["name"],
        "job_type": data.job_type,
        "status": "pending",
        "records_processed": 0,
        "records_failed": 0,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "duration_seconds": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SYNC_JOBS][record_id] = record
    return record


def get_sync_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    record = store[_SYNC_JOBS].get(job_id)
    if not record:
        return None
    
    # Compute duration_seconds
    result = dict(record)
    if result.get("started_at") and result.get("completed_at"):
        delta = result["completed_at"] - result["started_at"]
        result["duration_seconds"] = int(delta.total_seconds())
    
    # Get pipeline_name
    pipeline = store[_PIPELINES].get(result.get("pipeline_id"))
    result["pipeline_name"] = pipeline["name"] if pipeline else "Unknown"
    
    return result


def get_sync_jobs(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    status: Optional[str] = None,
    job_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_SYNC_JOBS].values())
    
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if job_type:
        items = [i for i in items if i.get("job_type") == job_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Compute duration_seconds and pipeline_name for each
    enriched_items = []
    for item in items:
        result = dict(item)
        if result.get("started_at") and result.get("completed_at"):
            delta = result["completed_at"] - result["started_at"]
            result["duration_seconds"] = int(delta.total_seconds())
        pipeline = store[_PIPELINES].get(result.get("pipeline_id"))
        result["pipeline_name"] = pipeline["name"] if pipeline else "Unknown"
        enriched_items.append(result)
    
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_sync_job(store: dict[str, Any], job_id: str) -> Union[str, bool]:
    record = store[_SYNC_JOBS].get(job_id)
    if not record:
        return "not_found"
    if record.get("status") not in ("pending", "failed"):
        return "invalid_status"
    
    del store[_SYNC_JOBS][job_id]
    return True


def retry_sync_job(store: dict[str, Any], job_id: str) -> Union[str, dict]:
    record = store[_SYNC_JOBS].get(job_id)
    if not record:
        return "not_found"
    if record.get("status") != "failed":
        return "not_failed"
    
    record["status"] = "pending"
    record["error_message"] = None
    record["records_processed"] = 0
    record["records_failed"] = 0
    record["started_at"] = None
    record["completed_at"] = None
    record["updated_at"] = datetime.utcnow()
    
    # Compute pipeline_name
    pipeline = store[_PIPELINES].get(record.get("pipeline_id"))
    result = dict(record)
    result["pipeline_name"] = pipeline["name"] if pipeline else "Unknown"
    result["duration_seconds"] = None
    
    return result


# TransformationRule functions
def create_transformation_rule(store: dict[str, Any], data: TransformationRuleCreate) -> Union[str, dict]:
    pipeline = store[_PIPELINES].get(data.pipeline_id)
    if not pipeline:
        return "pipeline_not_found"
    
    if data.transformation_type == "custom_expression" and not data.transformation_expression:
        return "expression_required"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "pipeline_name": pipeline["name"],
        "created_at": now,
        "updated_at": now,
    }
    store[_TRANSFORMATION_RULES][record_id] = record
    return record


def get_transformation_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    record = store[_TRANSFORMATION_RULES].get(rule_id)
    if not record:
        return None
    
    result = dict(record)
    pipeline = store[_PIPELINES].get(result.get("pipeline_id"))
    result["pipeline_name"] = pipeline["name"] if pipeline else "Unknown"
    return result


def get_transformation_rules(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    source_table: Optional[str] = None,
    target_collection: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_TRANSFORMATION_RULES].values())
    
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    if source_table:
        items = [i for i in items if i.get("source_table") == source_table]
    if target_collection:
        items = [i for i in items if i.get("target_collection") == target_collection]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Enrich with pipeline_name
    enriched_items = []
    for item in items:
        result = dict(item)
        pipeline = store[_PIPELINES].get(result.get("pipeline_id"))
        result["pipeline_name"] = pipeline["name"] if pipeline else "Unknown"
        enriched_items.append(result)
    
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_transformation_rule(store: dict[str, Any], rule_id: str, data: TransformationRuleUpdate) -> Union[str, dict]:
    record = store[_TRANSFORMATION_RULES].get(rule_id)
    if not record:
        return "not_found"
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check if transformation_type is being set to custom_expression
    new_type = update_data.get("transformation_type", record.get("transformation_type"))
    new_expr = update_data.get("transformation_expression", record.get("transformation_expression"))
    if new_type == "custom_expression" and not new_expr:
        return "expression_required"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Enrich with pipeline_name
    result = dict(record)
    pipeline = store[_PIPELINES].get(result.get("pipeline_id"))
    result["pipeline_name"] = pipeline["name"] if pipeline else "Unknown"
    
    return result


def delete_transformation_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store[_TRANSFORMATION_RULES]:
        return False
    del store[_TRANSFORMATION_RULES][rule_id]
    return True


# ErrorLog functions
def get_error_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    record = store[_ERROR_LOGS].get(log_id)
    if not record:
        return None
    
    result = dict(record)
    if result.get("pipeline_id"):
        pipeline = store[_PIPELINES].get(result["pipeline_id"])
        result["pipeline_name"] = pipeline["name"] if pipeline else None
    else:
        result["pipeline_name"] = None
    
    return result


def get_error_logs(
    store: dict[str, Any],
    pipeline_id: Optional[str] = None,
    job_id: Optional[str] = None,
    severity: Optional[str] = None,
    is_resolved: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ERROR_LOGS].values())
    
    if pipeline_id:
        items = [i for i in items if i.get("pipeline_id") == pipeline_id]
    if job_id:
        items = [i for i in items if i.get("job_id") == job_id]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if is_resolved is not None:
        items = [i for i in items if i.get("is_resolved") == is_resolved]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Enrich with pipeline_name
    enriched_items = []
    for item in items:
        result = dict(item)
        if result.get("pipeline_id"):
            pipeline = store[_PIPELINES].get(result["pipeline_id"])
            result["pipeline_name"] = pipeline["name"] if pipeline else None
        else:
            result["pipeline_name"] = None
        enriched_items.append(result)
    
    total = len(enriched_items)
    start = (page - 1) * page_size
    paginated = enriched_items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def resolve_error_log(store: dict[str, Any], log_id: str, resolution_notes: str) -> Union[str, dict]:
    record = store[_ERROR_LOGS].get(log_id)
    if not record:
        return "not_found"
    if record.get("is_resolved"):
        return "already_resolved"
    
    record["is_resolved"] = True
    record["resolution_notes"] = resolution_notes
    record["resolved_at"] = datetime.utcnow()
    
    # Enrich with pipeline_name
    result = dict(record)
    if result.get("pipeline_id"):
        pipeline = store[_PIPELINES].get(result["pipeline_id"])
        result["pipeline_name"] = pipeline["name"] if pipeline else None
    else:
        result["pipeline_name"] = None
    
    return result


def _create_error_log(store: dict[str, Any], data: dict) -> dict:
    """Internal function to create error logs for seeding."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data,
        "is_resolved": data.get("is_resolved", False),
        "resolution_notes": data.get("resolution_notes"),
        "resolved_at": data.get("resolved_at"),
        "created_at": now,
    }
    store[_ERROR_LOGS][record_id] = record
    return record


# Dashboard stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    pipelines = list(store[_PIPELINES].values())
    jobs = list(store[_SYNC_JOBS].values())
    error_logs = list(store[_ERROR_LOGS].values())
    
    total_pipelines = len(pipelines)
    active_pipelines = sum(1 for p in pipelines if p.get("status") == "active")
    paused_pipelines = sum(1 for p in pipelines if p.get("status") == "paused")
    error_pipelines = sum(1 for p in pipelines if p.get("status") == "error")
    
    today = date.today()
    today_jobs = [j for j in jobs if j.get("created_at") and j["created_at"].date() == today]
    total_sync_jobs_today = len(today_jobs)
    completed_jobs_today = sum(1 for j in today_jobs if j.get("status") == "completed")
    failed_jobs_today = sum(1 for j in today_jobs if j.get("status") == "failed")
    
    total_records_synced = sum(p.get("records_synced", 0) for p in pipelines)
    unresolved_errors = sum(1 for l in error_logs if not l.get("is_resolved"))
    
    # Recent jobs (5 most recent)
    sorted_jobs = sorted(jobs, key=lambda j: j.get("created_at") or datetime.min, reverse=True)[:5]
    recent_jobs = []
    for job in sorted_jobs:
        result = dict(job)
        if result.get("started_at") and result.get("completed_at"):
            delta = result["completed_at"] - result["started_at"]
            result["duration_seconds"] = int(delta.total_seconds())
        else:
            result["duration_seconds"] = None
        pipeline = store[_PIPELINES].get(result.get("pipeline_id"))
        result["pipeline_name"] = pipeline["name"] if pipeline else "Unknown"
        recent_jobs.append(result)
    
    return {
        "total_pipelines": total_pipelines,
        "active_pipelines": active_pipelines,
        "paused_pipelines": paused_pipelines,
        "error_pipelines": error_pipelines,
        "total_sync_jobs_today": total_sync_jobs_today,
        "completed_jobs_today": completed_jobs_today,
        "failed_jobs_today": failed_jobs_today,
        "total_records_synced": total_records_synced,
        "unresolved_errors": unresolved_errors,
        "recent_jobs": recent_jobs,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    from src.schemas import PipelineCreate, SyncJobCreate, TransformationRuleCreate
    from datetime import timedelta
    
    store = get_store()
    
    if store[_PIPELINES]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create pipelines
    pipeline1_data = PipelineCreate(
        name="Customer Data Sync",
        description="Synchronizes customer records from SQL Server to MongoDB",
        source_type="sql_server",
        source_connection_string="Server=sqlserver.example.com;Database=CRM;",
        source_table="dbo.Customers",
        target_collection="customers",
        sync_interval_minutes=30,
        batch_size=2000,
        enable_dual_write=True,
    )
    pipeline1 = create_pipeline(store, pipeline1_data)
    pipeline1["status"] = "active"
    pipeline1["last_sync_at"] = now - timedelta(minutes=15)
    pipeline1["records_synced"] = 45230
    
    pipeline2_data = PipelineCreate(
        name="Product Catalog Migration",
        description="Migrates product catalog from Oracle to MongoDB",
        source_type="oracle",
        source_connection_string="oracle://products.example.com:1521/PRODDB",
        source_table="PRODUCTS.CATALOG",
        target_collection="products",
        sync_interval_minutes=60,
        batch_size=5000,
        enable_dual_write=False,
    )
    pipeline2 = create_pipeline(store, pipeline2_data)
    pipeline2["status"] = "paused"
    pipeline2["records_synced"] = 12500
    
    pipeline3_data = PipelineCreate(
        name="Order History ETL",
        description="ETL pipeline for historical orders data",
        source_type="sql_server",
        source_connection_string="Server=orders.example.com;Database=Orders;",
        source_table="dbo.OrderHistory",
        target_collection="orders",
        sync_interval_minutes=120,
        batch_size=3000,
        enable_dual_write=True,
    )
    pipeline3 = create_pipeline(store, pipeline3_data)
    pipeline3["status"] = "error"
    pipeline3["last_sync_at"] = now - timedelta(hours=2)
    pipeline3["records_synced"] = 89000
    
    pipeline4_data = PipelineCreate(
        name="Inventory Sync",
        description="Real-time inventory synchronization from Oracle",
        source_type="oracle",
        source_connection_string="oracle://inventory.example.com:1521/INVDB",
        source_table="INV.STOCK_LEVELS",
        target_collection="inventory",
        sync_interval_minutes=15,
        batch_size=1000,
        enable_dual_write=True,
    )
    pipeline4 = create_pipeline(store, pipeline4_data)
    pipeline4["status"] = "active"
    pipeline4["last_sync_at"] = now - timedelta(minutes=5)
    pipeline4["records_synced"] = 156000
    
    # Create sync jobs
    job1_data = SyncJobCreate(pipeline_id=pipeline1["id"], job_type="incremental")
    job1 = create_sync_job(store, job1_data)
    job1["status"] = "completed"
    job1["started_at"] = now - timedelta(minutes=20)
    job1["completed_at"] = now - timedelta(minutes=15)
    job1["records_processed"] = 150
    job1["records_failed"] = 2
    
    job2_data = SyncJobCreate(pipeline_id=pipeline3["id"], job_type="full_sync")
    job2 = create_sync_job(store, job2_data)
    job2["status"] = "failed"
    job2["started_at"] = now - timedelta(hours=2)
    job2["error_message"] = "Connection timeout after 30 seconds"
    job2["records_processed"] = 5000
    job2["records_failed"] = 500
    
    job3_data = SyncJobCreate(pipeline_id=pipeline4["id"], job_type="incremental")
    job3 = create_sync_job(store, job3_data)
    job3["status"] = "running"
    job3["started_at"] = now - timedelta(minutes=2)
    job3["records_processed"] = 250
    
    job4_data = SyncJobCreate(pipeline_id=pipeline1["id"], job_type="validation")
    job4 = create_sync_job(store, job4_data)
    job4["status"] = "pending"
    
    job5_data = SyncJobCreate(pipeline_id=pipeline2["id"], job_type="reconciliation")
    job5 = create_sync_job(store, job5_data)
    job5["status"] = "completed"
    job5["started_at"] = now - timedelta(days=1)
    job5["completed_at"] = now - timedelta(days=1) + timedelta(hours=1)
    job5["records_processed"] = 12500
    job5["records_failed"] = 0
    
    # Create transformation rules
    rule1_data = TransformationRuleCreate(
        pipeline_id=pipeline1["id"],
        source_table="dbo.Customers",
        source_field="CustomerID",
        target_collection="customers",
        target_field="_id",
        transformation_type="direct_map",
        is_active=True,
    )
    create_transformation_rule(store, rule1_data)
    
    rule2_data = TransformationRuleCreate(
        pipeline_id=pipeline1["id"],
        source_table="dbo.Customers",
        source_field="FirstName,LastName",
        target_collection="customers",
        target_field="fullName",
        transformation_type="concatenate",
        transformation_expression="${FirstName} ${LastName}",
        is_active=True,
    )
    create_transformation_rule(store, rule2_data)
    
    rule3_data = TransformationRuleCreate(
        pipeline_id=pipeline2["id"],
        source_table="PRODUCTS.CATALOG",
        source_field="PRICE",
        target_collection="products",
        target_field="price",
        transformation_type="type_cast",
        transformation_expression="DECIMAL(10,2)",
        is_active=True,
    )
    create_transformation_rule(store, rule3_data)
    
    rule4_data = TransformationRuleCreate(
        pipeline_id=pipeline3["id"],
        source_table="dbo.OrderHistory",
        source_field="OrderDetails",
        target_collection="orders",
        target_field="items",
        transformation_type="embed_document",
        is_active=True,
    )
    create_transformation_rule(store, rule4_data)
    
    rule5_data = TransformationRuleCreate(
        pipeline_id=pipeline4["id"],
        source_table="INV.STOCK_LEVELS",
        source_field="WAREHOUSE_CODE",
        target_collection="inventory",
        target_field="warehouseId",
        transformation_type="lookup",
        transformation_expression="warehouses.code=${WAREHOUSE_CODE}",
        is_active=True,
    )
    create_transformation_rule(store, rule5_data)
    
    # Create error logs
    _create_error_log(store, {
        "pipeline_id": pipeline3["id"],
        "job_id": job2["id"],
        "severity": "critical",
        "error_code": "CONN_TIMEOUT",
        "error_message": "Connection to source database timed out after 30 seconds",
        "source_record_id": None,
        "stack_trace": "java.sql.SQLException: Connection timed out\n\tat com.etl.connector.SQLConnector.connect(SQLConnector.java:145)",
    })
    
    _create_error_log(store, {
        "pipeline_id": pipeline1["id"],
        "job_id": job1["id"],
        "severity": "warning",
        "error_code": "DATA_TRUNCATE",
        "error_message": "Field 'notes' truncated to 1000 characters",
        "source_record_id": "CUST-45678",
        "stack_trace": None,
    })
    
    _create_error_log(store, {
        "pipeline_id": pipeline1["id"],
        "job_id": job1["id"],
        "severity": "error",
        "error_code": "INVALID_DATE",
        "error_message": "Invalid date format in field 'birthDate': '31-02-1990'",
        "source_record_id": "CUST-45680",
        "stack_trace": None,
        "is_resolved": True,
        "resolution_notes": "Source record corrected in SQL Server",
        "resolved_at": now - timedelta(hours=1),
    })
    
    _create_error_log(store, {
        "pipeline_id": pipeline4["id"],
        "job_id": None,
        "severity": "warning",
        "error_code": "SCHEMA_MISMATCH",
        "error_message": "New column 'REORDER_POINT' detected in source table",
        "source_record_id": None,
        "stack_trace": None,
    })