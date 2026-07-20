from fastapi import APIRouter, Depends, HTTPException, Query, Form, UploadFile, File
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    IdentitySubmissionResponse, 
    IdentitySubmissionDetailResponse,
    SubmissionHistoryResponse,
    VerifyDocumentRequest,
    ComplianceQueueResponse,
    BulkApproveRequest,
    BulkApproveResponse,
    NotificationListResponse,
    NotificationResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.post("/identity/upload", response_model=IdentitySubmissionResponse, status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form(...),
    notes: Optional[str] = Form(None),
    store: dict[str, Any] = Depends(get_store)
):
    # Validate document_type enum
    valid_types = ["government_id", "passport", "student_id", "drivers_license", "birth_certificate", "utility_bill"]
    if document_type not in valid_types:
        raise HTTPException(status_code=422, detail="Invalid document_type")
    
    # Validate file
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")
    
    # Validate file size (100KB - 10MB)
    content = await file.read()
    file_size = len(content)
    if file_size < 100 * 1024 or file_size > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be between 100KB and 10MB")
    
    # Validate MIME type
    valid_mime_types = ["application/pdf", "image/jpeg", "image/png"]
    if file.content_type not in valid_mime_types:
        raise HTTPException(status_code=400, detail="File must be PDF, JPEG, or PNG")
    
    # Create submission
    submission_data = {
        "document_type": document_type,
        "file_name": file.filename,
        "file_size": file_size,
        "mime_type": file.content_type,
        "notes": notes
    }
    
    return core.create_identity_submission(store, submission_data)

@router.get("/identity/status/{uploadId}", response_model=IdentitySubmissionResponse)
def get_submission_status(uploadId: str, store: dict[str, Any] = Depends(get_store)):
    submission = core.get_identity_submission(store, uploadId)
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return submission

@router.get("/identity/history", response_model=SubmissionHistoryResponse)
def get_submission_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    status: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # Validate status enum if provided
    if status:
        valid_statuses = ["pending", "under_review", "verified", "rejected", "flagged", "expired"]
        if status not in valid_statuses:
            raise HTTPException(status_code=422, detail="Invalid status")
    
    # Validate document_type enum if provided
    if document_type:
        valid_types = ["government_id", "passport", "student_id", "drivers_license", "birth_certificate", "utility_bill"]
        if document_type not in valid_types:
            raise HTTPException(status_code=422, detail="Invalid document_type")
    
    return core.get_submission_history(store, status=status, document_type=document_type, page=page, page_size=page_size)

@router.get("/identity/submissions/{id}", response_model=IdentitySubmissionDetailResponse)
def get_submission_details(id: str, store: dict[str, Any] = Depends(get_store)):
    submission = core.get_submission_details(store, id)
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return submission

@router.post("/compliance/verify/{uploadId}", response_model=IdentitySubmissionResponse)
def verify_document(
    uploadId: str,
    body: VerifyDocumentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    submission = core.verify_document(store, uploadId, body.action, body.reason, body.notes)
    if not submission:
        raise HTTPException(status_code=404, detail="Submission not found")
    return submission

@router.get("/compliance/queue", response_model=ComplianceQueueResponse)
def get_compliance_queue(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    priority: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    # Validate priority enum if provided
    if priority:
        valid_priorities = ["urgent", "high", "normal", "low"]
        if priority not in valid_priorities:
            raise HTTPException(status_code=422, detail="Invalid priority")
    
    # Validate document_type enum if provided
    if document_type:
        valid_types = ["government_id", "passport", "student_id", "drivers_license", "birth_certificate", "utility_bill"]
        if document_type not in valid_types:
            raise HTTPException(status_code=422, detail="Invalid document_type")
    
    return core.get_compliance_queue(store, priority=priority, document_type=document_type, page=page, page_size=page_size)

@router.post("/compliance/bulk-approve", response_model=BulkApproveResponse)
def bulk_approve_documents(
    body: BulkApproveRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.bulk_approve_documents(store, body.submission_ids, body.reason)

@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    unread_only: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(store, unread_only=unread_only, page=page, page_size=page_size)

@router.patch("/notifications/{id}/mark-read", response_model=NotificationResponse)
def mark_notification_read(id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.mark_notification_read(store, id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification