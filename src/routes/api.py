from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    ServiceRequest, ServiceResponse, ServiceListResponse, ServiceUpdate,
    MilestoneRequest, MilestoneResponse, MilestoneListResponse, MilestoneUpdate,
    DeploymentRequest, DeploymentResponse, DeploymentListResponse, DeploymentUpdate,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Service endpoints
@router.get("/services", response_model=ServiceListResponse)
def get_services(
    priority: Optional[str] = Query(None, regex="^[123]$"),
    status: Optional[str] = Query(None, regex="^(not_started|in_progress|testing|completed|failed)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_services(store, priority=priority, status=status, page=page, page_size=page_size)

@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceRequest,
    store: dict[str, Any] = Depends(get_store)
):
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
    service = core.update_service(store, id, ServiceUpdate(**body.model_dump()))
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

@router.delete("/services/{id}", status_code=204)
def delete_service(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_service(store, id):
        raise HTTPException(status_code=404, detail="Service not found")

# Milestone endpoints
@router.get("/milestones", response_model=MilestoneListResponse)
def get_milestones(
    phase: Optional[str] = Query(None, regex="^(infrastructure|pilot|core_migration|production)$"),
    status: Optional[str] = Query(None, regex="^(upcoming|in_progress|completed|overdue)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_milestones(store, phase=phase, status=status, page=page, page_size=page_size)

@router.post("/milestones", response_model=MilestoneResponse, status_code=201)
def create_milestone(
    body: MilestoneRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_milestone(store, body)

@router.get("/milestones/{id}", response_model=MilestoneResponse)
def get_milestone(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    milestone = core.get_milestone(store, id)
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return milestone

@router.put("/milestones/{id}", response_model=MilestoneResponse)
def update_milestone(
    id: str,
    body: MilestoneRequest,
    store: dict[str, Any] = Depends(get_store)
):
    milestone = core.update_milestone(store, id, MilestoneUpdate(**body.model_dump()))
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return milestone

@router.delete("/milestones/{id}", status_code=204)
def delete_milestone(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_milestone(store, id):
        raise HTTPException(status_code=404, detail="Milestone not found")

# Deployment endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def get_deployments(
    service_id: Optional[str] = Query(None),
    environment: Optional[str] = Query(None, regex="^(development|staging|production)$"),
    status: Optional[str] = Query(None, regex="^(pending|deploying|success|failed|rolled_back)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_deployments(store, service_id=service_id, environment=environment, status=status, page=page, page_size=page_size)

@router.post("/deployments", response_model=DeploymentResponse, status_code=201)
def create_deployment(
    body: DeploymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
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
    deployment = core.update_deployment(store, id, DeploymentUpdate(**body.model_dump()))
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)