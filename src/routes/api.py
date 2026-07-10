from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse,
    CustomerCreate, CustomerUpdate, CustomerResponse,
    DocumentCreate, DocumentResponse,
    AuditLogResponse, ApprovalRequest, RejectionRequest, VerificationRequest
)
from src.services import core

router = APIRouter()

# Health endpoint (handled in main.py)

# Application endpoints
@router.get("/applications")
def get_applications(
    status: Optional[str] = Query(None),
    product_type: Optional[str] = Query(None),
    customer_name: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store, 
        status=status,
        product_type=product_type,
        customer_name=customer_name,
        page=page,
        page_size=page_size
    )

@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_application(store, body)

@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    app = core.get_application(store, id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    app = core.update_application(store, id, body)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

@router.post("/applications/{id}/approve", response_model=ApplicationResponse)
def approve_application(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    app = core.approve_application(store, id, body.notes)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

@router.post("/applications/{id}/reject", response_model=ApplicationResponse)
def reject_application(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    app = core.reject_application(store, id, body.reason)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app

# Customer endpoints
@router.get("/customers")
def get_customers(
    search: Optional[str] = Query(None),
    kyc_status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store,
        search=search,
        kyc_status=kyc_status,
        page=page,
        page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Document endpoints
@router.get("/documents")
def get_documents(
    application_id: Optional[str] = Query(None),
    document_type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store,
        application_id=application_id,
        document_type=document_type,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store)
):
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
    deleted = core.delete_document(store, id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found")

@router.post("/documents/{id}/verify", response_model=DocumentResponse)
def verify_document(
    id: str,
    body: VerificationRequest,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.verify_document(store, id, body.verified, body.notes)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

# Audit log endpoints
@router.get("/audit-logs")
def get_audit_logs(
    entity_type: Optional[str] = Query(None),
    entity_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size
    )