from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from datetime import datetime

from src.database import get_store
from src.schemas import (
    RegisterRequest, RegisterResponse, VerifyEmailRequest, VerifyEmailResponse,
    ResendVerificationRequest, LoginRequest, LoginResponse, MessageResponse,
    SessionResponse, StudentProfile, UpdateProfileRequest, ProfileExistsResponse,
    ChangePasswordRequest, LoginHistoryResponse, HealthResponse
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow()
    }


@router.post("/auth/register", response_model=RegisterResponse, status_code=201)
def register_student(
    body: RegisterRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.register_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/verify-email", response_model=VerifyEmailResponse)
def verify_email(
    body: VerifyEmailRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_email(store, body.token)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/resend-verification", response_model=MessageResponse)
def resend_verification(
    body: ResendVerificationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.resend_verification(store, body.email)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/auth/login", response_model=LoginResponse)
def login_student(
    body: LoginRequest,
    request: Request,
    response: Response,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "")
    
    result = core.login_student(store, body.email, body.password, ip_address, user_agent)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    
    # Set JWT in httpOnly cookie
    response.set_cookie(
        key="session_token",
        value=result["token"],
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=1800  # 30 minutes
    )
    
    return {
        "message": "Login successful",
        "student": result["student"]
    }


@router.post("/auth/logout", response_model=MessageResponse)
def logout_student(
    request: Request,
    response: Response,
    store: dict[str, Any] = Depends(get_store)
):
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    core.logout_student(store, token)
    response.delete_cookie(key="session_token")
    
    return {"message": "Logout successful"}


@router.get("/auth/session", response_model=SessionResponse)
def get_session(
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    result = core.get_session(store, token)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    
    return result


@router.get("/students/profile", response_model=StudentProfile)
def get_student_profile(
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session = core.get_session(store, token)
    if "error" in session:
        raise HTTPException(status_code=session["status_code"], detail=session["error"])
    
    student_id = session["student"]["id"]
    result = core.get_student_profile(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    
    return result


@router.put("/students/profile", response_model=StudentProfile)
def update_student_profile(
    body: UpdateProfileRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session = core.get_session(store, token)
    if "error" in session:
        raise HTTPException(status_code=session["status_code"], detail=session["error"])
    
    student_id = session["student"]["id"]
    result = core.update_student_profile(store, student_id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    
    return result


@router.get("/students/profile/exists", response_model=ProfileExistsResponse)
def check_profile_exists(
    email: str = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    exists = core.check_profile_exists(store, email)
    return {"exists": exists}


@router.post("/students/profile/change-password", response_model=MessageResponse)
def change_password(
    body: ChangePasswordRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session = core.get_session(store, token)
    if "error" in session:
        raise HTTPException(status_code=session["status_code"], detail=session["error"])
    
    student_id = session["student"]["id"]
    result = core.change_password(store, student_id, body.current_password, body.new_password)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    
    return result


@router.get("/students/login-history", response_model=LoginHistoryResponse)
def get_login_history(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    token = request.cookies.get("session_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session = core.get_session(store, token)
    if "error" in session:
        raise HTTPException(status_code=session["status_code"], detail=session["error"])
    
    student_id = session["student"]["id"]
    result = core.get_login_history(store, student_id, page, page_size)
    
    return result