from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import Response

from src.database import get_store
from src.schemas import (
    CustomerCreate,
    CustomerUpdate,
    CustomerResponse,
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationResponse,
    ApplicationDecision,
    ApplicationRejection,
    DocumentResponse,
    DashboardStats,
    AuditLogResponse,
    PaginatedApplicationResponse,
    PaginatedCustomerResponse,
    DocumentListResponse,
    PaginatedAuditLogResponse,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Customer Endpoints
@router.get("/customers", response_model=PaginatedCustomerResponse)
def list_customers(
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_customers(store, search=search, page=page, page_size=page_size)


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_customer(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_customer(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_customer(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


# Application Endpoints
@router.get("/applications", response_model=PaginatedApplicationResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_applications(
        store,
        status=status,
        customer_id=customer_id,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_application(store, body)
    if result == "customer_not_found":
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "not_draft":
        raise HTTPException(
            status_code=400, detail="Only DRAFT applications can be updated"
        )
    return result


@router.delete("/applications/{id}", status_code=204)
def delete_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "not_draft":
        raise HTTPException(
            status_code=400, detail="Only DRAFT applications can be deleted"
        )
    return Response(status_code=204)


@router.post("/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "not_draft":
        raise HTTPException(
            status_code=400, detail="Only DRAFT applications can be submitted"
        )
    if result == "documents_incomplete":
        raise HTTPException(
            status_code=422,
            detail="Required documents missing or not verified (PROOF_OF_INCOME, GOVERNMENT_ID, BANK_STATEMENTS with CLEAN status)",
        )
    return result


@router.post("/applications/{id}/approve", response_model=ApplicationResponse)
def approve_application(
    id: str,
    body: Optional[ApplicationDecision] = None,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "invalid_status":
        raise HTTPException(
            status_code=400,
            detail="Only SUBMITTED or UNDER_REVIEW applications can be approved",
        )
    return result


@router.post("/applications/{id}/reject", response_model=ApplicationResponse)
def reject_application(
    id: str,
    body: ApplicationRejection,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "invalid_status":
        raise HTTPException(
            status_code=400,
            detail="Only SUBMITTED or UNDER_REVIEW applications can be rejected",
        )
    return result


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    application_id: str = Query(...),
    document_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_documents(
        store, application_id=application_id, document_type=document_type
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
async def upload_document(
    application_id: str = Form(...),
    document_type: str = Form(...),
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store),
):
    content = await file.read()
    result = core.upload_document(
        store,
        application_id=application_id,
        document_type=document_type,
        file_name=file.filename or "unknown",
        file_content=content,
        content_type=file.content_type or "application/octet-stream",
    )
    if result == "application_not_found":
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "not_draft":
        raise HTTPException(
            status_code=400, detail="Can only upload documents to DRAFT applications"
        )
    if result == "invalid_type":
        raise HTTPException(
            status_code=422,
            detail="Invalid file type. Only PDF, JPG, PNG allowed",
        )
    if result == "file_too_large":
        raise HTTPException(status_code=422, detail="File size exceeds 10MB limit")
    if result == "total_size_exceeded":
        raise HTTPException(
            status_code=422, detail="Total document storage for application exceeds 100MB"
        )
    if result == "invalid_document_type":
        raise HTTPException(status_code=422, detail="Invalid document type")
    return result


@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if result == "not_draft":
        raise HTTPException(
            status_code=400,
            detail="Can only delete documents from DRAFT applications",
        )
    return Response(status_code=204)


@router.get("/documents/{id}/download")
def download_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.download_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return Response(
        content=result["content"],
        media_type=result["mime_type"],
        headers={"Content-Disposition": f'attachment; filename="{result["file_name"]}"'},
    )


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


# Audit Log Endpoints
@router.get("/audit-logs", response_model=PaginatedAuditLogResponse)
def list_audit_logs(
    application_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_audit_logs(
        store,
        application_id=application_id,
        action=action,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )