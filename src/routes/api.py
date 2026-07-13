from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    PipelineRequest, PipelineResponse, PipelineUpdate, PaginatedPipelineResponse,
    ExecutionRequest, ExecutionResponse, PaginatedExecutionResponse,
    DeploymentResponse, PaginatedDeploymentResponse
)
from src.services import core

router = APIRouter()

# Pipeline routes
@router.get("/pipelines", response_model=PaginatedPipelineResponse)
def get_pipelines(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_pipelines(
        store, search=search, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return PaginatedPipelineResponse(
        items=result["pipelines"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_pipeline(store, body)

@router.get("/pipelines/{id}", response_model=PipelineResponse)
def get_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    pipeline = core.get_pipeline(store, id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline

@router.put("/pipelines/{id}", response_model=PipelineResponse)
def update_pipeline(
    id: str,
    body: PipelineRequest,
    store: dict[str, Any] = Depends(get_store)
):
    pipeline = core.update_pipeline(store, id, body)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline

@router.delete("/pipelines/{id}", status_code=204)
def delete_pipeline(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_pipeline(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Pipeline not found")

# Execution routes
@router.get("/executions", response_model=PaginatedExecutionResponse)
def get_executions(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    trigger: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_executions(
        store, pipeline_id=pipeline_id, status=status, trigger=trigger,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return PaginatedExecutionResponse(
        items=result["executions"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.post("/executions", response_model=ExecutionResponse, status_code=201)
def create_execution(
    body: ExecutionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_execution(store, body)

@router.get("/executions/{id}", response_model=ExecutionResponse)
def get_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    execution = core.get_execution(store, id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution

@router.post("/executions/{id}/cancel", response_model=ExecutionResponse)
def cancel_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    execution = core.cancel_execution(store, id)
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution

# Deployment routes
@router.get("/deployments", response_model=PaginatedDeploymentResponse)
def get_deployments(
    environment: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="deployed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_deployments(
        store, environment=environment, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return PaginatedDeploymentResponse(
        items=result["deployments"],
        total=result["pagination"]["total_items"],
        page=result["pagination"]["page"],
        page_size=result["pagination"]["page_size"]
    )

@router.get("/deployments/{id}", response_model=DeploymentResponse)
def get_deployment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deployment = core.get_deployment(store, id)
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment

@router.post("/deployments/{id}/rollback", response_model=DeploymentResponse)
def rollback_deployment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deployment = core.rollback_deployment(store, id)
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment