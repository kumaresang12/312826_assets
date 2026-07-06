import math
from typing import Any, List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from src.database import get_store
from src.schemas import (
    SendOtpRequest, SendOtpResponse,
    VerifyOtpRequest, VerifyOtpResponse,
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerExportResponse,
    EmailVerificationRequest, EmailVerificationResponse,
    GdprConsentResponse, GdprConsentUpdateRequest,
    AuditLogResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/auth/send-otp", response_model=SendOtpResponse, status_code=201)
def send_otp(body: SendOtpRequest, store: dict[str, Any] = Depends(get_store)):
    return core.send_otp(store, body.phone_number)

@router.post("/auth/verify-otp", response_model=VerifyOtpResponse)
def verify_otp(body: VerifyOtpRequest, store: dict[str, Any] = Depends(get_store)):
    return core.verify_otp(store, body.session_id, body.otp_code)

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_customer(store, body)

@router.get("/customers")
def get_customers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    email_verified: Optional[bool] = Query(default=None),
    country: Optional[str] = Query(default=None, min_length=2, max_length=2),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store,
        search=search,
        status=status,
        email_verified=email_verified,
        country=country,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.delete("/customers/{id}", status_code=204)
def delete_customer(id: str, store: dict[str, Any] = Depends(get_store)):
    deleted = core.delete_customer(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Customer not found")
    return Response(status_code=204)

@router.get("/customers/{id}/export")
def export_customer_data(
    id: str,
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    if format not in ["json", "csv"]:
        raise HTTPException(status_code=422, detail="Invalid format. Must be 'json' or 'csv'")
    
    export_data = core.export_customer_data(store, id, format)
    if not export_data:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    if format == "csv":
        return Response(content=export_data, media_type="text/csv")
    return export_data

@router.post("/customers/{id}/verify-email", response_model=EmailVerificationResponse)
def verify_customer_email(
    id: str,
    body: EmailVerificationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_customer_email(store, id, body.verification_token)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result

@router.get("/gdpr/consents")
def get_gdpr_consents(
    customer_id: Optional[str] = Query(default=None),
    consent_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_gdpr_consents(
        store,
        customer_id=customer_id,
        consent_type=consent_type,
        status=status,
        page=page,
        page_size=page_size
    )

@router.put("/gdpr/consents/{id}", response_model=GdprConsentResponse)
def update_gdpr_consent(
    id: str,
    body: GdprConsentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    consent = core.update_gdpr_consent(store, id, body)
    if not consent:
        raise HTTPException(status_code=404, detail="Consent record not found")
    return consent

@router.get("/audit/logs")
def get_audit_logs(
    customer_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store,
        customer_id=customer_id,
        action=action,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size
    )