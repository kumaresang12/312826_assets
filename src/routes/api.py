from datetime import datetime
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, File, UploadFile, Form
from fastapi.responses import Response
from src.database import get_store
from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest, StudentResponse,
    ProgramResponse, CourseResponse,
    RegistrationCreateRequest, RegistrationResponse,
    DocumentResponse, DocumentVerifyRequest
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/students")
def get_students(
    search: Optional[str] = Query(default=None),
    program_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_students(
        store, search=search, program_type=program_type, 
        status=status, page=page, page_size=page_size
    )
    return {
        "students": result["students"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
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

@router.get("/programs", response_model=List[ProgramResponse])
def get_programs(
    program_type: Optional[str] = Query(default=None),
    active: bool = Query(default=True),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_programs(store, program_type=program_type, active=active)

@router.get("/programs/{id}", response_model=ProgramResponse)
def get_program(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    program = core.get_program(store, id)
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    return program

@router.get("/courses")
def get_courses(
    term: str = Query(...),
    search: Optional[str] = Query(default=None),
    subject: Optional[str] = Query(default=None),
    instructor: Optional[str] = Query(default=None),
    available_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_courses(
        store, term=term, search=search, subject=subject,
        instructor=instructor, available_only=available_only,
        page=page, page_size=page_size
    )
    return {
        "courses": result["courses"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.get("/registrations", response_model=List[RegistrationResponse])
def get_registrations(
    student_id: Optional[str] = Query(default=None),
    term: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_registrations(
        store, student_id=student_id, term=term, status=status
    )

@router.post("/registrations", response_model=RegistrationResponse, status_code=201)
def create_registration(
    body: RegistrationCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_registration(store, body)

@router.delete("/registrations/{id}", status_code=204)
def delete_registration(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_registration(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Registration not found")
    return Response(status_code=204)

@router.get("/documents", response_model=List[DocumentResponse])
def get_documents(
    student_id: str = Query(...),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store, student_id=student_id, 
        document_type=document_type, status=status
    )

@router.post("/documents", response_model=DocumentResponse, status_code=201)
async def upload_document(
    student_id: str = Form(...),
    document_type: str = Form(...),
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    return await core.upload_document(store, student_id, document_type, file)

@router.patch("/documents/{id}/verify", response_model=DocumentResponse)
def verify_document(
    id: str,
    body: DocumentVerifyRequest,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.verify_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.get("/dashboard/stats")
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)