from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    BorrowerCreate, BorrowerUpdate, BorrowerResponse, BorrowerListResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse, LoanApplicationListResponse,
    LoanApprovalRequest, LoanRejectionRequest,
    PaymentCreate, PaymentUpdate, PaymentResponse, PaymentListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse, DocumentVerificationRequest,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Borrower Endpoints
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
def create_borrower(body: BorrowerCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_borrower(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/borrowers/{borrower_id}", response_model=BorrowerResponse)
def get_borrower(borrower_id: str, store: dict[str, Any] = Depends(get_store)):
    borrower = core.get_borrower(store, borrower_id)
    if not borrower:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return borrower


@router.put("/borrowers/{borrower_id}", response_model=BorrowerResponse)
def update_borrower(borrower_id: str, body: BorrowerUpdate, store: dict[str, Any] = Depends(get_store)):
    borrower = core.update_borrower(store, borrower_id, body)
    if not borrower:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return borrower


@router.delete("/borrowers/{borrower_id}", status_code=204)
def delete_borrower(borrower_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_borrower(store, borrower_id)
    if result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Loan Application Endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def list_loan_applications(
    search: Optional[str] = Query(default=None),
    borrower_id: Optional[str] = Query(default=None),
    loan_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_loan_applications(
        store, search=search, borrower_id=borrower_id, loan_type=loan_type,
        status=status, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(body: LoanApplicationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_loan_application(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def get_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    application = core.get_loan_application(store, application_id)
    if not application:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return application


@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(application_id: str, body: LoanApplicationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/loan-applications/{application_id}", status_code=204)
def delete_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_loan_application(store, application_id)
    if result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/loan-applications/{application_id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_loan_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loan-applications/{application_id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(application_id: str, body: LoanApprovalRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/loan-applications/{application_id}/reject", response_model=LoanApplicationResponse)
def reject_loan_application(application_id: str, body: LoanRejectionRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reject_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Payment Endpoints
@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    loan_application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_payments(
        store, loan_application_id=loan_application_id, status=status,
        payment_type=payment_type, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_payment(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    payment = core.get_payment(store, payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


@router.put("/payments/{payment_id}", response_model=PaymentResponse)
def update_payment(payment_id: str, body: PaymentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_payment(store, payment_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/payments/{payment_id}/process", response_model=PaymentResponse)
def process_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.process_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    loan_application_id: Optional[str] = Query(default=None),
    borrower_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_documents(
        store, loan_application_id=loan_application_id, borrower_id=borrower_id,
        document_type=document_type, status=status, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_document(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(document_id: str, body: DocumentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_document(store, document_id)
    if result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/documents/{document_id}/verify", response_model=DocumentResponse)
def verify_document(document_id: str, body: DocumentVerificationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)