from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    ApplicationRequest, ApplicationResponse, ApplicationUpdate,
    DocumentRequest, DocumentResponse,
    PaymentRequest, PaymentResponse,
    CreditCheckRequest, CreditCheckResponse,
    EMICalculationRequest, EMICalculationResponse,
    PaymentProcessRequest, PaymentProcessResponse,
    PaginationResponse
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Applications endpoints
@router.get("/applications")
def get_applications(
    status: Optional[List[str]] = Query(default=[]),
    loan_type: Optional[List[str]] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_applications(
        store,
        status=status or None,
        loan_type=loan_type or None,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        order=order
    )
    return {
        "data": result["applications"],
        "pagination": result["pagination"]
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

@router.post("/applications/{id}/credit-check", response_model=CreditCheckResponse)
def initiate_credit_check(
    id: str,
    body: CreditCheckRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if not body.consent_given:
        raise HTTPException(status_code=422, detail="Credit check consent is required")
    
    result = core.initiate_credit_check(store, id, body.consent_given)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result

@router.post("/applications/{id}/calculate-emi", response_model=EMICalculationResponse)
def calculate_emi(
    id: str,
    body: EMICalculationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.get_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    return core.calculate_emi(body.loan_amount, body.tenure_months, body.interest_rate)

# Documents endpoints
@router.get("/documents")
def get_documents(
    application_id: Optional[str] = Query(default=None),
    document_type: Optional[List[str]] = Query(default=[]),
    status: Optional[List[str]] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_documents(
        store,
        application_id=application_id,
        document_type=document_type or None,
        status=status or None,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["documents"],
        "pagination": result["pagination"]
    }

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify application exists
    if not core.get_application(store, body.application_id):
        raise HTTPException(status_code=404, detail="Application not found")
    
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

@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_document(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return

# Payments endpoints
@router.get("/payments")
def get_payments(
    application_id: Optional[str] = Query(default=None),
    status: Optional[List[str]] = Query(default=[]),
    payment_type: Optional[List[str]] = Query(default=[]),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_payments(
        store,
        application_id=application_id,
        status=status or None,
        payment_type=payment_type or None,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["payments"],
        "pagination": result["pagination"]
    }

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(
    body: PaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Verify application exists
    if not core.get_application(store, body.application_id):
        raise HTTPException(status_code=404, detail="Application not found")
    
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

@router.post("/payments/{id}/process", response_model=PaymentProcessResponse)
def process_payment(
    id: str,
    body: PaymentProcessRequest,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.get_payment(store, id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    return core.process_payment(store, id, body.stripe_token, body.payment_method)