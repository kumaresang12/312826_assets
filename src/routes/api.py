from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskResponse, MigrationTaskListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    QualityMetricCreate, QualityMetricResponse, QualityMetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Migration Tasks
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migration_tasks(
        store,
        search=search,
        phase=phase,
        status=status,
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
    if body.assignee_id:
        member = core.get_team_member(store, body.assignee_id)
        if not member:
            raise HTTPException(status_code=404, detail="Team member not found")
    return core.create_migration_task(store, body)


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_migration_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return task


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(
    task_id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    if body.assignee_id:
        member = core.get_team_member(store, body.assignee_id)
        if not member:
            raise HTTPException(status_code=404, detail="Team member not found")
    task = core.update_migration_task(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return task


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_migration_task(store, task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return None


# Team Members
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
    return core.get_team_members(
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
    existing = core.find_team_member_by_email(store, body.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    if body.end_week is not None and body.end_week < body.start_week:
        raise HTTPException(status_code=400, detail="end_week must be >= start_week")
    return core.create_team_member(store, body)


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    member = core.get_team_member(store, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(
    member_id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    existing = core.get_team_member(store, member_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Team member not found")
    
    if body.email and body.email != existing.get("email"):
        email_exists = core.find_team_member_by_email(store, body.email)
        if email_exists:
            raise HTTPException(status_code=400, detail="Email already exists")
    
    new_start = body.start_week if body.start_week is not None else existing.get("start_week")
    new_end = body.end_week if body.end_week is not None else existing.get("end_week")
    if new_end is not None and new_end < new_start:
        raise HTTPException(status_code=400, detail="end_week must be >= start_week")
    
    member = core.update_team_member(store, member_id, body)
    return member


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_team_member(store, member_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Quality Metrics
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    metric_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_metrics(
        store,
        metric_type=metric_type,
        status=status,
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
    metric = core.get_quality_metric(store, metric_id)
    if not metric:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return metric


@router.delete("/quality-metrics/{metric_id}", status_code=204)
def delete_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_quality_metric(store, metric_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return None


# Dashboard
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)