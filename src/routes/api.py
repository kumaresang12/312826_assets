from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse,
    LoanApplicationList, SubmitLoanApplication, PaymentCalculation,
    DocumentCreate, DocumentUploadResponse, DocumentResponse,
    SupportTicketCreate, SupportTicketResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Customer endpoints
@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Loan Application endpoints
@router.get("/loan-applications", response_model=LoanApplicationList)
def get_loan_applications(
    customer_id: str = Query(...),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify customer exists
    if not core.get_customer(store, customer_id):
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return core.get_loan_applications(store, customer_id, status, page, page_size)

@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(body: LoanApplicationCreate, store: dict[str, Any] = Depends(get_store)):
    # Verify customer exists
    if not core.get_customer(store, body.customer_id):
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return core.create_loan_application(store, body)

@router.get("/loan-applications/{id}", response_model=LoanApplicationResponse)
def get_loan_application(id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_loan_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.put("/loan-applications/{id}", response_model=LoanApplicationResponse)
def update_loan_application(id: str, body: LoanApplicationUpdate, store: dict[str, Any] = Depends(get_store)):
    application = core.update_loan_application(store, id, body)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(id: str, body: SubmitLoanApplication, store: dict[str, Any] = Depends(get_store)):
    if not body.terms_accepted:
        raise HTTPException(status_code=422, detail="Terms must be accepted to submit application")
    
    application = core.submit_loan_application(store, id, body.terms_accepted)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.post("/loan-applications/{id}/calculate-payment", response_model=PaymentCalculation)
def calculate_monthly_payment(id: str, store: dict[str, Any] = Depends(get_store)):
    calculation = core.calculate_monthly_payment(store, id)
    if not calculation:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return calculation

# Document endpoints
@router.get("/documents", response_model=list[DocumentResponse])
def get_documents(
    loan_application_id: str = Query(...),
    document_type: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify loan application exists
    if not core.get_loan_application(store, loan_application_id):
        raise HTTPException(status_code=404, detail="Loan application not found")
    
    return core.get_documents(store, loan_application_id, document_type)

@router.post("/documents", response_model=DocumentUploadResponse, status_code=201)
def upload_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    # Verify loan application exists
    if not core.get_loan_application(store, body.loan_application_id):
        raise HTTPException(status_code=404, detail="Loan application not found")
    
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

# Support Ticket endpoints
@router.get("/support-tickets", response_model=list[SupportTicketResponse])
def get_support_tickets(
    customer_id: str = Query(...),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify customer exists
    if not core.get_customer(store, customer_id):
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return core.get_support_tickets(store, customer_id, status)

@router.post("/support-tickets", response_model=SupportTicketResponse, status_code=201)
def create_support_ticket(body: SupportTicketCreate, store: dict[str, Any] = Depends(get_store)):
    # Verify customer exists
    if not core.get_customer(store, body.customer_id):
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return core.create_support_ticket(store, body)