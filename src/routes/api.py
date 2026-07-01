from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, LogoutResponse, UserResponse,
    UserCreateRequest, UserUpdateRequest, UserListResponse,
    DashboardStatsResponse, ActivityListResponse,
    SettingsResponse, SettingsUpdateRequest,
    NotificationPreferencesResponse, NotificationPreferencesUpdateRequest,
    HealthResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", response_model=LogoutResponse)
def logout(store: dict[str, Any] = Depends(get_store)):
    core.logout(store)
    return {"message": "Logged out successfully"}


@router.get("/auth/me", response_model=UserResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/activities", response_model=ActivityListResponse)
def get_recent_activities(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_activities(store, limit)


# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store,
        search=search,
        role=role,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_user(store, user_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Settings endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)


@router.get("/settings/notifications", response_model=NotificationPreferencesResponse)
def get_notification_preferences(store: dict[str, Any] = Depends(get_store)):
    return core.get_notification_preferences(store)


@router.put("/settings/notifications", response_model=NotificationPreferencesResponse)
def update_notification_preferences(
    body: NotificationPreferencesUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.update_notification_preferences(store, body)