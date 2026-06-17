from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate, PolicyholderResponse, PolicyholderListResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse, ClaimApproval, ClaimDenial,
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Policyholder endpoints
@router.get("/policyholders", response_model=PolicyholderListResponse)
def list_policyholders(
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


@router.get("/policyholders/{id}", response_model=PolicyholderResponse)
def get_policyholder(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_policyholder(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{id}", response_model=PolicyholderResponse)
def update_policyholder(
    id: str,
    body: PolicyholderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_policyholder(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/policyholders/{id}", status_code=204)
def delete_policyholder(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_policyholder(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Claim endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    claim_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="submitted_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_claims(
        store, search=search, status=status, policyholder_id=policyholder_id,
        claim_type=claim_type, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_claim(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/claims/{id}", response_model=ClaimResponse)
def get_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_claim(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{id}", response_model=ClaimResponse)
def update_claim(
    id: str,
    body: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_claim(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/claims/{id}", status_code=204)
def delete_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_claim(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.post("/claims/{id}/approve", response_model=ClaimResponse)
def approve_claim(
    id: str,
    body: ClaimApproval,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_claim(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/claims/{id}/deny", response_model=ClaimResponse)
def deny_claim(
    id: str,
    body: ClaimDenial,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.deny_claim(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="payment_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_payments(
        store, claim_id=claim_id, status=status, payment_method=payment_method,
        date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_payment(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_payment(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.put("/payments/{id}", response_model=PaymentResponse)
def update_payment(
    id: str,
    body: PaymentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_payment(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)