from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskResponse, MigrationTaskListResponse,
    DeploymentCreate, DeploymentUpdate, DeploymentResponse, DeploymentListResponse,
    QualityMetricCreate, QualityMetricUpdate, QualityMetricResponse, QualityMetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Migration Tasks endpoints
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sprint: Optional[int] = Query(default=None, ge=1, le=12),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="sprint"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migration_tasks(
        store,
        search=search,
        status=status,
        sprint=sprint,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/migration-tasks", response_model=MigrationTaskResponse, status_code=201)
def create_migration_task(
    body: MigrationTaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration_task(store, body)


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_migration_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return task


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(
    task_id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.update_migration_task(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return task


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_migration_task(store, task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return None


# Deployments endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_deployments(
        store,
        search=search,
        status=status,
        environment=environment,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/deployments", response_model=DeploymentResponse, status_code=201)
def create_deployment(
    body: DeploymentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_deployment(store, body)


@router.get("/deployments/{deployment_id}", response_model=DeploymentResponse)
def get_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deployment = core.get_deployment(store, deployment_id)
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment


@router.put("/deployments/{deployment_id}", response_model=DeploymentResponse)
def update_deployment(
    deployment_id: str,
    body: DeploymentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    deployment = core.update_deployment(store, deployment_id, body)
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment


@router.delete("/deployments/{deployment_id}", status_code=204)
def delete_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_deployment(store, deployment_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return None


# Quality Metrics endpoints
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    metric_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_quality_metrics(
        store,
        metric_type=metric_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/quality-metrics", response_model=QualityMetricResponse, status_code=201)
def create_quality_metric(
    body: QualityMetricCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_quality_metric(store, body)


@router.get("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def get_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    metric = core.get_quality_metric(store, metric_id)
    if not metric:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return metric


@router.put("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def update_quality_metric(
    metric_id: str,
    body: QualityMetricUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    metric = core.update_quality_metric(store, metric_id, body)
    if not metric:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return metric


@router.delete("/quality-metrics/{metric_id}", status_code=204)
def delete_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_quality_metric(store, metric_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)