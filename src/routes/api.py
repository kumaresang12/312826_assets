from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    MigrationPhaseRequest, MigrationPhaseResponse, MigrationPhaseListResponse,
    ServiceRequest, ServiceResponse, ServiceListResponse,
    DeploymentRequest, DeploymentResponse, DeploymentListResponse
)
from src.services import core

router = APIRouter()

# Migration Phases endpoints
@router.get("/migration-phases", response_model=MigrationPhaseListResponse)
def get_migration_phases(
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    valid_statuses = ["planning", "in_progress", "completed", "blocked"]
    if status and status not in valid_statuses:
        raise HTTPException(status_code=422, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    result = core.get_migration_phases(store, status=status, page=page, page_size=page_size)
    return MigrationPhaseListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/migration-phases", response_model=MigrationPhaseResponse, status_code=201)
def create_migration_phase(
    body: MigrationPhaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if body.end_date < body.start_date:
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    return core.create_migration_phase(store, body)

@router.get("/migration-phases/{id}", response_model=MigrationPhaseResponse)
def get_migration_phase(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    phase = core.get_migration_phase(store, id)
    if not phase:
        raise HTTPException(status_code=404, detail="Migration phase not found")
    return phase

@router.put("/migration-phases/{id}", response_model=MigrationPhaseResponse)
def update_migration_phase(
    id: str,
    body: MigrationPhaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if body.end_date < body.start_date:
        raise HTTPException(status_code=422, detail="end_date must be >= start_date")
    
    phase = core.update_migration_phase(store, id, body)
    if not phase:
        raise HTTPException(status_code=404, detail="Migration phase not found")
    return phase

@router.delete("/migration-phases/{id}", status_code=204)
def delete_migration_phase(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    # Check if phase has associated services
    services = core.get_services_by_phase(store, id)
    if services:
        raise HTTPException(status_code=422, detail="Cannot delete migration phase with associated services")
    
    deleted = core.delete_migration_phase(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Migration phase not found")

# Services endpoints
@router.get("/services", response_model=ServiceListResponse)
def get_services(
    service_type: Optional[str] = Query(None),
    migration_status: Optional[str] = Query(None),
    phase_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    valid_service_types = ["stateless", "stateful", "data_access"]
    valid_migration_statuses = ["pending", "in_progress", "migrated", "rollback"]
    
    if service_type and service_type not in valid_service_types:
        raise HTTPException(status_code=422, detail=f"Invalid service_type. Must be one of: {valid_service_types}")
    
    if migration_status and migration_status not in valid_migration_statuses:
        raise HTTPException(status_code=422, detail=f"Invalid migration_status. Must be one of: {valid_migration_statuses}")
    
    result = core.get_services(
        store, 
        service_type=service_type,
        migration_status=migration_status,
        phase_id=phase_id,
        search=search,
        page=page,
        page_size=page_size
    )
    return ServiceListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate phase_id exists
    phase = core.get_migration_phase(store, body.phase_id)
    if not phase:
        raise HTTPException(status_code=404, detail="Migration phase not found")
    
    # Check for duplicate service name within same phase
    existing_services = core.get_services_by_phase(store, body.phase_id)
    if any(s["name"] == body.name for s in existing_services):
        raise HTTPException(status_code=422, detail="Service name must be unique within the same phase")
    
    return core.create_service(store, body)

@router.get("/services/{id}", response_model=ServiceResponse)
def get_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    service = core.get_service(store, id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.put("/services/{id}", response_model=ServiceResponse)
def update_service(
    id: str,
    body: ServiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate phase_id exists
    phase = core.get_migration_phase(store, body.phase_id)
    if not phase:
        raise HTTPException(status_code=404, detail="Migration phase not found")
    
    # Check for duplicate service name within same phase (excluding current service)
    existing_services = core.get_services_by_phase(store, body.phase_id)
    if any(s["name"] == body.name and s["id"] != id for s in existing_services):
        raise HTTPException(status_code=422, detail="Service name must be unique within the same phase")
    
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

# Deployments endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def get_deployments(
    service_id: Optional[str] = Query(None),
    environment: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    valid_environments = ["dev", "staging", "prod"]
    valid_statuses = ["pending", "in_progress", "success", "failed", "rolled_back"]
    
    if environment and environment not in valid_environments:
        raise HTTPException(status_code=422, detail=f"Invalid environment. Must be one of: {valid_environments}")
    
    if status and status not in valid_statuses:
        raise HTTPException(status_code=422, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    result = core.get_deployments(
        store,
        service_id=service_id,
        environment=environment,
        status=status,
        page=page,
        page_size=page_size
    )
    return DeploymentListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/deployments", response_model=DeploymentResponse, status_code=201)
def create_deployment(
    body: DeploymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate service_id exists
    service = core.get_service(store, body.service_id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    return core.create_deployment(store, body)

@router.get("/deployments/{id}", response_model=DeploymentResponse)
def get_deployment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deployment = core.get_deployment(store, id)
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment

@router.put("/deployments/{id}", response_model=DeploymentResponse)
def update_deployment(
    id: str,
    body: DeploymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate service_id exists
    service = core.get_service(store, body.service_id)
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    deployment = core.update_deployment(store, id, body)
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment

@router.delete("/deployments/{id}", status_code=204)
def delete_deployment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_deployment(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Deployment not found")