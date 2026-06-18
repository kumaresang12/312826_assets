from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListResponse,
    LoanCreate, LoanUpdate, LoanApproval, LoanRejection, LoanResponse, LoanListResponse,
    PaymentCreate, PaymentResponse, PaymentListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    kyc_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store,
        search=search,
        kyc_status=kyc_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_customer(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_customer(store, customer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Loan endpoints
@router.get("/loans", response_model=LoanListResponse)
def list_loans(
    search: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    risk_rating: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store,
        search=search,
        customer_id=customer_id,
        loan_type=loan_type,
        status=status,
        risk_rating=risk_rating,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/loans", response_model=LoanResponse, status_code=201)
def create_loan(
    body: LoanCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_loan(store, body)
    if "error" in result:
        if "Customer not found" in result["error"]:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/loans/{loan_id}", response_model=LoanResponse)
def get_loan(
    loan_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.get_loan(store, loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan


@router.put("/loans/{loan_id}", response_model=LoanResponse)
def update_loan(
    loan_id: str,
    body: LoanUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_loan(store, loan_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/loans/{loan_id}", status_code=204)
def delete_loan(
    loan_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_loan(store, loan_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    if result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/loans/{loan_id}/approve", response_model=LoanResponse)
def approve_loan(
    loan_id: str,
    body: LoanApproval,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.approve_loan(store, loan_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loans/{loan_id}/reject", response_model=LoanResponse)
def reject_loan(
    loan_id: str,
    body: LoanRejection,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_loan(store, loan_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    loan_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_mode: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(
        store,
        loan_id=loan_id,
        status=status,
        payment_mode=payment_mode,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_payment(store, body)
    if "error" in result:
        if "Loan not found" in result["error"]:
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.get_payment(store, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)