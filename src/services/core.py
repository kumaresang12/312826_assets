import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    SyncJobCreate, SyncJobUpdate,
    ExceptionCreate, ExceptionUpdate, ExceptionApproval, ExceptionRejection
)

_SYNC_JOBS = "sync_jobs"
_EXCEPTIONS = "exceptions"
_AUDIT_LOGS = "audit_logs"

# Counters for sequential numbers
_sync_job_counter = 0
_exception_counter = 0


def _next_sync_job_number(store: dict[str, Any]) -> str:
    global _sync_job_counter
    _sync_job_counter = max(_sync_job_counter, len(store[_SYNC_JOBS]))
    _sync_job_counter += 1
    return f"SJ-{_sync_job_counter:05d}"


def _next_exception_number(store: dict[str, Any]) -> str:
    global _exception_counter
    _exception_counter = max(_exception_counter, len(store[_EXCEPTIONS]))
    _exception_counter += 1
    return f"EX-{_exception_counter:05d}"


def _create_audit_log(
    store: dict[str, Any],
    entity_type: str,
    entity_id: str,
    action: str,
    performed_by: str = "system",
    old_values: Optional[dict] = None,
    new_values: Optional[dict] = None,
    ip_address: Optional[str] = None
) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "performed_by": performed_by,
        "old_values": old_values,
        "new_values": new_values,
        "ip_address": ip_address,
        "created_at": now,
    }
    store[_AUDIT_LOGS][record_id] = record
    return record


# SyncJob Functions
def create_sync_job(store: dict[str, Any], data: SyncJobCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    job_number = _next_sync_job_number(store)
    
    next_run_at = None
    if data.schedule_cron:
        next_run_at = now + timedelta(hours=1)
    
    record = {
        "id": record_id,
        "job_number": job_number,
        "name": data.name,
        "source_system": data.source_system,
        "job_type": data.job_type,
        "status": "PENDING",
        "schedule_cron": data.schedule_cron,
        "last_run_at": None,
        "next_run_at": next_run_at,
        "records_processed": 0,
        "records_failed": 0,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_SYNC_JOBS][record_id] = record
    
    _create_audit_log(
        store,
        entity_type="SYNC_JOB",
        entity_id=record_id,
        action="CREATE",
        new_values={"name": data.name, "source_system": data.source_system, "job_type": data.job_type}
    )
    
    return record


def get_sync_jobs(
    store: dict[str, Any],
    source_system: Optional[str] = None,
    job_type: Optional[str] = None,
    status: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_SYNC_JOBS].values())
    
    if source_system:
        items = [i for i in items if i.get("source_system") == source_system]
    if job_type:
        items = [i for i in items if i.get("job_type") == job_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_sync_job(store: dict[str, Any], sync_job_id: str) -> Optional[dict]:
    return store[_SYNC_JOBS].get(sync_job_id)


def update_sync_job(store: dict[str, Any], sync_job_id: str, data: SyncJobUpdate) -> Optional[dict]:
    record = store[_SYNC_JOBS].get(sync_job_id)
    if not record:
        return None
    
    old_values = {k: v for k, v in record.items() if k in ["name", "status", "schedule_cron"]}
    
    if data.status is not None:
        if data.status == "CANCELLED" and record["status"] != "PENDING":
            return {"error": "Can only cancel jobs in PENDING status"}
        record["status"] = data.status
    
    if data.name is not None:
        record["name"] = data.name
    
    if data.schedule_cron is not None:
        record["schedule_cron"] = data.schedule_cron
        if data.schedule_cron:
            record["next_run_at"] = datetime.utcnow() + timedelta(hours=1)
        else:
            record["next_run_at"] = None
    
    record["updated_at"] = datetime.utcnow()
    
    new_values = {k: v for k, v in record.items() if k in ["name", "status", "schedule_cron"]}
    _create_audit_log(
        store,
        entity_type="SYNC_JOB",
        entity_id=sync_job_id,
        action="UPDATE",
        old_values=old_values,
        new_values=new_values
    )
    
    return record


def delete_sync_job(store: dict[str, Any], sync_job_id: str) -> bool:
    if sync_job_id not in store[_SYNC_JOBS]:
        return False
    
    for exc in store[_EXCEPTIONS].values():
        if exc.get("sync_job_id") == sync_job_id:
            exc["sync_job_id"] = None
    
    _create_audit_log(
        store,
        entity_type="SYNC_JOB",
        entity_id=sync_job_id,
        action="DELETE",
        old_values={"id": sync_job_id}
    )
    
    del store[_SYNC_JOBS][sync_job_id]
    return True


def trigger_sync_job(store: dict[str, Any], sync_job_id: str) -> Optional[dict]:
    record = store[_SYNC_JOBS].get(sync_job_id)
    if not record:
        return None
    
    if record["status"] not in ["PENDING", "COMPLETED"]:
        return {"error": "Can only trigger jobs in PENDING or COMPLETED status"}
    
    old_status = record["status"]
    record["status"] = "RUNNING"
    record["last_run_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(
        store,
        entity_type="SYNC_JOB",
        entity_id=sync_job_id,
        action="TRIGGER",
        old_values={"status": old_status},
        new_values={"status": "RUNNING"}
    )
    
    return record


# Exception Functions
def create_exception(store: dict[str, Any], data: ExceptionCreate) -> dict:
    if data.sync_job_id and data.sync_job_id not in store[_SYNC_JOBS]:
        return {"error": "Sync job not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    exception_number = _next_exception_number(store)
    
    record = {
        "id": record_id,
        "exception_number": exception_number,
        "sync_job_id": data.sync_job_id,
        "exception_type": data.exception_type,
        "severity": data.severity,
        "status": "OPEN",
        "source_system": data.source_system,
        "affected_sku": data.affected_sku,
        "description": data.description,
        "source_value": data.source_value,
        "target_value": data.target_value,
        "resolution_notes": None,
        "resolved_by": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_EXCEPTIONS][record_id] = record
    
    _create_audit_log(
        store,
        entity_type="EXCEPTION",
        entity_id=record_id,
        action="CREATE",
        new_values={"exception_type": data.exception_type, "severity": data.severity}
    )
    
    return record


def get_exceptions(
    store: dict[str, Any],
    exception_type: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    source_system: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_EXCEPTIONS].values())
    
    if exception_type:
        items = [i for i in items if i.get("exception_type") == exception_type]
    if severity:
        items = [i for i in items if i.get("severity") == severity]
    if status:
        items = [i for i in items if i.get("status") == status]
    if source_system:
        items = [i for i in items if i.get("source_system") == source_system]
    
    severity_order = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}
    items.sort(key=lambda i: (
        severity_order.get(i.get("severity", "LOW"), 4),
        -(i.get("created_at") or datetime.min).timestamp()
    ))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_exception(store: dict[str, Any], exception_id: str) -> Optional[dict]:
    return store[_EXCEPTIONS].get(exception_id)


