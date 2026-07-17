from fastapi import APIRouter, Depends, HTTPException, Query, File, UploadFile, Form
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    enrollment_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store,
        search=search,
        status=status,
        enrollment_status=enrollment_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: CreateStudentRequest,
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
    body: UpdateStudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.post("/students/{id}/verify-email")
def verify_student_email(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")
    core.verify_student_email(store, id)
    return {"message": "Verification email sent"}

# Course endpoints
@router.get("/courses", response_model=CourseListResponse)
def get_courses(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    level: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    available_only: bool = Query(default=False),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(
        store,
        search=search,
        category=category,
        level=level,
        status=status,
        available_only=available_only,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CreateCourseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_course(store, body)

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{id}", response_model=CourseResponse)
def update_course(
    id: str,
    body: UpdateCourseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    course = core.update_course(store, id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

# Enrollment endpoints
@router.get("/enrollments", response_model=EnrollmentListResponse)
def get_enrollments(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    semester: Optional[str] = Query(default=None),
    sort_by: str = Query(default="enrolled_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollments(
        store,
        student_id=student_id,
        course_id=course_id,
        status=status,
        semester=semester,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(
    body: CreateEnrollmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_enrollment(store, body)

@router.get("/enrollments/{id}", response_model=EnrollmentResponse)
def get_enrollment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    enrollment = core.get_enrollment(store, id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.put("/enrollments/{id}", response_model=EnrollmentResponse)
def update_enrollment(
    id: str,
    body: UpdateEnrollmentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    enrollment = core.update_enrollment(store, id, body)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_enrollment(store, id):
        raise HTTPException(status_code=404, detail="Enrollment not found")

# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def get_documents(
    student_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="uploaded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(
        store,
        student_id=student_id,
        document_type=document_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/documents", response_model=DocumentResponse, status_code=201)
async def upload_document(
    student_id: str = Form(),
    document_type: str = Form(),
    description: Optional[str] = Form(default=None),
    file: UploadFile = File(),
    store: dict[str, Any] = Depends(get_store)
):
    file_content = await file.read()
    data = UploadDocumentRequest(
        student_id=student_id,
        document_type=document_type,
        description=description,
        file=file_content
    )
    return core.upload_document(store, data, file.filename, file.content_type)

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
def update_document_status(
    id: str,
    body: UpdateDocumentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    document = core.update_document_status(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document