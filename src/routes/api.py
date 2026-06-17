from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    MigrationCreate, MigrationUpdate, MigrationResponse, MigrationListResponse,
    TestExecutionCreate, TestExecutionUpdate, TestExecutionResponse, TestExecutionListResponse,
    ValidationCreate, ValidationUpdate, ValidationResponse, ValidationListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Migration Endpoints
@router.get("/migrations", response_model=MigrationListResponse)
def list_migrations(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migrations(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/migrations", response_model=MigrationResponse, status_code=201)
def create_migration(
    body: MigrationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration(store, body)


@router.get("/migrations/{migration_id}", response_model=MigrationResponse)
def get_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_migration(store, migration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.put("/migrations/{migration_id}", response_model=MigrationResponse)
def update_migration(
    migration_id: str,
    body: MigrationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_migration(store, migration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Migration not found")
    return result


@router.delete("/migrations/{migration_id}", status_code=204)
def delete_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_migration(store, migration_id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration not found")
    return None


# Test Execution Endpoints
@router.get("/test-executions", response_model=TestExecutionListResponse)
def list_test_executions(
    migration_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_executions(
        store,
        migration_id=migration_id,
        test_type=test_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-executions", response_model=TestExecutionResponse, status_code=201)
def create_test_execution(
    body: TestExecutionCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify migration exists
    migration = core.get_migration(store, body.migration_id)
    if not migration:
        raise HTTPException(status_code=404, detail="Migration not found")
    return core.create_test_execution(store, body)


@router.get("/test-executions/{execution_id}", response_model=TestExecutionResponse)
def get_test_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_execution(store, execution_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result


@router.put("/test-executions/{execution_id}", response_model=TestExecutionResponse)
def update_test_execution(
    execution_id: str,
    body: TestExecutionUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_test_execution(store, execution_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result


@router.delete("/test-executions/{execution_id}", status_code=204)
def delete_test_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_execution(store, execution_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return None


# Validation Endpoints
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    migration_id: Optional[str] = Query(default=None),
    validation_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_validations(
        store,
        migration_id=migration_id,
        validation_type=validation_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/validations", response_model=ValidationResponse, status_code=201)
def create_validation(
    body: ValidationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify migration exists
    migration = core.get_migration(store, body.migration_id)
    if not migration:
        raise HTTPException(status_code=404, detail="Migration not found")
    return core.create_validation(store, body)


@router.get("/validations/{validation_id}", response_model=ValidationResponse)
def get_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_validation(store, validation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.put("/validations/{validation_id}", response_model=ValidationResponse)
def update_validation(
    validation_id: str,
    body: ValidationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_validation(store, validation_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.delete("/validations/{validation_id}", status_code=204)
def delete_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_validation(store, validation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Validation not found")
    return None


@router.post("/validations/{validation_id}/run", response_model=ValidationResponse)
def run_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.run_validation(store, validation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)