from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Request
from src.database import get_store
from src.schemas import (
    StudentRegistrationRequest,
    RegistrationResponse,
    EmailVerificationRequest,
    EmailVerificationResponse,
    ResendOtpRequest,
    ResendOtpResponse,
    LoginRequest,
    LoginResponse,
    StudentResponse,
    StudentUpdateRequest,
    DepartmentListResponse,
    AuditLogListResponse,
    LogoutResponse,
    PhotoUploadResponse,
)
from src.services import core

router = APIRouter()


@router.post("/auth/register", response_model=RegistrationResponse, status_code=201)
def register_student(
    body: StudentRegistrationRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.headers.get("X-Forwarded-For", request.client.host if request.client else None)
    user_agent = request.headers.get("User-Agent")
    result = core.register_student(store, body, ip_address, user_agent)
    if "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already registered")
        if result["error"] == "employee_id_exists":
            raise HTTPException(status_code=400, detail="Employee ID already registered")
        if result["error"] == "terms_not_accepted":
            raise HTTPException(status_code=400, detail="Terms and privacy policy must be accepted")
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/verify-email", response_model=EmailVerificationResponse)
def verify_email(
    body: EmailVerificationRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.headers.get("X-Forwarded-For", request.client.host if request.client else None)
    user_agent = request.headers.get("User-Agent")
    result = core.verify_email(store, body.email, body.otp, ip_address, user_agent)
    if "error" in result:
        if result["error"] == "student_not_found":
            raise HTTPException(status_code=404, detail="Student not found")
        if result["error"] == "otp_not_found":
            raise HTTPException(status_code=400, detail="No pending verification found")
        if result["error"] == "otp_expired":
            raise HTTPException(status_code=400, detail="OTP has expired")
        if result["error"] == "invalid_otp":
            raise HTTPException(status_code=400, detail="Invalid OTP")
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/resend-otp", response_model=ResendOtpResponse)
def resend_otp(
    body: ResendOtpRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.resend_otp(store, body.email)
    if "error" in result:
        if result["error"] == "student_not_found":
            raise HTTPException(status_code=404, detail="Student not found")
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/auth/login", response_model=LoginResponse)
def login_student(
    body: LoginRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.headers.get("X-Forwarded-For", request.client.host if request.client else None)
    user_agent = request.headers.get("User-Agent")
    result = core.login_student(store, body.email, body.password, ip_address, user_agent)
    if "error" in result:
        if result["error"] == "student_not_found":
            raise HTTPException(status_code=401, detail="Invalid email or password")
        if result["error"] == "email_not_verified":
            raise HTTPException(status_code=401, detail="Email not verified. Please verify your email first.")
        if result["error"] == "invalid_password":
            raise HTTPException(status_code=401, detail="Invalid email or password")
        raise HTTPException(status_code=401, detail=result["error"])
    return result


@router.post("/auth/logout", response_model=LogoutResponse)
def logout_student(
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.headers.get("X-Forwarded-For", request.client.host if request.client else None)
    user_agent = request.headers.get("User-Agent")
    core.logout_student(store, ip_address, user_agent)
    return {"message": "Logged out successfully"}


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.patch("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdateRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.headers.get("X-Forwarded-For", request.client.host if request.client else None)
    user_agent = request.headers.get("User-Agent")
    result = core.update_student(store, student_id, body, ip_address, user_agent)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.post("/students/{student_id}/upload-photo", response_model=PhotoUploadResponse)
async def upload_profile_photo(
    student_id: str,
    photo: UploadFile = File(...),
    request: Request = None,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.headers.get("X-Forwarded-For", request.client.host if request.client else None) if request else None
    user_agent = request.headers.get("User-Agent") if request else None
    
    # Validate file type
    allowed_types = ["image/jpeg", "image/png"]
    if photo.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Only JPEG and PNG are allowed.")
    
    # Read file content to validate size
    content = await photo.read()
    max_size = 5 * 1024 * 1024  # 5MB
    if len(content) > max_size:
        raise HTTPException(status_code=400, detail="File size exceeds 5MB limit.")
    
    result = core.upload_profile_photo(store, student_id, photo.filename, content, ip_address, user_agent)
    if "error" in result:
        if result["error"] == "student_not_found":
            raise HTTPException(status_code=404, detail="Student not found")
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/departments", response_model=DepartmentListResponse)
def list_departments(
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_departments(store)


@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    student_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_audit_logs(store, student_id=student_id, action=action, page=page, page_size=page_size)