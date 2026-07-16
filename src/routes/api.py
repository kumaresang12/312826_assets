from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from src.database import get_store
from src.services import core
from src.schemas import (
    UserRegisterRequest, UserUpdateRequest, UserResponse,
    OAuthCallbackRequest, AuthResponse,
    EmailVerificationRequest,
    OnboardingStageRequest, OnboardingProgressResponse,
    CourseResponse,
    EnrollmentCreateRequest, EnrollmentUpdateRequest, EnrollmentResponse
)

router = APIRouter()

# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserRegisterRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body.email, body.password)

@router.get("/auth/oauth/{provider}/authorize")
def oauth_authorize(provider: str, store: dict[str, Any] = Depends(get_store)):
    if provider not in ["google", "microsoft", "apple"]:
        raise HTTPException(status_code=400, detail="Invalid OAuth provider")
    auth_url = core.oauth_authorize(store, provider)
    return RedirectResponse(url=auth_url, status_code=302)

@router.post("/auth/oauth/{provider}/callback", response_model=AuthResponse, status_code=201)
def oauth_callback(provider: str, body: OAuthCallbackRequest, store: dict[str, Any] = Depends(get_store)):
    if provider not in ["google", "microsoft", "apple"]:
        raise HTTPException(status_code=400, detail="Invalid OAuth provider")
    return core.oauth_callback(store, provider, body.code, body.state)

@router.post("/auth/verify-email", response_model=UserResponse)
def verify_email(body: EmailVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.verify_email(store, body.token)

# User endpoints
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

# Onboarding endpoints
@router.get("/onboarding/progress", response_model=OnboardingProgressResponse)
def get_onboarding_progress(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first user - in real app would use authenticated user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="No users found")
    user_id = users[0]["id"]
    return core.get_onboarding_progress(store, user_id)

@router.post("/onboarding/stage/{stage_number}", response_model=OnboardingProgressResponse)
def complete_onboarding_stage(
    stage_number: int,
    body: OnboardingStageRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if stage_number < 1 or stage_number > 7:
        raise HTTPException(status_code=400, detail="Invalid stage number")
    
    # For demo purposes, using first user - in real app would use authenticated user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="No users found")
    user_id = users[0]["id"]
    
    return core.complete_onboarding_stage(store, user_id, stage_number, body.stage_data or {})

@router.post("/onboarding/complete", response_model=UserResponse)
def complete_onboarding(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first user - in real app would use authenticated user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="No users found")
    user_id = users[0]["id"]
    
    return core.complete_onboarding(store, user_id)

# Course endpoints
@router.get("/courses")
def get_courses(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(store, search=search, category=category, level=level, page=page, page_size=page_size)

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

# Enrollment endpoints
@router.get("/enrollments")
def get_enrollments(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    # For demo purposes, using first user - in real app would use authenticated user
    users = list(store["users"].values())
    if not users:
        return {"enrollments": [], "total": 0, "page": page, "page_size": page_size}
    user_id = users[0]["id"]
    
    return core.get_enrollments(store, user_id, status=status, page=page, page_size=page_size)

@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, using first user - in real app would use authenticated user
    users = list(store["users"].values())
    if not users:
        raise HTTPException(status_code=404, detail="No users found")
    user_id = users[0]["id"]
    
    return core.create_enrollment(store, user_id, body.course_id)

@router.put("/enrollments/{id}", response_model=EnrollmentResponse)
def update_enrollment(id: str, body: EnrollmentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    enrollment = core.update_enrollment(store, id, body.status)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_enrollment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")