from fastapi import APIRouter, Depends, HTTPException, Query, Header
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    LoginRequest, RegisterRequest, VerifyEmailRequest, ResendVerificationRequest,
    ForgotPasswordRequest, ResetPasswordRequest, RefreshTokenRequest, LogoutRequest,
    ChangePasswordRequest, AuthTokenResponse, MessageResponse, UserResponse,
    UserProfileResponse, UserListResponse, UpdateProfileRequest, CreateUserRequest,
    UpdateUserRequest, CreateRoleRequest, UpdateRoleRequest, RoleResponse,
    RoleListResponse, PermissionListResponse, SessionListResponse
)
from src.services import core

router = APIRouter()


def get_current_user_id(authorization: Optional[str] = Header(default=None), store: dict[str, Any] = Depends(get_store)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "")
    user_id = core.validate_access_token(store, token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user_id


def get_current_session_id(authorization: Optional[str] = Header(default=None), store: dict[str, Any] = Depends(get_store)) -> Optional[str]:
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.replace("Bearer ", "")
    return core.get_session_id_from_token(store, token)


@router.post("/auth/login", response_model=AuthTokenResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register(body: RegisterRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.register(store, body)
    if result is None:
        raise HTTPException(status_code=409, detail="Email already registered")
    return result


@router.post("/auth/verify-email", response_model=MessageResponse)
def verify_email(body: VerifyEmailRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_email(store, body.token)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Token not found")
    if result == "expired":
        raise HTTPException(status_code=400, detail="Token expired")
    return {"message": "Email verified successfully"}


@router.post("/auth/resend-verification", response_model=MessageResponse)
def resend_verification(body: ResendVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.resend_verification(store, body.email)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Verification email sent"}


@router.post("/auth/forgot-password", response_model=MessageResponse)
def forgot_password(body: ForgotPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    core.forgot_password(store, body.email)
    return {"message": "Password reset email sent"}


@router.post("/auth/reset-password", response_model=MessageResponse)
def reset_password(body: ResetPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reset_password(store, body.token, body.new_password)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Token not found")
    if result == "expired":
        raise HTTPException(status_code=400, detail="Token expired")
    return {"message": "Password reset successfully"}


@router.post("/auth/refresh", response_model=AuthTokenResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.refresh_token(store, body.refresh_token)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return result


@router.post("/auth/logout", response_model=MessageResponse)
def logout(body: LogoutRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.logout(store, body.refresh_token)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return {"message": "Logged out successfully"}


@router.post("/auth/change-password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    result = core.change_password(store, user_id, body.current_password, body.new_password)
    if result == "wrong_password":
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if not result:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return {"message": "Password changed successfully"}


@router.get("/users/me", response_model=UserProfileResponse)
def get_current_user(
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    result = core.get_user_profile(store, user_id)
    if not result:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return result


@router.put("/users/me", response_model=UserProfileResponse)
def update_current_user(
    body: UpdateProfileRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    result = core.update_user_profile(store, user_id, body)
    if not result:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return result


@router.get("/users", response_model=UserListResponse)
def get_users(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    role_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    return core.get_users(store, search, status, role_id, sort_by, order, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: CreateUserRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.create_user(store, body)
    if result == "email_exists":
        raise HTTPException(status_code=409, detail="Email already registered")
    if result == "role_not_found":
        raise HTTPException(status_code=422, detail="Role not found")
    return result


@router.get("/users/{user_id}", response_model=UserProfileResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
    current_user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, current_user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.get_user_profile(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UpdateUserRequest,
    store: dict[str, Any] = Depends(get_store),
    current_user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, current_user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.update_user(store, user_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="User not found")
    if result == "role_not_found":
        raise HTTPException(status_code=422, detail="Role not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
    current_user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, current_user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.delete_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


@router.get("/roles", response_model=RoleListResponse)
def get_roles(
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    return core.get_roles(store, search, page, page_size)


@router.post("/roles", response_model=RoleResponse, status_code=201)
def create_role(
    body: CreateRoleRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.create_role(store, body)
    if result == "name_exists":
        raise HTTPException(status_code=409, detail="Role name already exists")
    if result == "permission_not_found":
        raise HTTPException(status_code=422, detail="One or more permissions not found")
    return result


@router.get("/roles/{role_id}", response_model=RoleResponse)
def get_role(
    role_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    result = core.get_role(store, role_id)
    if not result:
        raise HTTPException(status_code=404, detail="Role not found")
    return result


@router.put("/roles/{role_id}", response_model=RoleResponse)
def update_role(
    role_id: str,
    body: UpdateRoleRequest,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.update_role(store, role_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Role not found")
    if result == "permission_not_found":
        raise HTTPException(status_code=422, detail="One or more permissions not found")
    if result == "system_role":
        raise HTTPException(status_code=403, detail="Cannot modify system role name")
    return result


@router.delete("/roles/{role_id}", status_code=204)
def delete_role(
    role_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    if not core.is_admin(store, user_id):
        raise HTTPException(status_code=403, detail="Admin access required")
    result = core.delete_role(store, role_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Role not found")
    if result == "has_users":
        raise HTTPException(status_code=409, detail="Cannot delete role with assigned users")
    if result == "system_role":
        raise HTTPException(status_code=403, detail="Cannot delete system role")
    return None


@router.get("/permissions", response_model=PermissionListResponse)
def get_permissions(
    resource: Optional[str] = Query(default=None, max_length=50),
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    return core.get_permissions(store, resource)


@router.get("/sessions", response_model=SessionListResponse)
def get_sessions(
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id),
    current_session_id: Optional[str] = Depends(get_current_session_id)
):
    return core.get_sessions(store, user_id, current_session_id)


@router.delete("/sessions/{session_id}", status_code=204)
def revoke_session(
    session_id: str,
    store: dict[str, Any] = Depends(get_store),
    user_id: str = Depends(get_current_user_id)
):
    result = core.revoke_session(store, user_id, session_id)
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    return None