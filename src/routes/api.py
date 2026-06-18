from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse, LoanApplicationListResponse,
    ApprovalDecision, RejectionDecision,
    DocumentCreate, DocumentResponse, DocumentListResponse, DocumentVerification,
    EMIScheduleResponse, EMIScheduleListResponse, EMIPayment,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Customer Endpoints
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_customer(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer(store, customer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer(store, customer_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_customer(store, customer_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Customer not found")
    if result == "has_applications":
        raise HTTPException(status_code=422, detail="Customer has active loan applications")
    return None


# Loan Application Endpoints
@router.get("/loan-applications", response_model=LoanApplicationListResponse)
def list_loan_applications(
    search: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_applications(store, search=search, customer_id=customer_id, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(body: LoanApplicationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_loan_application(store, body)
    if result == "customer_not_found":
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.get("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def get_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result


@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(application_id: str, body: LoanApplicationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Can only update applications in draft status")
    return result


@router.delete("/loan-applications/{application_id}", status_code=204)
def delete_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_loan_application(store, application_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Can only delete applications in draft status")
    return None


@router.post("/loan-applications/{application_id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Can only submit applications in draft status")
    if result == "missing_documents":
        raise HTTPException(status_code=422, detail="Missing required documents (identity_proof and income_proof)")
    return result


@router.post("/loan-applications/{application_id}/approve", response_model=LoanApplicationResponse)
def approve_loan_application(application_id: str, body: ApprovalDecision, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result == "not_under_review":
        raise HTTPException(status_code=422, detail="Can only approve applications under review")
    return result


@router.post("/loan-applications/{application_id}/reject", response_model=LoanApplicationResponse)
def reject_loan_application(application_id: str, body: RejectionDecision, store: dict[str, Any] = Depends(get_store)):
    result = core.reject_loan_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result == "not_under_review":
        raise HTTPException(status_code=422, detail="Can only reject applications under review")
    return result


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    application_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, application_id=application_id, document_type=document_type, status=status, page=page, page_size=page_size)


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.upload_document(store, body)
    if result == "application_not_found":
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Can only upload documents for draft or submitted applications")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_document(store, document_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Document not found")
    if result == "cannot_delete":
        raise HTTPException(status_code=422, detail="Can only delete pending documents for draft applications")
    return None


@router.post("/documents/{document_id}/verify", response_model=DocumentResponse)
def verify_document(document_id: str, body: DocumentVerification, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


# EMI Schedule Endpoints
@router.get("/emi-schedules", response_model=EMIScheduleListResponse)
def list_emi_schedules(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_emi_schedules(store, application_id=application_id, status=status, page=page, page_size=page_size)


@router.get("/emi-schedules/{emi_id}", response_model=EMIScheduleResponse)
def get_emi_schedule(emi_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_emi_schedule(store, emi_id)
    if result is None:
        raise HTTPException(status_code=404, detail="EMI schedule not found")
    return result


@router.post("/emi-schedules/{emi_id}/mark-paid", response_model=EMIScheduleResponse)
def mark_emi_paid(emi_id: str, body: EMIPayment, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_emi_paid(store, emi_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="EMI schedule not found")
    if result == "already_paid":
        raise HTTPException(status_code=422, detail="EMI is already paid")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)