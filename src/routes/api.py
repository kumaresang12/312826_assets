from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    SyncJobCreate, SyncJobUpdate, SyncJobResponse, SyncJobListResponse,
    ExceptionCreate, ExceptionUpdate, ExceptionResponse, ExceptionListResponse,
    ExceptionApproval, ExceptionRejection,
    AuditLogResponse, AuditLogListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Sync Jobs Endpoints
@router.get("/sync-jobs", response_model=SyncJobListResponse)
def list_sync_jobs(
    source_system: Optional[str] = Query(default=None),
    job_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sync_jobs(
        store,
        source_system=source_system,
        job_type=job_type,
        status=status,
        page=page,
        page_size=page_size
    )


@router.post("/sync-jobs", response_model=SyncJobResponse, status_code=201)
def create_sync_job(
    body: SyncJobCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_sync_job(store, body)


@router.get("/sync-jobs/{sync_job_id}", response_model=SyncJobResponse)
def get_sync_job(
    sync_job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_sync_job(store, sync_job_id)
    if not result:
        raise HTTPException(status_code=404, detail="Sync job not found")
    return result


@router.put("/sync-jobs/{sync_job_id}", response_model=SyncJobResponse)
def update_sync_job(
    sync_job_id: str,
    body: SyncJobUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_sync_job(store, sync_job_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Sync job not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/sync-jobs/{sync_job_id}", status_code=204)
def delete_sync_job(
    sync_job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_sync_job(store, sync_job_id)
    if not success:
        raise HTTPException(status_code=404, detail="Sync job not found")
    return None


@router.post("/sync-jobs/{sync_job_id}/trigger", response_model=SyncJobResponse)
def trigger_sync_job(
    sync_job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.trigger_sync_job(store, sync_job_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Sync job not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Exceptions Endpoints
@router.get("/exceptions", response_model=ExceptionListResponse)
def list_exceptions(
    exception_type: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    source_system: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_exceptions(
        store,
        exception_type=exception_type,
        severity=severity,
        status=status,
        source_system=source_system,
        page=page,
        page_size=page_size
    )


@router.post("/exceptions", response_model=ExceptionResponse, status_code=201)
def create_exception(
    body: ExceptionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_exception(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/exceptions/{exception_id}", response_model=ExceptionResponse)
def get_exception(
    exception_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_exception(store, exception_id)
    if not result:
        raise HTTPException(status_code=404, detail="Exception not found")
    return result


@router.put("/exceptions/{exception_id}", response_model=ExceptionResponse)
def update_exception(
    exception_id: str,
    body: ExceptionUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_exception(store, exception_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Exception not found")
    return result


@router.delete("/exceptions/{exception_id}", status_code=204)
def delete_exception(
    exception_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_exception(store, exception_id)
    if not success:
        raise HTTPException(status_code=404, detail="Exception not found")
    return None


@router.post("/exceptions/{exception_id}/approve", response_model=ExceptionResponse)
def approve_exception(
    exception_id: str,
    body: ExceptionApproval,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_exception(store, exception_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Exception not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/exceptions/{exception_id}/reject", response_model=ExceptionResponse)
def reject_exception(
    exception_id: str,
    body: ExceptionRejection,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_exception(store, exception_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Exception not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Audit Logs Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store,
        entity_type=entity_type,
        action=action,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )


@router.get("/audit-logs/{audit_log_id}", response_model=AuditLogResponse)
def get_audit_log(
    audit_log_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_audit_log(store, audit_log_id)
    if not result:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)