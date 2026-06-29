from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    VerificationCreate, VerificationUpdate, VerificationResponse, VerificationListResponse,
    ConsentCreate, ConsentUpdate, ConsentResponse, ConsentListResponse, RevokeConsentRequest,
    AuditLogResponse, AuditLogListResponse,
    DashboardStats, ActivationEmailResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    student_type: Optional[str] = Query(default=None),
    onboarding_status: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        student_type=student_type,
        onboarding_status=onboarding_status,
        verification_status=verification_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_student(store, student_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.post("/students/{student_id}/send-activation", response_model=ActivationEmailResponse)
def send_activation_email(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.send_activation_email(store, student_id)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Verification Endpoints
@router.get("/verifications", response_model=VerificationListResponse)
def list_verifications(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    method: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_verifications(
        store,
        student_id=student_id,
        status=status,
        method=method,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/verifications", response_model=VerificationResponse, status_code=201)
def create_verification(
    body: VerificationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_verification(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/verifications/{verification_id}", response_model=VerificationResponse)
def get_verification(
    verification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    verification = core.get_verification(store, verification_id)
    if not verification:
        raise HTTPException(status_code=404, detail="Verification not found")
    return verification


@router.put("/verifications/{verification_id}", response_model=VerificationResponse)
def update_verification(
    verification_id: str,
    body: VerificationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_verification(store, verification_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Verification not found")
    return result


# Consent Endpoints
@router.get("/consents", response_model=ConsentListResponse)
def list_consents(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_consents(
        store,
        student_id=student_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/consents", response_model=ConsentResponse, status_code=201)
def create_consent(
    body: ConsentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_consent(store, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/consents/{consent_id}", response_model=ConsentResponse)
def get_consent(
    consent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    consent = core.get_consent(store, consent_id)
    if not consent:
        raise HTTPException(status_code=404, detail="Consent not found")
    return consent


@router.put("/consents/{consent_id}", response_model=ConsentResponse)
def update_consent(
    consent_id: str,
    body: ConsentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_consent(store, consent_id, body)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/consents/{consent_id}/revoke", response_model=ConsentResponse)
def revoke_consent(
    consent_id: str,
    body: RevokeConsentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.revoke_consent(store, consent_id, body.revocation_reason)
    if isinstance(result, dict) and "error" in result:
        if result.get("status_code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/audit-logs/{audit_log_id}", response_model=AuditLogResponse)
def get_audit_log(
    audit_log_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    audit_log = core.get_audit_log(store, audit_log_id)
    if not audit_log:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return audit_log


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)