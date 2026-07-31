from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    CreditCheckResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    LoanResponse, LoanListResponse, EMIScheduleResponse, ForeclosureQuote,
    PaymentResponse, PaymentListResponse, ReceiptResponse, StatementResponse
)
from src.services import core

router = APIRouter()


@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_applications(store, status=status, page=page, page_size=page_size)


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_application(store, body)


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/applications/{application_id}/submit", response_model=ApplicationResponse)
def submit_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/applications/{application_id}/withdraw", response_model=ApplicationResponse)
def withdraw_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.withdraw_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/applications/{application_id}/credit-check", response_model=CreditCheckResponse)
def get_credit_check(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_credit_check(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Credit check not found")
    return result


@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    application_id: str = Query(...),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_documents(store, application_id=application_id, status=status, document_type=document_type)


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.upload_document(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def replace_document(
    document_id: str,
    body: DocumentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.replace_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_document(store, document_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.get("/loans", response_model=LoanListResponse)
def list_loans(
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_loans(store, status=status, page=page, page_size=page_size)


@router.get("/loans/{loan_id}", response_model=LoanResponse)
def get_loan(
    loan_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_loan(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.get("/loans/{loan_id}/emi-schedule", response_model=EMIScheduleResponse)
def get_emi_schedule(
    loan_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_emi_schedule(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.get("/loans/{loan_id}/foreclosure", response_model=ForeclosureQuote)
def get_foreclosure_quote(
    loan_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_foreclosure_quote(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.get("/payments", response_model=PaymentListResponse)
def list_payments(
    loan_id: str = Query(...),
    status: Optional[str] = Query(default=None),
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_payments(
        store,
        loan_id=loan_id,
        status=status,
        from_date=from_date,
        to_date=to_date,
        page=page,
        page_size=page_size
    )


@router.get("/payments/{payment_id}/receipt", response_model=ReceiptResponse)
def download_receipt(
    payment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.download_receipt(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found or not paid")
    return result


@router.get("/loans/{loan_id}/statement", response_model=StatementResponse)
def download_statement(
    loan_id: str,
    from_date: Optional[str] = Query(default=None),
    to_date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.download_statement(store, loan_id, from_date, to_date)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result