from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
import io

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, ChangePasswordRequest,
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    PatientCreateRequest, PatientUpdateRequest, PatientResponse, PatientListResponse,
    DuplicateCheckRequest, DuplicateCheckResponse,
    AuditLogListResponse, DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Auth Endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password, request.client.host if request.client else "0.0.0.0")
    if not result:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return result


@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    core.logout(store)
    return None


@router.post("/auth/change-password")
def change_password(body: ChangePasswordRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.change_password(store, body.current_password, body.new_password)
    if not result:
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    return {"message": "Password changed successfully"}


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, search=search, role=role, status=status,
                          sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip = request.client.host if request.client else "0.0.0.0"
    result = core.create_user(store, body, ip)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdateRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip = request.client.host if request.client else "0.0.0.0"
    result = core.update_user(store, id, body, ip)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip = request.client.host if request.client else "0.0.0.0"
    result = core.delete_user(store, id, ip)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Patient Endpoints
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None, max_length=100),
    gender: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None, max_length=100),
    state: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search=search, gender=gender, city=city,
                             state=state, status=status, sort_by=sort_by,
                             order=order, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreateRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip = request.client.host if request.client else "0.0.0.0"
    result = core.create_patient(store, body, ip)
    if result is None:
        raise HTTPException(status_code=400, detail="Potential duplicates found. Set force_create=true to override.")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/patients/check-duplicates", response_model=DuplicateCheckResponse)
def check_patient_duplicates(body: DuplicateCheckRequest, store: dict[str, Any] = Depends(get_store)):
    return core.check_duplicates(store, body)


@router.get("/patients/export")
def export_patients(
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_patients(store, status=status)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=patients_export.csv"}
    )


@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_patient(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(id: str, body: PatientUpdateRequest, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip = request.client.host if request.client else "0.0.0.0"
    result = core.update_patient(store, id, body, ip)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/patients/{id}", status_code=204)
def delete_patient(id: str, request: Request, store: dict[str, Any] = Depends(get_store)):
    ip = request.client.host if request.client else "0.0.0.0"
    result = core.delete_patient(store, id, ip)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(store, entity_type=entity_type, action=action,
                               user_id=user_id, entity_id=entity_id,
                               from_date=from_date, to_date=to_date,
                               sort_by=sort_by, order=order,
                               page=page, page_size=page_size)


@router.get("/audit-logs/export")
def export_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_audit_logs(store, entity_type=entity_type,
                                         from_date=from_date, to_date=to_date)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=audit_logs_export.csv"}
    )


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)