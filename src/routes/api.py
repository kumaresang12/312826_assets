from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List
from src.database import get_store
from src.schemas import (
    UserRegistrationRequest, UserResponse, LoginRequest, LoginResponse,
    EmailVerificationRequest, ResendVerificationRequest, PasswordResetRequest,
    PasswordResetConfirmRequest, UserUpdateRequest, PhoneOTPRequest, OTPResponse,
    PhoneOTPVerificationRequest, VerificationResponse, MessageResponse,
    ProgramResponse, ProgressResponse, DashboardStatsResponse
)
from src.services import core

router = APIRouter()

@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

@router.post("/auth/verify-email", response_model=VerificationResponse)
def verify_email(body: EmailVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.verify_email(store, body)

@router.post("/auth/resend-verification", response_model=MessageResponse)
def resend_email_verification(body: ResendVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.resend_email_verification(store, body)

@router.post("/auth/reset-password", response_model=MessageResponse)
def request_password_reset(body: PasswordResetRequest, store: dict[str, Any] = Depends(get_store)):
    return core.request_password_reset(store, body)

@router.post("/auth/reset-password/confirm", response_model=MessageResponse)
def confirm_password_reset(body: PasswordResetConfirmRequest, store: dict[str, Any] = Depends(get_store)):
    return core.confirm_password_reset(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.post("/phone/send-otp", response_model=OTPResponse)
def send_phone_otp(body: PhoneOTPRequest, store: dict[str, Any] = Depends(get_store)):
    return core.send_phone_otp(store, body)

@router.post("/phone/verify-otp", response_model=VerificationResponse)
def verify_phone_otp(body: PhoneOTPVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.verify_phone_otp(store, body)

@router.get("/programs", response_model=List[ProgramResponse])
def get_programs(
    category: str = Query(default=None),
    search: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_programs(store, category=category, search=search)

@router.get("/users/{id}/progress", response_model=ProgressResponse)
def get_user_progress(id: str, store: dict[str, Any] = Depends(get_store)):
    progress = core.get_user_progress(store, id)
    if not progress:
        raise HTTPException(status_code=404, detail="User not found")
    return progress

@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)