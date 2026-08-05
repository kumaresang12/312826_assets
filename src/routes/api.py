from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    VendorCreate, VendorUpdate, VendorResponse, VendorListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    ApprovalDecision, ApprovalResponse, ApprovalListResponse,
    AuditLogResponse, AuditLogListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Vendor Endpoints
@router.get("/vendors", response_model=VendorListResponse)
def list_vendors(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    risk_tier: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_vendors(
        store,
        search=search,
        status=status,
        risk_tier=risk_tier,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/vendors", response_model=VendorResponse, status_code=201)
def create_vendor(
    body: VendorCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_vendor(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/vendors/{vendor_id}", response_model=VendorResponse)
def get_vendor(
    vendor_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_vendor(store, vendor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return result


@router.put("/vendors/{vendor_id}", response_model=VendorResponse)
def update_vendor(
    vendor_id: str,
    body: VendorUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_vendor(store, vendor_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/vendors/{vendor_id}", status_code=204)
def delete_vendor(
    vendor_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_vendor(store, vendor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/vendors/{vendor_id}/submit", response_model=VendorResponse)
def submit_vendor_for_review(
    vendor_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_vendor_for_review(store, vendor_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Vendor not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    vendor_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_documents(
        store,
        vendor_id=vendor_id,
        document_type=document_type,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.upload_document(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    body: DocumentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return None


# Approval Endpoints
@router.get("/approvals", response_model=ApprovalListResponse)
def list_approvals(
    vendor_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    approval_stage: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_approvals(
        store,
        vendor_id=vendor_id,
        status=status,
        approval_stage=approval_stage,
        page=page,
        page_size=page_size,
    )


@router.get("/approvals/{approval_id}", response_model=ApprovalResponse)
def get_approval(
    approval_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_approval(store, approval_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.post("/approvals/{approval_id}/decide", response_model=ApprovalResponse)
def decide_approval(
    approval_id: str,
    body: ApprovalDecision,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.decide_approval(store, approval_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Audit Log Endpoints
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_audit_logs(
        store,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)