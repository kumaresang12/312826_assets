from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PatientCreate, PatientUpdate, PatientResponse, PaginatedPatientsResponse,
    InvoiceCreate, InvoiceUpdate, InvoiceResponse, PaginatedInvoicesResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, PaginatedClaimsResponse,
    RevenueDashboardResponse
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}

# Patient Endpoints
@router.get("/patients", response_model=PaginatedPatientsResponse)
def get_patients(
    search: Optional[str] = None,
    insurance_status: Optional[str] = Query(None, regex="^(active|inactive|pending)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_patients(store, search, insurance_status, page, page_size)

@router.post("/patients", response_model=PatientResponse, status_code=201)
def create_patient(
    patient: PatientCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_patient(store, patient)

@router.get("/patients/{id}", response_model=PatientResponse)
def get_patient(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    patient = core.get_patient(store, id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient

@router.put("/patients/{id}", response_model=PatientResponse)
def update_patient(
    id: str,
    patient: PatientUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    updated = core.update_patient(store, id, patient)
    if not updated:
        raise HTTPException(status_code=404, detail="Patient not found")
    return updated

# Invoice Endpoints
@router.get("/invoices", response_model=PaginatedInvoicesResponse)
def get_invoices(
    patient_id: Optional[str] = None,
    status: Optional[str] = Query(None, regex="^(draft|sent|paid|overdue|cancelled)$"),
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_invoices(store, patient_id, status, date_from, date_to, page, page_size)

@router.post("/invoices", response_model=InvoiceResponse, status_code=201)
def create_invoice(
    invoice: InvoiceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_invoice(store, invoice)

@router.get("/invoices/{id}", response_model=InvoiceResponse)
def get_invoice(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    invoice = core.get_invoice(store, id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice

@router.put("/invoices/{id}", response_model=InvoiceResponse)
def update_invoice(
    id: str,
    invoice: InvoiceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    updated = core.update_invoice(store, id, invoice)
    if not updated:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return updated

# Claim Endpoints
@router.get("/claims", response_model=PaginatedClaimsResponse)
def get_claims(
    patient_id: Optional[str] = None,
    status: Optional[str] = Query(None, regex="^(pending|submitted|approved|denied|resubmitted)$"),
    payer_name: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(store, patient_id, status, payer_name, date_from, date_to, page, page_size)

@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    claim: ClaimCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_claim(store, claim)

@router.get("/claims/{id}", response_model=ClaimResponse)
def get_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    claim = core.get_claim(store, id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim

@router.put("/claims/{id}", response_model=ClaimResponse)
def update_claim(
    id: str,
    claim: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    updated = core.update_claim(store, id, claim)
    if not updated:
        raise HTTPException(status_code=404, detail="Claim not found")
    return updated

@router.post("/claims/{id}/submit", response_model=ClaimResponse)
def submit_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    submitted = core.submit_claim(store, id)
    if not submitted:
        raise HTTPException(status_code=404, detail="Claim not found")
    return submitted

# Revenue Dashboard
@router.get("/revenue-dashboard", response_model=RevenueDashboardResponse)
def get_revenue_dashboard(
    period: str = Query("30d", regex="^(7d|30d|90d|1y)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_revenue_dashboard(store, period)