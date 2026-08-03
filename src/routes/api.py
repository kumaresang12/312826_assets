from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    QualityMetricCreate, QualityMetricUpdate, QualityMetricResponse, QualityMetricListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Module Endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=4),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        wave=wave,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{module_id}", response_model=ModuleResponse)
def update_module(
    module_id: str,
    body: ModuleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_module(store, module_id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Quality Metric Endpoints
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    module_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_quality_metrics(
        store,
        module_id=module_id,
        metric_type=metric_type,
        page=page,
        page_size=page_size
    )


@router.post("/quality-metrics", response_model=QualityMetricResponse, status_code=201)
def create_quality_metric(
    body: QualityMetricCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_quality_metric(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def get_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_quality_metric(store, metric_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return result


@router.put("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def update_quality_metric(
    metric_id: str,
    body: QualityMetricUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_quality_metric(store, metric_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return result


@router.delete("/quality-metrics/{metric_id}", status_code=204)
def delete_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_quality_metric(store, metric_id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return None


# Incident Endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    search: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        search=search,
        module_id=module_id,
        priority=priority,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_incident(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incident(store, incident_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_incident(store, incident_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_incident(store, incident_id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)