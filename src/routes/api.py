from fastapi import APIRouter, Depends, HTTPException, Query, Form, UploadFile, File, Request
from typing import Any, List, Optional
from datetime import datetime, timedelta
from src.database import get_store
from src.schemas import (
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse, CustomerListResponse,
    OTPVerifyRequest, OTPResendRequest,
    DocumentUpdateRequest, DocumentResponse, DocumentListResponse,
    VerificationLogListResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    status: Optional[str] = Query(None, regex="^(pending|verified|rejected)$"),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(store, status=status, search=search, page=page, page_size=page_size)

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreateRequest,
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
    body: CustomerUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.post("/customers/{id}/verify-otp", response_model=CustomerResponse)
def verify_customer_otp(
    id: str,
    body: OTPVerifyRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "")
    
    customer = core.verify_customer_otp(store, id, body.otp, body.channel, ip_address, user_agent)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.post("/customers/{id}/resend-otp")
def resend_customer_otp(
    id: str,
    body: OTPResendRequest,
    request: Request,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "")
    
    result = core.resend_customer_otp(store, id, body.channel, ip_address, user_agent)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    customer_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(pending|processing|verified|rejected)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, customer_id=customer_id, status=status, page=page, page_size=page_size)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    customer_id: str = Form(),
    document_type: str = Form(regex="^(national_id|passport|driving_license)$"),
    file: UploadFile = File(),
    request: Request = None,
    store: dict[str, Any] = Depends(get_store)
):
    ip_address = request.client.host if request and request.client else "unknown"
    user_agent = request.headers.get("user-agent", "") if request else ""
    
    # Read file content
    file_content = file.file.read()
    file.file.seek(0)  # Reset file pointer
    
    document = core.create_document(store, customer_id, document_type, file_content, file.filename, ip_address, user_agent)
    if not document:
        raise HTTPException(status_code=404, detail="Customer not found")
    return document

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document(
    id: str,
    body: DocumentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.update_document(store, id, body)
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

# Verification logs endpoint
@router.get("/verification-logs", response_model=VerificationLogListResponse)
def get_verification_logs(
    customer_id: Optional[str] = Query(None),
    event_type: Optional[str] = Query(None, regex="^(otp_sent|otp_verified|document_uploaded|document_verified|profile_completed)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_verification_logs(store, customer_id=customer_id, event_type=event_type, page=page, page_size=page_size)