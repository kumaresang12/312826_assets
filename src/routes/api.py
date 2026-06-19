from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ResourceCreate, ResourceUpdate, ResourceResponse, ResourceListResponse,
    PipelineCreate, PipelineUpdate, PipelineResponse, PipelineListResponse,
    ExecutionResponse, ExecutionListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Resource Endpoints
@router.get("/resources", response_model=ResourceListResponse)
def list_resources(
    search: Optional[str] = Query(default=None),
    resource_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_resources(
        store,
        search=search,
        resource_type=resource_type,
        status=status,
        environment=environment,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/resources", response_model=ResourceResponse, status_code=201)
def create_resource(
    body: ResourceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_resource(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/resources/{resource_id}", response_model=ResourceResponse)
def get_resource(
    resource_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    resource = core.get_resource(store, resource_id)
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource


@router.put("/resources/{resource_id}", response_model=ResourceResponse)
def update_resource(
    resource_id: str,
    body: ResourceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    resource = core.update_resource(store, resource_id, body)
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource


@router.delete("/resources/{resource_id}", status_code=204)
def delete_resource(
    resource_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_resource(store, resource_id)
    if not success:
        raise HTTPException(status_code=404, detail="Resource not found")
    return None


# Pipeline Endpoints
@router.get("/pipelines", response_model=PipelineListResponse)
def list_pipelines(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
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
        environment=environment,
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
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    pipeline = core.get_pipeline(store, pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(
    pipeline_id: str,
    body: PipelineUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    pipeline = core.update_pipeline(store, pipeline_id, body)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_pipeline(store, pipeline_id)
    if not success:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/trigger", response_model=ExecutionResponse, status_code=201)
def trigger_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.trigger_pipeline(store, pipeline_id)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Execution Endpoints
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
    execution = core.get_execution(store, execution_id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution


@router.post("/executions/{execution_id}/cancel", response_model=ExecutionResponse)
def cancel_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_execution(store, execution_id)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)