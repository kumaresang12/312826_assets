"""API route handlers for Migration Tracker."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    QualityReportCreate, QualityReportUpdate, QualityReportResponse, QualityReportListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Wave Routes
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration waves."""
    return core.get_waves(
        store,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration wave."""
    result = core.create_wave(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Wave with this name already exists")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific migration wave."""
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a migration wave."""
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Wave with this name already exists")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration wave."""
    result = core.delete_wave(store, wave_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Wave not found")
    if result == "has_components":
        raise HTTPException(status_code=409, detail="Cannot delete wave with existing components")
    return None


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None, max_length=100),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration components."""
    return core.get_components(
        store,
        search=search,
        wave_id=wave_id,
        status=status,
        priority=priority,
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
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific component."""
    result = core.get_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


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
    if result == "wave_not_found":
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    result = core.delete_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Quality Report Routes
@router.get("/quality-reports", response_model=QualityReportListResponse)
def list_quality_reports(
    component_id: Optional[str] = Query(default=None),
    report_type: Optional[str] = Query(default=None),
    passed_quality_gate: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="report_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all quality reports."""
    return core.get_quality_reports(
        store,
        component_id=component_id,
        report_type=report_type,
        passed_quality_gate=passed_quality_gate,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/quality-reports", response_model=QualityReportResponse, status_code=201)
def create_quality_report(
    body: QualityReportCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new quality report."""
    result = core.create_quality_report(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/quality-reports/{report_id}", response_model=QualityReportResponse)
def get_quality_report(
    report_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific quality report."""
    result = core.get_quality_report(store, report_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality report not found")
    return result


@router.put("/quality-reports/{report_id}", response_model=QualityReportResponse)
def update_quality_report(
    report_id: str,
    body: QualityReportUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a quality report."""
    result = core.update_quality_report(store, report_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality report not found")
    return result


@router.delete("/quality-reports/{report_id}", status_code=204)
def delete_quality_report(
    report_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a quality report."""
    result = core.delete_quality_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality report not found")
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard summary statistics."""
    return core.get_dashboard_summary(store)