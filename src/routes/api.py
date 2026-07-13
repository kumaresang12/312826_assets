from fastapi import APIRouter, Depends, HTTPException
from typing import Any
from src.database import get_store
from src.schemas import (
    UserCreate, UserResponse, UpdateUserRequest, EmailVerificationRequest,
    LoginRequest, LoginResponse, CreateStudentProfileRequest, 
    StudentProfileResponse, UpdateStudentProfileRequest,
    UpdateOnboardingProgressRequest, OnboardingProgressResponse,
    UpdateUserPreferencesRequest, UserPreferencesResponse
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/register", response_model=UserResponse, status_code=201)
async def register_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    try:
        user = core.register_user(store, body.email, body.password)
        return user
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/auth/verify-email", response_model=UserResponse)
async def verify_email(body: EmailVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    try:
        user = core.verify_email(store, body.token)
        return user
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/auth/login", response_model=LoginResponse)
async def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    try:
        result = core.login_user(store, body.email, body.password)
        return result
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))

# User endpoints
@router.get("/users/{id}", response_model=UserResponse)
async def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
async def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    try:
        user = core.update_user(store, id, body)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        return user
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# Student Profile endpoints
@router.post("/student-profiles", response_model=StudentProfileResponse, status_code=201)
async def create_student_profile(body: CreateStudentProfileRequest, store: dict[str, Any] = Depends(get_store)):
    try:
        profile = core.create_student_profile(store, body)
        return profile
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/student-profiles/{id}", response_model=StudentProfileResponse)
async def get_student_profile(id: str, store: dict[str, Any] = Depends(get_store)):
    profile = core.get_student_profile(store, id)
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return profile

@router.put("/student-profiles/{id}", response_model=StudentProfileResponse)
async def update_student_profile(id: str, body: UpdateStudentProfileRequest, store: dict[str, Any] = Depends(get_store)):
    profile = core.update_student_profile(store, id, body)
    if not profile:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return profile

# Onboarding Progress endpoints
@router.get("/onboarding-progress/{user_id}", response_model=OnboardingProgressResponse)
async def get_onboarding_progress(user_id: str, store: dict[str, Any] = Depends(get_store)):
    progress = core.get_onboarding_progress(store, user_id)
    if not progress:
        raise HTTPException(status_code=404, detail="User not found")
    return progress

@router.put("/onboarding-progress/{user_id}", response_model=OnboardingProgressResponse)
async def update_onboarding_progress(user_id: str, body: UpdateOnboardingProgressRequest, store: dict[str, Any] = Depends(get_store)):
    try:
        progress = core.update_onboarding_progress(store, user_id, body)
        if not progress:
            raise HTTPException(status_code=404, detail="User not found")
        return progress
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# User Preferences endpoints
@router.get("/user-preferences/{user_id}", response_model=UserPreferencesResponse)
async def get_user_preferences(user_id: str, store: dict[str, Any] = Depends(get_store)):
    preferences = core.get_user_preferences(store, user_id)
    if not preferences:
        raise HTTPException(status_code=404, detail="User not found")
    return preferences

@router.put("/user-preferences/{user_id}", response_model=UserPreferencesResponse)
async def update_user_preferences(user_id: str, body: UpdateUserPreferencesRequest, store: dict[str, Any] = Depends(get_store)):
    preferences = core.update_user_preferences(store, user_id, body)
    if not preferences:
        raise HTTPException(status_code=404, detail="User not found")
    return preferences