from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    UserCreateRequest,
    UserUpdateRequest,
    UserResponse,
    UserListResponse,
    ConfigurationCreateRequest,
    ConfigurationUpdateRequest,
    ConfigurationResponse,
    ConfigurationListResponse,
    AuditLogResponse,
    AuditLogListResponse,
    DashboardStatsResponse,
)
from src.services import core

router = APIRouter()


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store,
        search=search,
        role=role,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    user = core.get_user(store, id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    user = core.update_user(store, id, body)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Configuration Endpoints
@router.get("/configurations", response_model=ConfigurationListResponse)
def get_configurations(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_configurations(
        store,
        category=category,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/configurations", response_model=ConfigurationResponse, status_code=201)
def create_configuration(
    body: ConfigurationCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_configuration(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Configuration key already exists")
    return result


@router.get("/configurations/{id}", response_model=ConfigurationResponse)
def get_configuration(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    config = core.get_configuration(store, id)
    if config is None:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return config


@router.put("/configurations/{id}", response_model=ConfigurationResponse)
def update_configuration(
    id: str,
    body: ConfigurationUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    config = core.update_configuration(store, id, body)
    if config is None:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return config


@router.delete("/configurations/{id}", status_code=204)
def delete_configuration(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_configuration(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Configuration not found")
    return None


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    user_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store,
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/audit-logs/{id}", response_model=AuditLogResponse)
def get_audit_log(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    log = core.get_audit_log(store, id)
    if log is None:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return log


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)