def update_exception(store: dict[str, Any], exception_id: str, data: ExceptionUpdate) -> Optional[dict]:
    record = store[_EXCEPTIONS].get(exception_id)
    if not record:
        return None
    
    old_values = {k: v for k, v in record.items() if k in ["severity", "status", "resolution_notes"]}
    
    if data.severity is not None:
        record["severity"] = data.severity
    if data.status is not None:
        record["status"] = data.status
    if data.resolution_notes is not None:
        record["resolution_notes"] = data.resolution_notes
    
    record["updated_at"] = datetime.utcnow()
    
    new_values = {k: v for k, v in record.items() if k in ["severity", "status", "resolution_notes"]}
    _create_audit_log(
        store,
        entity_type="EXCEPTION",
        entity_id=exception_id,
        action="UPDATE",
        old_values=old_values,
        new_values=new_values
    )
    
    return record


def delete_exception(store: dict[str, Any], exception_id: str) -> bool:
    if exception_id not in store[_EXCEPTIONS]:
        return False
    
    _create_audit_log(
        store,
        entity_type="EXCEPTION",
        entity_id=exception_id,
        action="DELETE",
        old_values={"id": exception_id}
    )
    
    del store[_EXCEPTIONS][exception_id]
    return True


def approve_exception(store: dict[str, Any], exception_id: str, data: ExceptionApproval) -> Optional[dict]:
    record = store[_EXCEPTIONS].get(exception_id)
    if not record:
        return None
    
    if record["status"] not in ["OPEN", "UNDER_REVIEW"]:
        return {"error": "Can only approve exceptions in OPEN or UNDER_REVIEW status"}
    
    old_status = record["status"]
    now = datetime.utcnow()
    
    record["status"] = "APPROVED"
    record["resolved_by"] = data.resolved_by
    record["resolution_notes"] = data.resolution_notes
    record["resolved_at"] = now
    record["updated_at"] = now
    
    _create_audit_log(
        store,
        entity_type="EXCEPTION",
        entity_id=exception_id,
        action="APPROVE",
        performed_by=data.resolved_by,
        old_values={"status": old_status},
        new_values={"status": "APPROVED", "resolved_by": data.resolved_by}
    )
    
    return record


