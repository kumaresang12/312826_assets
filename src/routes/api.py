from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    OrientationSessionCreate, OrientationSessionUpdate, OrientationSessionResponse, OrientationSessionListResponse,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        search=search,
        status=status,
        program=program,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    student_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        student_id=student_id,
        document_type=document_type,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_document(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(document_id: str, body: DocumentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_document(store, document_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Orientation Session Endpoints
@router.get("/orientation-sessions", response_model=OrientationSessionListResponse)
def list_orientation_sessions(
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_orientation_sessions(
        store,
        status=status,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )


@router.post("/orientation-sessions", response_model=OrientationSessionResponse, status_code=201)
def create_orientation_session(body: OrientationSessionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_orientation_session(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid session times: end_time must be after start_time")
    return result


@router.get("/orientation-sessions/{session_id}", response_model=OrientationSessionResponse)
def get_orientation_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_orientation_session(store, session_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Orientation session not found")
    return result


@router.put("/orientation-sessions/{session_id}", response_model=OrientationSessionResponse)
def update_orientation_session(session_id: str, body: OrientationSessionUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_orientation_session(store, session_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Orientation session not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.delete("/orientation-sessions/{session_id}", status_code=204)
def delete_orientation_session(session_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_orientation_session(store, session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Orientation session not found")
    return None


# Enrollment Endpoints
@router.post("/orientation-sessions/{session_id}/enrollments", response_model=EnrollmentResponse, status_code=201)
def enroll_student_in_session(session_id: str, body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.enroll_student_in_session(store, session_id, body.student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Session or student not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_enrollment(store, enrollment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_enrollment(store, enrollment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)