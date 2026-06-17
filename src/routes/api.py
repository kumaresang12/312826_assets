from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List

from src.database import get_store
from src.schemas import (
    ClaimCreateRequest,
    ClaimUpdateRequest,
    ClaimResponse,
    ClaimListResponse,
    AdjudicationRequest,
    DocumentCreateRequest,
    DocumentResponse,
    DocumentListResponse,
    PaymentCreateRequest,
    PaymentUpdateRequest,
    PaymentResponse,
    PaymentListResponse,
    DashboardStatsResponse,
)
from src.services import core

router = APIRouter()


# Claims endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    status: Optional[str] = Query(default=None),
    claim_type: Optional[str] = Query(default=None),
    policyholder_name: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_claims(
        store,
        status=status,
        claim_type=claim_type,
        policyholder_name=policyholder_name,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_claim(store, body)


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    claim = core.get_claim(store, claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(
    claim_id: str,
    body: ClaimUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    claim = core.update_claim(store, claim_id, body)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return claim


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_claim(store, claim_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "has_payments":
        raise HTTPException(status_code=422, detail="Cannot delete claim with existing payments")
    return None


@router.post("/claims/{claim_id}/adjudicate", response_model=ClaimResponse)
def adjudicate_claim(
    claim_id: str,
    body: AdjudicationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.adjudicate_claim(store, claim_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Claim must be in submitted or under_review status")
    if result == "approved_amount_required":
        raise HTTPException(status_code=422, detail="Approved amount is required for approval")
    if result == "approved_amount_exceeds":
        raise HTTPException(status_code=422, detail="Approved amount cannot exceed claim amount")
    return result


# Documents endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    claim_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        claim_id=claim_id,
        document_type=document_type,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if result == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    document = core.get_document(store, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Payments endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_payments(
        store,
        claim_id=claim_id,
        status=status,
        payment_method=payment_method,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_payment(store, body)
    if result == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "claim_not_approved":
        raise HTTPException(status_code=422, detail="Claim must be approved before payment")
    if result == "amount_exceeds_remaining":
        raise HTTPException(status_code=422, detail="Payment amount exceeds remaining balance")
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    payment = core.get_payment(store, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


@router.put("/payments/{payment_id}", response_model=PaymentResponse)
def update_payment(
    payment_id: str,
    body: PaymentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_payment(store, payment_id, body)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)