from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/auth/register", response_model=RegistrationResponse, status_code=201)
def initiate_registration(body: RegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.initiate_registration(store, body.email)

@router.post("/auth/verify-email", response_model=VerificationResponse)
def verify_email(body: VerifyEmailRequest, store: dict[str, Any] = Depends(get_store)):
    return core.verify_email(store, body.email, body.code)

@router.post("/auth/resend-verification", response_model=ResendVerificationResponse)
def resend_verification(body: ResendVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.resend_verification(store, body.email)

@router.post("/auth/set-password", response_model=AuthResponse, status_code=201)
def set_password(body: SetPasswordRequest, store: dict[str, Any] = Depends(get_store)):
    return core.set_password(store, body.email, body.password)

@router.post("/auth/login", response_model=AuthResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login(store, body.email, body.password)

@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    return Response(status_code=204)

@router.post("/auth/refresh", response_model=AuthResponse)
def refresh_token(store: dict[str, Any] = Depends(get_store)):
    return core.refresh_token(store)

@router.get("/profile", response_model=ProfileResponse)
def get_profile(store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would get user_id from JWT token
    # For demo purposes, we'll get the first user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    
    profile = core.get_profile(store, user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.put("/profile", response_model=ProfileResponse)
def update_profile(body: ProfileUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would get user_id from JWT token
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    
    profile = core.update_profile(store, user_id, body)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.post("/profile/photo/upload-url", response_model=UploadUrlResponse)
def get_photo_upload_url(body: PhotoUploadRequest, store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would get user_id from JWT token
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    
    return core.get_photo_upload_url(store, user_id, body.filename, body.content_type)

@router.post("/profile/photo/confirm", response_model=ProfileResponse)
def confirm_photo_upload(body: PhotoConfirmRequest, store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would get user_id from JWT token
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    
    profile = core.confirm_photo_upload(store, user_id, body.upload_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Upload not found or expired")
    return profile

@router.get("/profile/completion", response_model=CompletionResponse)
def get_profile_completion(store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would get user_id from JWT token
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    
    return core.get_profile_completion(store, user_id)

@router.patch("/profile/preferences", response_model=ProfileResponse)
def update_preferences(body: PreferencesUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would get user_id from JWT token
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="User not found")
    user_id = users[0]["id"]
    
    profile = core.update_preferences(store, user_id, body.timezone, body.language)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.get("/students", response_model=StudentsListResponse)
def get_students(
    search: str = Query(default=None),
    status: List[str] = Query(default=[]),
    country: List[str] = Query(default=[]),
    education_level: List[str] = Query(default=[]),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store,
        search=search,
        status=status or None,
        country=country or None,
        education_level=education_level or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.get("/students/{id}", response_model=StudentDetailResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.patch("/students/{id}", response_model=StudentDetailResponse)
def update_student_status(id: str, body: StudentStatusUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would get admin_user_id from JWT token
    users = list(store["users"].values())
    admin_users = [u for u in users if u.get("role") == "admin"]
    if not admin_users:
        raise HTTPException(status_code=403, detail="Admin access required")
    admin_user_id = admin_users[0]["id"]
    
    student = core.update_student_status(store, id, body.status, body.reason, admin_user_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student