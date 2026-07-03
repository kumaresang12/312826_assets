from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    Customer, CustomerCreate, CustomerUpdate, CustomerListResponse,
    LoanApplication, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListResponse,
    ApprovalRequest, RejectionRequest,
    Loan, LoanListResponse,
    Payment, PaymentCreate, PaymentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()

# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, search=search, status=status, sort_by=sort_by, 
        order=order, page=page, page_size=page_size
    )

@router.post("/customers", response_model=Customer, status_code=201)
def create_customer(
    body: CustomerCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=Customer)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=Customer)
def update_customer(
    id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Loan Application endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def get_loan_applications(
    customer_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    loan_type: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(
        store, customer_id=customer_id, status=status, loan_type=loan_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/loan-applications", response_model=LoanApplication, status_code=201)
def create_loan_application(
    body: LoanApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_loan_application(store, body)

@router.get("/loan-applications/{id}", response_model=LoanApplication)
def get_loan_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.get_loan_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.put("/loan-applications/{id}", response_model=LoanApplication)
def update_loan_application(
    id: str,
    body: LoanApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.update_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/approve", response_model=LoanApplication)
def approve_loan_application(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.approve_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/reject", response_model=LoanApplication)
def reject_loan_application(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.reject_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

# Loan endpoints
@router.get("/loans", response_model=LoanListResponse)
def get_loans(
    customer_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    loan_type: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store, customer_id=customer_id, status=status, loan_type=loan_type,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.get("/loans/{id}", response_model=Loan)
def get_loan(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.get_loan(store, id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

# Payment endpoints
@router.get("/loans/{id}/payments", response_model=PaymentListResponse)
def get_loan_payments(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_payments(store, id, page=page, page_size=page_size)

@router.post("/loans/{id}/payments", response_model=Payment, status_code=201)
def record_payment(
    id: str,
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.record_payment(store, id, body)
    if not payment:
        raise HTTPException(status_code=404, detail="Loan not found")
    return payment

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)