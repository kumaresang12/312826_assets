from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from src.database import get_store
from src.services import core
from src.schemas import (
    UserRegisterRequest, UserResponse, VerifyEmailRequest, VerifyEmailResponse,
    ResendVerificationRequest, LoginRequest, LoginResponse, ForgotPasswordRequest,
    ResetPasswordRequest, MessageResponse, UserProfileResponse, UpdateProfileRequest,
    OnboardingChecklistResponse, OnboardingTaskResponse, NotificationListResponse,
    NotificationResponse
)

router = APIRouter()


def get_current_user(request: Request, store: dict[str, Any] = Depends(get_store)) -> dict:
    """Extract and validate the current user from the Authorization header."""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = auth_header.replace("Bearer ", "")
    user = core.get_user_from_token(store, token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user


@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(
    body: UserRegisterRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    client_ip = request.client.host if request.client else "unknown"
    result = core.register_user(store, body, client_ip)
    if "error" in result:
        if result.get("status_code") == 400:
            raise HTTPException(status_code=400, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/auth/verify-email", response_model=VerifyEmailResponse)
def verify_email(body: VerifyEmailRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_email(store, body.token)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/resend-verification", response_model=MessageResponse)
def resend_verification(body: ResendVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.resend_verification(store, body.email)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/login", response_model=LoginResponse)
def login_user(
    body: LoginRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("User-Agent", "")
    result = core.login_user(store, body.email, body.password, client_ip, user_agent)
    if "error" in result:
        if result.get("status_code") == 401:
            raise HTTPException(status_code=401, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/logout", response_model=MessageResponse)
def logout_user(request: Request, store: dict[str, Any] = Depends(get_store)):
    auth_header = request.headers.get("Authorization")
    token = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.replace("Bearer ", "")
    
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("User-Agent", "")
    result = core.logout_user(store, token, client_ip, user_agent)
    return result


@router.post("/auth/forgot-password", response_model=MessageResponse)
def forgot_password(body: ForgotPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.forgot_password(store, body.email)
    return result


@router.post("/auth/reset-password", response_model=MessageResponse)
def reset_password(body: ResetPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reset_password(store, body.token, body.new_password)
    if "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/profile/me", response_model=UserProfileResponse)
def get_current_profile(
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    user = get_current_user(request, store)
    return core.get_current_profile(store, user["id"])


@router.put("/profile/me", response_model=UserProfileResponse)
def update_current_profile(
    body: UpdateProfileRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    user = get_current_user(request, store)
    result = core.update_profile(store, user["id"], body)
    if "error" in result:
        if result.get("status_code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/onboarding/checklist", response_model=OnboardingChecklistResponse)
def get_onboarding_checklist(
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    user = get_current_user(request, store)
    return core.get_onboarding_checklist(store, user["id"])


@router.post("/onboarding/tasks/{task_id}/complete", response_model=OnboardingTaskResponse)
def complete_onboarding_task(
    task_id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    user = get_current_user(request, store)
    result = core.complete_onboarding_task(store, user["id"], task_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    request: Request,
    status: str = Query(default="all", pattern="^(unread|read|all)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    user = get_current_user(request, store)
    return core.get_notifications(store, user["id"], status, page, page_size)


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    user = get_current_user(request, store)
    result = core.mark_notification_read(store, user["id"], notification_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/notifications/read-all", response_model=MessageResponse)
def mark_all_notifications_read(
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    user = get_current_user(request, store)
    return core.mark_all_notifications_read(store, user["id"])