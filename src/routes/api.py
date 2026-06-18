from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    ProfileCreate, ProfileUpdate, ProfileResponse, ProfileListResponse,
    EmergencyContactCreate, EmergencyContactUpdate, EmergencyContactResponse, EmergencyContactListResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    VerifyStudentRequest, SubmitProfileRequest, ReviewProfileRequest, VerifyDocumentRequest,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Student Routes
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_students(store, search=search, status=status, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.post("/students/{student_id}/verify", response_model=StudentResponse)
def verify_student(
    student_id: str,
    body: VerifyStudentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.verify_student_email(store, student_id, body.token)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Profile Routes
@router.get("/profiles", response_model=ProfileListResponse)
def list_profiles(
    search: Optional[str] = Query(default=None),
    submission_status: Optional[str] = Query(default=None),
    degree_program: Optional[str] = Query(default=None),
    enrollment_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_profiles(
        store, search=search, submission_status=submission_status,
        degree_program=degree_program, enrollment_status=enrollment_status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/profiles", response_model=ProfileResponse, status_code=201)
def create_profile(
    body: ProfileCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_profile(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/profiles/{profile_id}", response_model=ProfileResponse)
def get_profile(
    profile_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_profile(store, profile_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return result


@router.put("/profiles/{profile_id}", response_model=ProfileResponse)
def update_profile(
    profile_id: str,
    body: ProfileUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_profile(store, profile_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/profiles/{profile_id}", status_code=204)
def delete_profile(
    profile_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_profile(store, profile_id)
    if not success:
        raise HTTPException(status_code=404, detail="Profile not found")
    return None


@router.post("/profiles/{profile_id}/submit", response_model=ProfileResponse)
def submit_profile(
    profile_id: str,
    body: SubmitProfileRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_profile(store, profile_id, body.terms_accepted)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/profiles/{profile_id}/review", response_model=ProfileResponse)
def review_profile(
    profile_id: str,
    body: ReviewProfileRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.review_profile(store, profile_id, body.decision, body.rejection_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Emergency Contact Routes
@router.get("/emergency-contacts", response_model=EmergencyContactListResponse)
def list_emergency_contacts(
    profile_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_emergency_contacts(store, profile_id=profile_id, page=page, page_size=page_size)


@router.post("/emergency-contacts", response_model=EmergencyContactResponse, status_code=201)
def create_emergency_contact(
    body: EmergencyContactCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_emergency_contact(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/emergency-contacts/{contact_id}", response_model=EmergencyContactResponse)
def get_emergency_contact(
    contact_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_emergency_contact(store, contact_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return result


@router.put("/emergency-contacts/{contact_id}", response_model=EmergencyContactResponse)
def update_emergency_contact(
    contact_id: str,
    body: EmergencyContactUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_emergency_contact(store, contact_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    return result


@router.delete("/emergency-contacts/{contact_id}", status_code=204)
def delete_emergency_contact(
    contact_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_emergency_contact(store, contact_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Emergency contact not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Document Routes
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    profile_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_documents(
        store, profile_id=profile_id, document_type=document_type,
        verification_status=verification_status, page=page, page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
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


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, document_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Document not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.post("/documents/{document_id}/verify", response_model=DocumentResponse)
def verify_document(
    document_id: str,
    body: VerifyDocumentRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.verify_document(store, document_id, body.status, body.rejection_reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)