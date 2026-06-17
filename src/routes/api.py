from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PolicyCreateRequest, PolicyUpdateRequest, PolicyResponse, PolicyListResponse,
    ClaimCreateRequest, ClaimUpdateRequest, ClaimResponse, ClaimListResponse,
    AdjudicationRequest,
    PaymentCreateRequest, PaymentUpdateRequest, PaymentResponse, PaymentListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Policy Routes
@router.get("/policies", response_model=PolicyListResponse)
def list_policies(
    search: Optional[str] = Query(default=None),
    policy_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_policies(
        store,
        search=search,
        policy_type=policy_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/policies", response_model=PolicyResponse, status_code=201)
def create_policy(
    body: PolicyCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_policy(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/policies/{policy_id}", response_model=PolicyResponse)
def get_policy(
    policy_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_policy(store, policy_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policy not found")
    return result


@router.put("/policies/{policy_id}", response_model=PolicyResponse)
def update_policy(
    policy_id: str,
    body: PolicyUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_policy(store, policy_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Policy not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/policies/{policy_id}", status_code=204)
def delete_policy(
    policy_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_policy(store, policy_id)
    if not success:
        raise HTTPException(status_code=404, detail="Policy not found")
    return None


# Claim Routes
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    claim_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(
        store,
        search=search,
        status=status,
        claim_type=claim_type,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_claim(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Policy not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{claim_id}", response_model=ClaimResponse)
def update_claim(
    claim_id: str,
    body: ClaimUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_claim(store, claim_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_claim(store, claim_id)
    if not success:
        raise HTTPException(status_code=404, detail="Claim not found")
    return None


@router.post("/claims/{claim_id}/adjudicate", response_model=ClaimResponse)
def adjudicate_claim(
    claim_id: str,
    body: AdjudicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.adjudicate_claim(store, claim_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Payment Routes
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    claim_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(
        store,
        claim_id=claim_id,
        status=status,
        payment_method=payment_method,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_payment(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_payment(store, payment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.put("/payments/{payment_id}", response_model=PaymentResponse)
def update_payment(
    payment_id: str,
    body: PaymentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_payment(store, payment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Route
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)