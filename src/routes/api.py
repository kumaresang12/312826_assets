from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    DeploymentCreate, DeploymentUpdate, DeploymentResponse, DeploymentListResponse,
    ValidationCreate, ValidationUpdate, ValidationResponse, ValidationListResponse,
    RollbackRequest, DashboardSummary
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_waves(store, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_wave_number":
            raise HTTPException(status_code=400, detail="Wave number already exists")
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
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
            raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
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
            raise HTTPException(status_code=400, detail="Cannot delete wave with assigned applications")
    return None


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store, search=search, wave_id=wave_id, status=status, complexity=complexity,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_application(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_app_code":
            raise HTTPException(status_code=400, detail="App code already exists")
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
        if result["error"] == "invalid_dependencies":
            raise HTTPException(status_code=422, detail="Invalid dependency IDs")
        if result["error"] == "self_dependency":
            raise HTTPException(status_code=422, detail="Application cannot depend on itself")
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
        if result["error"] == "invalid_dependencies":
            raise HTTPException(status_code=422, detail="Invalid dependency IDs")
        if result["error"] == "self_dependency":
            raise HTTPException(status_code=422, detail="Application cannot depend on itself")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Deployment endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    deployment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="started_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_deployments(
        store, application_id=application_id, status=status, deployment_type=deployment_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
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


@router.put("/deployments/{deployment_id}", response_model=DeploymentResponse)
def update_deployment(
    deployment_id: str,
    body: DeploymentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_deployment(store, deployment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.delete("/deployments/{deployment_id}", status_code=204)
def delete_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_deployment(store, deployment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return None


@router.post("/deployments/{deployment_id}/rollback", response_model=DeploymentResponse)
def rollback_deployment(
    deployment_id: str,
    body: RollbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.rollback_deployment(store, deployment_id, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_status":
            raise HTTPException(status_code=400, detail="Can only rollback deployments with status 'running' or 'succeeded'")
    return result


# Validation endpoints
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    application_id: Optional[str] = Query(default=None),
    deployment_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    validation_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validations(
        store, application_id=application_id, deployment_id=deployment_id, status=status,
        validation_type=validation_type, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/validations", response_model=ValidationResponse, status_code=201)
def create_validation(
    body: ValidationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_validation(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "application_not_found":
            raise HTTPException(status_code=404, detail="Application not found")
        if result["error"] == "deployment_not_found":
            raise HTTPException(status_code=404, detail="Deployment not found")
        if result["error"] == "deployment_app_mismatch":
            raise HTTPException(status_code=422, detail="Deployment does not belong to the specified application")
    return result


@router.get("/validations/{validation_id}", response_model=ValidationResponse)
def get_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation(store, validation_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.put("/validations/{validation_id}", response_model=ValidationResponse)
def update_validation(
    validation_id: str,
    body: ValidationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_validation(store, validation_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.delete("/validations/{validation_id}", status_code=204)
def delete_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_validation(store, validation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)