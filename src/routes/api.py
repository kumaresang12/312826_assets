from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse,
    UserProfileResponse, UserResponse, UserListResponse,
    CreateUserRequest, UpdateUserRequest,
    DriverResponse, DriverListResponse,
    CreateDriverRequest, UpdateDriverRequest, UpdateDriverStatusRequest,
    TransportResponse, TransportListResponse, TransportDetailResponse,
    CreateTransportRequest, UpdateTransportRequest,
    AssignDriverRequest, ReassignTransportRequest, CancelTransportRequest,
    AuditLogResponse, AuditLogListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    return None


@router.get("/auth/me", response_model=UserProfileResponse)
def get_current_user(store: dict[str, Any] = Depends(get_store)):
    user = core.get_current_user(store)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, search=search, role=role, status=status, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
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
def update_user(user_id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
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


# Driver endpoints
@router.get("/drivers", response_model=DriverListResponse)
def list_drivers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    vehicle_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_drivers(store, search=search, status=status, vehicle_type=vehicle_type, page=page, page_size=page_size)


@router.post("/drivers", response_model=DriverResponse, status_code=201)
def create_driver(body: CreateDriverRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_driver(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="User not found or vehicle plate already exists")
    return result


@router.get("/drivers/{driver_id}", response_model=DriverResponse)
def get_driver(driver_id: str, store: dict[str, Any] = Depends(get_store)):
    driver = core.get_driver(store, driver_id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver


@router.put("/drivers/{driver_id}", response_model=DriverResponse)
def update_driver(driver_id: str, body: UpdateDriverRequest, store: dict[str, Any] = Depends(get_store)):
    driver = core.update_driver(store, driver_id, body)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver


@router.delete("/drivers/{driver_id}", status_code=204)
def delete_driver(driver_id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_driver(store, driver_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Driver not found")
    return None


@router.patch("/drivers/{driver_id}/status", response_model=DriverResponse)
def update_driver_status(driver_id: str, body: UpdateDriverStatusRequest, store: dict[str, Any] = Depends(get_store)):
    driver = core.update_driver_status(store, driver_id, body.status)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    return driver


# Transport endpoints
@router.get("/transports", response_model=TransportListResponse)
def list_transports(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_transports(
        store, search=search, status=status, priority=priority,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )


@router.post("/transports", response_model=TransportResponse, status_code=201)
def create_transport(body: CreateTransportRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_transport(store, body)


@router.get("/transports/{transport_id}", response_model=TransportDetailResponse)
def get_transport(transport_id: str, store: dict[str, Any] = Depends(get_store)):
    transport = core.get_transport_detail(store, transport_id)
    if not transport:
        raise HTTPException(status_code=404, detail="Transport not found")
    return transport


@router.put("/transports/{transport_id}", response_model=TransportResponse)
def update_transport(transport_id: str, body: UpdateTransportRequest, store: dict[str, Any] = Depends(get_store)):
    transport = core.update_transport(store, transport_id, body)
    if transport is None:
        raise HTTPException(status_code=404, detail="Transport not found")
    if transport == "invalid_status":
        raise HTTPException(status_code=422, detail="Cannot update completed or cancelled transport")
    return transport


@router.delete("/transports/{transport_id}", status_code=204)
def delete_transport(transport_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_transport(store, transport_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Transport not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Can only delete pending transports")
    return None


@router.post("/transports/{transport_id}/assign", response_model=TransportResponse)
def assign_driver_to_transport(transport_id: str, body: AssignDriverRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.assign_driver(store, transport_id, body.driver_id, body.force_assign)
    if result is None:
        raise HTTPException(status_code=404, detail="Transport or driver not found")
    if result == "not_pending":
        raise HTTPException(status_code=400, detail="Transport is not pending")
    if result == "driver_busy":
        raise HTTPException(status_code=422, detail="Driver is busy. Use force_assign=true to override")
    return result


@router.post("/transports/{transport_id}/reassign", response_model=TransportResponse)
def reassign_transport(transport_id: str, body: ReassignTransportRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reassign_transport(store, transport_id, body.driver_id, body.reason, body.force_assign)
    if result is None:
        raise HTTPException(status_code=404, detail="Transport or driver not found")
    if result == "not_assigned":
        raise HTTPException(status_code=400, detail="Transport is not assigned or in progress")
    if result == "driver_busy":
        raise HTTPException(status_code=422, detail="Driver is busy. Use force_assign=true to override")
    return result


@router.post("/transports/{transport_id}/cancel", response_model=TransportResponse)
def cancel_transport(transport_id: str, body: CancelTransportRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.cancel_transport(store, transport_id, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Transport not found")
    if result == "already_completed":
        raise HTTPException(status_code=400, detail="Cannot cancel completed or already cancelled transport")
    return result


# Audit Log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    action_type: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    transport_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store, action_type=action_type, user_id=user_id, transport_id=transport_id,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)