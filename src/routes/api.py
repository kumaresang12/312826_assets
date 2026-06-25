from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    MigrationTaskCreate,
    MigrationTaskUpdate,
    MigrationTaskResponse,
    MigrationTaskListResponse,
    TeamMemberCreate,
    TeamMemberUpdate,
    TeamMemberResponse,
    TeamMemberListResponse,
    QualityMetricCreate,
    QualityMetricResponse,
    QualityMetricListResponse,
    DashboardSummaryResponse,
)
from src.services import core

router = APIRouter()


# Migration Tasks Endpoints
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_migration_tasks(
        store,
        search=search,
        status=status,
        phase=phase,
        priority=priority,
        assignee_id=assignee_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migration-tasks", response_model=MigrationTaskResponse, status_code=201)
def create_migration_task(
    body: MigrationTaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_migration_task(store, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(
    task_id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_migration_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_migration_task(store, task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return None


# Team Members Endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_team_members(
        store,
        search=search,
        role=role,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_team_member(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_team_member(store, member_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(
    member_id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_team_member(store, member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_team_member(store, member_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Quality Metrics Endpoints
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    phase: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_quality_metrics(
        store,
        phase=phase,
        metric_type=metric_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/quality-metrics", response_model=QualityMetricResponse, status_code=201)
def create_quality_metric(
    body: QualityMetricCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_quality_metric(store, body)


@router.get("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def get_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_quality_metric(store, metric_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return result


@router.delete("/quality-metrics/{metric_id}", status_code=204)
def delete_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_quality_metric(store, metric_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)