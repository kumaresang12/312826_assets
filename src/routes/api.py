from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Request
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    StudentRegisterRequest, StudentLoginRequest, StudentResponse, LoginResponse,
    VerifyEmailRequest, ForgotPasswordRequest, ResetPasswordRequest,
    StudentUpdateRequest, ChangePasswordRequest, ProfilePictureUploadResponse,
    OnboardingStepsResponse, OnboardingStepResponse, CompleteStepRequest,
    AuditLogsResponse, MessageResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/auth/register", response_model=StudentResponse, status_code=201)
async def register_student(
    body: StudentRegisterRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.register_student(store, body, ip_address, user_agent)

@router.post("/auth/login", response_model=LoginResponse)
async def login_student(
    body: StudentLoginRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.login_student(store, body, ip_address, user_agent)

@router.post("/auth/verify-email", response_model=MessageResponse)
async def verify_email(
    body: VerifyEmailRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.verify_email(store, body, ip_address, user_agent)

@router.post("/auth/password/forgot", response_model=MessageResponse)
async def forgot_password(
    body: ForgotPasswordRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.forgot_password(store, body, ip_address, user_agent)

@router.post("/auth/password/reset", response_model=MessageResponse)
async def reset_password(
    body: ResetPasswordRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.reset_password(store, body, ip_address, user_agent)

@router.get("/students/{id}", response_model=StudentResponse)
async def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
async def update_student(
    id: str,
    body: StudentUpdateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    student = core.update_student(store, id, body, ip_address, user_agent)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.post("/students/{id}/profile-picture", response_model=ProfilePictureUploadResponse)
async def upload_profile_picture(
    id: str,
    file: UploadFile = File(...),
    request: Request = None,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.upload_profile_picture(store, id, file, ip_address, user_agent)

@router.put("/students/{id}/password", response_model=MessageResponse)
async def change_password(
    id: str,
    body: ChangePasswordRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.change_password(store, id, body, ip_address, user_agent)

@router.get("/onboarding/steps", response_model=OnboardingStepsResponse)
async def get_onboarding_steps(
    student_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_onboarding_steps(store, student_id)

@router.post("/onboarding/steps/{step_id}/complete", response_model=OnboardingStepResponse)
async def complete_onboarding_step(
    step_id: str,
    body: CompleteStepRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent")
    return core.complete_onboarding_step(store, step_id, body, ip_address, user_agent)

@router.get("/audit-logs", response_model=AuditLogsResponse)
async def get_audit_logs(
    student_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store,
        student_id=student_id,
        action=action,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )