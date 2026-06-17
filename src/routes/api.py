from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional
from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, PaginatedWaveResponse,
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, PaginatedApplicationResponse,
    MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskResponse, PaginatedMigrationTaskResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Wave endpoints
@router.get("/waves", response_model=PaginatedWaveResponse)
def list_waves(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="sequence_order"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.create_wave(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    success = core.delete_application(store, application_id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Migration Task endpoints
@router.get("/migration-tasks", response_model=PaginatedMigrationTaskResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None, max_length=100),
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migration_tasks(
        store,
        search=search,
        application_id=application_id,
        status=status,
        assigned_to=assigned_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migration-tasks", response_model=MigrationTaskResponse, status_code=201)
def create_migration_task(
    body: MigrationTaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_migration_task(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(
    task_id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_migration_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_migration_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)