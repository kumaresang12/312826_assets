from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate, PolicyholderResponse, PolicyholderListResponse,
    EligibilityResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse, WorkflowAdvanceRequest,
    ApprovalCreate, ApprovalUpdate, ApprovalResponse, ApprovalListResponse,
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Policyholder Endpoints
@router.get("/policyholders", response_model=PolicyholderListResponse)
def list_policyholders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_policyholders(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/policyholders", response_model=PolicyholderResponse, status_code=201)
def create_policyholder(body: PolicyholderCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_policyholder(store, body)


@router.get("/policyholders/{id}", response_model=PolicyholderResponse)
def get_policyholder(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_policyholder(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{id}", response_model=PolicyholderResponse)
def update_policyholder(id: str, body: PolicyholderUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_policyholder(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.delete("/policyholders/{id}", status_code=204)
def delete_policyholder(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_policyholder(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return None


@router.post("/policyholders/{id}/verify-eligibility", response_model=EligibilityResponse)
def verify_policyholder_eligibility(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_policyholder_eligibility(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


# Claim Endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    workflow_stage: Optional[str] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="submitted_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_claims(
        store, search=search, status=status, workflow_stage=workflow_stage,
        policyholder_id=policyholder_id, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(body: ClaimCreate, store: dict[str, Any] = Depends(get_store)):
    policyholder = core.get_policyholder(store, body.policyholder_id)
    if not policyholder:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return core.create_claim(store, body)


@router.get("/claims/{id}", response_model=ClaimResponse)
def get_claim(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_claim(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{id}", response_model=ClaimResponse)
def update_claim(id: str, body: ClaimUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_claim(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.delete("/claims/{id}", status_code=204)
def delete_claim(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_claim(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Cannot delete claim with payments or not in submitted status")
    return None


@router.post("/claims/{id}/advance-workflow", response_model=ClaimResponse)
def advance_claim_workflow(id: str, body: WorkflowAdvanceRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.advance_claim_workflow(store, id, body.action, body.notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Approval Endpoints
@router.get("/approvals", response_model=ApprovalListResponse)
def list_approvals(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    approval_level: Optional[str] = Query(default=None),
    claim_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approvals(
        store, search=search, status=status, approval_level=approval_level,
        claim_id=claim_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/approvals", response_model=ApprovalResponse, status_code=201)
def create_approval(body: ApprovalCreate, store: dict[str, Any] = Depends(get_store)):
    claim = core.get_claim(store, body.claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    return core.create_approval(store, body)


@router.get("/approvals/{id}", response_model=ApprovalResponse)
def get_approval(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_approval(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.put("/approvals/{id}", response_model=ApprovalResponse)
def update_approval(id: str, body: ApprovalUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_approval(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


# Payment Endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    claim_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(
        store, search=search, status=status, payment_method=payment_method,
        claim_id=claim_id, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    claim = core.get_claim(store, body.claim_id)
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")
    if claim.get("status") != "approved":
        raise HTTPException(status_code=422, detail="Claim must be approved before payment")
    return core.create_payment(store, body)


@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_payment(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.put("/payments/{id}", response_model=PaymentResponse)
def update_payment(id: str, body: PaymentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_payment(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-claims", response_model=List[ClaimResponse])
def get_recent_claims(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_claims(store, limit)