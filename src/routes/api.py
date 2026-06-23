"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TestResultCreate, TestResultResponse, TestResultListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List migration waves with optional filtering and sorting."""
    return core.get_waves(
        store,
        search=search,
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
    if body.end_date < body.start_date:
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    return core.create_wave(store, body)


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get wave details by ID."""
    wave = core.get_wave(store, wave_id)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return wave


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an existing migration wave."""
    existing = core.get_wave(store, wave_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Wave not found")
    
    # Validate date constraint
    new_start = body.start_date if body.start_date is not None else existing["start_date"]
    new_end = body.end_date if body.end_date is not None else existing["end_date"]
    if new_end < new_start:
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    
    updated = core.update_wave(store, wave_id, body)
    return updated


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration wave."""
    if not core.delete_wave(store, wave_id):
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None, max_length=100),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List components with optional filtering and sorting."""
    return core.get_components(
        store,
        search=search,
        wave_id=wave_id,
        status=status,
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
    """Create a new component."""
    if body.wave_id:
        wave = core.get_wave(store, body.wave_id)
        if not wave:
            raise HTTPException(status_code=404, detail="Wave not found")
    return core.create_component(store, body)


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get component details by ID."""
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
    """Update an existing component."""
    existing = core.get_component(store, component_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Component not found")
    
    if body.wave_id is not None:
        if body.wave_id != "":
            wave = core.get_wave(store, body.wave_id)
            if not wave:
                raise HTTPException(status_code=404, detail="Wave not found")
    
    updated = core.update_component(store, component_id, body)
    return updated


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    if not core.delete_component(store, component_id):
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Test Result endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    component_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List test results with optional filtering."""
    return core.get_test_results(
        store,
        component_id=component_id,
        test_type=test_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Record a new test result."""
    component = core.get_component(store, body.component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return core.create_test_result(store, body)


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get test result details by ID."""
    result = core.get_test_result(store, test_result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test result."""
    if not core.delete_test_result(store, test_result_id):
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Dashboard Stats endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get aggregated statistics for the migration dashboard."""
    return core.get_dashboard_stats(store)