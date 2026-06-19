from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    ExecutionCreate, ExecutionUpdate, ExecutionResponse, ExecutionListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_waves(store, status=status, sort_by=sort_by, order=order)


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/waves/{id}", response_model=WaveResponse)
def get_wave(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_wave(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{id}", response_model=WaveResponse)
def update_wave(
    id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_wave(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/waves/{id}", status_code=204)
def delete_wave(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_wave(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    migration_pattern: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    criticality: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        search=search,
        migration_pattern=migration_pattern,
        status=status,
        wave_id=wave_id,
        criticality=criticality,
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
    result = core.create_application(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/applications/{id}", status_code=204)
def delete_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_application(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Execution endpoints
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    application_id: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="scheduled_start"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.create_execution(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/executions/{id}", response_model=ExecutionResponse)
def get_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_execution(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.put("/executions/{id}", response_model=ExecutionResponse)
def update_execution(
    id: str,
    body: ExecutionUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_execution(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/executions/{id}", status_code=204)
def delete_execution(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_execution(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Execution not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)