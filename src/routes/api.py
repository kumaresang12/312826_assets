from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PipelineCreate,
    PipelineUpdate,
    PipelineResponse,
    PipelineListResponse,
    ExecutionResponse,
    ExecutionListResponse,
    TransformationRuleCreate,
    TransformationRuleUpdate,
    TransformationRuleResponse,
    TransformationRuleListResponse,
    ValidationResultResponse,
    ValidationResultListResponse,
    DashboardStats,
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
    store: dict[str, Any] = Depends(get_store),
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
    success = core.delete_pipeline(store, pipeline_id)
    if not success:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/execute", response_model=ExecutionResponse, status_code=201)
def execute_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    pipeline = core.get_pipeline(store, pipeline_id)
    if pipeline is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if pipeline.get("status") != "active":
        raise HTTPException(status_code=422, detail="Pipeline must be active to execute")
    return core.execute_pipeline(store, pipeline_id)


# Execution endpoints
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_executions(
        store,
        pipeline_id=pipeline_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/executions/{execution_id}", response_model=ExecutionResponse)
def get_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.post("/executions/{execution_id}/cancel", response_model=ExecutionResponse)
def cancel_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    execution = core.get_execution(store, execution_id)
    if execution is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if execution.get("status") != "running":
        raise HTTPException(status_code=422, detail="Only running executions can be cancelled")
    return core.cancel_execution(store, execution_id)


# TransformationRule endpoints
@router.get("/transformation-rules", response_model=TransformationRuleListResponse)
def list_transformation_rules(
    pipeline_id: Optional[str] = Query(default=None),
    rule_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_transformation_rules(
        store,
        pipeline_id=pipeline_id,
        rule_type=rule_type,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/transformation-rules", response_model=TransformationRuleResponse, status_code=201)
def create_transformation_rule(
    body: TransformationRuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    pipeline = core.get_pipeline(store, body.pipeline_id)
    if pipeline is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return core.create_transformation_rule(store, body)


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
    if result is None:
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    return result


@router.delete("/transformation-rules/{rule_id}", status_code=204)
def delete_transformation_rule(
    rule_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_transformation_rule(store, rule_id)
    if not success:
        raise HTTPException(status_code=404, detail="Transformation rule not found")
    return None


# ValidationResult endpoints
@router.get("/validation-results", response_model=ValidationResultListResponse)
def list_validation_results(
    execution_id: Optional[str] = Query(default=None),
    validation_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validation_results(
        store,
        execution_id=execution_id,
        validation_type=validation_type,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.get("/validation-results/{result_id}", response_model=ValidationResultResponse)
def get_validation_result(
    result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation_result(store, result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation result not found")
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)