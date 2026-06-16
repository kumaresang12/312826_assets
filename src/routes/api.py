from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Header
from src.database import get_store
from src.services import core
from src.schemas import (
    LoginRequest, AuthTokenResponse, RegisterRequest, RegisterResponse,
    VerifyEmailRequest, MessageResponse, ResendVerificationRequest,
    ForgotPasswordRequest, ResetPasswordRequest, ChangePasswordRequest,
    RefreshTokenRequest, LogoutRequest, UpdateProfileRequest,
    UserResponse, UserListResponse, CreateUserRequest, UpdateUserRequest,
    UpdateStatusRequest, RoleResponse, RoleListResponse, CreateRoleRequest,
    UpdateRoleRequest, PermissionListResponse, SessionListResponse
)

router = APIRouter()


def get_current_user_id(authorization: Optional[str] = Header(default=None)) -> Optional[str]:
    """Extract user_id from Authorization header (simplified for demo)."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization[7:]
    return core.get_user_id_from_token(token)


def require_auth(authorization: Optional[str] = Header(default=None), store: dict[str, Any] = Depends(get_store)) -> str:
    user_id = get_current_user_id(authorization)
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    user = store["users"].get(user_id)
    if not user or user.get("deleted_at"):
        raise HTTPException(status_code=401, detail="User not found")
    return user_id


@router.post("/auth/login", response_model=AuthTokenResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body.email, body.password, body.remember_me)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/register", response_model=RegisterResponse, status_code=201)
def register(body: RegisterRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.register(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/verify-email", response_model=MessageResponse)
def verify_email(body: VerifyEmailRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_email(store, body.token)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/resend-verification", response_model=MessageResponse)
def resend_verification(body: ResendVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.resend_verification(store, body.email)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/forgot-password", response_model=MessageResponse)
def forgot_password(body: ForgotPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.forgot_password(store, body.email)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/reset-password", response_model=MessageResponse)
def reset_password(body: ResetPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reset_password(store, body.token, body.password)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/change-password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    result = core.change_password(store, user_id, body.current_password, body.new_password)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/refresh", response_model=AuthTokenResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.refresh_token(store, body.refresh_token)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/logout", response_model=MessageResponse)
def logout(
    body: LogoutRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    result = core.logout(store, user_id, body.refresh_token)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/auth/me", response_model=UserResponse)
def get_current_user(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    result = core.get_current_user(store, user_id)
    if not result:
        raise HTTPException(status_code=401, detail="User not found")
    return result


@router.put("/auth/me", response_model=UserResponse)
def update_current_user(
    body: UpdateProfileRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    result = core.update_current_user(store, user_id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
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
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    return core.get_users(store, search, status, role_id, sort_by, order, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: CreateUserRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.get_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UpdateUserRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.update_user(store, id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    result = core.delete_user(store, id, user_id)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


@router.patch("/users/{id}/status", response_model=UserResponse)
def update_user_status(
    id: str,
    body: UpdateStatusRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.update_user_status(store, id, body.status)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/roles", response_model=RoleListResponse)
def get_roles(
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    return core.get_roles(store, search, sort_by, order, page, page_size)


@router.post("/roles", response_model=RoleResponse, status_code=201)
def create_role(
    body: CreateRoleRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.create_role(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/roles/{id}", response_model=RoleResponse)
def get_role(
    id: str,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.get_role(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Role not found")
    return result


@router.put("/roles/{id}", response_model=RoleResponse)
def update_role(
    id: str,
    body: UpdateRoleRequest,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.update_role(store, id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/roles/{id}", status_code=204)
def delete_role(
    id: str,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    result = core.delete_role(store, id)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


@router.get("/permissions", response_model=PermissionListResponse)
def get_permissions(
    resource: Optional[str] = Query(default=None, max_length=50),
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    require_auth(authorization, store)
    return core.get_permissions(store, resource)


@router.get("/sessions", response_model=SessionListResponse)
def get_sessions(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    current_session_id = core.get_session_id_from_token(authorization[7:] if authorization else None)
    return core.get_sessions(store, user_id, current_session_id)


@router.delete("/sessions/{id}", status_code=204)
def revoke_session(
    id: str,
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    result = core.revoke_session(store, user_id, id)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


@router.post("/sessions/revoke-all", response_model=MessageResponse)
def revoke_all_sessions(
    authorization: Optional[str] = Header(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    user_id = require_auth(authorization, store)
    current_session_id = core.get_session_id_from_token(authorization[7:] if authorization else None)
    return core.revoke_all_sessions(store, user_id, current_session_id)