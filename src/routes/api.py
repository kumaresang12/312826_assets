from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    RegisterRequest, User, EmailVerifyRequest, LoginRequest, LoginResponse,
    UserProfile, UpdateProfileRequest, UserPreferences, UpdatePreferencesRequest,
    Course, CoursesResponse, Enrollment, CreateEnrollmentRequest, EnrollmentsResponse,
    DashboardData
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/auth/register", response_model=User, status_code=201)
def register_user(body: RegisterRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/verify-email")
def verify_email(body: EmailVerifyRequest, store: dict[str, Any] = Depends(get_store)):
    success = core.verify_email(store, body.token)
    if not success:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    return {"message": "Email verified successfully"}

@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login_user(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

@router.get("/users/{id}/profile", response_model=UserProfile)
def get_user_profile(id: str, store: dict[str, Any] = Depends(get_store)):
    profile = core.get_user_profile(store, id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.put("/users/{id}/profile", response_model=UserProfile)
def update_user_profile(id: str, body: UpdateProfileRequest, store: dict[str, Any] = Depends(get_store)):
    profile = core.update_user_profile(store, id, body)
    if not profile:
        raise HTTPException(status_code=404, detail="User not found")
    return profile

@router.get("/users/{id}/preferences", response_model=UserPreferences)
def get_user_preferences(id: str, store: dict[str, Any] = Depends(get_store)):
    preferences = core.get_user_preferences(store, id)
    if not preferences:
        raise HTTPException(status_code=404, detail="User not found")
    return preferences

@router.put("/users/{id}/preferences", response_model=UserPreferences)
def update_user_preferences(id: str, body: UpdatePreferencesRequest, store: dict[str, Any] = Depends(get_store)):
    preferences = core.update_user_preferences(store, id, body)
    if not preferences:
        raise HTTPException(status_code=404, detail="User not found")
    return preferences

@router.get("/courses", response_model=CoursesResponse)
def get_courses(
    department: Optional[str] = Query(None),
    semester: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(store, department, semester, search, page, page_size)

@router.get("/courses/{id}", response_model=Course)
def get_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.get("/enrollments", response_model=EnrollmentsResponse)
def get_user_enrollments(
    user_id: str = Query(...),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_user_enrollments(store, user_id, status)

@router.post("/enrollments", response_model=Enrollment, status_code=201)
def create_enrollment(body: CreateEnrollmentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_enrollment(store, body.user_id, body.course_id)
    if not result:
        raise HTTPException(status_code=400, detail="Cannot enroll in course")
    return result

@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_enrollment(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")

@router.get("/dashboard", response_model=DashboardData)
def get_dashboard_data(user_id: str = Query(...), store: dict[str, Any] = Depends(get_store)):
    data = core.get_dashboard_data(store, user_id)
    if not data:
        raise HTTPException(status_code=404, detail="User not found")
    return data