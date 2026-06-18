from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    QualityGateCreate, QualityGateUpdate, QualityGateResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Wave endpoints
@router.get("/waves", response_model=List[WaveResponse])
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.list_waves(store, status=status, sort_by=sort_by, order=order)
    return result


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(body: WaveCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_wave(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Wave number already exists")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(wave_id: str, body: WaveUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_wave(store, wave_id)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None, max_length=100),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="priority_score"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_components(
        store,
        search=search,
        wave_id=wave_id,
        status=status,
        complexity=complexity,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(body: ComponentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_component(store, body)
    if result == "wave_not_found":
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(component_id: str, body: ComponentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "wave_not_found":
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Quality Gate endpoints
@router.get("/quality-gates", response_model=List[QualityGateResponse])
def list_quality_gates(
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_quality_gates(store, wave_id=wave_id, status=status, sort_by=sort_by, order=order)


@router.post("/quality-gates", response_model=QualityGateResponse, status_code=201)
def create_quality_gate(body: QualityGateCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_quality_gate(store, body)
    if result == "wave_not_found":
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.get("/quality-gates/{gate_id}", response_model=QualityGateResponse)
def get_quality_gate(gate_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_quality_gate(store, gate_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.put("/quality-gates/{gate_id}", response_model=QualityGateResponse)
def update_quality_gate(gate_id: str, body: QualityGateUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_quality_gate(store, gate_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.delete("/quality-gates/{gate_id}", status_code=204)
def delete_quality_gate(gate_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_quality_gate(store, gate_id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return None


# Dashboard stats
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)