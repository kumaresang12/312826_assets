"""API route handlers."""
from typing import Any, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PolicyholderCreate,
    PolicyholderUpdate,
    PolicyholderResponse,
    PolicyholderListResponse,
    EligibilityResponse,
    ClaimCreate,
    ClaimUpdate,
    ClaimResponse,
    ClaimListResponse,
    WorkflowAdvanceRequest,
    PaymentCreate,
    PaymentUpdate,
    PaymentResponse,
    PaymentListResponse,
    DashboardStats,
    HealthResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Policyholder Routes
@router.get("/policyholders", response_model=PolicyholderListResponse)
def list_policyholders(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    coverage_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all policyholders with filtering, sorting, and pagination."""
    return core.get_policyholders(
        store,
        search=search,
        status=status,
        coverage_type=coverage_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/policyholders", response_model=PolicyholderResponse, status_code=201)
def create_policyholder(
    body: PolicyholderCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new policyholder."""
    return core.create_policyholder(store, body)


@router.get("/policyholders/{id}", response_model=PolicyholderResponse)
def get_policyholder(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get policyholder by ID."""
    result = core.get_policyholder(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.put("/policyholders/{id}", response_model=PolicyholderResponse)
def update_policyholder(
    id: str,
    body: PolicyholderUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a policyholder."""
    result = core.update_policyholder(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.delete("/policyholders/{id}", status_code=204)
def delete_policyholder(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a policyholder."""
    success, error = core.delete_policyholder(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Policyholder not found")
        elif error == "has_claims":
            raise HTTPException(status_code=422, detail="Cannot delete policyholder with associated claims")
    return None


@router.post("/policyholders/{id}/verify-eligibility", response_model=EligibilityResponse)
def verify_policyholder_eligibility(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Verify policyholder eligibility."""
    result = core.verify_policyholder_eligibility(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


# Claim Routes
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    policyholder_id: Optional[str] = Query(default=None),
    workflow_stage: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all claims with filtering, sorting, and pagination."""
    return core.get_claims(
        store,
        search=search,
        status=status,
        policyholder_id=policyholder_id,
        workflow_stage=workflow_stage,
        priority=priority,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/claims", response_model=ClaimResponse, status_code=201)
def create_claim(
    body: ClaimCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Submit a new claim."""
    result, error = core.create_claim(store, body)
    if error == "policyholder_not_found":
        raise HTTPException(status_code=404, detail="Policyholder not found")
    return result


@router.get("/claims/{id}", response_model=ClaimResponse)
def get_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get claim by ID."""
    result = core.get_claim(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.put("/claims/{id}", response_model=ClaimResponse)
def update_claim(
    id: str,
    body: ClaimUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a claim."""
    result = core.update_claim(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Claim not found")
    return result


@router.delete("/claims/{id}", status_code=204)
def delete_claim(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a claim."""
    success, error = core.delete_claim(store, id)
    if not success:
        if error == "not_found":
            raise HTTPException(status_code=404, detail="Claim not found")
        elif error == "has_payments":
            raise HTTPException(status_code=422, detail="Cannot delete claim with associated payments")
    return None


@router.post("/claims/{id}/advance-workflow", response_model=ClaimResponse)
def advance_claim_workflow(
    id: str,
    body: WorkflowAdvanceRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Advance claim to next workflow stage."""
    result, error = core.advance_claim_workflow(store, id, body)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    elif error == "invalid_transition":
        raise HTTPException(status_code=422, detail="Invalid workflow transition")
    return result


# Payment Routes
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    claim_id: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all payments with filtering, sorting, and pagination."""
    return core.get_payments(
        store,
        search=search,
        status=status,
        claim_id=claim_id,
        payment_method=payment_method,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new payment."""
    result, error = core.create_payment(store, body)
    if error == "claim_not_found":
        raise HTTPException(status_code=404, detail="Claim not found")
    elif error == "claim_not_approved":
        raise HTTPException(status_code=422, detail="Payment can only be created for approved claims")
    return result


@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get payment by ID."""
    result = core.get_payment(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.put("/payments/{id}", response_model=PaymentResponse)
def update_payment(
    id: str,
    body: PaymentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a payment."""
    result = core.update_payment(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.post("/payments/{id}/process", response_model=PaymentResponse)
def process_payment(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Process a pending payment."""
    result, error = core.process_payment(store, id)
    if error == "not_found":
        raise HTTPException(status_code=404, detail="Payment not found")
    elif error == "invalid_status":
        raise HTTPException(status_code=422, detail="Payment must be in pending status to process")
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-claims", response_model=List[ClaimResponse])
def get_recent_claims(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    """Get recent claims for dashboard."""
    return core.get_recent_claims(store, limit)


@router.get("/dashboard/pending-approvals", response_model=List[ClaimResponse])
def get_pending_approvals(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    """Get claims pending approval."""
    return core.get_pending_approvals(store, limit)