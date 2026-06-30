"""API route handlers."""
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    RegisterRequest, UserResponse, VerifyEmailRequest, VerificationResponse,
    ResendOtpRequest, MessageResponse, LoginRequest, LoginResponse,
    LogoutRequest, CreateProfileRequest, ProfileResponse, UpdateProfileRequest,
    CompleteProfileRequest, ProfileListResponse, EducationBackgroundResponse,
    UpdateEducationRequest, NotificationPreferencesResponse, UpdatePreferencesRequest,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Auth routes
@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: RegisterRequest, store: dict[str, Any] = Depends(get_store)):
    """Register a new user account."""
    result = core.register_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.post("/auth/verify-email", response_model=VerificationResponse)
def verify_email(body: VerifyEmailRequest, store: dict[str, Any] = Depends(get_store)):
    """Verify email with OTP code."""
    result = core.verify_email(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.post("/auth/resend-otp", response_model=MessageResponse)
def resend_otp(body: ResendOtpRequest, store: dict[str, Any] = Depends(get_store)):
    """Resend OTP verification code."""
    result = core.resend_otp(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    """Login with email and password."""
    result = core.login_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.post("/auth/logout", response_model=MessageResponse)
def logout_user(body: LogoutRequest, store: dict[str, Any] = Depends(get_store)):
    """Logout and invalidate session."""
    result = core.logout_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# Profile routes
@router.post("/profiles", response_model=ProfileResponse, status_code=201)
def create_profile(body: CreateProfileRequest, store: dict[str, Any] = Depends(get_store)):
    """Create student profile with personal information."""
    result = core.create_profile(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/profiles", response_model=ProfileListResponse)
def get_profiles(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None, max_length=100),
    education_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """List all student profiles (admin view)."""
    return core.get_profiles(
        store,
        search=search,
        status=status,
        country=country,
        education_level=education_level,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/profiles/{profile_id}", response_model=ProfileResponse)
def get_profile(profile_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get a specific student profile."""
    result = core.get_profile(store, profile_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


@router.put("/profiles/{profile_id}", response_model=ProfileResponse)
def update_profile(profile_id: str, body: UpdateProfileRequest, store: dict[str, Any] = Depends(get_store)):
    """Update student profile."""
    result = core.update_profile(store, profile_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/profiles/{profile_id}", status_code=204)
def delete_profile(profile_id: str, store: dict[str, Any] = Depends(get_store)):
    """Delete a student profile."""
    result = core.delete_profile(store, profile_id)
    if not result:
        raise HTTPException(status_code=404, detail="Profile not found")
    return None


@router.post("/profiles/{profile_id}/complete", response_model=ProfileResponse)
def complete_profile(profile_id: str, body: CompleteProfileRequest, store: dict[str, Any] = Depends(get_store)):
    """Complete profile with education and preferences."""
    result = core.complete_profile(store, profile_id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# Education routes
@router.get("/profiles/{profile_id}/education", response_model=EducationBackgroundResponse)
def get_education_background(profile_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get education background for a profile."""
    result = core.get_education_background(store, profile_id)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.put("/profiles/{profile_id}/education", response_model=EducationBackgroundResponse)
def update_education_background(profile_id: str, body: UpdateEducationRequest, store: dict[str, Any] = Depends(get_store)):
    """Update education background."""
    result = core.update_education_background(store, profile_id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# Notification Preferences routes
@router.get("/profiles/{profile_id}/preferences", response_model=NotificationPreferencesResponse)
def get_notification_preferences(profile_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get notification preferences for a profile."""
    result = core.get_notification_preferences(store, profile_id)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.put("/profiles/{profile_id}/preferences", response_model=NotificationPreferencesResponse)
def update_notification_preferences(profile_id: str, body: UpdatePreferencesRequest, store: dict[str, Any] = Depends(get_store)):
    """Update notification preferences."""
    result = core.update_notification_preferences(store, profile_id, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# User routes
@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    """Get user account details."""
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


# Dashboard routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)