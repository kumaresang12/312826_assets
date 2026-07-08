from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse,
    ParallelRunCreate, ParallelRunUpdate, ParallelRunResponse,
    ComplianceCheckCreate, ComplianceCheckUpdate, ComplianceCheckResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
def health_check():
    return {"status": "healthy"}

# Services endpoints
@router.get("/services")
def get_services(
    status: Optional[str] = Query(default=None),
    technology: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_services(
        store, 
        status=status, 
        technology=technology, 
        search=search, 
        page=page, 
        page_size=page_size
    )

@router.post("/services", status_code=201)
def create_service(
    body: ServiceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_service(store, body)

@router.get("/services/{id}")
def get_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.get_service(store, id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.put("/services/{id}")
def update_service(
    id: str,
    body: ServiceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.update_service(store, id, body)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.delete("/services/{id}", status_code=204)
def delete_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_service(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Service not found")

# Parallel runs endpoints
@router.get("/parallel-runs")
def get_parallel_runs(
    status: Optional[str] = Query(default=None),
    service_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_parallel_runs(
        store,
        status=status,
        service_id=service_id,
        page=page,
        page_size=page_size
    )

@router.post("/parallel-runs", status_code=201)
def create_parallel_run(
    body: ParallelRunCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate service exists
    if not core.get_service(store, body.service_id):
        raise HTTPException(status_code=404, detail="Service not found")
    return core.create_parallel_run(store, body)

@router.get("/parallel-runs/{id}")
def get_parallel_run(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    run = core.get_parallel_run(store, id)
    if not run:
        raise HTTPException(status_code=404, detail="Parallel run not found")
    return run

@router.put("/parallel-runs/{id}")
def update_parallel_run(
    id: str,
    body: ParallelRunUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    run = core.update_parallel_run(store, id, body)
    if not run:
        raise HTTPException(status_code=404, detail="Parallel run not found")
    return run

# Compliance checks endpoints
@router.get("/compliance-checks")
def get_compliance_checks(
    status: Optional[str] = Query(default=None),
    check_type: Optional[str] = Query(default=None),
    service_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_compliance_checks(
        store,
        status=status,
        check_type=check_type,
        service_id=service_id,
        page=page,
        page_size=page_size
    )

@router.post("/compliance-checks", status_code=201)
def create_compliance_check(
    body: ComplianceCheckCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate service exists
    if not core.get_service(store, body.service_id):
        raise HTTPException(status_code=404, detail="Service not found")
    return core.create_compliance_check(store, body)

@router.get("/compliance-checks/{id}")
def get_compliance_check(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    check = core.get_compliance_check(store, id)
    if not check:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return check

@router.put("/compliance-checks/{id}")
def update_compliance_check(
    id: str,
    body: ComplianceCheckUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    check = core.update_compliance_check(store, id, body)
    if not check:
        raise HTTPException(status_code=404, detail="Compliance check not found")
    return check

# Dashboard stats endpoint
@router.get("/dashboard/stats")
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)