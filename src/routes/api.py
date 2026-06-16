from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse, EligibilityResult,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse, ClaimSubmissionResult,
    ClaimLineItemCreate, ClaimLineItemUpdate, ClaimLineItemResponse, ClaimLineItemListResponse,
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse,
    DenialUpdate, DenialResponse, DenialListResponse, AppealCreate,
    DashboardSummary, ClaimsTrend, DenialAnalysis
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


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
    return core.get_patients(store, search=search, insurance_status=insurance_status,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_patient(store, body)


@router.get("/patients/{patient_id}", response_model=PatientResponse)
def get_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    patient = core.get_patient(store, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.put("/patients/{patient_id}", response_model=PatientResponse)
def update_patient(patient_id: str, body: PatientUpdate, store: dict[str, Any] = Depends(get_store)):
    patient = core.update_patient(store, patient_id, body)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_patient(store, patient_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "has_claims":
        raise HTTPException(status_code=422, detail="Cannot delete patient with existing claims")
    return None


@router.post("/patients/{patient_id}/verify-eligibility", response_model=EligibilityResult)
def verify_patient_eligibility(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_patient_eligibility(store, patient_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    if result == "no_insurance":
        raise HTTPException(status_code=422, detail="Patient has no insurance information")
    return result


# Claim Endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    patient_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(store, search=search, status=status, patient_id=patient_id,
                           date_from=date_from, date_to=date_to, sort_by=sort_by,
                           order=order, page=page, page_size=page_size)


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(body: ClaimCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_claim(store, body)
    if result == "patient_not_found":
        raise HTTPException(status_code=404, detail="Patient not found")
    return result


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    claim = core.get_claim(store, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(claim_id: str, body: ClaimUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_claim(store, claim_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be edited")
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_claim(store, claim_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be deleted")
    return None


@router.post("/claims/{claim_id}/submit", response_model=ClaimSubmissionResult)
def submit_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_claim(store, claim_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be submitted")
    if result == "no_line_items":
        raise HTTPException(status_code=422, detail="Claim must have at least one line item")
    return result


# Claim Line Item Endpoints
@router.get("/claims/{claim_id}/line-items", response_model=ClaimLineItemListResponse)
def list_claim_line_items(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_claim_line_items(store, claim_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.post("/claims/{claim_id}/line-items", response_model=ClaimLineItemResponse, status_code=201)
def create_claim_line_item(claim_id: str, body: ClaimLineItemCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_claim_line_item(store, claim_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can have line items added")
    return result


@router.put("/claims/{claim_id}/line-items/{line_item_id}", response_model=ClaimLineItemResponse)
def update_claim_line_item(claim_id: str, line_item_id: str, body: ClaimLineItemUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_claim_line_item(store, claim_id, line_item_id, body)
    if result == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "line_item_not_found":
        raise HTTPException(status_code=404, detail="Line item not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be edited")
    return result


@router.delete("/claims/{claim_id}/line-items/{line_item_id}", status_code=204)
def delete_claim_line_item(claim_id: str, line_item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_claim_line_item(store, claim_id, line_item_id)
    if result == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "line_item_not_found":
        raise HTTPException(status_code=404, detail="Line item not found")
    return None


# Payment Endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    claim_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="payment_date"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(store, search=search, status=status, claim_id=claim_id,
                             date_from=date_from, date_to=date_to, sort_by=sort_by,
                             order=order, page=page, page_size=page_size)


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_payment(store, body)
    if result == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    payment = core.get_payment(store, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


@router.put("/payments/{payment_id}", response_model=PaymentResponse)
def update_payment(payment_id: str, body: PaymentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_payment(store, payment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.post("/payments/{payment_id}/reconcile", response_model=PaymentResponse)
def reconcile_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.reconcile_payment(store, payment_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Payment not found")
    if result == "already_reconciled":
        raise HTTPException(status_code=422, detail="Payment already reconciled")
    return result


# Denial Endpoints
@router.get("/denials", response_model=DenialListResponse)
def list_denials(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    denial_reason: Optional[str] = Query(default=None),
    claim_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="denial_date"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_denials(store, search=search, status=status, denial_reason=denial_reason,
                            claim_id=claim_id, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.get("/denials/{denial_id}", response_model=DenialResponse)
def get_denial(denial_id: str, store: dict[str, Any] = Depends(get_store)):
    denial = core.get_denial(store, denial_id)
    if not denial:
        raise HTTPException(status_code=404, detail="Denial not found")
    return denial


@router.put("/denials/{denial_id}", response_model=DenialResponse)
def update_denial(denial_id: str, body: DenialUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_denial(store, denial_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Denial not found")
    return result


@router.post("/denials/{denial_id}/appeal", response_model=DenialResponse, status_code=201)
def create_denial_appeal(denial_id: str, body: AppealCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_denial_appeal(store, denial_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Denial not found")
    if result == "already_resolved":
        raise HTTPException(status_code=422, detail="Cannot appeal a resolved denial")
    if result == "deadline_passed":
        raise HTTPException(status_code=422, detail="Appeal deadline has passed")
    return result


# Dashboard Endpoints
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)


@router.get("/dashboard/claims-trend", response_model=ClaimsTrend)
def get_claims_trend(
    period: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims_trend(store, period)


@router.get("/dashboard/denial-analysis", response_model=DenialAnalysis)
def get_denial_analysis(store: dict[str, Any] = Depends(get_store)):
    return core.get_denial_analysis(store)