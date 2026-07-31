"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PhaseCreate, PhaseUpdate, PhaseResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    RiskCreate, RiskUpdate, RiskResponse, RiskListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Phase Routes
@router.get("/phases", response_model=List[PhaseResponse])
def list_phases(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="phase_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    """List all migration phases."""
    return core.list_phases(store, status=status, sort_by=sort_by, order=order)


@router.post("/phases", response_model=PhaseResponse, status_code=201)
def create_phase(
    body: PhaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Create a new migration phase."""
    result = core.create_phase(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/phases/{phase_id}", response_model=PhaseResponse)
def get_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get phase by ID."""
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
    """Update a migration phase."""
    result = core.update_phase(store, phase_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/phases/{phase_id}", status_code=204)
def delete_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete a migration phase."""
    result = core.delete_phase(store, phase_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    phase_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """List all migrated components."""
    return core.list_components(
        store,
        phase_id=phase_id,
        status=status,
        component_type=component_type,
        search=search,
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
    """Create a new component."""
    result = core.create_component(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get component by ID."""
    result = core.get_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    """Update a component."""
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete a component."""
    result = core.delete_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Risk Routes
@router.get("/risks", response_model=RiskListResponse)
def list_risks(
    phase_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="severity"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """List all risks."""
    return core.list_risks(
        store,
        phase_id=phase_id,
        severity=severity,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/risks", response_model=RiskResponse, status_code=201)
def create_risk(
    body: RiskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Create a new risk."""
    result = core.create_risk(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/risks/{risk_id}", response_model=RiskResponse)
def get_risk(
    risk_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get risk by ID."""
    result = core.get_risk(store, risk_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Risk not found")
    return result


@router.put("/risks/{risk_id}", response_model=RiskResponse)
def update_risk(
    risk_id: str,
    body: RiskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    """Update a risk."""
    result = core.update_risk(store, risk_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Risk not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/risks/{risk_id}", status_code=204)
def delete_risk(
    risk_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete a risk."""
    result = core.delete_risk(store, risk_id)
    if not result:
        raise HTTPException(status_code=404, detail="Risk not found")
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    """Get dashboard summary."""
    return core.get_dashboard_summary(store)