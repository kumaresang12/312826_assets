"""API route handlers."""
from typing import Any, List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    DeploymentCreate, DeploymentUpdate, DeploymentResponse, DeploymentListResponse,
    EnvironmentCreate, EnvironmentUpdate, EnvironmentResponse, EnvironmentListResponse,
    ValidationReportCreate, ValidationReportUpdate, ValidationReportResponse, ValidationReportListResponse,
    RollbackRequest, DashboardSummaryResponse
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Deployment endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_deployments(
        store,
        search=search,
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
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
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
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/deployments/{deployment_id}", status_code=204)
def delete_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_deployment(store, deployment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/deployments/{deployment_id}/rollback", response_model=DeploymentResponse, status_code=201)
def rollback_deployment(
    deployment_id: str,
    body: RollbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.rollback_deployment(store, deployment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Environment endpoints
@router.get("/environments", response_model=EnvironmentListResponse)
def list_environments(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_environments(store, status=status, page=page, page_size=page_size)


@router.post("/environments", response_model=EnvironmentResponse, status_code=201)
def create_environment(
    body: EnvironmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_environment(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/environments/{environment_id}", response_model=EnvironmentResponse)
def get_environment(
    environment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_environment(store, environment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    return result


@router.put("/environments/{environment_id}", response_model=EnvironmentResponse)
def update_environment(
    environment_id: str,
    body: EnvironmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_environment(store, environment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/environments/{environment_id}", status_code=204)
def delete_environment(
    environment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_environment(store, environment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Validation Report endpoints
@router.get("/validation-reports", response_model=ValidationReportListResponse)
def list_validation_reports(
    deployment_id: Optional[str] = Query(default=None),
    report_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_validation_reports(
        store,
        deployment_id=deployment_id,
        report_type=report_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/validation-reports", response_model=ValidationReportResponse, status_code=201)
def create_validation_report(
    body: ValidationReportCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_validation_report(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.get("/validation-reports/{report_id}", response_model=ValidationReportResponse)
def get_validation_report(
    report_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation_report(store, report_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation report not found")
    return result


@router.put("/validation-reports/{report_id}", response_model=ValidationReportResponse)
def update_validation_report(
    report_id: str,
    body: ValidationReportUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_validation_report(store, report_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation report not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/validation-reports/{report_id}", status_code=204)
def delete_validation_report(
    report_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_validation_report(store, report_id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation report not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)