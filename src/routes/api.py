from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

# Health check
@router.get("/health", response_model=dict)
def health_check():
    return {"status": "healthy"}

# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_customers(store, search=search, page=page, page_size=page_size)
    return result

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

# Loan endpoints
@router.get("/loans", response_model=LoanListResponse)
def get_loans(
    status: Optional[Literal['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed']] = None,
    product_type: Optional[Literal['personal', 'home', 'auto', 'sme']] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loans(store, status=status, product_type=product_type, search=search, page=page, page_size=page_size)
    return result

@router.post("/loans", response_model=LoanResponse, status_code=201)
def create_loan(
    body: LoanRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_loan(store, body)

@router.get("/loans/{id}", response_model=LoanResponse)
def get_loan(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.get_loan(store, id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

@router.put("/loans/{id}", response_model=LoanResponse)
def update_loan(
    id: str,
    body: LoanRequest,
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.update_loan(store, id, body)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

@router.post("/loans/{id}/submit", response_model=LoanResponse)
def submit_loan(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.submit_loan(store, id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    loan_id: Optional[str] = None,
    document_type: Optional[Literal['identity', 'income', 'bank_statement', 'collateral', 'other']] = None,
    status: Optional[Literal['pending', 'verified', 'rejected']] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_documents(store, loan_id=loan_id, document_type=document_type, status=status, page=page, page_size=page_size)
    return result

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(store, body)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document(
    id: str,
    body: DocumentStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.update_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

# Payment endpoints
@router.get("/payments", response_model=PaymentListResponse)
def get_payments(
    loan_id: Optional[str] = None,
    status: Optional[Literal['pending', 'paid', 'overdue', 'failed']] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_payments(store, loan_id=loan_id, status=status, page=page, page_size=page_size)
    return result

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def record_payment(
    body: PaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.record_payment(store, body)

@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.get_payment(store, id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

# Dashboard stats
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)