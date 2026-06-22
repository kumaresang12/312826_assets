from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, ServiceListResponse,
    MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskResponse, MigrationTaskListResponse,
    ApiContractCreate, ApiContractUpdate, ApiContractResponse, ApiContractListResponse,
    DashboardStats, ErrorResponse
)
from src.services import core

router = APIRouter()


# Service Endpoints
@router.get("/services", response_model=ServiceListResponse)
def list_services(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    source_framework: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_services(
        store,
        search=search,
        status=status,
        source_framework=source_framework,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_service(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Service with this name already exists")
    return result


@router.get("/services/{service_id}", response_model=ServiceResponse)
def get_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_service(store, service_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.put("/services/{service_id}", response_model=ServiceResponse)
def update_service(
    service_id: str,
    body: ServiceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_service(store, service_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    if result == "name_conflict":
        raise HTTPException(status_code=400, detail="Cannot change name when service has tasks")
    return result


@router.delete("/services/{service_id}", status_code=204)
def delete_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_service(store, service_id)
    if not result:
        raise HTTPException(status_code=404, detail="Service not found")
    return None


# Migration Task Endpoints
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    service_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migration_tasks(
        store,
        service_id=service_id,
        status=status,
        task_type=task_type,
        search=search,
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
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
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
    if result == "running":
        raise HTTPException(status_code=400, detail="Cannot update a running task")
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    if result == "not_allowed":
        raise HTTPException(status_code=400, detail="Cannot delete task with status running, completed, or failed")
    return None


@router.post("/migration-tasks/{task_id}/execute", response_model=MigrationTaskResponse)
def execute_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.execute_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    if result == "not_queued":
        raise HTTPException(status_code=400, detail="Task can only be executed when status is queued")
    return result


@router.post("/migration-tasks/{task_id}/cancel", response_model=MigrationTaskResponse)
def cancel_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    if result == "not_allowed":
        raise HTTPException(status_code=400, detail="Task can only be cancelled when status is queued or running")
    return result


# API Contract Endpoints
@router.get("/api-contracts", response_model=ApiContractListResponse)
def list_api_contracts(
    service_id: Optional[str] = Query(default=None),
    parity_status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_api_contracts(
        store,
        service_id=service_id,
        parity_status=parity_status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/api-contracts", response_model=ApiContractResponse, status_code=201)
def create_api_contract(
    body: ApiContractCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_api_contract(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Contract with this service_id, endpoint_path, and http_method already exists")
    return result


@router.get("/api-contracts/{contract_id}", response_model=ApiContractResponse)
def get_api_contract(
    contract_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_api_contract(store, contract_id)
    if result is None:
        raise HTTPException(status_code=404, detail="API contract not found")
    return result


@router.put("/api-contracts/{contract_id}", response_model=ApiContractResponse)
def update_api_contract(
    contract_id: str,
    body: ApiContractUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_api_contract(store, contract_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="API contract not found")
    return result


@router.delete("/api-contracts/{contract_id}", status_code=204)
def delete_api_contract(
    contract_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_api_contract(store, contract_id)
    if not result:
        raise HTTPException(status_code=404, detail="API contract not found")
    return None


@router.post("/api-contracts/{contract_id}/verify", response_model=ApiContractResponse)
def verify_api_contract(
    contract_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.verify_api_contract(store, contract_id)
    if result is None:
        raise HTTPException(status_code=404, detail="API contract not found")
    return result


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)