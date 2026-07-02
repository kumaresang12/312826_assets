from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PipelineCreate, PipelineUpdate, PipelineResponse, PipelineListResponse,
    ExecutionResponse, ExecutionListResponse,
    TransformationRuleCreate, TransformationRuleUpdate, TransformationRuleResponse, TransformationRuleListResponse,
    ValidationResultResponse, ValidationResultListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Pipeline endpoints
@router.get("/pipelines", response_model=PipelineListResponse)
def list_pipelines(
    source_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    collection: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_pipelines(
        store,
        source_type=source_type,
        status=status,
        collection=collection,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_pipeline(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Pipeline with this name already exists")
    return result


@router.get("/pipelines/{id}", response_model=PipelineResponse)
def get_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_pipeline(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.put("/pipelines/{id}", response_model=PipelineResponse)
def update_pipeline(
    id: str,
    body: PipelineUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_pipeline(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "name_exists":
        raise HTTPException(status_code=400, detail="Pipeline with this name already exists")
    return result


@router.delete("/pipelines/{id}", status_code=204)
def delete_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_pipeline(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{id}/run", response_model=ExecutionResponse, status_code=201)
def run_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.run_pipeline(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "error_status":
        raise HTTPException(status_code=422, detail="Cannot run pipeline in error status")
    if result == "already_running":
        raise HTTPException(status_code=422, detail="Pipeline already has a running execution")
    return result


@router.post("/pipelines/{id}/pause", response_model=PipelineResponse)
def pause_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.pause_pipeline(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "not_active":
        raise HTTPException(status_code=422, detail="Cannot pause pipeline that is not active")
    return result


@router.post("/pipelines/{id}/resume", response_model=PipelineResponse)
def resume_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.resume_pipeline(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "not_paused":
        raise HTTPException(status_code=422, detail="Cannot resume pipeline that is not paused")
    return result


# Execution endpoints
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_executions(
        store,
        pipeline_id=pipeline_id,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/executions/{id}", response_model=ExecutionResponse)
def get_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_execution(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.post("/executions/{id}/cancel", response_model=ExecutionResponse)
def cancel_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.cancel_execution(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if result == "not_running":
        raise HTTPException(status_code=422, detail="Cannot cancel execution that is not running")
    return result


@router.post("/executions/{id}/retry", response_model=ExecutionResponse, status_code=201)
def retry_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.retry_execution(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if result == "not_failed":
        raise HTTPException(status_code=422, detail="Cannot retry execution that has not failed")
    if result == "pipeline_not_found":
        raise HTTPException(status_code=404, detail="Associated pipeline not found")
    return result


# TransformationRule endpoints
@router.get("/transformation-rules", response_model=TransformationRuleListResponse)
def list_transformation_rules(
    collection: Optional[str] = Query(default=None),
    rule_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_transformation_rules(
        store,
        collection=collection,
        rule_type=rule_type,
        is_active=is_active,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/transformation-rules", response_model=TransformationRuleResponse, status_code=201)
def create_transformation_rule(
    body: TransformationRuleCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_transformation_rule(store, body)


@router.get("/transformation-rules/{id}", response_model=TransformationRuleResponse)
def get_transformation_rule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_transformation_rule(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    return result


@router.put("/transformation-rules/{id}", response_model=TransformationRuleResponse)
def update_transformation_rule(
    id: str,
    body: TransformationRuleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_transformation_rule(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    return result


@router.delete("/transformation-rules/{id}", status_code=204)
def delete_transformation_rule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_transformation_rule(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    return None


# ValidationResult endpoints
@router.get("/validation-results", response_model=ValidationResultListResponse)
def list_validation_results(
    execution_id: Optional[str] = Query(default=None),
    validation_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    collection: Optional[str] = Query(default=None),
    sort_by: str = Query(default="validated_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_validation_results(
        store,
        execution_id=execution_id,
        validation_type=validation_type,
        status=status,
        collection=collection,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/validation-results/{id}", response_model=ValidationResultResponse)
def get_validation_result(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_validation_result(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation result not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)