from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    ProfileResponse, ProfileUpdateRequest,
    SettingsResponse, SettingsUpdateRequest,
    LoginRequest, LoginResponse, LogoutResponse,
    DashboardStatsResponse, HealthResponse
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store,
        search=search,
        status=status,
        role=role,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=409, detail="Email already exists")
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.get("/profile", response_model=ProfileResponse)
def get_profile(store: dict[str, Any] = Depends(get_store)):
    result = core.get_profile(store)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


@router.put("/profile", response_model=ProfileResponse)
def update_profile(body: ProfileUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_profile(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)


@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body)
    if result is None:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", response_model=LogoutResponse)
def logout(store: dict[str, Any] = Depends(get_store)):
    return core.logout(store)