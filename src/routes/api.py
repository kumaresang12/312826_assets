from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse,
    VerifyEmailRequest, VerifyEmailResponse,
    ResendVerificationRequest, ResendVerificationResponse,
    NotificationResponse, AuditLogResponse
)
from src.services import core
from datetime import date

router = APIRouter()

@router.get("/customers")
def get_customers(
    search: Optional[str] = Query(default=None),
    account_status: Optional[str] = Query(default=None),
    email_verified: Optional[bool] = Query(default=None),
    registration_source: Optional[str] = Query(default=None),
    risk_score_min: Optional[int] = Query(default=None, ge=0, le=100),
    risk_score_max: Optional[int] = Query(default=None, ge=0, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_customers(
        store,
        search=search,
        account_status=account_status,
        email_verified=email_verified,
        registration_source=registration_source,
        risk_score_min=risk_score_min,
        risk_score_max=risk_score_max,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["customers"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.delete("/customers/{id}", status_code=204)
def delete_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_customer(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Customer not found")

@router.post("/verify-email", response_model=VerifyEmailResponse)
def verify_email(
    body: VerifyEmailRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_email(store, body.token, body.email)
    if not result:
        raise HTTPException(status_code=400, detail="Invalid verification token")
    
    customer = core.get_customer(store, result["customer_id"])
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return VerifyEmailResponse(
        message="Email verified successfully",
        customer=customer
    )

@router.post("/resend-verification", response_model=ResendVerificationResponse)
def resend_verification(
    body: ResendVerificationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.resend_verification(store, body.email)
    if not success:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return ResendVerificationResponse(message="Verification email sent")

@router.get("/notifications")
def get_notifications(
    customer_id: Optional[str] = Query(default=None),
    notification_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_notifications(
        store,
        customer_id=customer_id,
        notification_type=notification_type,
        status=status,
        channel=channel,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["notifications"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/notifications/{id}/retry", response_model=NotificationResponse)
def retry_notification(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    notification = core.retry_notification(store, id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    # Add customer email
    customer = core.get_customer(store, notification["customer_id"])
    notification["customer_email"] = customer["email"] if customer else "unknown"
    
    return notification

@router.get("/audit-logs")
def get_audit_logs(
    customer_id: Optional[str] = Query(default=None),
    action_type: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_audit_logs(
        store,
        customer_id=customer_id,
        action_type=action_type,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["audit_logs"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }