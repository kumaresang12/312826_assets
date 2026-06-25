"""API route handlers."""
from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    JobCreate,
    JobUpdate,
    JobResponse,
    JobListResponse,
    ExecutionResponse,
    ExecutionDetailResponse,
    ExecutionListResponse,
    TriggerJobRequest,
    MetricResponse,
    MetricListResponse,
    MetricsSummaryResponse,
    HealthResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def get_health(store: dict[str, Any] = Depends(get_store)):
    """Health check endpoint."""
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# Job endpoints
@router.get("/jobs", response_model=JobListResponse)
def list_jobs(
    search: Optional[str] = Query(default=None, max_length=255),
    job_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all batch jobs."""
    return core.get_jobs(
        store,
        search=search,
        job_type=job_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/jobs", response_model=JobResponse, status_code=201)
def create_job(
    body: JobCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new batch job."""
    result = core.create_job(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Job with this name already exists")
    return result


@router.get("/jobs/{job_id}", response_model=JobResponse)
def get_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get job details."""
    job = core.get_job(store, job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@router.put("/jobs/{job_id}", response_model=JobResponse)
def update_job(
    job_id: str,
    body: JobUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a batch job."""
    result = core.update_job(store, job_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Job with this name already exists")
    return result


@router.delete("/jobs/{job_id}", status_code=204)
def delete_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a batch job."""
    deleted = core.delete_job(store, job_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Job not found")
    return None


@router.post("/jobs/{job_id}/trigger", response_model=ExecutionResponse, status_code=201)
def trigger_job(
    job_id: str,
    body: Optional[TriggerJobRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    """Trigger job execution."""
    parameters = body.parameters if body else None
    result = core.trigger_job(store, job_id, parameters)
    if result is None:
        raise HTTPException(status_code=404, detail="Job not found")
    if result == "inactive":
        raise HTTPException(status_code=422, detail="Job is not active")
    return result


# Execution endpoints
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    job_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all job executions."""
    return core.get_executions(
        store,
        job_id=job_id,
        status=status,
        start_date=start_date,
        end_date=end_date,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/executions/{execution_id}", response_model=ExecutionDetailResponse)
def get_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get execution details."""
    execution = core.get_execution(store, execution_id)
    if execution is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution


@router.post("/executions/{execution_id}/cancel", response_model=ExecutionResponse)
def cancel_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Cancel a running execution."""
    result = core.cancel_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Execution cannot be cancelled in its current status")
    return result


# Metric endpoints
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    job_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List performance metrics."""
    return core.get_metrics(
        store,
        job_id=job_id,
        metric_type=metric_type,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


@router.get("/metrics/summary", response_model=MetricsSummaryResponse)
def get_metrics_summary(
    period: str = Query(default="week"),
    store: dict[str, Any] = Depends(get_store),
):
    """Get metrics summary."""
    return core.get_metrics_summary(store, period=period)