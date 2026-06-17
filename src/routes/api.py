from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    BorrowerCreate, BorrowerUpdate, BorrowerResponse, BorrowerListResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse, LoanApplicationListResponse,
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse,
    ApprovalRequest, RejectionRequest,
    DashboardStats, RecentApplicationsResponse, UpcomingPaymentsResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Borrower endpoints
@router.get("/borrowers", response_model=BorrowerListResponse)
def list_borrowers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_borrowers(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/borrowers", response_model=BorrowerResponse, status_code=201)
def create_borrower(
    body: BorrowerCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_borrower(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/borrowers/{borrower_id}", response_model=BorrowerResponse)
def get_borrower(
    borrower_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_borrower(store, borrower_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return result


@router.put("/borrowers/{borrower_id}", response_model=BorrowerResponse)
def update_borrower(
    borrower_id: str,
    body: BorrowerUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_borrower(store, borrower_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Borrower not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/borrowers/{borrower_id}", status_code=204)
def delete_borrower(
    borrower_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_borrower(store, borrower_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Borrower not found")
    if result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return None


# Loan Application endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def list_loan_applications(
    search: Optional[str] = Query(default=None),
    borrower_id: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    min_amount: Optional[float] = Query(default=None, ge=0),
    max_amount: Optional[float] = Query(default=None, ge=0),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_loan_applications(
        store, search=search, borrower_id=borrower_id, loan_type=loan_type,
        status=status, min_amount=min_amount, max_amount=max_amount,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(
    body: LoanApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_loan_application(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def get_loan_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result


@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(
    application_id: str,
    body: LoanApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/loan-applications/{application_id}", status_code=204)
def delete_loan_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return None


@router.post("/loan-applications/{application_id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.post("/loan-applications/{application_id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(
    application_id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.post("/loan-applications/{application_id}/reject", response_model=LoanApplicationResponse)
def reject_loan_application(
    application_id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    loan_application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_type: Optional[str] = Query(default=None),
    due_date_from: Optional[date] = Query(default=None),
    due_date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_payments(
        store, loan_application_id=loan_application_id, status=status,
        payment_type=payment_type, due_date_from=due_date_from, due_date_to=due_date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_payment(store, body)
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_payment(store, payment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.put("/payments/{payment_id}", response_model=PaymentResponse)
def update_payment(
    payment_id: str,
    body: PaymentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_payment(store, payment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/payments/{payment_id}", status_code=204)
def delete_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_payment(store, payment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    if result.get("error"):
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return None


@router.post("/payments/{payment_id}/process", response_model=PaymentResponse)
def process_payment(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.process_payment(store, payment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Payment not found")
    if "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-applications", response_model=RecentApplicationsResponse)
def get_recent_applications(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_applications(store, limit)


@router.get("/dashboard/upcoming-payments", response_model=UpcomingPaymentsResponse)
def get_upcoming_payments(
    limit: int = Query(default=5, ge=1, le=10),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_upcoming_payments(store, limit)