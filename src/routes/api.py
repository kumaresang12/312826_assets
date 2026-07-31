from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date

from src.database import get_store
from src.schemas import (
    PhaseCreate, PhaseUpdate, PhaseResponse,
    FeatureCreate, FeatureUpdate, FeatureResponse, FeatureListResponse,
    QualityMetricCreate, QualityMetricUpdate, QualityMetricResponse, QualityMetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Phase endpoints
@router.get("/phases", response_model=List[PhaseResponse])
def list_phases(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="phase_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_phases(store, status=status, sort_by=sort_by, order=order)


@router.post("/phases", response_model=PhaseResponse, status_code=201)
def create_phase(
    body: PhaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_phase(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Phase number already exists")
    return result


@router.get("/phases/{phase_id}", response_model=PhaseResponse)
def get_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_phase(store, phase_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    return result


@router.put("/phases/{phase_id}", response_model=PhaseResponse)
def update_phase(
    phase_id: str,
    body: PhaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_phase(store, phase_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    return result


@router.delete("/phases/{phase_id}", status_code=204)
def delete_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_phase(store, phase_id)
    if not success:
        raise HTTPException(status_code=404, detail="Phase not found")
    return None


# Feature endpoints
@router.get("/features", response_model=FeatureListResponse)
def list_features(
    search: Optional[str] = Query(default=None, max_length=100),
    phase_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_features(
        store,
        search=search,
        phase_id=phase_id,
        status=status,
        complexity=complexity,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/features", response_model=FeatureResponse, status_code=201)
def create_feature(
    body: FeatureCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_feature(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    return result


@router.get("/features/{feature_id}", response_model=FeatureResponse)
def get_feature(
    feature_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_feature(store, feature_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature not found")
    return result


@router.put("/features/{feature_id}", response_model=FeatureResponse)
def update_feature(
    feature_id: str,
    body: FeatureUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_feature(store, feature_id, body)
    if result == "phase_not_found":
        raise HTTPException(status_code=404, detail="Phase not found")
    if result is None:
        raise HTTPException(status_code=404, detail="Feature not found")
    return result


@router.delete("/features/{feature_id}", status_code=204)
def delete_feature(
    feature_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_feature(store, feature_id)
    if not success:
        raise HTTPException(status_code=404, detail="Feature not found")
    return None


# Quality Metric endpoints
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    phase_id: Optional[str] = Query(default=None),
    recorded_after: Optional[date] = Query(default=None),
    recorded_before: Optional[date] = Query(default=None),
    sort_by: str = Query(default="recorded_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_quality_metrics(
        store,
        phase_id=phase_id,
        recorded_after=recorded_after,
        recorded_before=recorded_before,
        sort_by=sort_by,
        order=order,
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
        raise HTTPException(status_code=404, detail="Phase not found")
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
    if result == "phase_not_found":
        raise HTTPException(status_code=404, detail="Phase not found")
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


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)