from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    CustomerRequest, CustomerUpdateRequest, CustomerResponse,
    ApplicationRequest, ApplicationUpdateRequest, ApplicationResponse,
    DisbursementRequest, DisbursementResponse,
    PaymentRequest, PaymentResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Customer endpoints
@router.get("/customers")
def get_customers(
    search: Optional[str] = Query(None),
    kyc_status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, 
        search=search, 
        kyc_status=kyc_status, 
        page=page, 
        page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Application endpoints
@router.get("/applications")
def get_applications(
    status: Optional[str] = Query(None),
    customer_id: Optional[str] = Query(None),
    officer_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store,
        status=status,
        customer_id=customer_id,
        officer_id=officer_id,
        page=page,
        page_size=page_size
    )

@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_application(store, body)

@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.get_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.update_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.post("/applications/{id}/approve", response_model=ApplicationResponse)
def approve_application(
    id: str,
    body: dict,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.approve_application(
        store, 
        id, 
        body.get("approved_amount"),
        body.get("interest_rate"),
        body.get("tenure_months"),
        body.get("notes")
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.post("/applications/{id}/reject", response_model=ApplicationResponse)
def reject_application(
    id: str,
    body: dict,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.reject_application(
        store,
        id,
        body.get("rejection_reason"),
        body.get("notes")
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

# Disbursement endpoints
@router.get("/disbursements")
def get_disbursements(
    status: Optional[str] = Query(None),
    application_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disbursements(
        store,
        status=status,
        application_id=application_id,
        page=page,
        page_size=page_size
    )

@router.post("/disbursements", response_model=DisbursementResponse, status_code=201)
def create_disbursement(
    body: DisbursementRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_disbursement(store, body)

@router.get("/disbursements/{id}", response_model=DisbursementResponse)
def get_disbursement(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    disbursement = core.get_disbursement(store, id)
    if not disbursement:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    return disbursement

@router.put("/disbursements/{id}", response_model=DisbursementResponse)
def update_disbursement(
    id: str,
    body: dict,
    store: dict[str, Any] = Depends(get_store)
):
    disbursement = core.update_disbursement(
        store,
        id,
        body.get("status"),
        body.get("transaction_id"),
        body.get("failure_reason"),
        body.get("notes")
    )
    if not disbursement:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    return disbursement

# Payment endpoints
@router.get("/payments")
def get_payments(
    application_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    due_from: Optional[str] = Query(None),
    due_to: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(
        store,
        application_id=application_id,
        status=status,
        due_from=due_from,
        due_to=due_to,
        page=page,
        page_size=page_size
    )

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_payment(store, body)

@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.get_payment(store, id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

# Dashboard endpoints
@router.get("/dashboard/stats")
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)