def reject_exception(store: dict[str, Any], exception_id: str, data: ExceptionRejection) -> Optional[dict]:
    record = store[_EXCEPTIONS].get(exception_id)
    if not record:
        return None
    
    if record["status"] not in ["OPEN", "UNDER_REVIEW"]:
        return {"error": "Can only reject exceptions in OPEN or UNDER_REVIEW status"}
    
    old_status = record["status"]
    now = datetime.utcnow()
    
    record["status"] = "REJECTED"
    record["resolved_by"] = data.resolved_by
    record["resolution_notes"] = data.resolution_notes
    record["resolved_at"] = now
    record["updated_at"] = now
    
    _create_audit_log(
        store,
        entity_type="EXCEPTION",
        entity_id=exception_id,
        action="REJECT",
        performed_by=data.resolved_by,
        old_values={"status": old_status},
        new_values={"status": "REJECTED", "resolved_by": data.resolved_by}
    )
    
    return record


# Audit Log Functions
def get_audit_logs(
    store: dict[str, Any],
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_AUDIT_LOGS].values())
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
            items = [i for i in items if i.get("created_at") and i["created_at"] >= start_dt]
        except ValueError:
            pass
    
    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)
            items = [i for i in items if i.get("created_at") and i["created_at"] < end_dt]
        except ValueError:
            pass
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_audit_log(store: dict[str, Any], audit_log_id: str) -> Optional[dict]:
    return store[_AUDIT_LOGS].get(audit_log_id)


