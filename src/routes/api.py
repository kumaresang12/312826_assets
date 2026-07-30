from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from typing import Any, Optional, List
from datetime import date
import io

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, ChangePasswordRequest,
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    DuplicateCheckRequest, DuplicateCheckResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    AuditLogListResponse, DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Auth routes
@router.post("/auth/login", response_model=LoginResponse)
def login(
    body: LoginRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    result = core.login(store, body.email, body.password, ip_address, user_agent)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return result


@router.post("/auth/logout", status_code=204)
def logout(
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    auth_header = request.headers.get("authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    token = auth_header.split(" ")[1]
    success = core.logout(store, token)
    if not success:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return None


@router.post("/auth/change-password")
def change_password(
    body: ChangePasswordRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    auth_header = request.headers.get("authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization header")
    token = auth_header.split(" ")[1]
    
    result = core.change_password(store, token, body.current_password, body.new_password)
    if result is None:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    if result == "invalid_current":
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if result == "invalid_new":
        raise HTTPException(status_code=400, detail="New password does not meet requirements")
    return {"message": "Password changed successfully"}


# Patient routes
@router.get("/patients", response_model=PatientListResponse)
def get_patients(
    search: Optional[str] = Query(default=None, max_length=100),
    gender: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(
        store,
        search=search,
        gender=gender,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    body: PatientCreate,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    auth_header = request.headers.get("authorization")
    created_by = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        session = core.get_session_by_token(store, token)
        if session:
            created_by = session.get("user_id")
    
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    
    result = core.create_patient(store, body, created_by, ip_address, user_agent)
    if result.get("error") == "duplicates_found":
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Potential duplicate patients found",
                "duplicates": result.get("duplicates", [])
            }
        )
    return result


@router.post("/patients/check-duplicates", response_model=DuplicateCheckResponse)
def check_patient_duplicates(
    body: DuplicateCheckRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.check_duplicates(
        store,
        body.first_name,
        body.last_name,
        body.date_of_birth,
        body.mobile_phone
    )


@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    auth_header = request.headers.get("authorization")
    user_id = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        session = core.get_session_by_token(store, token)
        if session:
            user_id = session.get("user_id")
    
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    
    result = core.get_patient(store, id, user_id, ip_address, user_agent)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(
    id: str,
    body: PatientUpdate,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    auth_header = request.headers.get("authorization")
    updated_by = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        session = core.get_session_by_token(store, token)
        if session:
            updated_by = session.get("user_id")
    
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    
    result = core.update_patient(store, id, body, updated_by, ip_address, user_agent)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/patients/{id}", status_code=204)
def delete_patient(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    auth_header = request.headers.get("authorization")
    deleted_by = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        session = core.get_session_by_token(store, token)
        if session:
            deleted_by = session.get("user_id")
    
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    
    success = core.delete_patient(store, id, deleted_by, ip_address, user_agent)
    if not success:
        raise HTTPException(status_code=404, detail="Patient not found")
    return None


# User routes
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
        store,
        search=search,
        role=role,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    
    result = core.create_user(store, body, ip_address, user_agent)
    if result.get("error") == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdate,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    
    result = core.update_user(store, id, body, ip_address, user_agent)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    if result.get("error") == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


# Audit Log routes
@router.get("/audit-logs", response_model=AuditLogListResponse)
def get_audit_logs(
    user_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store,
        user_id=user_id,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/audit-logs/export")
def export_audit_logs(
    date_from: date = Query(...),
    date_to: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_audit_logs(store, date_from, date_to)
    
    output = io.StringIO()
    output.write(csv_content)
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=audit_logs_{date_from}_{date_to}.csv"}
    )


# Dashboard routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)