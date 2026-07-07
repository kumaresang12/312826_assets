from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, File, UploadFile, Form
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import (
    LoanApplicationRequest, LoanApplicationResponse, LoanApplicationUpdate,
    LoanResponse, PaymentRequest, PaymentResponse, DocumentResponse,
    PaginatedLoanApplications, PaginatedLoans
)
from src.services import core
import io

router = APIRouter()

@router.get("/loan-applications", response_model=PaginatedLoanApplications)
def get_loan_applications(
    status: List[str] = Query(default=[]),
    search: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(
        store, 
        status=status if status else None,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(
    body: LoanApplicationRequest,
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

@router.post("/loan-applications/{id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.submit_loan_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application

@router.get("/loans", response_model=PaginatedLoans)
def get_loans(
    status: List[str] = Query(default=[]),
    customer_name: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store,
        status=status if status else None,
        customer_name=customer_name,
        page=page,
        page_size=page_size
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

@router.get("/loans/{id}/payments", response_model=List[PaymentResponse])
def get_loan_payments(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    payments = core.get_loan_payments(store, id)
    if payments is None:
        raise HTTPException(status_code=404, detail="Loan not found")
    return payments

@router.post("/loans/{id}/payments", response_model=PaymentResponse, status_code=201)
def create_manual_payment(
    id: str,
    body: PaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    payment = core.create_manual_payment(store, id, body)
    if not payment:
        raise HTTPException(status_code=404, detail="Loan not found")
    return payment

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form(...),
    application_id: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    document = core.upload_document(store, file, document_type, application_id)
    if not document:
        raise HTTPException(status_code=404, detail="Application not found")
    return document

@router.get("/documents/{id}")
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    document_data = core.get_document(store, id)
    if not document_data:
        raise HTTPException(status_code=404, detail="Document not found")
    
    file_content, file_name, mime_type = document_data
    return StreamingResponse(
        io.BytesIO(file_content),
        media_type=mime_type,
        headers={"Content-Disposition": f"attachment; filename={file_name}"}
    )