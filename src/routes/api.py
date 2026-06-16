from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PatientListResponse,
    EligibilityResponse,
    InsurancePayerCreate, InsurancePayerUpdate, InsurancePayerResponse, InsurancePayerListResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse, ClaimDetailResponse, ClaimSubmissionResponse,
    ClaimLineItemCreate, ClaimLineItemUpdate, ClaimLineItemResponse, ClaimLineItemListResponse,
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse,
    DashboardStatsResponse, StatusBreakdownResponse, RecentClaimsResponse
)

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Patient endpoints
@router.get("/patients", response_model=PatientListResponse)
def list_patients(
    search: Optional[str] = Query(default=None),
    insurance_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_patients(store, search=search, insurance_status=insurance_status, page=page, page_size=page_size)


@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(body: PatientCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_patient(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/patients/{patient_id}", status_code=204)
def delete_patient(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_patient(store, patient_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/patients/{patient_id}/eligibility", response_model=EligibilityResponse)
def verify_patient_eligibility(patient_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_patient_eligibility(store, patient_id)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Insurance Payer endpoints
@router.get("/insurance-payers", response_model=InsurancePayerListResponse)
def list_insurance_payers(
    search: Optional[str] = Query(default=None),
    payer_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_insurance_payers(store, search=search, payer_type=payer_type, is_active=is_active, page=page, page_size=page_size)


@router.post("/insurance-payers", response_model=InsurancePayerResponse, status_code=201)
def create_insurance_payer(body: InsurancePayerCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_insurance_payer(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/insurance-payers/{payer_id}", response_model=InsurancePayerResponse)
def get_insurance_payer(payer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_insurance_payer(store, payer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Insurance payer not found")
    return result


@router.put("/insurance-payers/{payer_id}", response_model=InsurancePayerResponse)
def update_insurance_payer(payer_id: str, body: InsurancePayerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_insurance_payer(store, payer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Insurance payer not found")
    return result


@router.delete("/insurance-payers/{payer_id}", status_code=204)
def delete_insurance_payer(payer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_insurance_payer(store, payer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Insurance payer not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Claim endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    patient_id: Optional[str] = Query(default=None),
    payer_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_claims(
        store, search=search, status=status, patient_id=patient_id,
        payer_id=payer_id, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(body: ClaimCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_claim(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/claims/{claim_id}", response_model=ClaimDetailResponse)
def get_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_claim_detail(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(claim_id: str, body: ClaimUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_claim(store, claim_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/claims/{claim_id}/submit", response_model=ClaimSubmissionResponse)
def submit_claim(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_claim(store, claim_id)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Claim Line Item endpoints
@router.get("/claims/{claim_id}/line-items", response_model=ClaimLineItemListResponse)
def list_claim_line_items(claim_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_claim_line_items(store, claim_id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/claims/{claim_id}/line-items", response_model=ClaimLineItemResponse, status_code=201)
def create_claim_line_item(claim_id: str, body: ClaimLineItemCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_claim_line_item(store, claim_id, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.put("/claims/{claim_id}/line-items/{line_item_id}", response_model=ClaimLineItemResponse)
def update_claim_line_item(claim_id: str, line_item_id: str, body: ClaimLineItemUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_claim_line_item(store, claim_id, line_item_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Line item not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/claims/{claim_id}/line-items/{line_item_id}", status_code=204)
def delete_claim_line_item(claim_id: str, line_item_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_claim_line_item(store, claim_id, line_item_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Line item not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    search: Optional[str] = Query(default=None),
    claim_id: Optional[str] = Query(default=None),
    payer_id: Optional[str] = Query(default=None),
    payment_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="payment_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_payments(
        store, search=search, claim_id=claim_id, payer_id=payer_id,
        payment_type=payment_type, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_payment(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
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


@router.delete("/payments/{payment_id}", status_code=204)
def delete_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to)


@router.get("/dashboard/claims-by-status", response_model=StatusBreakdownResponse)
def get_claims_by_status(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims_by_status(store, date_from=date_from, date_to=date_to)


@router.get("/dashboard/recent-claims", response_model=RecentClaimsResponse)
def get_recent_claims(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_claims(store, limit=limit)