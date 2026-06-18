from typing import Any, Optional, List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    BundleCreate, BundleUpdate, BundleResponse, PaginatedBundleResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, PaginatedComponentResponse,
    MetricCreate, MetricResponse, PaginatedMetricResponse,
    DashboardSummary, ErrorResponse
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Bundle endpoints
@router.get("/bundles", response_model=PaginatedBundleResponse)
def list_bundles(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_bundles(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/bundles", response_model=BundleResponse, status_code=201)
def create_bundle(
    body: BundleCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_bundle(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/bundles/{bundle_id}", response_model=BundleResponse)
def get_bundle(
    bundle_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    bundle = core.get_bundle(store, bundle_id)
    if not bundle:
        raise HTTPException(status_code=404, detail="Bundle not found")
    return bundle


@router.put("/bundles/{bundle_id}", response_model=BundleResponse)
def update_bundle(
    bundle_id: str,
    body: BundleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_bundle(store, bundle_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Bundle not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/bundles/{bundle_id}", status_code=204)
def delete_bundle(
    bundle_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_bundle(store, bundle_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bundle not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result)
    return None


# Component endpoints
@router.get("/components", response_model=PaginatedComponentResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    bundle_id: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store,
        search=search,
        status=status,
        bundle_id=bundle_id,
        complexity=complexity,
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
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    component = core.get_component(store, component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_component(store, component_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_component(store, component_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Metric endpoints
@router.get("/metrics", response_model=PaginatedMetricResponse)
def list_metrics(
    component_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    recorded_after: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_metrics(
        store,
        component_id=component_id,
        metric_type=metric_type,
        recorded_after=recorded_after,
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
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/metrics/{metric_id}", response_model=MetricResponse)
def get_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    metric = core.get_metric(store, metric_id)
    if not metric:
        raise HTTPException(status_code=404, detail="Metric not found")
    return metric


@router.delete("/metrics/{metric_id}", status_code=204)
def delete_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_metric(store, metric_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Metric not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)