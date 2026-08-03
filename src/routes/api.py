from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TestRunCreate, TestRunUpdate, TestRunResponse, TestRunListResponse,
    QualityMetricCreate, QualityMetricResponse, QualityMetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store,
        search=search,
        status=status,
        phase=phase,
        complexity=complexity,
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
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_component(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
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
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_component(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# TestRun endpoints
@router.get("/test-runs", response_model=TestRunListResponse)
def list_test_runs(
    component_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="run_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_runs(
        store,
        component_id=component_id,
        status=status,
        test_type=test_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-runs", response_model=TestRunResponse, status_code=201)
def create_test_run(
    body: TestRunCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Check component exists
    component = core.get_component(store, body.component_id)
    if component is None:
        raise HTTPException(status_code=404, detail="Component not found")
    result = core.create_test_run(store, body)
    return result


@router.get("/test-runs/{id}", response_model=TestRunResponse)
def get_test_run(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_run(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test run not found")
    return result


@router.put("/test-runs/{id}", response_model=TestRunResponse)
def update_test_run(
    id: str,
    body: TestRunUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_test_run(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test run not found")
    return result


@router.delete("/test-runs/{id}", status_code=204)
def delete_test_run(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_test_run(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test run not found")
    return None


# QualityMetric endpoints
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    component_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_metrics(
        store,
        component_id=component_id,
        metric_type=metric_type,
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
    # Check component exists
    component = core.get_component(store, body.component_id)
    if component is None:
        raise HTTPException(status_code=404, detail="Component not found")
    result = core.create_quality_metric(store, body)
    return result


@router.get("/quality-metrics/{id}", response_model=QualityMetricResponse)
def get_quality_metric(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_quality_metric(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return result


@router.delete("/quality-metrics/{id}", status_code=204)
def delete_quality_metric(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_quality_metric(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)