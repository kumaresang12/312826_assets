from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import datetime

from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    EligibilityRequest, EligibilityResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse, ClaimDetailResponse,
    ClaimLineItemCreate, ClaimLineItemUpdate, ClaimLineItemResponse,
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse,
    DenialCreate, DenialUpdate, DenialResponse, DenialListResponse, AppealRequest,
    DashboardSummary, ClaimsByStatusItem, DenialTrendItem,
    AuditLogResponse, AuditLogListResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Patient Endpoints
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    insurance_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_patients(store, search=search, insurance_status=insurance_status,
                              sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_patient(store, patient_id)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_patient(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_patient(store, patient_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    if error == "has_claims":
        raise HTTPException(status_code=422, detail="Cannot delete patient with existing claims")
    return None


@router.post("/patients/{patient_id}/verify-eligibility", response_model=EligibilityResponse)
def verify_patient_eligibility(
    patient_id: str,
    body: EligibilityRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.verify_patient_eligibility(store, patient_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


# Claim Endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    patient_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_claims(store, search=search, status=status, patient_id=patient_id,
                            date_from=date_from, date_to=date_to, sort_by=sort_by,
                            order=order, page=page, page_size=page_size)


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(body: ClaimCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_claim(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/claims/{claim_id}", response_model=ClaimDetailResponse)
def get_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_claim_detail(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(claim_id: str, body: ClaimUpdate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.update_claim(store, claim_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only update claims in draft status")
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_claim(store, claim_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only delete claims in draft status")
    return None


@router.post("/claims/{claim_id}/submit", response_model=ClaimResponse)
def submit_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.submit_claim(store, claim_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only submit claims in draft status")
    if error == "no_line_items":
        raise HTTPException(status_code=422, detail="Claim must have at least one line item")
    return result


# Claim Line Item Endpoints
@router.get("/claims/{claim_id}/line-items", response_model=List[ClaimLineItemResponse])
def list_claim_line_items(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_claim_line_items(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.post("/claims/{claim_id}/line-items", response_model=ClaimLineItemResponse, status_code=201)
def add_claim_line_item(claim_id: str, body: ClaimLineItemCreate, store: dict[str, Any] = Depends(get_store)):
    result, error = core.add_claim_line_item(store, claim_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only add line items to claims in draft status")
    return result


@router.put("/claims/{claim_id}/line-items/{line_item_id}", response_model=ClaimLineItemResponse)
def update_claim_line_item(
    claim_id: str,
    line_item_id: str,
    body: ClaimLineItemUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result, error = core.update_claim_line_item(store, claim_id, line_item_id, body)
    if error == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if error == "line_item_not_found":
        raise HTTPException(status_code=404, detail="Line item not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only update line items on claims in draft status")
    return result


@router.delete("/claims/{claim_id}/line-items/{line_item_id}", status_code=204)
def delete_claim_line_item(claim_id: str, line_item_id: str, store: dict[str, Any] = Depends(get_store)):
    success, error = core.delete_claim_line_item(store, claim_id, line_item_id)
    if error == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if error == "line_item_not_found":
        raise HTTPException(status_code=404, detail="Line item not found")
    if error == "not_draft":
        raise HTTPException(status_code=422, detail="Can only delete line items from claims in draft status")
    return None


# Payment Endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    search: Optional[str] = Query(default=None),
    payment_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    claim_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="payment_date"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_payments(store, search=search, payment_type=payment_type, status=status,
                              claim_id=claim_id, date_from=date_from, date_to=date_to,
                              sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_payment(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.put("/payments/{payment_id}", response_model=PaymentResponse)
def update_payment(payment_id: str, body: PaymentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_payment(store, payment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.post("/payments/{payment_id}/reconcile", response_model=PaymentResponse)
def reconcile_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result, error = core.reconcile_payment(store, payment_id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Payment not found")
    if error == "already_reconciled":
        raise HTTPException(status_code=422, detail="Payment is already reconciled")
    return result


# Denial Endpoints
@router.get("/denials", response_model=DenialListResponse)
def list_denials(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    denial_category: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="denial_date"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_denials(store, search=search, status=status, denial_category=denial_category,
                             date_from=date_from, date_to=date_to, sort_by=sort_by,
                             order=order, page=page, page_size=page_size)


@router.post("/denials", response_model=DenialResponse, status_code=201)
def create_denial(body: DenialCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_denial(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.get("/denials/{denial_id}", response_model=DenialResponse)
def get_denial(denial_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_denial(store, denial_id)
    if not result:
        raise HTTPException(status_code=404, detail="Denial not found")
    return result


@router.put("/denials/{denial_id}", response_model=DenialResponse)
def update_denial(denial_id: str, body: DenialUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_denial(store, denial_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Denial not found")
    return result


@router.post("/denials/{denial_id}/appeal", response_model=DenialResponse)
def file_appeal(denial_id: str, body: AppealRequest, store: dict[str, Any] = Depends(get_store)):
    result, error = core.file_appeal(store, denial_id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Denial not found")
    if error == "already_appealed":
        raise HTTPException(status_code=422, detail="Appeal has already been filed for this denial")
    return result


# Dashboard Endpoints
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    period: str = Query(default="month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store, period)


@router.get("/dashboard/claims-by-status", response_model=List[ClaimsByStatusItem])
def get_claims_by_status(
    period: str = Query(default="month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims_by_status(store, period)


@router.get("/dashboard/denial-trends", response_model=List[DenialTrendItem])
def get_denial_trends(
    period: str = Query(default="month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_denial_trends(store, period)


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_audit_logs(store, entity_type=entity_type, entity_id=entity_id,
                                action=action, user_id=user_id, date_from=date_from,
                                date_to=date_to, page=page, page_size=page_size)