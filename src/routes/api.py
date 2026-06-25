from datetime import datetime, date
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    DashboardStatsResponse, ActivityListResponse, ActivityLogListResponse,
    SettingUpdateRequest, SettingResponse, SettingListResponse, HealthResponse
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_users(
        store,
        search=search,
        role=role,
        status=status,
        department=department,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=409, detail="Email already exists")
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
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_user(store, user_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/activity", response_model=ActivityListResponse)
def list_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_recent_activity(store, limit=limit)


# Activity Log endpoints
@router.get("/activity-logs", response_model=ActivityLogListResponse)
def list_activity_logs(
    user_id: Optional[str] = Query(default=None),
    action_type: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_activity_logs(
        store,
        user_id=user_id,
        action_type=action_type,
        entity_type=entity_type,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size
    )


# Setting endpoints
@router.get("/settings", response_model=SettingListResponse)
def list_settings(
    category: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_settings(store, category=category)


@router.get("/settings/{setting_id}", response_model=SettingResponse)
def get_setting(
    setting_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    setting = core.get_setting(store, setting_id)
    if not setting:
        raise HTTPException(status_code=404, detail="Setting not found")
    return setting


@router.put("/settings/{setting_id}", response_model=SettingResponse)
def update_setting(
    setting_id: str,
    body: SettingUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_setting(store, setting_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Setting not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result