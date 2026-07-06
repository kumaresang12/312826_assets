from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from decimal import Decimal
from datetime import date
from src.database import get_store
from src.schemas import (
    CustomerRequest, CustomerResponse, CustomerListResponse,
    LoanApplicationRequest, LoanApplicationResponse, LoanApplicationListResponse,
    LoanApprovalRequest, LoanRejectionRequest,
    LoanResponse, LoanListResponse, LoanDisbursementRequest,
    EMIScheduleResponse,
    PaymentRequest, PaymentResponse, PaymentListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_customers(
        store, search=search, status=status, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )
    return CustomerListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size,
        total_pages=result["total_pages"]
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
    body: CustomerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Loan Application endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def get_loan_applications(
    status: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    risk_tier: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loan_applications(
        store, status=status, customer_id=customer_id, risk_tier=risk_tier,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return LoanApplicationListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size,
        total_pages=result["total_pages"]
    )

@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(
    body: LoanApplicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_loan_application(store, body)

@router.get("/loan-applications/{id}", response_model=LoanApplicationResponse)
def get_loan_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.get_loan_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(
    id: str,
    body: LoanApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.approve_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/reject", response_model=LoanApplicationResponse)
def reject_loan_application(
    id: str,
    body: LoanRejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.reject_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

# Loan endpoints
@router.get("/loans", response_model=LoanListResponse)
def get_loans(
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loans(
        store, customer_id=customer_id, status=status, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )
    return LoanListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size,
        total_pages=result["total_pages"]
    )

@router.get("/loans/{id}", response_model=LoanResponse)
def get_loan(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.get_loan(store, id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

@router.post("/loans/{id}/disburse", response_model=LoanResponse)
def disburse_loan(
    id: str,
    body: LoanDisbursementRequest,
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.disburse_loan(store, id, body)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

@router.get("/loans/{id}/emi-schedule", response_model=List[EMIScheduleResponse])
def get_emi_schedule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    schedule = core.get_emi_schedule(store, id)
    if schedule is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    return schedule

# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def get_payments(
    loan_id: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_payments(
        store, loan_id=loan_id, customer_id=customer_id, status=status,
        payment_type=payment_type, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )
    return PaymentListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size,
        total_pages=result["total_pages"]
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

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)