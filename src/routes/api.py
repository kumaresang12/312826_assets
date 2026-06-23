"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    QualityMetricCreate, QualityMetricResponse, QualityMetricListResponse,
    FeatureFlagCreate, FeatureFlagUpdate, FeatureFlagResponse, FeatureFlagListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Component Endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=4),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration components."""
    return core.get_components(
        store,
        search=search,
        status=status,
        wave=wave,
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
    """Create a new migration component."""
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a component by ID."""
    component = core.get_component(store, component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a component."""
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Component with this name already exists")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    success = core.delete_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Quality Metric Endpoints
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
    """List all quality metrics."""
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
    """Record a new quality metric."""
    result = core.create_quality_metric(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def get_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a quality metric by ID."""
    metric = core.get_quality_metric(store, metric_id)
    if not metric:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return metric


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


# Feature Flag Endpoints
@router.get("/feature-flags", response_model=FeatureFlagListResponse)
def list_feature_flags(
    search: Optional[str] = Query(default=None),
    is_enabled: Optional[bool] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all feature flags."""
    return core.get_feature_flags(
        store,
        search=search,
        is_enabled=is_enabled,
        component_id=component_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/feature-flags", response_model=FeatureFlagResponse, status_code=201)
def create_feature_flag(
    body: FeatureFlagCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new feature flag."""
    result = core.create_feature_flag(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Feature flag with this name already exists")
    return result


@router.get("/feature-flags/{flag_id}", response_model=FeatureFlagResponse)
def get_feature_flag(
    flag_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a feature flag by ID."""
    flag = core.get_feature_flag(store, flag_id)
    if not flag:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return flag


@router.put("/feature-flags/{flag_id}", response_model=FeatureFlagResponse)
def update_feature_flag(
    flag_id: str,
    body: FeatureFlagUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a feature flag."""
    result = core.update_feature_flag(store, flag_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Feature flag with this name already exists")
    return result


@router.delete("/feature-flags/{flag_id}", status_code=204)
def delete_feature_flag(
    flag_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a feature flag."""
    success = core.delete_feature_flag(store, flag_id)
    if not success:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard summary statistics."""
    return core.get_dashboard_summary(store)