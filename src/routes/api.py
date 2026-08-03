"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    DeploymentCreate, DeploymentUpdate, DeploymentResponse, DeploymentListResponse,
    QualityMetricCreate, QualityMetricResponse, QualityMetricListResponse,
    RollbackRequest, DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Module endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=0, le=4),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration modules."""
    return core.get_modules(
        store,
        search=search,
        wave=wave,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration module."""
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Module name already exists")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get module by ID."""
    result = core.get_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{module_id}", response_model=ModuleResponse)
def update_module(
    module_id: str,
    body: ModuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a module."""
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "duplicate_name":
        raise HTTPException(status_code=422, detail="Module name already exists")
    if result == "invalid_status_transition":
        raise HTTPException(status_code=422, detail="Invalid status transition")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a module."""
    success = core.delete_module(store, module_id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Deployment endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    module_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="deployed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all deployments."""
    return core.get_deployments(
        store,
        module_id=module_id,
        status=status,
        environment=environment,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/deployments", response_model=DeploymentResponse, status_code=201)
def create_deployment(
    body: DeploymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new deployment."""
    result = core.create_deployment(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/deployments/{deployment_id}", response_model=DeploymentResponse)
def get_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get deployment by ID."""
    result = core.get_deployment(store, deployment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.put("/deployments/{deployment_id}", response_model=DeploymentResponse)
def update_deployment(
    deployment_id: str,
    body: DeploymentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a deployment."""
    result = core.update_deployment(store, deployment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.delete("/deployments/{deployment_id}", status_code=204)
def delete_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a deployment."""
    success = core.delete_deployment(store, deployment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return None


@router.post("/deployments/{deployment_id}/rollback", response_model=DeploymentResponse)
def rollback_deployment(
    deployment_id: str,
    body: RollbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Trigger rollback for a deployment."""
    result = core.rollback_deployment(store, deployment_id, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if result == "invalid_state":
        raise HTTPException(status_code=422, detail="Cannot rollback deployment in current state")
    return result


# Quality Metric endpoints
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    module_id: Optional[str] = Query(default=None),
    deployment_id: Optional[str] = Query(default=None),
    passes_threshold: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List quality metrics."""
    return core.get_quality_metrics(
        store,
        module_id=module_id,
        deployment_id=deployment_id,
        passes_threshold=passes_threshold,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/quality-metrics", response_model=QualityMetricResponse, status_code=201)
def create_quality_metric(
    body: QualityMetricCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Record a new quality metric."""
    result = core.create_quality_metric(store, body)
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "deployment_not_found":
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.get("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def get_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get quality metric by ID."""
    result = core.get_quality_metric(store, metric_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return result


@router.delete("/quality-metrics/{metric_id}", status_code=204)
def delete_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a quality metric."""
    success = core.delete_quality_metric(store, metric_id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard summary statistics."""
    return core.get_dashboard_summary(store)