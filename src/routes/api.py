"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListResponse,
    CustomerValidationRequest, ValidationResponse,
    BillingRecordCreate, BillingRecordUpdate, BillingRecordResponse, BillingRecordListResponse,
    ClaimCreate, ClaimUpdate, ClaimResponse, ClaimListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all customers with filtering and pagination."""
    return core.list_customers(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new customer via onboarding form."""
    return core.create_customer(store, body)


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get customer by ID."""
    result = core.get_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update customer information."""
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a customer."""
    success = core.delete_customer(store, customer_id)
    if not success:
        raise HTTPException(status_code=404, detail="Customer not found")
    return None


@router.post("/customers/{customer_id}/validate", response_model=ValidationResponse)
def validate_customer_form(
    customer_id: str,
    body: CustomerValidationRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Validate customer onboarding form fields."""
    return core.validate_customer_form(store, customer_id, body)


# Billing Record endpoints
@router.get("/billing-records", response_model=BillingRecordListResponse)
def list_billing_records(
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all billing records with filtering."""
    return core.list_billing_records(
        store,
        customer_id=customer_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/billing-records", response_model=BillingRecordResponse, status_code=201)
def create_billing_record(
    body: BillingRecordCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new billing record."""
    return core.create_billing_record(store, body)


@router.get("/billing-records/{billing_id}", response_model=BillingRecordResponse)
def get_billing_record(
    billing_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get billing record by ID."""
    result = core.get_billing_record(store, billing_id)
    if not result:
        raise HTTPException(status_code=404, detail="Billing record not found")
    return result


@router.put("/billing-records/{billing_id}", response_model=BillingRecordResponse)
def update_billing_record(
    billing_id: str,
    body: BillingRecordUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update billing record."""
    result = core.update_billing_record(store, billing_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Billing record not found")
    return result


@router.delete("/billing-records/{billing_id}", status_code=204)
def delete_billing_record(
    billing_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a billing record."""
    success = core.delete_billing_record(store, billing_id)
    if not success:
        raise HTTPException(status_code=404, detail="Billing record not found")
    return None


# Claim endpoints
@router.get("/claims", response_model=ClaimListResponse)
def list_claims(
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    claim_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all claims with filtering."""
    return core.list_claims(
        store,
        customer_id=customer_id,
        status=status,
        claim_type=claim_type,
        search=search,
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
    """Create a new claim submission."""
    return core.create_claim(store, body)


@router.get("/claims/{claim_id}", response_model=ClaimResponse)
def get_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get claim by ID."""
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
    """Update claim information."""
    result = core.update_claim(store, claim_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "immutable":
        raise HTTPException(status_code=422, detail="Cannot update approved or closed claims")
    return result


@router.delete("/claims/{claim_id}", status_code=204)
def delete_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a claim."""
    result = core.delete_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be deleted")
    return None


@router.post("/claims/{claim_id}/submit", response_model=ClaimResponse)
def submit_claim(
    claim_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Submit a draft claim for review."""
    result = core.submit_claim(store, claim_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Claim not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft claims can be submitted")
    if result == "missing_fields":
        raise HTTPException(status_code=422, detail="Missing required fields for submission")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)