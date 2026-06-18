from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    MigrationCreate, MigrationUpdate, MigrationResponse, MigrationListResponse,
    ValidationCreate, ValidationUpdate, ValidationResponse, ValidationListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Application Routes
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    tier: Optional[int] = Query(default=None, ge=1, le=5),
    migration_strategy: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=5),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        search=search,
        tier=tier,
        migration_strategy=migration_strategy,
        status=status,
        wave=wave,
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
    if result is None:
        raise HTTPException(status_code=400, detail="Application with this name already exists")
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
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Application with this name already exists")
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


# Migration Routes
@router.get("/migrations", response_model=MigrationListResponse)
def list_migrations(
    application_id: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migrations(
        store,
        application_id=application_id,
        task_type=task_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migrations", response_model=MigrationResponse, status_code=201)
def create_migration(
    body: MigrationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_migration(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/migrations/{migration_id}", response_model=MigrationResponse)
def get_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_migration(store, migration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.put("/migrations/{migration_id}", response_model=MigrationResponse)
def update_migration(
    migration_id: str,
    body: MigrationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_migration(store, migration_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.delete("/migrations/{migration_id}", status_code=204)
def delete_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_migration(store, migration_id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration not found")
    return None


# Validation Routes
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    application_id: Optional[str] = Query(default=None),
    validation_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validations(
        store,
        application_id=application_id,
        validation_type=validation_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/validations", response_model=ValidationResponse, status_code=201)
def create_validation(
    body: ValidationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_validation(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/validations/{validation_id}", response_model=ValidationResponse)
def get_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation(store, validation_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.put("/validations/{validation_id}", response_model=ValidationResponse)
def update_validation(
    validation_id: str,
    body: ValidationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_validation(store, validation_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.delete("/validations/{validation_id}", status_code=204)
def delete_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_validation(store, validation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Validation not found")
    return None


# Dashboard Route
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)