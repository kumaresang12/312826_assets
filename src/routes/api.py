from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Header
from datetime import datetime

from src.database import get_store
from src.services import core
from src.schemas import (
    LoginRequest, RegisterRequest, VerifyEmailRequest, ResendVerificationRequest,
    ForgotPasswordRequest, ResetPasswordRequest, ChangePasswordRequest,
    RefreshTokenRequest, LogoutRequest, AuthTokenResponse, MessageResponse,
    CreateUserRequest, UpdateUserRequest, UserResponse, UserDetailResponse, UserListResponse,
    CreateRoleRequest, UpdateRoleRequest, RoleResponse, RoleDetailResponse, RoleListResponse,
    PermissionListResponse, SessionListResponse, AuditLogListResponse
)

router = APIRouter()


# Auth endpoints
@router.post("/auth/login", response_model=AuthTokenResponse)
def login(
    body: LoginRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.login(store, body.email, body.password, ip_address, user_agent or "", body.remember_me)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials or account not active")
    return result


@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register(
    body: RegisterRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.register(store, body, ip_address, user_agent or "")
    if not result:
        raise HTTPException(status_code=409, detail="Email already exists")
    return result


@router.post("/auth/verify-email", response_model=MessageResponse)
def verify_email(
    body: VerifyEmailRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.verify_email(store, body.token, ip_address, user_agent or "")
    if result == "expired":
        raise HTTPException(status_code=400, detail="Token expired")
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Token not found")
    return {"message": "Email verified successfully"}


@router.post("/auth/resend-verification", response_model=MessageResponse)
def resend_verification(
    body: ResendVerificationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.resend_verification(store, body.email)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Verification email sent"}


@router.post("/auth/forgot-password", response_model=MessageResponse)
def forgot_password(
    body: ForgotPasswordRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    core.forgot_password(store, body.email, ip_address, user_agent or "")
    return {"message": "Password reset email sent"}


@router.post("/auth/reset-password", response_model=MessageResponse)
def reset_password(
    body: ResetPasswordRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.reset_password(store, body.token, body.new_password, ip_address, user_agent or "")
    if result == "expired":
        raise HTTPException(status_code=400, detail="Token expired")
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Token not found")
    return {"message": "Password reset successful"}


@router.post("/auth/change-password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    authorization: Optional[str] = Header(default=None),
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    user_id = core.get_user_id_from_token(store, token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.change_password(store, user_id, body.current_password, body.new_password, ip_address, user_agent or "")
    if not result:
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    return {"message": "Password changed successfully"}


@router.post("/auth/refresh", response_model=AuthTokenResponse)
def refresh_token(
    body: RefreshTokenRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.refresh_token(store, body.refresh_token, ip_address, user_agent or "")
    if not result:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return result


@router.post("/auth/logout", response_model=MessageResponse)
def logout(
    body: LogoutRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    core.logout(store, body.refresh_token, ip_address, user_agent or "")
    return {"message": "Logout successful"}


@router.get("/auth/me", response_model=UserDetailResponse)
def get_current_user(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    if not authorization:
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    user_id = core.get_user_id_from_token(store, token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    result = core.get_current_user(store, user_id)
    if not result:
        raise HTTPException(status_code=401, detail="User not found")
    return result


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    role_id: Optional[str] = Query(default=None),
    email_verified: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, search, status, role_id, email_verified, sort_by, order, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: CreateUserRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_user(store, body)
    if result == "email_exists":
        raise HTTPException(status_code=409, detail="Email already exists")
    if result == "role_not_found":
        raise HTTPException(status_code=404, detail="Role not found")
    return result


@router.get("/users/{user_id}", response_model=UserDetailResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UpdateUserRequest,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.update_user(store, user_id, body, ip_address, user_agent or "")
    if result == "not_found":
        raise HTTPException(status_code=404, detail="User not found")
    if result == "email_exists":
        raise HTTPException(status_code=409, detail="Email already exists")
    if result == "role_not_found":
        raise HTTPException(status_code=404, detail="Role not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.get("/users/{user_id}/sessions", response_model=SessionListResponse)
def get_user_sessions(
    user_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_user_sessions(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}/sessions/{session_id}", status_code=204)
def revoke_session(
    user_id: str,
    session_id: str,
    x_forwarded_for: Optional[str] = Header(default=None),
    user_agent: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = x_forwarded_for or "127.0.0.1"
    result = core.revoke_session(store, user_id, session_id, ip_address, user_agent or "")
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return None


# Role endpoints
@router.get("/roles", response_model=RoleListResponse)
def list_roles(
    search: Optional[str] = Query(default=None, max_length=100),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_roles(store, search, is_active, sort_by, order, page, page_size)


@router.post("/roles", response_model=RoleResponse, status_code=201)
def create_role(
    body: CreateRoleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_role(store, body)
    if result == "name_exists":
        raise HTTPException(status_code=409, detail="Role name already exists")
    if result == "permission_not_found":
        raise HTTPException(status_code=404, detail="One or more permissions not found")
    return result


@router.get("/roles/{role_id}", response_model=RoleDetailResponse)
def get_role(
    role_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_role(store, role_id)
    if not result:
        raise HTTPException(status_code=404, detail="Role not found")
    return result


@router.put("/roles/{role_id}", response_model=RoleResponse)
def update_role(
    role_id: str,
    body: UpdateRoleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_role(store, role_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Role not found")
    if result == "name_exists":
        raise HTTPException(status_code=409, detail="Role name already exists")
    if result == "permission_not_found":
        raise HTTPException(status_code=404, detail="One or more permissions not found")
    return result


@router.delete("/roles/{role_id}", status_code=204)
def delete_role(
    role_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_role(store, role_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Role not found")
    if result == "has_users":
        raise HTTPException(status_code=400, detail="Cannot delete role with assigned users")
    return None


# Permission endpoints
@router.get("/permissions", response_model=PermissionListResponse)
def list_permissions(
    resource: Optional[str] = Query(default=None, max_length=50),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_permissions(store, resource, page, page_size)


# Audit Log endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    user_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(store, user_id, action, status, from_date, to_date, sort_by, order, page, page_size)