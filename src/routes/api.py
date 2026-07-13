from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    CustomerRequest, CustomerResponse, 
    LoanRequest, LoanUpdateRequest, LoanResponse, EMIInstallment,
    PaymentRequest, PaymentResponse,
    DocumentRequest, DocumentResponse
)
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Customer endpoints
@router.get("/customers")
def get_customers(
    search: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(store, search=search, status=status, page=page, page_size=page_size)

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

# Loan endpoints
@router.get("/loans")
def get_loans(
    customer_id: Optional[str] = None,
    status: Optional[str] = None,
    product_type: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(store, customer_id=customer_id, status=status, product_type=product_type, page=page, page_size=page_size)

@router.post("/loans", response_model=LoanResponse, status_code=201)
def create_loan(body: LoanRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_loan(store, body)

@router.get("/loans/{id}", response_model=LoanResponse)
def get_loan(id: str, store: dict[str, Any] = Depends(get_store)):
    loan = core.get_loan(store, id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

@router.put("/loans/{id}", response_model=LoanResponse)
def update_loan(id: str, body: LoanUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    loan = core.update_loan(store, id, body)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan

@router.get("/loans/{id}/emi-schedule")
def get_loan_emi_schedule(id: str, store: dict[str, Any] = Depends(get_store)):
    schedule = core.get_loan_emi_schedule(store, id)
    if schedule is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    return schedule

# Payment endpoints
@router.get("/payments")
def get_payments(
    loan_id: Optional[str] = None,
    customer_id: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(store, loan_id=loan_id, customer_id=customer_id, status=status, page=page, page_size=page_size)

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_payment(store, body)

@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(id: str, store: dict[str, Any] = Depends(get_store)):
    payment = core.get_payment(store, id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

# Document endpoints
@router.get("/documents")
def get_documents(
    customer_id: Optional[str] = None,
    loan_id: Optional[str] = None,
    document_type: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, customer_id=customer_id, loan_id=loan_id, document_type=document_type, page=page, page_size=page_size)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(body: DocumentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.upload_document(store, body)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.delete("/documents/{id}", status_code=204)
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_document(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")