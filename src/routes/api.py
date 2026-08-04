from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse,
    LoanResponse, PaymentCreate, PaymentResponse, EMIScheduleResponse,
    ApprovalRequest, RejectionRequest, CreditScoreResponse, DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Customer endpoints
@router.get("/customers")
def get_customers(
    search: Optional[str] = Query(None),
    kyc_status: List[str] = Query(default=[]),
    customer_type: List[str] = Query(default=[]),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, search=search, kyc_status=kyc_status or None,
        customer_type=customer_type or None, sort_by=sort_by,
        order=order, page=page, page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreate,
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
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.post("/customers/{id}/credit-score", response_model=CreditScoreResponse)
def check_credit_score(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.check_credit_score(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result

# Loan Application endpoints
@router.get("/loan-applications")
def get_loan_applications(
    search: Optional[str] = Query(None),
    loan_type: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    customer_id: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(
        store, search=search, loan_type=loan_type or None,
        status=status or None, customer_id=customer_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(
    body: LoanApplicationCreate,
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

@router.put("/loan-applications/{id}", response_model=LoanApplicationResponse)
def update_loan_application(
    id: str,
    body: LoanApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.update_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.approve_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/reject", response_model=LoanApplicationResponse)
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
@router.get("/loans")
def get_loans(
    search: Optional[str] = Query(None),
    loan_type: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    customer_id: Optional[str] = Query(None),
    sort_by: str = Query(default="disbursed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store, search=search, loan_type=loan_type or None,
        status=status or None, customer_id=customer_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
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

@router.get("/loans/{id}/payments")
def get_loan_payments(
    id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loan_payments(store, id, page, page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result

@router.post("/loans/{id}/payments", response_model=PaymentResponse, status_code=201)
def create_loan_payment(
    id: str,
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.create_loan_payment(store, id, body)
    if not payment:
        raise HTTPException(status_code=404, detail="Loan not found")
    return payment

@router.get("/loans/{id}/schedule")
def get_loan_schedule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    schedule = core.get_loan_schedule(store, id)
    if schedule is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    return {"schedule": schedule}

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    period: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, period)