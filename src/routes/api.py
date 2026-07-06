from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    CreateUserRequest, UpdateUserRequest, UserResponse,
    CreateDocumentRequest, UpdateDocumentRequest, DocumentResponse,
    CreateCourseRequest, UpdateCourseRequest, CourseResponse,
    CreateEnrollmentRequest, UpdateEnrollmentRequest, EnrollmentResponse,
    CreatePaymentRequest, UpdatePaymentRequest, PaymentResponse
)
from src.services import core

router = APIRouter()

# User routes
@router.get("/users")
def get_users(
    role: Optional[str] = Query(default=None, regex="^(student|guardian|admin)$"),
    status: Optional[str] = Query(default=None, regex="^(active|inactive|pending_verification)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, status=status, page=page, page_size=page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")

# Document routes
@router.get("/documents")
def get_documents(
    user_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None, regex="^(pending|verified|rejected|expired)$"),
    document_type: Optional[str] = Query(default=None, regex="^(transcript|id_document|medical_record|guardian_consent)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_documents(store, user_id=user_id, status=status, document_type=document_type, page=page, page_size=page_size)

@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    user_id: str = Form(...),
    document_type: str = Form(...),
    expiry_date: Optional[str] = Form(default=None),
    file: UploadFile = File(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_document(store, user_id, document_type, expiry_date, file)

@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(id: str, store: dict[str, Any] = Depends(get_store)):
    document = core.get_document(store, id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.put("/documents/{id}", response_model=DocumentResponse)
def update_document(id: str, body: UpdateDocumentRequest, store: dict[str, Any] = Depends(get_store)):
    document = core.update_document(store, id, body)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document

@router.delete("/documents/{id}", status_code=204)
def delete_document(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_document(store, id):
        raise HTTPException(status_code=404, detail="Document not found")

# Course routes
@router.get("/courses")
def get_courses(
    category: Optional[str] = Query(default=None, regex="^(mathematics|science|language|arts|elective)$"),
    level: Optional[str] = Query(default=None, regex="^(beginner|intermediate|advanced)$"),
    available_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(store, category=category, level=level, available_only=available_only, page=page, page_size=page_size)

@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CreateCourseRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_course(store, body)

@router.get("/courses/{id}", response_model=CourseResponse)
def get_course(id: str, store: dict[str, Any] = Depends(get_store)):
    course = core.get_course(store, id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.put("/courses/{id}", response_model=CourseResponse)
def update_course(id: str, body: UpdateCourseRequest, store: dict[str, Any] = Depends(get_store)):
    course = core.update_course(store, id, body)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return course

@router.delete("/courses/{id}", status_code=204)
def delete_course(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_course(store, id):
        raise HTTPException(status_code=404, detail="Course not found")

# Enrollment routes
@router.get("/enrollments")
def get_enrollments(
    user_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None, regex="^(pending|approved|rejected|enrolled|completed)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollments(store, user_id=user_id, course_id=course_id, status=status, page=page, page_size=page_size)

@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: CreateEnrollmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_enrollment(store, body)

@router.get("/enrollments/{id}", response_model=EnrollmentResponse)
def get_enrollment(id: str, store: dict[str, Any] = Depends(get_store)):
    enrollment = core.get_enrollment(store, id)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.put("/enrollments/{id}", response_model=EnrollmentResponse)
def update_enrollment(id: str, body: UpdateEnrollmentRequest, store: dict[str, Any] = Depends(get_store)):
    enrollment = core.update_enrollment(store, id, body)
    if not enrollment:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return enrollment

@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_enrollment(store, id):
        raise HTTPException(status_code=404, detail="Enrollment not found")

# Payment routes
@router.get("/payments")
def get_payments(
    user_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None, regex="^(pending|completed|failed|refunded)$"),
    payment_type: Optional[str] = Query(default=None, regex="^(tuition|application_fee|material_fee|late_fee)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_payments(store, user_id=user_id, status=status, payment_type=payment_type, page=page, page_size=page_size)

@router.post("/payments", response_model=PaymentResponse, status_code=201)
def create_payment(body: CreatePaymentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_payment(store, body)

@router.get("/payments/{id}", response_model=PaymentResponse)
def get_payment(id: str, store: dict[str, Any] = Depends(get_store)):
    payment = core.get_payment(store, id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment

@router.put("/payments/{id}", response_model=PaymentResponse)
def update_payment(id: str, body: UpdatePaymentRequest, store: dict[str, Any] = Depends(get_store)):
    payment = core.update_payment(store, id, body)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment