from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    MetricCreate, MetricResponse, MetricListResponse,
    QualityGateCreate, QualityGateResponse, QualityGateListResponse,
    DashboardSummaryResponse
)
from src.services import core

router = APIRouter()


# Component Endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store,
        search=search,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_component(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_component(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_component(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Metric Endpoints
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    component_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_metrics(
        store,
        component_id=component_id,
        metric_type=metric_type,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size
    )


@router.post("/metrics", response_model=MetricResponse, status_code=201)
def create_metric(
    body: MetricCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_metric(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/metrics/{id}", response_model=MetricResponse)
def get_metric(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_metric(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Metric not found")
    return result


@router.delete("/metrics/{id}", status_code=204)
def delete_metric(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_metric(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Metric not found")
    return None


# Quality Gate Endpoints
@router.get("/quality-gates", response_model=QualityGateListResponse)
def list_quality_gates(
    component_id: Optional[str] = Query(default=None),
    gate_type: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_quality_gates(
        store,
        component_id=component_id,
        gate_type=gate_type,
        passed=passed,
        page=page,
        page_size=page_size
    )


@router.post("/quality-gates", response_model=QualityGateResponse, status_code=201)
def create_quality_gate(
    body: QualityGateCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_quality_gate(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/quality-gates/{id}", response_model=QualityGateResponse)
def get_quality_gate(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_quality_gate(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.delete("/quality-gates/{id}", status_code=204)
def delete_quality_gate(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_quality_gate(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)