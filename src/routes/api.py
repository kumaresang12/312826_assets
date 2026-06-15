from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TaskCreateRequest,
    TaskUpdateRequest,
    TaskResponse,
    TaskListResponse,
    BulkStatusUpdateRequest,
    BulkStatusUpdateResponse,
    AuditLogListResponse,
    TeamMemberCreateRequest,
    TeamMemberUpdateRequest,
    TeamMemberResponse,
    TeamMemberListResponse,
    DashboardStatsResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    created_by: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tasks(
        store,
        status=status,
        priority=priority,
        assignee_id=assignee_id,
        created_by=created_by,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_task(store, body)


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.patch("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str,
    body: TaskUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and result.get("error"):
        if result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result.get("detail"))
        raise HTTPException(status_code=result.get("status_code", 400), detail=result.get("detail"))
    return result


@router.delete("/tasks/{id}", status_code=204)
def delete_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.patch("/tasks/bulk/status", response_model=BulkStatusUpdateResponse)
def bulk_update_task_status(
    body: BulkStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.bulk_update_task_status(store, body)


@router.get("/tasks/{id}/audit-log", response_model=AuditLogListResponse)
def get_task_audit_log(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task_audit_log(store, id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Team Member Endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_team_members(
        store,
        is_active=is_active,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_team_member(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result.get("detail"))
    return result


@router.get("/team-members/{id}", response_model=TeamMemberResponse)
def get_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_team_member(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.patch("/team-members/{id}", response_model=TeamMemberResponse)
def update_team_member(
    id: str,
    body: TeamMemberUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_team_member(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result.get("detail"))
    return result


@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_team_member(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)