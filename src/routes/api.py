import math
from typing import Any, List, Optional
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    ApplicationRequest, ApplicationResponse, ReviewRequest,
    DocumentRequest, DocumentResponse, LoanResponse,
    PaymentRequest, PaymentResponse, AnalyticsResponse
)

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/applications")
def get_applications(
    status: Optional[str] = Query(None),
    officer_id: Optional[str] = Query(None),
    risk_score_min: Optional[int] = Query(None, ge=0, le=100),
    risk_score_max: Optional[int] = Query(None, ge=0, le=100),
    loan_amount_min: Optional[float] = Query(None, ge=0),
    loan_amount_max: Optional[float] = Query(None, ge=0),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_applications(
        store, status, officer_id, risk_score_min, risk_score_max,
        loan_amount_min, loan_amount_max, sort_by, order, page, page_size
    )
    
    return {
        "data": result["applications"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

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
    body: ApplicationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.update_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.post("/applications/{id}/review", response_model=ApplicationResponse)
def review_application(
    id: str,
    body: ReviewRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.review_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.get("/applications/{id}/documents")
def get_application_documents(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_application(store, id):
        raise HTTPException(status_code=404, detail="Application not found")
    return core.get_application_documents(store, id)

@router.post("/applications/{id}/documents", response_model=DocumentResponse, status_code=201)
def upload_application_document(
    id: str,
    body: DocumentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_application(store, id):
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_document(store, id, body)

@router.get("/loans")
def get_loans(
    status: Optional[str] = Query(None),
    borrower_name: Optional[str] = Query(None),
    overdue: Optional[bool] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loans(
        store, status, borrower_name, overdue, sort_by, order, page, page_size
    )
    
    return {
        "data": result["loans"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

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
    status: Optional[str] = Query(None),
    sort_by: str = Query("payment_date"),
    order: str = Query("desc"),
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_loan(store, id):
        raise HTTPException(status_code=404, detail="Loan not found")
    return core.get_loan_payments(store, id, status, sort_by, order)

@router.post("/loans/{id}/payments", response_model=PaymentResponse, status_code=201)
def process_payment(
    id: str,
    body: PaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_loan(store, id):
        raise HTTPException(status_code=404, detail="Loan not found")
    return core.create_payment(store, id, body)

@router.get("/analytics/dashboard", response_model=AnalyticsResponse)
def get_analytics_dashboard(
    period: str = Query("30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics_dashboard(store, period)