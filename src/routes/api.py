from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    MetricCreate, MetricResponse, MetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Component Endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store,
        search=search,
        status=status,
        phase=phase,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_component(store, body)


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_component(store, component_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Defect Endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store,
        search=search,
        priority=priority,
        status=status,
        component_id=component_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    if body.component_id:
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    return core.create_defect(store, body)


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    if body.component_id:
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    result = core.update_defect(store, defect_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_defect(store, defect_id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Metric Endpoints
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    metric_type: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="recorded_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_metrics(
        store,
        metric_type=metric_type,
        start_date=start_date,
        end_date=end_date,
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
    return core.create_metric(store, body)


@router.get("/metrics/{metric_id}", response_model=MetricResponse)
def get_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_metric(store, metric_id)
    if not result:
        raise HTTPException(status_code=404, detail="Metric not found")
    return result


@router.delete("/metrics/{metric_id}", status_code=204)
def delete_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_metric(store, metric_id)
    if not success:
        raise HTTPException(status_code=404, detail="Metric not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)