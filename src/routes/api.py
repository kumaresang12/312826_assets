from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    SprintCreate, SprintUpdate, SprintResponse, SprintListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Module Endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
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
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Module with this name already exists")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_module(store, module_id)
    if not result:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Sprint Endpoints
@router.get("/sprints", response_model=SprintListResponse)
def list_sprints(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sprints(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/sprints", response_model=SprintResponse, status_code=201)
def create_sprint(
    body: SprintCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_sprint(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Sprint with this name already exists")
    if result == "invalid_dates":
        raise HTTPException(status_code=400, detail="end_date must be greater than start_date")
    return result


@router.get("/sprints/{sprint_id}", response_model=SprintResponse)
def get_sprint(
    sprint_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_sprint(store, sprint_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Sprint not found")
    return result


@router.put("/sprints/{sprint_id}", response_model=SprintResponse)
def update_sprint(
    sprint_id: str,
    body: SprintUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_sprint(store, sprint_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Sprint not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Sprint with this name already exists")
    if result == "invalid_dates":
        raise HTTPException(status_code=400, detail="end_date must be greater than start_date")
    return result


@router.delete("/sprints/{sprint_id}", status_code=204)
def delete_sprint(
    sprint_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_sprint(store, sprint_id)
    if not result:
        raise HTTPException(status_code=404, detail="Sprint not found")
    return None


# Incident Endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        search=search,
        severity=severity,
        status=status,
        module_id=module_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_incident(store, body)
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incident(store, incident_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_incident(store, incident_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_incident(store, incident_id)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)