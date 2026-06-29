from datetime import datetime, date
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from src.database import get_store
from src.schemas import (
    RegistrationCreate,
    RegistrationUpdate,
    RegistrationResponse,
    RegistrationListResponse,
    AuditLogResponse,
    AuditLogListResponse,
    DashboardStats,
    EmailAvailabilityResponse,
    PhoneAvailabilityResponse,
    RejectRequest,
    HealthResponse,
)
from src.services import core

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


@router.get("/registrations", response_model=RegistrationListResponse)
def list_registrations(
    request: Request,
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    consent_given: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_registrations(
        store,
        search=search,
        status=status,
        consent_given=consent_given,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/registrations", response_model=RegistrationResponse, status_code=201)
def create_registration(
    request: Request,
    body: RegistrationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    result = core.create_registration(store, body, ip_address, user_agent)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/registrations/check-email", response_model=EmailAvailabilityResponse)
def check_email_availability(
    email: str = Query(..., max_length=254),
    store: dict[str, Any] = Depends(get_store),
):
    return core.check_email_availability(store, email)


@router.get("/registrations/check-phone", response_model=PhoneAvailabilityResponse)
def check_phone_availability(
    phone: str = Query(..., max_length=15),
    store: dict[str, Any] = Depends(get_store),
):
    return core.check_phone_availability(store, phone)


@router.get("/registrations/{id}", response_model=RegistrationResponse)
def get_registration(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_registration(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    return result


@router.put("/registrations/{id}", response_model=RegistrationResponse)
def update_registration(
    id: str,
    request: Request,
    body: RegistrationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    result = core.update_registration(store, id, body, ip_address, user_agent)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/registrations/{id}", status_code=204)
def delete_registration(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    success = core.delete_registration(store, id, ip_address, user_agent)
    if not success:
        raise HTTPException(status_code=404, detail="Registration not found")
    return None


@router.post("/registrations/{id}/verify", response_model=RegistrationResponse)
def verify_registration(
    id: str,
    request: Request,
    store: dict[str, Any] = Depends(get_store),
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    result = core.verify_registration(store, id, ip_address, user_agent)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/registrations/{id}/reject", response_model=RegistrationResponse)
def reject_registration(
    id: str,
    request: Request,
    body: RejectRequest,
    store: dict[str, Any] = Depends(get_store),
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    result = core.reject_registration(store, id, body.reason, ip_address, user_agent)
    if result is None:
        raise HTTPException(status_code=404, detail="Registration not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    registration_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store,
        registration_id=registration_id,
        action=action,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size,
    )


@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)