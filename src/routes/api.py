from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskResponse, MigrationTaskListResponse,
    InfrastructureComponentCreate, InfrastructureComponentUpdate, InfrastructureComponentResponse, InfrastructureComponentListResponse,
    ValidationCheckCreate, ValidationCheckUpdate, ValidationCheckResponse, ValidationCheckListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Migration Tasks Routes
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migration_tasks(
        store,
        search=search,
        status=status,
        phase=phase,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/migration-tasks", response_model=MigrationTaskResponse, status_code=201)
def create_migration_task(
    body: MigrationTaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration_task(store, body)


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(
    task_id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_migration_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_migration_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return None


# Infrastructure Components Routes
@router.get("/infrastructure-components", response_model=InfrastructureComponentListResponse)
def list_infrastructure_components(
    search: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_infrastructure_components(
        store,
        search=search,
        component_type=component_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/infrastructure-components", response_model=InfrastructureComponentResponse, status_code=201)
def create_infrastructure_component(
    body: InfrastructureComponentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_infrastructure_component(store, body)


@router.get("/infrastructure-components/{component_id}", response_model=InfrastructureComponentResponse)
def get_infrastructure_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_infrastructure_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Infrastructure component not found")
    return result


@router.put("/infrastructure-components/{component_id}", response_model=InfrastructureComponentResponse)
def update_infrastructure_component(
    component_id: str,
    body: InfrastructureComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_infrastructure_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Infrastructure component not found")
    return result


@router.delete("/infrastructure-components/{component_id}", status_code=204)
def delete_infrastructure_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_infrastructure_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Infrastructure component not found")
    return None


# Validation Checks Routes
@router.get("/validation-checks", response_model=ValidationCheckListResponse)
def list_validation_checks(
    search: Optional[str] = Query(default=None),
    check_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    migration_task_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_validation_checks(
        store,
        search=search,
        check_type=check_type,
        result=result,
        migration_task_id=migration_task_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/validation-checks", response_model=ValidationCheckResponse, status_code=201)
def create_validation_check(
    body: ValidationCheckCreate,
    store: dict[str, Any] = Depends(get_store)
):
    task = store["migration_tasks"].get(body.migration_task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return core.create_validation_check(store, body)


@router.get("/validation-checks/{check_id}", response_model=ValidationCheckResponse)
def get_validation_check(
    check_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_validation_check(store, check_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation check not found")
    return result


@router.put("/validation-checks/{check_id}", response_model=ValidationCheckResponse)
def update_validation_check(
    check_id: str,
    body: ValidationCheckUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_validation_check(store, check_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation check not found")
    return result


@router.delete("/validation-checks/{check_id}", status_code=204)
def delete_validation_check(
    check_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_validation_check(store, check_id)
    if not success:
        raise HTTPException(status_code=404, detail="Validation check not found")
    return None


@router.post("/validation-checks/{check_id}/execute", response_model=ValidationCheckResponse)
def execute_validation_check(
    check_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.execute_validation_check(store, check_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation check not found")
    return result


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)