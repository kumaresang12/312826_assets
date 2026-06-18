from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    WaveCreate, WaveUpdate, WaveResponse, WaveDetailResponse, WaveListResponse,
    DeploymentCreate, DeploymentResponse, DeploymentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Application Endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    criticality: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        search=search,
        wave_id=wave_id,
        status=status,
        criticality=criticality,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_application(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_name":
            raise HTTPException(status_code=400, detail="Application name already exists")
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_application(store, application_id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Wave Endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_waves(
        store,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_name":
            raise HTTPException(status_code=400, detail="Wave name already exists")
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be >= start date")
    return result


@router.get("/waves/{wave_id}", response_model=WaveDetailResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be >= start date")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "has_applications":
            raise HTTPException(status_code=422, detail="Cannot delete wave with assigned applications")
    return None


# Deployment Endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_deployments(
        store,
        application_id=application_id,
        status=status,
        environment=environment,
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "application_not_found":
            raise HTTPException(status_code=404, detail="Application not found")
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_state":
            raise HTTPException(status_code=422, detail="Can only rollback succeeded or failed deployments")
    return result


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)