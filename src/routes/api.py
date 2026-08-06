from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.schemas import (
    BorrowerRequest, BorrowerResponse, ApplicationRequest, ApplicationResponse,
    DocumentResponse, LoanOfficerRequest, LoanOfficerResponse,
    ApplicationStatusUpdate, DocumentVerification
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Borrower Routes
@router.get("/borrowers")
def get_borrowers(
    search: str = Query(default=None),
    status: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_borrowers(store, search=search, status=status, page=page, page_size=page_size)

@router.post("/borrowers", response_model=BorrowerResponse, status_code=201)
def create_borrower(
    body: BorrowerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_borrower(store, body)

@router.get("/borrowers/{id}", response_model=BorrowerResponse)
def get_borrower(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    borrower = core.get_borrower(store, id)
    if not borrower:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return borrower

@router.put("/borrowers/{id}", response_model=BorrowerResponse)
def update_borrower(
    id: str,
    body: BorrowerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    borrower = core.update_borrower(store, id, body)
    if not borrower:
        raise HTTPException(status_code=404, detail="Borrower not found")
    return borrower

# Application Routes
@router.get("/applications")
def get_applications(
    borrower_id: str = Query(default=None),
    loan_type: str = Query(default=None),
    status: str = Query(default=None),
    officer_id: str = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store, 
        borrower_id=borrower_id,
        loan_type=loan_type,
        status=status,
        officer_id=officer_id,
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

@router.patch("/applications/{id}/status", response_model=ApplicationResponse)
def update_application_status(
    id: str,
    body: ApplicationStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    application = core.update_application_status(store, id, body.status, body.notes)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return application

# Document Routes
@router.get("/documents")
def get_documents(
    application_id: str = Query(default=None),
    document_type: str = Query(default=None),
    verification_status: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store,
        application_id=application_id,
        document_type=document_type,
        verification_status=verification_status,
        page=page,
        page_size=page_size
    )

@router.post("/documents", response_model=DocumentResponse, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    application_id: str = Form(...),
    document_type: str = Form(...),
    description: str = Form(default=""),
    store: dict[str, Any] = Depends(get_store)
):
    return await core.upload_document(store, file, application_id, document_type, description)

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

@router.patch("/documents/{id}/verify", response_model=DocumentResponse)
def verify_document(
    id: str,
    body: DocumentVerification,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.verify_document(store, id, body.verification_status, body.notes)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

# Loan Officer Routes
@router.get("/loan-officers")
def get_loan_officers(
    status: str = Query(default=None),
    tier_level: int = Query(default=None, ge=1, le=4),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loan_officers(
        store,
        status=status,
        tier_level=tier_level,
        page=page,
        page_size=page_size
    )

@router.post("/loan-officers", response_model=LoanOfficerResponse, status_code=201)
def create_loan_officer(
    body: LoanOfficerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_loan_officer(store, body)

@router.get("/loan-officers/{id}", response_model=LoanOfficerResponse)
def get_loan_officer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    officer = core.get_loan_officer(store, id)
    if not officer:
        raise HTTPException(status_code=404, detail="Loan officer not found")
    return officer

@router.put("/loan-officers/{id}", response_model=LoanOfficerResponse)
def update_loan_officer(
    id: str,
    body: LoanOfficerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    officer = core.update_loan_officer(store, id, body)
    if not officer:
        raise HTTPException(status_code=404, detail="Loan officer not found")
    return officer