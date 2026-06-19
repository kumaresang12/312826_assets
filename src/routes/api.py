from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WorkloadCreate, WorkloadUpdate, WorkloadResponse, WorkloadListResponse,
    ValidationCreate, ValidationUpdate, ValidationResponse, ValidationListResponse,
    ConfigurationCreate, ConfigurationUpdate, ConfigurationResponse, ConfigurationListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Workload endpoints
@router.get("/workloads", response_model=WorkloadListResponse)
def list_workloads(
    search: Optional[str] = Query(default=None),
    wave: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    migration_pattern: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_workloads(
        store,
        search=search,
        wave=wave,
        status=status,
        migration_pattern=migration_pattern,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/workloads", response_model=WorkloadResponse, status_code=201)
def create_workload(
    body: WorkloadCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_workload(store, body)


@router.get("/workloads/{workload_id}", response_model=WorkloadResponse)
def get_workload(
    workload_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_workload(store, workload_id)
    if not result:
        raise HTTPException(status_code=404, detail="Workload not found")
    return result


@router.put("/workloads/{workload_id}", response_model=WorkloadResponse)
def update_workload(
    workload_id: str,
    body: WorkloadUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_workload(store, workload_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Workload not found")
    return result


@router.delete("/workloads/{workload_id}", status_code=204)
def delete_workload(
    workload_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_workload(store, workload_id)
    if not success:
        raise HTTPException(status_code=404, detail="Workload not found")
    return None


# Validation endpoints
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    workload_id: Optional[str] = Query(default=None),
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
        workload_id=workload_id,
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
    workload = store["workloads"].get(body.workload_id)
    if not workload:
        raise HTTPException(status_code=404, detail="Workload not found")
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


# Configuration endpoints
@router.get("/configurations", response_model=ConfigurationListResponse)
def list_configurations(
    workload_id: Optional[str] = Query(default=None),
    doc_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_configurations(
        store,
        workload_id=workload_id,
        doc_type=doc_type,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/configurations", response_model=ConfigurationResponse, status_code=201)
def create_configuration(
    body: ConfigurationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    workload = store["workloads"].get(body.workload_id)
    if not workload:
        raise HTTPException(status_code=404, detail="Workload not found")
    return core.create_configuration(store, body)


@router.get("/configurations/{configuration_id}", response_model=ConfigurationResponse)
def get_configuration(
    configuration_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_configuration(store, configuration_id)
    if not result:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return result


@router.put("/configurations/{configuration_id}", response_model=ConfigurationResponse)
def update_configuration(
    configuration_id: str,
    body: ConfigurationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_configuration(store, configuration_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return result


@router.delete("/configurations/{configuration_id}", status_code=204)
def delete_configuration(
    configuration_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_configuration(store, configuration_id)
    if not success:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)