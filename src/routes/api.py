from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, ServiceListResponse,
    ValidationCreate, ValidationUpdate, ValidationResponse, ValidationListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    DashboardSummary, ErrorResponse
)
from src.services import core

router = APIRouter()


# Service Routes
@router.get("/services", response_model=ServiceListResponse)
def list_services(
    status: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_services(
        store,
        status=status,
        wave=wave,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_service(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Service with this name already exists")
    return result


@router.get("/services/{service_id}", response_model=ServiceResponse)
def get_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_service(store, service_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.put("/services/{service_id}", response_model=ServiceResponse)
def update_service(
    service_id: str,
    body: ServiceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_service(store, service_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Service with this name already exists")
    return result


@router.delete("/services/{service_id}", status_code=204)
def delete_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_service(store, service_id)
    if not result:
        raise HTTPException(status_code=404, detail="Service not found")
    return None


# Validation Routes
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    service_id: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="run_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_validations(
        store,
        service_id=service_id,
        result_filter=result,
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
    service = core.get_service(store, body.service_id)
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return core.create_validation(store, body)


@router.get("/validations/{validation_id}", response_model=ValidationResponse)
def get_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_validation(store, validation_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.put("/validations/{validation_id}", response_model=ValidationResponse)
def update_validation(
    validation_id: str,
    body: ValidationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_validation(store, validation_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.delete("/validations/{validation_id}", status_code=204)
def delete_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_validation(store, validation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return None


# Incident Routes
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    service_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="reported_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        service_id=service_id,
        severity=severity,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.get_service(store, body.service_id)
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return core.create_incident(store, body)


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incident(store, incident_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_incident(store, incident_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_incident(store, incident_id)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)