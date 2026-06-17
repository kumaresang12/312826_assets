"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, PaginatedWaveResponse,
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, PaginatedApplicationResponse,
    ExecutionCreate, ExecutionUpdate, ExecutionResponse, PaginatedExecutionResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Wave endpoints
@router.get("/waves", response_model=PaginatedWaveResponse)
def list_waves(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="sequence_number"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration waves."""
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
    result = core.create_wave(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Wave with this sequence number or name already exists")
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
    """Update a wave."""
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a wave."""
    success = core.delete_wave(store, wave_id)
    if not success:
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Application endpoints
@router.get("/applications", response_model=PaginatedApplicationResponse)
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
    """List all applications."""
    return core.get_applications(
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
    if result == "wave_not_found":
        raise HTTPException(status_code=404, detail="Wave not found")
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
    if result == "wave_not_found":
        raise HTTPException(status_code=404, detail="Wave not found")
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


# Execution endpoints
@router.get("/executions", response_model=PaginatedExecutionResponse)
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
    """List all migration executions."""
    return core.get_executions(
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
    """Start a new migration execution."""
    result = core.create_execution(store, body)
    if result == "application_not_found":
        raise HTTPException(status_code=404, detail="Application not found")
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
    """Update an execution."""
    result = core.update_execution(store, execution_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.delete("/executions/{execution_id}", status_code=204)
def delete_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an execution record."""
    success = core.delete_execution(store, execution_id)
    if not success:
        raise HTTPException(status_code=404, detail="Execution not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard summary."""
    return core.get_dashboard_summary(store)