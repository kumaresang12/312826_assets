from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    UserCreate, UserResponse, UserListResponse,
    AddressRequest, AddressResponse,
    GuardianRegistrationRequest, GuardianResponse, 
    DependentRequest, DependentResponse, GuardianDashboardResponse,
    EmailVerificationRequest, EmailCheckRequest, PasswordResetRequest,
    MessageResponse, EmailAvailabilityResponse, HealthResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}

@router.post("/auth/register", response_model=UserResponse, status_code=201)
def register_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.register_user(store, body)

@router.post("/auth/verify-email", response_model=MessageResponse)
def verify_email(body: EmailVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.verify_email(store, body.token)

@router.post("/auth/check-email", response_model=EmailAvailabilityResponse)
def check_email_availability(body: EmailCheckRequest, store: dict[str, Any] = Depends(get_store)):
    return core.check_email_availability(store, body.email)

@router.post("/auth/password-reset-request", response_model=MessageResponse)
def request_password_reset(body: PasswordResetRequest, store: dict[str, Any] = Depends(get_store)):
    return core.request_password_reset(store, body.email)

@router.post("/users/{user_id}/address", response_model=AddressResponse, status_code=201)
def create_user_address(user_id: str, body: AddressRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user_address(store, user_id, body)

@router.get("/users/{user_id}/addresses", response_model=List[AddressResponse])
def get_user_addresses(user_id: str, store: dict[str, Any] = Depends(get_store)):
    return core.get_user_addresses(store, user_id)

@router.post("/guardians/register", response_model=GuardianResponse, status_code=201)
def register_guardian(body: GuardianRegistrationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.register_guardian(store, body)

@router.post("/guardians/{guardian_id}/dependents", response_model=DependentResponse, status_code=201)
def add_dependent(guardian_id: str, body: DependentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.add_dependent(store, guardian_id, body)

@router.get("/guardians/{guardian_id}/dashboard", response_model=GuardianDashboardResponse)
def get_guardian_dashboard(guardian_id: str, store: dict[str, Any] = Depends(get_store)):
    return core.get_guardian_dashboard(store, guardian_id)

@router.get("/users", response_model=UserListResponse)
def get_users(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, status=status, search=search, page=page, page_size=page_size)