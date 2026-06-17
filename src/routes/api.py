from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate, PolicyholderResponse, PolicyholderListResponse,
    ClaimCreate, ClaimUpdate, ClaimStatusUpdate, ClaimResponse, ClaimListResponse,
    DocumentCreate, DocumentUpdate, DocumentVerification, DocumentResponse, DocumentListResponse,
    PaymentCreate, PaymentResponse, PaymentListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Policyholder endpoints
@router.get("/policyholders", response_model=PolicyholderListResponse)
def get_policyholders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_policyholders(
        store, search=search, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/policyholders", response_model=PolicyholderResponse, status_code=201)
def create_policyholder(
    body: PolicyholderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_policyholder(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def get_policyholder(
    policyholder_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_policyholder(store, policyholder_id)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{policyholder_id}", response_model=PolicyholderResponse)
def update_policyholder(
    policyholder_id: str,
    body: PolicyholderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_policyholder(store, policyholder_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/policyholders/{policyholder_id}", status_code=204)
def delete_policyholder(
    policyholder_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_policyholder(store, policyholder_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete policyholder with existing claims")
    return None


# Claim endpoints
@router.get("/claims", response_model=ClaimListResponse)
def get_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    claim_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="submitted_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_claims(
        store, search=search, status=status, policyholder_id=policyholder_id,
        claim_type=claim_type, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_claim(store, body)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_claim(store, claim_id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(
    claim_id: str,
    body: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_claim(store, claim_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Can only delete claims with status 'submitted'")
    return None


@router.patch("/claims/{claim_id}/status", response_model=ClaimResponse)
def update_claim_status(
    claim_id: str,
    body: ClaimStatusUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_claim_status(store, claim_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    claim_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store, claim_id=claim_id, document_type=document_type,
        verification_status=verification_status, page=page, page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    body: DocumentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.patch("/documents/{document_id}/verify", response_model=DocumentResponse)
def verify_document(
    document_id: str,
    body: DocumentVerification,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.verify_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def get_payments(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_payments(store, claim_id=claim_id, status=status, page=page, page_size=page_size)


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_payment(store, body)
    if "error" in result:
        if result.get("code") == 404:
            raise HTTPException(status_code=404, detail=result["error"])
        if result.get("code") == 422:
            raise HTTPException(status_code=422, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)