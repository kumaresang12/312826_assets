from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List
from src.database import get_store
from src.schemas import (
    CustomerRequest, CustomerResponse, CustomerUpdate,
    LoanApplicationRequest, LoanApplicationResponse, LoanApplicationUpdate, LoanApprovalRequest,
    LoanResponse, PaymentRequest, PaymentResponse, DashboardStats
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def get_health():
    return {"status": "healthy"}

# Customer endpoints
@router.get("/customers")
def get_customers(
    search: str = Query(default=None),
    status: List[str] = Query(default=[]),
    kyc_status: List[str] = Query(default=[]),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, search=search, status=status or None, kyc_status=kyc_status or None,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(id: str, body: CustomerRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Loan Application endpoints
@router.get("/loan-applications")
def get_loan_applications(
    search: str = Query(default=None),
    status: List[str] = Query(default=[]),
    loan_type: List[str] = Query(default=[]),
    customer_id: str = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(
        store, search=search, status=status or None, loan_type=loan_type or None,
        customer_id=customer_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(body: LoanApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_loan_application(store, body)

@router.get("/loan-applications/{id}", response_model=LoanApplicationResponse)
def get_loan_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_loan_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.put("/loan-applications/{id}", response_model=LoanApplicationResponse)
def update_loan_application(id: str, body: LoanApplicationRequest, store: dict[str, Any] = Depends(get_store)):
    application = core.update_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.submit_loan_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(id: str, body: LoanApprovalRequest, store: dict[str, Any] = Depends(get_store)):
    application = core.approve_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

# Loan endpoints
@router.get("/loans")
def get_loans(
    search: str = Query(default=None),
    status: List[str] = Query(default=[]),
    loan_type: List[str] = Query(default=[]),
    customer_id: str = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store, search=search, status=status or None, loan_type=loan_type or None,
        customer_id=customer_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.get("/loans/{id}", response_model=LoanResponse)
def get_loan(id: str, store: dict[str, Any] = Depends(get_store)):
    loan = core.get_loan(store, id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

# Payment endpoints
@router.get("/loans/{id}/payments")
def get_loan_payments(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_payments(store, id, page=page, page_size=page_size)

@router.post("/loans/{id}/payments", response_model=PaymentResponse, status_code=201)
def create_payment(id: str, body: PaymentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_payment(store, id, body)

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)