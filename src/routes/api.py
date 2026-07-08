from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, Wave, WaveListResponse,
    ComponentCreate, ComponentUpdate, Component, ComponentListResponse,
    ModuleCreate, ModuleUpdate, Module, ModuleListResponse,
    DashboardMetrics
)
from src.services import core

router = APIRouter()

# Health check endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def get_waves(
    status: Optional[str] = Query(None, regex="^(planning|in_progress|completed|blocked)$"),
    priority: Optional[str] = Query(None, regex="^(high|medium|low)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_waves(store, status=status, priority=priority, page=page, page_size=page_size)
    return WaveListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/waves", response_model=Wave, status_code=201)
def create_wave(body: WaveCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_wave(store, body)

@router.get("/waves/{wave_id}", response_model=Wave)
def get_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    wave = core.get_wave(store, wave_id)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return wave

@router.put("/waves/{wave_id}", response_model=Wave)
def update_wave(wave_id: str, body: WaveUpdate, store: dict[str, Any] = Depends(get_store)):
    wave = core.update_wave(store, wave_id, body)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return wave

@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(wave_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_wave(store, wave_id):
        raise HTTPException(status_code=404, detail="Wave not found")

# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def get_components(
    wave_id: Optional[str] = None,
    status: Optional[str] = Query(None, regex="^(not_started|in_progress|testing|completed)$"),
    framework: Optional[str] = Query(None, regex="^(angular|react)$"),
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_components(
        store, wave_id=wave_id, status=status, framework=framework, 
        search=search, page=page, page_size=page_size
    )
    return ComponentListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/components", response_model=Component, status_code=201)
def create_component(body: ComponentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_component(store, body)

@router.get("/components/{component_id}", response_model=Component)
def get_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    component = core.get_component(store, component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.put("/components/{component_id}", response_model=Component)
def update_component(component_id: str, body: ComponentUpdate, store: dict[str, Any] = Depends(get_store)):
    component = core.update_component(store, component_id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.delete("/components/{component_id}", status_code=204)
def delete_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_component(store, component_id):
        raise HTTPException(status_code=404, detail="Component not found")

# Module endpoints
@router.get("/modules", response_model=ModuleListResponse)
def get_modules(
    status: Optional[str] = Query(None, regex="^(configured|deployed|active|disabled)$"),
    type: Optional[str] = Query(None, regex="^(shell|remote|shared)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_modules(store, status=status, type=type, page=page, page_size=page_size)
    return ModuleListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/modules", response_model=Module, status_code=201)
def create_module(body: ModuleCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_module(store, body)

@router.get("/modules/{module_id}", response_model=Module)
def get_module(module_id: str, store: dict[str, Any] = Depends(get_store)):
    module = core.get_module(store, module_id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.put("/modules/{module_id}", response_model=Module)
def update_module(module_id: str, body: ModuleUpdate, store: dict[str, Any] = Depends(get_store)):
    module = core.update_module(store, module_id, body)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.delete("/modules/{module_id}", status_code=204)
def delete_module(module_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_module(store, module_id):
        raise HTTPException(status_code=404, detail="Module not found")

# Dashboard metrics endpoint
@router.get("/dashboard/metrics", response_model=DashboardMetrics)
def get_dashboard_metrics(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_metrics(store)