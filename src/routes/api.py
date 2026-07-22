from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import FileResponse, Response
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
def health_check(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}

# Auth Routes
@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login_user(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

@router.post("/auth/refresh", response_model=AuthResponse)
def refresh_token(body: RefreshTokenRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.refresh_token(store, body.refresh_token)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    return result

# Customer Routes
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(store, search=search, status=status, page=page, page_size=page_size)

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_customer(store, body)

@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result

@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, body: CustomerUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result

# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)

# Loan Application Routes
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def get_loan_applications(
    customer_id: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(
        store, customer_id=customer_id, loan_type=loan_type, 
        status=status, page=page, page_size=page_size
    )

@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(body: LoanApplicationCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_loan_application(store, body)

@router.get("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def get_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result

@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(application_id: str, body: LoanApplicationUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result

# Loan Routes
@router.get("/loans", response_model=LoanListResponse)
def get_loans(
    customer_id: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store, customer_id=customer_id, loan_type=loan_type,
        status=status, page=page, page_size=page_size
    )

@router.get("/loans/{loan_id}", response_model=LoanResponse)
def get_loan(loan_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result

@router.get("/loans/{loan_id}/emi-schedule", response_model=EMIScheduleResponse)
def get_emi_schedule(loan_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_emi_schedule(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result

# Payment Routes
@router.get("/payments", response_model=PaymentListResponse)
def get_payments(
    customer_id: Optional[str] = Query(default=None),
    loan_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(
        store, customer_id=customer_id, loan_id=loan_id,
        status=status, page=page, page_size=page_size
    )

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def record_payment(body: PaymentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.record_payment(store, body)

@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result

@router.get("/payments/{payment_id}/receipt")
def get_payment_receipt(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    receipt_data = core.get_payment_receipt(store, payment_id)
    if not receipt_data:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    return Response(
        content=receipt_data,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=receipt_{payment_id}.pdf"}
    )

# Document Routes
@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form(...),
    application_id: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(store, file, document_type, application_id)

@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result

@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_document(store, document_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")

@router.get("/documents/{document_id}/download")
def download_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    file_content = core.download_document(store, document_id)
    if not file_content:
        raise HTTPException(status_code=404, detail="Document file not found")
    
    return Response(
        content=file_content,
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"attachment; filename={document['filename']}"}
    )