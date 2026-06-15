from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    HealthResponse,
    TaskCreateRequest, TaskUpdateRequest, TaskResponse, TaskListResponse,
    BulkStatusUpdateRequest, BulkStatusUpdateResponse,
    AuditLogListResponse,
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    DashboardStatsResponse, RecentActivityResponse
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}


# Task endpoints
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
    return core.get_tasks(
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
    result = core.create_task(store, body)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        elif result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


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
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        elif result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        elif result.get("status_code") == 409:
            raise HTTPException(status_code=409, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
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
    return core.bulk_update_status(store, body.task_ids, body.status)


@router.get("/tasks/{id}/audit-log", response_model=AuditLogListResponse)
def get_task_audit_log(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task_audit_log(store, id, page, page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=255),
    is_active: Optional[bool] = Query(default=True),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store,
        search=search,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user(store, body)
    if "error" in result:
        if result.get("status_code") == 409:
            raise HTTPException(status_code=409, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.patch("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        if result.get("status_code") == 409:
            raise HTTPException(status_code=409, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_user(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if "error" in result:
        if result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit)