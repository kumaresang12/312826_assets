from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    MigrationCreate, MigrationUpdate, MigrationResponse, MigrationListResponse,
    TestExecutionCreate, TestExecutionUpdate, TestExecutionResponse, TestExecutionListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Migration Routes
@router.get("/migrations", response_model=MigrationListResponse)
def list_migrations(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migrations(
        store,
        status=status,
        search=search,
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
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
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


# Test Execution Routes
@router.get("/test-executions", response_model=TestExecutionListResponse)
def list_test_executions(
    migration_id: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_executions(
        store,
        migration_id=migration_id,
        result=result,
        test_type=test_type,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-executions", response_model=TestExecutionResponse, status_code=201)
def create_test_execution(
    body: TestExecutionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Validate migration exists
    if not core.get_migration(store, body.migration_id):
        raise HTTPException(status_code=404, detail="Migration not found")
    return core.create_test_execution(store, body)


@router.get("/test-executions/{execution_id}", response_model=TestExecutionResponse)
def get_test_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result


@router.put("/test-executions/{execution_id}", response_model=TestExecutionResponse)
def update_test_execution(
    execution_id: str,
    body: TestExecutionUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_test_execution(store, execution_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return result


@router.delete("/test-executions/{execution_id}", status_code=204)
def delete_test_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_test_execution(store, execution_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test execution not found")
    return None


# Defect Routes
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    migration_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store,
        migration_id=migration_id,
        severity=severity,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Validate migration exists
    if not core.get_migration(store, body.migration_id):
        raise HTTPException(status_code=404, detail="Migration not found")
    return core.create_defect(store, body)


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_defect(store, defect_id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Dashboard Stats Route
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)