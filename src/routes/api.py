from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    MetricCreate, MetricResponse, MetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Wave Endpoints
@router.get("/waves", response_model=List[WaveResponse])
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    valid_statuses = ['planned', 'in_progress', 'completed', 'blocked']
    if status and status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    valid_sort_fields = ['wave_number', 'start_date', 'progress_percentage']
    if sort_by not in valid_sort_fields:
        raise HTTPException(status_code=400, detail=f"Invalid sort_by. Must be one of: {valid_sort_fields}")
    
    if order not in ['asc', 'desc']:
        raise HTTPException(status_code=400, detail="Invalid order. Must be 'asc' or 'desc'")
    
    return core.get_waves(store, status=status, sort_by=sort_by, order=order)


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_wave_number":
            raise HTTPException(status_code=400, detail="Wave number already exists")
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    wave = core.get_wave(store, wave_id)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return wave


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_wave(store, wave_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_wave(store, wave_id):
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Defect Endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    wave_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    valid_severities = ['P0', 'P1', 'P2', 'P3']
    if severity and severity not in valid_severities:
        raise HTTPException(status_code=400, detail=f"Invalid severity. Must be one of: {valid_severities}")
    
    valid_statuses = ['open', 'in_progress', 'resolved', 'closed']
    if status and status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    valid_sort_fields = ['created_at', 'severity', 'status']
    if sort_by not in valid_sort_fields:
        raise HTTPException(status_code=400, detail=f"Invalid sort_by. Must be one of: {valid_sort_fields}")
    
    return core.get_defects(
        store, 
        wave_id=wave_id, 
        severity=severity, 
        status=status, 
        search=search,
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    defect = core.get_defect(store, defect_id)
    if not defect:
        raise HTTPException(status_code=404, detail="Defect not found")
    return defect


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_defect(store, defect_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_defect(store, defect_id):
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Metric Endpoints
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    wave_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    valid_metric_types = ['unit_coverage', 'e2e_coverage', 'lighthouse_score', 'bundle_size', 'load_time']
    if metric_type and metric_type not in valid_metric_types:
        raise HTTPException(status_code=400, detail=f"Invalid metric_type. Must be one of: {valid_metric_types}")
    
    valid_sort_fields = ['recorded_at', 'metric_type', 'value']
    if sort_by not in valid_sort_fields:
        raise HTTPException(status_code=400, detail=f"Invalid sort_by. Must be one of: {valid_sort_fields}")
    
    return core.get_metrics(
        store, 
        wave_id=wave_id, 
        metric_type=metric_type, 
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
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
    if not core.delete_metric(store, metric_id):
        raise HTTPException(status_code=404, detail="Metric not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)