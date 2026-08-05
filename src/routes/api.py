from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    OnboardingStartRequest,
    OnboardingSessionResponse,
    OnboardingUpdateRequest,
    OtpSentResponse,
    OtpVerifyRequest,
    OtpVerifyResponse,
    CustomerProfileResponse,
    CustomerListResponse,
    CustomerUpdateRequest,
    WelcomeMessageResponse,
    SettingsResponse,
    SettingsUpdateRequest,
    CountryListResponse,
)
from src.services import core

router = APIRouter()


@router.post("/onboarding/start", response_model=OnboardingSessionResponse, status_code=201)
def start_onboarding(
    body: OnboardingStartRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.start_onboarding(store)


@router.get("/onboarding/{session_id}", response_model=OnboardingSessionResponse)
def get_onboarding_session(
    session_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    session = core.get_onboarding_session(store, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    return session


@router.put("/onboarding/{session_id}", response_model=OnboardingSessionResponse)
def update_onboarding_session(
    session_id: str,
    body: OnboardingUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_onboarding_session(store, session_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/onboarding/{session_id}/send-email-otp", response_model=OtpSentResponse, status_code=201)
def send_email_otp(
    session_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.send_email_otp(store, session_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    if isinstance(result, dict) and result.get("error"):
        if result.get("status_code") == 429:
            raise HTTPException(status_code=429, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/onboarding/{session_id}/verify-email-otp", response_model=OtpVerifyResponse)
def verify_email_otp(
    session_id: str,
    body: OtpVerifyRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_email_otp(store, session_id, body.otp_code)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    if isinstance(result, dict) and result.get("error"):
        if result.get("status_code") == 429:
            raise HTTPException(status_code=429, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/onboarding/{session_id}/send-sms-otp", response_model=OtpSentResponse, status_code=201)
def send_sms_otp(
    session_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.send_sms_otp(store, session_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    if isinstance(result, dict) and result.get("error"):
        if result.get("status_code") == 429:
            raise HTTPException(status_code=429, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/onboarding/{session_id}/verify-sms-otp", response_model=OtpVerifyResponse)
def verify_sms_otp(
    session_id: str,
    body: OtpVerifyRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_sms_otp(store, session_id, body.otp_code)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    if isinstance(result, dict) and result.get("error"):
        if result.get("status_code") == 429:
            raise HTTPException(status_code=429, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/onboarding/{session_id}/complete", response_model=CustomerProfileResponse, status_code=201)
def complete_onboarding(
    session_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.complete_onboarding(store, session_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found or expired")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None, max_length=2),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_customers(
        store,
        search=search,
        status=status,
        country=country,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.get("/customers/{customer_id}", response_model=CustomerProfileResponse)
def get_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.put("/customers/{customer_id}", response_model=CustomerProfileResponse)
def update_customer(
    customer_id: str,
    body: CustomerUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_customer(store, customer_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_customer(store, customer_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Customer not found")
    return None


@router.post("/customers/{customer_id}/resend-welcome", response_model=WelcomeMessageResponse)
def resend_welcome_messages(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.resend_welcome_messages(store, customer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/settings", response_model=SettingsResponse)
def get_settings(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_settings(store)


@router.put("/settings", response_model=SettingsResponse)
def update_settings(
    body: SettingsUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_settings(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/countries", response_model=CountryListResponse)
def list_countries(
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_countries(store)