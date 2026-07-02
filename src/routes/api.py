"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    PipelineCreate, PipelineUpdate, PipelineResponse, PipelineListResponse,
    SyncJobCreate, SyncJobResponse, SyncJobListResponse,
    TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleResponse, TransformationRuleListResponse,
    ErrorLogResponse, ErrorLogListResponse, ResolveErrorLogRequest,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Pipeline endpoints
@router.get("/pipelines", response_model=PipelineListResponse)
def list_pipelines(
    source_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    collection_name: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipelines(
        store,
        source_type=source_type,
        status=status,
        collection_name=collection_name,
        page=page,
        page_size=page_size,
    )


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_pipeline(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Pipeline with this name already exists")
    return result


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_pipeline(store, pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(
    pipeline_id: str,
    body: PipelineUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_pipeline(store, pipeline_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_pipeline(store, pipeline_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "has_running_jobs":
        raise HTTPException(status_code=422, detail="Cannot delete pipeline with running jobs")
    return Response(status_code=204)


@router.post("/pipelines/{pipeline_id}/start", response_model=PipelineResponse)
def start_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.start_pipeline(store, pipeline_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "already_active":
        raise HTTPException(status_code=422, detail="Pipeline is already active")
    if result == "has_unresolved_errors":
        raise HTTPException(status_code=422, detail="Cannot start pipeline with unresolved errors")
    return result


@router.post("/pipelines/{pipeline_id}/pause", response_model=PipelineResponse)
def pause_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.pause_pipeline(store, pipeline_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "already_paused":
        raise HTTPException(status_code=422, detail="Pipeline is already paused")
    return result


# SyncJob endpoints
@router.get("/sync-jobs", response_model=SyncJobListResponse)
def list_sync_jobs(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    job_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_sync_jobs(
        store,
        pipeline_id=pipeline_id,
        status=status,
        job_type=job_type,
        page=page,
        page_size=page_size,
    )


@router.post("/sync-jobs", response_model=SyncJobResponse, status_code=201)
def create_sync_job(
    body: SyncJobCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_sync_job(store, body)
    if result == "pipeline_not_found":
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.get("/sync-jobs/{job_id}", response_model=SyncJobResponse)
def get_sync_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_sync_job(store, job_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Sync job not found")
    return result


@router.delete("/sync-jobs/{job_id}", status_code=204)
def delete_sync_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_sync_job(store, job_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Sync job not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Can only delete pending or failed jobs")
    return Response(status_code=204)


@router.post("/sync-jobs/{job_id}/retry", response_model=SyncJobResponse)
def retry_sync_job(
    job_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.retry_sync_job(store, job_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Sync job not found")
    if result == "not_failed":
        raise HTTPException(status_code=422, detail="Can only retry failed jobs")
    return result


# TransformationRule endpoints
@router.get("/transformation-rules", response_model=TransformationRuleListResponse)
def list_transformation_rules(
    pipeline_id: Optional[str] = Query(default=None),
    source_table: Optional[str] = Query(default=None),
    target_collection: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_transformation_rules(
        store,
        pipeline_id=pipeline_id,
        source_table=source_table,
        target_collection=target_collection,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/transformation-rules", response_model=TransformationRuleResponse, status_code=201)
def create_transformation_rule(
    body: TransformationRuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_transformation_rule(store, body)
    if result == "pipeline_not_found":
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "expression_required":
        raise HTTPException(status_code=422, detail="transformation_expression required for custom_expression type")
    return result


@router.get("/transformation-rules/{rule_id}", response_model=TransformationRuleResponse)
def get_transformation_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_transformation_rule(store, rule_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    return result


@router.put("/transformation-rules/{rule_id}", response_model=TransformationRuleResponse)
def update_transformation_rule(
    rule_id: str,
    body: TransformationRuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_transformation_rule(store, rule_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    if result == "expression_required":
        raise HTTPException(status_code=422, detail="transformation_expression required for custom_expression type")
    return result


@router.delete("/transformation-rules/{rule_id}", status_code=204)
def delete_transformation_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_transformation_rule(store, rule_id)
    if not result:
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    return Response(status_code=204)


# ErrorLog endpoints
@router.get("/error-logs", response_model=ErrorLogListResponse)
def list_error_logs(
    pipeline_id: Optional[str] = Query(default=None),
    job_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    is_resolved: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_error_logs(
        store,
        pipeline_id=pipeline_id,
        job_id=job_id,
        severity=severity,
        is_resolved=is_resolved,
        page=page,
        page_size=page_size,
    )


@router.get("/error-logs/{log_id}", response_model=ErrorLogResponse)
def get_error_log(
    log_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_error_log(store, log_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Error log not found")
    return result


@router.post("/error-logs/{log_id}/resolve", response_model=ErrorLogResponse)
def resolve_error_log(
    log_id: str,
    body: ResolveErrorLogRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.resolve_error_log(store, log_id, body.resolution_notes)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Error log not found")
    if result == "already_resolved":
        raise HTTPException(status_code=422, detail="Error log is already resolved")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)