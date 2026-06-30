from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, ServiceListResponse,
    DeploymentCreate, DeploymentResponse, DeploymentListResponse,
    HealthCheckCreate, HealthCheckResponse, HealthCheckListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check Endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Service Endpoints
@router.get("/services", response_model=ServiceListResponse)
def list_services(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    availability_zone: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_services(
        store,
        search=search,
        status=status,
        availability_zone=availability_zone,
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
    if result == "validation_error":
        raise HTTPException(status_code=422, detail="min_tasks must be <= max_tasks")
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


# Deployment Endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    service_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    deployment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_deployments(
        store,
        service_id=service_id,
        status=status,
        deployment_type=deployment_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/deployments", response_model=DeploymentResponse, status_code=201)
def create_deployment(
    body: DeploymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_deployment(store, body)
    if result == "service_not_found":
        raise HTTPException(status_code=404, detail="Service not found")
    if result == "canary_weight_required":
        raise HTTPException(status_code=422, detail="canary_weight is required for canary deployments")
    return result


@router.get("/deployments/{deployment_id}", response_model=DeploymentResponse)
def get_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_deployment(store, deployment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.post("/deployments/{deployment_id}/rollback", response_model=DeploymentResponse)
def rollback_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.rollback_deployment(store, deployment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Rollback only allowed for deployments with status: canary, stable, or in_progress")
    return result


@router.post("/deployments/{deployment_id}/promote", response_model=DeploymentResponse)
def promote_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.promote_deployment(store, deployment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Promote only allowed for deployments with status: canary")
    return result


# Health Check Endpoints
@router.get("/health-checks", response_model=HealthCheckListResponse)
def list_health_checks(
    service_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="checked_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_health_checks(
        store,
        service_id=service_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/health-checks", response_model=HealthCheckResponse, status_code=201)
def create_health_check(
    body: HealthCheckCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_health_check(store, body)
    if result == "service_not_found":
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.get("/health-checks/{health_check_id}", response_model=HealthCheckResponse)
def get_health_check(
    health_check_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_health_check(store, health_check_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Health check not found")
    return result


@router.delete("/health-checks/{health_check_id}", status_code=204)
def delete_health_check(
    health_check_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_health_check(store, health_check_id)
    if not result:
        raise HTTPException(status_code=404, detail="Health check not found")
    return None


# Dashboard Stats Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)