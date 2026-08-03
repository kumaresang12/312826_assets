"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    DeploymentCreate, DeploymentUpdate, DeploymentResponse, DeploymentListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    MetricCreate, MetricResponse, MetricListResponse,
    DashboardSummary, HealthResponse, RollbackRequest
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Deployment Endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all deployments with filtering, sorting, and pagination."""
    return core.get_deployments(
        store,
        search=search,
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
    return core.create_deployment(store, body)


@router.get("/deployments/{id}", response_model=DeploymentResponse)
def get_deployment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get deployment by ID."""
    result = core.get_deployment(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.put("/deployments/{id}", response_model=DeploymentResponse)
def update_deployment(
    id: str,
    body: DeploymentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update deployment."""
    result = core.update_deployment(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/deployments/{id}", status_code=204)
def delete_deployment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete deployment."""
    success = core.delete_deployment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return None


@router.post("/deployments/{id}/rollback", response_model=DeploymentResponse)
def rollback_deployment(
    id: str,
    body: RollbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Rollback a deployment."""
    result = core.rollback_deployment(store, id, body.reason)
    if not result:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Incident Endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    deployment_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all incidents with filtering, sorting, and pagination."""
    return core.get_incidents(
        store,
        search=search,
        severity=severity,
        status=status,
        deployment_id=deployment_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new incident."""
    result = core.create_incident(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/incidents/{id}", response_model=IncidentResponse)
def get_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get incident by ID."""
    result = core.get_incident(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{id}", response_model=IncidentResponse)
def update_incident(
    id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update incident."""
    result = core.update_incident(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.delete("/incidents/{id}", status_code=204)
def delete_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete incident."""
    success = core.delete_incident(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Metric Endpoints
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    deployment_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List performance metrics with filtering, sorting, and pagination."""
    return core.get_metrics(
        store,
        deployment_id=deployment_id,
        metric_type=metric_type,
        from_date=from_date,
        to_date=to_date,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/metrics", response_model=MetricResponse, status_code=201)
def create_metric(
    body: MetricCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Record a new metric."""
    result = core.create_metric(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/metrics/{id}", response_model=MetricResponse)
def get_metric(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get metric by ID."""
    result = core.get_metric(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Metric not found")
    return result


@router.delete("/metrics/{id}", status_code=204)
def delete_metric(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete metric."""
    success = core.delete_metric(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Metric not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard summary statistics."""
    return core.get_dashboard_summary(store)