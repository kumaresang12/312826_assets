from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    ApplicationRequest, ApplicationResponse, CreditPullRequest, CreditReportResponse,
    DecisionRequest, DecisionResponse, DocumentResponse, PaymentRequest, PaymentResponse,
    AutopayRequest, AutopayResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/applications")
def get_applications(
    status: Optional[str] = Query(None),
    loan_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        status=status,
        loan_type=loan_type,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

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

@router.post("/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.submit_application(store, id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

@router.post("/credit-reports", response_model=CreditReportResponse, status_code=201)
def pull_credit_report(
    body: CreditPullRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.pull_credit_report(store, body)

@router.get("/credit-reports/{applicant_id}", response_model=CreditReportResponse)
def get_credit_report(
    applicant_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    report = core.get_credit_report(store, applicant_id)
    if not report:
        raise HTTPException(status_code=404, detail="Credit report not found")
    return report

@router.post("/decisions", response_model=DecisionResponse, status_code=201)
def evaluate_decision(
    body: DecisionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.evaluate_decision(store, body)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    application_id: str = Form(...),
    document_type: str = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(store, file, application_id, document_type)

@router.post("/documents/{id}/sign")
def initiate_signature(
    id: str,
    body: dict,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.initiate_signature(store, id, body["signer_email"])
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result

@router.get("/payments")
def get_payments(
    application_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(
        store,
        application_id=application_id,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def process_payment(
    body: PaymentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.process_payment(store, body)

@router.post("/autopay", response_model=AutopayResponse, status_code=201)
def setup_autopay(
    body: AutopayRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.setup_autopay(store, body)