from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PipelineCreate, PipelineUpdate, PipelineResponse, PipelineListResponse,
    MigrationJobResponse, MigrationJobListResponse, RollbackRequest,
    CheckpointResponse, CheckpointListResponse, CheckpointReview,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Pipeline endpoints
@router.get("/pipelines", response_model=PipelineListResponse)
def list_pipelines(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    data_sensitivity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipelines(
        store,
        search=search,
        status=status,
        data_sensitivity=data_sensitivity,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_pipeline(store, body)


@router.get("/pipelines/{id}", response_model=PipelineResponse)
def get_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    pipeline = core.get_pipeline(store, id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline


@router.put("/pipelines/{id}", response_model=PipelineResponse)
def update_pipeline(
    id: str,
    body: PipelineUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_pipeline(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/pipelines/{id}", status_code=204)
def delete_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_pipeline(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/pipelines/{id}/execute", response_model=MigrationJobResponse, status_code=201)
def execute_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.execute_pipeline(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Migration Job endpoints
@router.get("/migration-jobs", response_model=MigrationJobListResponse)
def list_migration_jobs(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migration_jobs(
        store,
        pipeline_id=pipeline_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/migration-jobs/{id}", response_model=MigrationJobResponse)
def get_migration_job(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    job = core.get_migration_job(store, id)
    if not job:
        raise HTTPException(status_code=404, detail="Migration job not found")
    return job


@router.post("/migration-jobs/{id}/pause", response_model=MigrationJobResponse)
def pause_migration_job(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.pause_migration_job(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration job not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/migration-jobs/{id}/resume", response_model=MigrationJobResponse)
def resume_migration_job(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.resume_migration_job(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration job not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/migration-jobs/{id}/rollback", response_model=MigrationJobResponse)
def rollback_migration_job(
    id: str,
    body: RollbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.rollback_migration_job(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration job not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Checkpoint endpoints
@router.get("/checkpoints", response_model=CheckpointListResponse)
def list_checkpoints(
    job_id: Optional[str] = Query(default=None),
    checkpoint_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_checkpoints(
        store,
        job_id=job_id,
        checkpoint_type=checkpoint_type,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.get("/checkpoints/{id}", response_model=CheckpointResponse)
def get_checkpoint(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    checkpoint = core.get_checkpoint(store, id)
    if not checkpoint:
        raise HTTPException(status_code=404, detail="Checkpoint not found")
    return checkpoint


@router.post("/checkpoints/{id}/review", response_model=CheckpointResponse)
def review_checkpoint(
    id: str,
    body: CheckpointReview,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.review_checkpoint(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Checkpoint not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)