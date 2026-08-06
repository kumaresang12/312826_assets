from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, File, UploadFile, Form, Response
from fastapi.responses import StreamingResponse
from src.database import get_store
from src.schemas import (
    VendorCreateRequest, VendorUpdateRequest, VendorResponse, VendorStatusUpdateRequest,
    DocumentUpdateRequest, DocumentResponse, DocumentStatusUpdateRequest,
    ComplianceStatusResponse, PaginationResponse
)
from src.services import core
import io

router = APIRouter()

# Health endpoint (already defined in main.py)

# Vendor endpoints
@router.get("/vendors")
def get_vendors(
    search: str = Query(default=None),
    status: str = Query(default=None),
    business_type: str = Query(default=None),
    category: str = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_vendors(
        store,
        search=search,
        status=status,
        business_type=business_type,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["vendors"],
        "pagination": result["pagination"]
    }

@router.post("/vendors", response_model=VendorResponse, status_code=201)
def create_vendor(
    body: VendorCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_vendor(store, body)

@router.get("/vendors/{id}", response_model=VendorResponse)
def get_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    vendor = core.get_vendor(store, id)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor

@router.put("/vendors/{id}", response_model=VendorResponse)
def update_vendor(
    id: str,
    body: VendorUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    vendor = core.update_vendor(store, id, body)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor

@router.delete("/vendors/{id}", status_code=204)
def delete_vendor(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_vendor(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return Response(status_code=204)

@router.patch("/vendors/{id}/status", response_model=VendorResponse)
def update_vendor_status(
    id: str,
    body: VendorStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    vendor = core.update_vendor_status(store, id, body.status, body.notes)
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    return vendor

# Document endpoints
@router.get("/documents")
def get_documents(
    vendor_id: str = Query(default=None),
    category: str = Query(default=None),
    document_type: str = Query(default=None),
    status: str = Query(default=None),
    expiring_soon: bool = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_documents(
        store,
        vendor_id=vendor_id,
        category=category,
        document_type=document_type,
        status=status,
        expiring_soon=expiring_soon,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["documents"],
        "pagination": result["pagination"]
    }

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    vendor_id: str = Form(...),
    category: str = Form(...),
    document_type: str = Form(...),
    file: UploadFile = File(...),
    expiration_date: str = Form(default=None),
    issuing_authority: str = Form(default=None),
    reference_number: str = Form(default=None),
    notes: str = Form(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.upload_document(
        store,
        vendor_id=vendor_id,
        category=category,
        document_type=document_type,
        file=file,
        expiration_date=expiration_date,
        issuing_authority=issuing_authority,
        reference_number=reference_number,
        notes=notes
    )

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
    return Response(status_code=204)

@router.get("/documents/{id}/download")
def download_document(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    file_data = core.download_document(store, id)
    if not file_data:
        raise HTTPException(status_code=404, detail="Document not found")
    
    return StreamingResponse(
        io.BytesIO(file_data["content"]),
        media_type=file_data["mime_type"],
        headers={"Content-Disposition": f"attachment; filename={file_data['filename']}"}
    )

@router.patch("/documents/{id}/status", response_model=DocumentResponse)
def update_document_status(
    id: str,
    body: DocumentStatusUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.update_document_status(store, id, body.status, body.notes)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

# Compliance status endpoint
@router.get("/compliance-status", response_model=ComplianceStatusResponse)
def get_compliance_status(
    vendor_id: str = Query(default=None),
    category: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_compliance_status(store, vendor_id=vendor_id, category=category)