from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from typing import Any, List, Optional
from datetime import date
import io

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, ChangePasswordRequest, ResetPasswordRequest,
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    DuplicateCheckRequest, DuplicateCheckResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    AuditLogResponse, AuditLogListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    result = core.login(store, body.username, body.password, ip_address, user_agent)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", status_code=204)
def logout(request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    core.logout(store, ip_address, user_agent)
    return None


@router.post("/auth/change-password")
def change_password(body: ChangePasswordRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    result = core.change_password(store, body.current_password, body.new_password, ip_address, user_agent)
    if not result:
        raise HTTPException(status_code=400, detail="Invalid current password or password change failed")
    return {"message": "Password changed successfully"}


# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    search: Optional[str] = Query(default=None, max_length=100),
    gender: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None, max_length=100),
    state_province: Optional[str] = Query(default=None, max_length=100),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(
        store, search=search, gender=gender, city=city,
        state_province=state_province, is_active=is_active,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    return core.create_patient(store, body, ip_address=ip_address, user_agent=user_agent)


@router.post("/patients/check-duplicates", response_model=DuplicateCheckResponse)
def check_patient_duplicates(body: DuplicateCheckRequest, store: dict[str, Any] = Depends(get_store)):
    return core.check_patient_duplicates(store, body.first_name, body.last_name, body.date_of_birth)


@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    patient = core.get_patient(store, id, ip_address=ip_address, user_agent=user_agent)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: PatientUpdate, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    patient = core.update_patient(store, id, body, ip_address=ip_address, user_agent=user_agent)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.delete("/patients/{id}", status_code=204)
def delete_patient(id: str, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    success = core.delete_patient(store, id, ip_address=ip_address, user_agent=user_agent)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store, search=search, role=role, is_active=is_active,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    result = core.create_user(store, body, ip_address=ip_address, user_agent=user_agent)
    if not result:
        raise HTTPException(status_code=400, detail="Username or email already exists")
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdate, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    result = core.update_user(store, id, body, ip_address=ip_address, user_agent=user_agent)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    success = core.delete_user(store, id, ip_address=ip_address, user_agent=user_agent)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.post("/users/{id}/reset-password")
def reset_user_password(id: str, body: ResetPasswordRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    success = core.reset_user_password(store, id, body.new_password, ip_address=ip_address, user_agent=user_agent)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Password reset successfully"}


# Audit Log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    user_id: Optional[str] = Query(default=None),
    action_type: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store, user_id=user_id, action_type=action_type, entity_type=entity_type,
        entity_id=entity_id, start_date=start_date, end_date=end_date,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/audit-logs/export")
def export_audit_logs(
    user_id: Optional[str] = Query(default=None),
    action_type: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_audit_logs(
        store, user_id=user_id, action_type=action_type,
        entity_type=entity_type, start_date=start_date, end_date=end_date
    )
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=audit_logs.csv"}
    )


@router.get("/audit-logs/{id}", response_model=AuditLogResponse)
def get_audit_log(id: str, store: dict[str, Any] = Depends(get_store)):
    audit_log = core.get_audit_log(store, id)
    if not audit_log:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return audit_log


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)