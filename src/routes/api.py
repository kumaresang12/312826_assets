"""API route handlers for Cloud Migration Tracker."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationResponse,
    ApplicationListResponse,
    WaveCreate,
    WaveUpdate,
    WaveResponse,
    WaveListResponse,
    ExecutionCreate,
    ExecutionUpdate,
    ExecutionResponse,
    ExecutionListResponse,
    DashboardSummary,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Application Routes
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all applications with optional filtering."""
    return core.list_applications(
        store,
        search=search,
        status=status,
        wave_id=wave_id,
        environment=environment,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new application."""
    result = core.create_application(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get application by ID."""
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an application."""
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an application."""
    success = core.delete_application(store, application_id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Wave Routes
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="sequence_order"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration waves."""
    return core.list_waves(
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
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get wave by ID."""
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration wave."""
    result = core.delete_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Execution Routes
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    application_id: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List migration executions."""
    return core.list_executions(
        store,
        application_id=application_id,
        wave_id=wave_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/executions", response_model=ExecutionResponse, status_code=201)
def create_execution(
    body: ExecutionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Start a migration execution."""
    result = core.create_execution(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/executions/{execution_id}", response_model=ExecutionResponse)
def get_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get execution by ID."""
    result = core.get_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.put("/executions/{execution_id}", response_model=ExecutionResponse)
def update_execution(
    execution_id: str,
    body: ExecutionUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update execution status."""
    result = core.update_execution(store, execution_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/executions/{execution_id}", status_code=204)
def delete_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Cancel and delete execution."""
    result = core.delete_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard summary."""
    return core.get_dashboard_summary(store)