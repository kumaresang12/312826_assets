from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    MetricCreate, MetricResponse, MetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Module Routes
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        phase=phase,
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
        raise HTTPException(status_code=422, detail="Module with this name already exists")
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
    if result == "validation_error":
        raise HTTPException(status_code=422, detail="migrated_components cannot exceed total_components")
    if result == "name_exists":
        raise HTTPException(status_code=422, detail="Module with this name already exists")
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


# Defect Routes
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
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
    return core.get_defects(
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


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_defect(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_defect(store, defect_id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Metric Routes
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    module_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_metrics(
        store,
        module_id=module_id,
        sort_by=sort_by,
        order=order,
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
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/metrics/{metric_id}", response_model=MetricResponse)
def get_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_metric(store, metric_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Metric not found")
    return result


@router.delete("/metrics/{metric_id}", status_code=204)
def delete_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_metric(store, metric_id)
    if not success:
        raise HTTPException(status_code=404, detail="Metric not found")
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)