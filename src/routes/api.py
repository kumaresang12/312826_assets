from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.schemas import (
    HealthResponse, StudentCreateRequest, StudentUpdateRequest, StudentResponse,
    StudentsListResponse, ProfilePictureResponse, DocumentUpdateRequest, 
    DocumentResponse, DocumentsListResponse, DocumentRejectRequest,
    VerificationRequestResponse, VerificationRequestsListResponse,
    DocumentsUploadResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    return {"status": "healthy"}

@router.get("/students", response_model=StudentsListResponse)
def get_students(
    search: str = Query(default=None),
    status: List[str] = Query(default=[]),
    program: str = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_students(
        store,
        search=search,
        status=status or None,
        program=program,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "students": result["students"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(
    id: str,
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.post("/students/{id}/profile-picture", response_model=ProfilePictureResponse)
async def upload_profile_picture(
    id: str,
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    # Check if student exists
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    
    # Validate file type
    if not file.content_type or not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    profile_picture_url = await core.upload_profile_picture(store, id, file)
    return {"profile_picture_url": profile_picture_url}

@router.get("/documents", response_model=DocumentsListResponse)
def get_documents(
    student_id: str = Query(default=None),
    type: List[str] = Query(default=[]),
    status: List[str] = Query(default=[]),
    sort_by: str = Query(default="uploaded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_documents(
        store,
        student_id=student_id,
        doc_type=type or None,
        status=status or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "documents": result["documents"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.post("/documents", response_model=DocumentsUploadResponse, status_code=201)
async def upload_documents(
    student_id: str = Form(...),
    files: List[UploadFile] = File(..., max_length=20),
    document_types: List[str] = Form(...),
    store: dict[str, Any] = Depends(get_store)
):
    # Validate student exists
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=400, detail="Student not found")
    
    # Validate file count matches document types count
    if len(files) != len(document_types):
        raise HTTPException(
            status_code=400, 
            detail="Number of files must match number of document types"
        )
    
    # Validate file count
    if len(files) > 20:
        raise HTTPException(status_code=400, detail="Maximum 20 files allowed")
    
    # Validate document types
    valid_types = ['transcript', 'diploma', 'id_document', 'other']
    for doc_type in document_types:
        if doc_type not in valid_types:
            raise HTTPException(
                status_code=400, 
                detail=f"Invalid document type: {doc_type}"
            )
    
    documents = await core.create_documents(store, student_id, files, document_types)
    return {"documents": documents}

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(id: str, store: dict[str, Any] = Depends(get_store)):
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
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_document(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")

@router.post("/documents/{id}/verify", response_model=DocumentResponse)
def verify_document(id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if document["status"] in ["verified", "rejected"]:
        raise HTTPException(
            status_code=422, 
            detail="Document already verified or rejected"
        )
    
    updated_document = core.verify_document(store, id)
    return updated_document

@router.post("/documents/{id}/reject", response_model=DocumentResponse)
def reject_document(
    id: str,
    body: DocumentRejectRequest,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if document["resubmission_count"] >= 3:
        raise HTTPException(
            status_code=422,
            detail="Maximum resubmission attempts exceeded"
        )
    
    updated_document = core.reject_document(store, id, body.rejection_reason)
    return updated_document

@router.get("/verification-requests", response_model=VerificationRequestsListResponse)
def get_verification_requests(
    student_id: str = Query(default=None),
    status: List[str] = Query(default=[]),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_verification_requests(
        store,
        student_id=student_id,
        status=status or None,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )
    return {
        "verification_requests": result["verification_requests"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.get("/verification-requests/{id}", response_model=VerificationRequestResponse)
def get_verification_request(id: str, store: dict[str, Any] = Depends(get_store)):
    request = core.get_verification_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Verification request not found")
    return request