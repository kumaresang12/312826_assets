from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    TaskCreate, TaskUpdate, TaskTransition, TaskResponse, TaskListResponse,
    TaskHistoryListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    DashboardStats, RecentActivityResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    tag: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_tasks(
        store,
        search=search,
        status=status,
        priority=priority,
        assignee_id=assignee_id,
        tag=tag,
        is_overdue=is_overdue,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_task(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


@router.post("/tasks/{task_id}/transition", response_model=TaskResponse)
def transition_task_status(
    task_id: str,
    body: TaskTransition,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.transition_task_status(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.get("/tasks/{task_id}/history", response_model=TaskHistoryListResponse)
def get_task_history(
    task_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return core.get_task_history(store, task_id, page, page_size)


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_users(
        store,
        search=search,
        is_active=is_active,
        role=role,
        page=page,
        page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_user(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_user(store, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-activity", response_model=RecentActivityResponse)
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activity(store, limit)