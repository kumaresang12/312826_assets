from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Header
from datetime import date

from src.database import get_store
from src.schemas import (
    RegisterRequest,
    LoginRequest,
    RefreshTokenRequest,
    UserResponse,
    AuthTokenResponse,
    StudentProfileRequest,
    StudentProfileResponse,
    ProfileStatusResponse,
    ProfileListResponse,
    RejectProfileRequest,
    AuditLogListResponse,
    DashboardStatsResponse,
)
from src.services import core

router = APIRouter()


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store),
) -> dict:
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header required")
    
    parts = authorization.split(" ")
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(status_code=401, detail="Invalid authorization header format")
    
    token = parts[1]
    user = core.validate_access_token(store, token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


def get_admin_user(
    current_user: dict = Depends(get_current_user),
) -> dict:
    if current_user.get("role") != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


# Auth endpoints
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: RegisterRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.register_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/login", response_model=AuthTokenResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login_user(store, body)
    if "error" in result:
        status_code = 401 if result["error"] == "Invalid credentials" else 400
        raise HTTPException(status_code=status_code, detail=result["error"])
    return result


@router.post("/auth/logout", status_code=204)
def logout_user(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    if authorization:
        parts = authorization.split(" ")
        if len(parts) == 2:
            core.logout_user(store, parts[1])
    return None


@router.post("/auth/refresh-token", response_model=AuthTokenResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.refresh_access_token(store, body.refresh_token)
    if "error" in result:
        raise HTTPException(status_code=401, detail=result["error"])
    return result


# Profile endpoints
@router.get("/profiles", response_model=StudentProfileResponse)
def get_own_profile(
    current_user: dict = Depends(get_current_user),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_own_profile(store, current_user["id"])
    if not result:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


@router.post("/profiles", response_model=StudentProfileResponse, status_code=201)
def create_or_update_profile(
    body: StudentProfileRequest,
    current_user: dict = Depends(get_current_user),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_or_update_profile(store, current_user["id"], body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/profiles/submit", response_model=StudentProfileResponse)
def submit_profile(
    current_user: dict = Depends(get_current_user),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_profile(store, current_user["id"])
    if "error" in result:
        status_code = 404 if "not found" in result["error"].lower() else 400
        raise HTTPException(status_code=status_code, detail=result["error"])
    return result


@router.get("/profiles/status", response_model=ProfileStatusResponse)
def get_profile_status(
    current_user: dict = Depends(get_current_user),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_profile_status(store, current_user["id"])
    if not result:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


# Admin endpoints
@router.get("/admin/profiles", response_model=ProfileListResponse)
def list_profiles_for_review(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    submitted_from: Optional[date] = Query(default=None),
    submitted_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="submitted_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin_user: dict = Depends(get_admin_user),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_profiles_for_review(
        store,
        status=status,
        search=search,
        submitted_from=submitted_from,
        submitted_to=submitted_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/admin/profiles/{id}", response_model=StudentProfileResponse)
def get_profile_for_review(
    id: str,
    admin_user: dict = Depends(get_admin_user),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_profile_for_review(store, id, admin_user["id"])
    if not result:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


@router.post("/admin/profiles/{id}/approve", response_model=StudentProfileResponse)
def approve_profile(
    id: str,
    admin_user: dict = Depends(get_admin_user),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_profile(store, id, admin_user["id"])
    if "error" in result:
        status_code = 404 if "not found" in result["error"].lower() else 400
        raise HTTPException(status_code=status_code, detail=result["error"])
    return result


@router.post("/admin/profiles/{id}/reject", response_model=StudentProfileResponse)
def reject_profile(
    id: str,
    body: RejectProfileRequest,
    admin_user: dict = Depends(get_admin_user),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_profile(store, id, admin_user["id"], body.rejection_reason)
    if "error" in result:
        status_code = 404 if "not found" in result["error"].lower() else 400
        raise HTTPException(status_code=status_code, detail=result["error"])
    return result


@router.get("/admin/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    action_type: Optional[str] = Query(default=None),
    profile_id: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin_user: dict = Depends(get_admin_user),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_audit_logs(
        store,
        action_type=action_type,
        profile_id=profile_id,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size,
    )


@router.get("/admin/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    admin_user: dict = Depends(get_admin_user),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)