# Dashboard Functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    now = datetime.utcnow()
    today = now.date()
    
    sync_jobs = list(store[_SYNC_JOBS].values())
    exceptions = list(store[_EXCEPTIONS].values())
    
    total_sync_jobs = len(sync_jobs)
    running_jobs = sum(1 for j in sync_jobs if j.get("status") == "RUNNING")
    
    failed_jobs_today = sum(
        1 for j in sync_jobs
        if j.get("status") == "FAILED"
        and j.get("last_run_at")
        and j["last_run_at"].date() == today
    )
    
    open_exceptions = sum(1 for e in exceptions if e.get("status") == "OPEN")
    critical_exceptions = sum(
        1 for e in exceptions
        if e.get("severity") == "CRITICAL" and e.get("status") == "OPEN"
    )
    
    exceptions_resolved_today = sum(
        1 for e in exceptions
        if e.get("resolved_at")
        and e["resolved_at"].date() == today
    )
    
    records_synced_today = sum(
        j.get("records_processed", 0) for j in sync_jobs
        if j.get("last_run_at")
        and j["last_run_at"].date() == today
    )
    
    return {
        "total_sync_jobs": total_sync_jobs,
        "running_jobs": running_jobs,
        "failed_jobs_today": failed_jobs_today,
        "open_exceptions": open_exceptions,
        "critical_exceptions": critical_exceptions,
        "exceptions_resolved_today": exceptions_resolved_today,
        "records_synced_today": records_synced_today,
        "last_updated_at": now
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_SYNC_JOBS]:
        return
    
    now = datetime.utcnow()
    
    job1_id = str(uuid.uuid4())
    store[_SYNC_JOBS][job1_id] = {
        "id": job1_id,
        "job_number": "SJ-00001",
        "name": "SAP ERP Catalog Sync",
        "source_system": "SAP_ERP",
        "job_type": "CATALOG",
        "status": "COMPLETED",
        "schedule_cron": "0 */4 * * *",
        "last_run_at": now - timedelta(hours=2),
        "next_run_at": now + timedelta(hours=2),
        "records_processed": 1523,
        "records_failed": 12,
        "error_message": None,
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(hours=2),
    }
    
    job2_id = str(uuid.uuid4())
    store[_SYNC_JOBS][job2_id] = {
        "id": job2_id,
        "job_number": "SJ-00002",
        "name": "WMS Inventory Update",
        "source_system": "WMS",
        "job_type": "INVENTORY",
        "status": "RUNNING",
        "schedule_cron": "*/30 * * * *",
        "last_run_at": now - timedelta(minutes=15),
        "next_run_at": now + timedelta(minutes=15),
        "records_processed": 856,
        "records_failed": 3,
        "error_message": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(minutes=15),
    }
    
    job3_id = str(uuid.uuid4())
    store[_SYNC_JOBS][job3_id] = {
        "id": job3_id,
        "job_number": "SJ-00003",
        "name": "PIM Product Attributes Sync",
        "source_system": "PIM",
        "job_type": "CATALOG",
        "status": "FAILED",
        "schedule_cron": "0 2 * * *",
        "last_run_at": now - timedelta(hours=6),
        "next_run_at": now + timedelta(hours=18),
        "records_processed": 234,
        "records_failed": 156,
        "error_message": "Connection timeout to PIM API",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(hours=6),
    }
    
    job4_id = str(uuid.uuid4())
    store[_SYNC_JOBS][job4_id] = {
        "id": job4_id,
        "job_number": "SJ-00004",
        "name": "Marketplace Listings Sync",
        "source_system": "MARKETPLACE",
        "job_type": "CATALOG",
        "status": "PENDING",
        "schedule_cron": "0 6 * * *",
        "last_run_at": None,
        "next_run_at": now + timedelta(hours=8),
        "records_processed": 0,
        "records_failed": 0,
        "error_message": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    
    global _sync_job_counter
    _sync_job_counter = 4
    
    exc1_id = str(uuid.uuid4())
    store[_EXCEPTIONS][exc1_id] = {
        "id": exc1_id,
        "exception_number": "EX-00001",
        "sync_job_id": job1_id,
        "exception_type": "DATA_MISMATCH",
        "severity": "HIGH",
        "status": "OPEN",
        "source_system": "SAP_ERP",
        "affected_sku": "SKU-12345",
        "description": "Price mismatch between SAP and FastAPI: SAP shows $99.99, FastAPI shows $89.99",
        "source_value": "99.99",
        "target_value": "89.99",
        "resolution_notes": None,
        "resolved_by": None,
        "resolved_at": None,
        "created_at": now - timedelta(hours=4),
        "updated_at": now - timedelta(hours=4),
    }
    
    exc2_id = str(uuid.uuid4())
    store[_EXCEPTIONS][exc2_id] = {
        "id": exc2_id,
        "exception_number": "EX-00002",
        "sync_job_id": job2_id,
        "exception_type": "MISSING_RECORD",
        "severity": "CRITICAL",
        "status": "UNDER_REVIEW",
        "source_system": "WMS",
        "affected_sku": "SKU-67890",
        "description": "Product exists in WMS but not found in FastAPI catalog",
        "source_value": "SKU-67890",
        "target_value": None,
        "resolution_notes": "Investigating why product was not migrated",
        "resolved_by": None,
        "resolved_at": None,
        "created_at": now - timedelta(hours=2),
        "updated_at": now - timedelta(hours=1),
    }
    
    exc3_id = str(uuid.uuid4())
    store[_EXCEPTIONS][exc3_id] = {
        "id": exc3_id,
        "exception_number": "EX-00003",
        "sync_job_id": job3_id,
        "exception_type": "SYNC_FAILURE",
        "severity": "MEDIUM",
        "status": "APPROVED",
        "source_system": "PIM",
        "affected_sku": None,
        "description": "Batch sync failed due to PIM API rate limiting",
        "source_value": None,
        "target_value": None,
        "resolution_notes": "Implemented exponential backoff, will retry in next scheduled run",
        "resolved_by": "admin@company.com",
        "resolved_at": now - timedelta(hours=1),
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=1),
    }
    
    exc4_id = str(uuid.uuid4())
    store[_EXCEPTIONS][exc4_id] = {
        "id": exc4_id,
        "exception_number": "EX-00004",
        "sync_job_id": job1_id,
        "exception_type": "DUPLICATE",
        "severity": "LOW",
        "status": "OPEN",
        "source_system": "SAP_ERP",
        "affected_sku": "SKU-11111",
        "description": "Duplicate product entry detected with same EAN code",
        "source_value": "EAN-9876543210",
        "target_value": "EAN-9876543210",
        "resolution_notes": None,
        "resolved_by": None,
        "resolved_at": None,
        "created_at": now - timedelta(hours=8),
        "updated_at": now - timedelta(hours=8),
    }
    
    exc5_id = str(uuid.uuid4())
    store[_EXCEPTIONS][exc5_id] = {
        "id": exc5_id,
        "exception_number": "EX-00005",
        "sync_job_id": None,
        "exception_type": "VALIDATION_ERROR",
        "severity": "HIGH",
        "status": "REJECTED",
        "source_system": "SUPPLIER_PORTAL",
        "affected_sku": "SKU-99999",
        "description": "Invalid product category code received from supplier",
        "source_value": "CAT-UNKNOWN",
        "target_value": None,
        "resolution_notes": "Supplier confirmed this is a discontinued category, no action needed",
        "resolved_by": "supplier.manager@company.com",
        "resolved_at": now - timedelta(days=1),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=1),
    }
    
    global _exception_counter
    _exception_counter = 5