from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import (
    UserCreate, UserUpdate, UserResponse,
    ClassCreate, ClassUpdate, ClassResponse,
    EnrollmentCreate, EnrollmentResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse,
    CorrectionRequestCreate, CorrectionRequestResponse,
    AdminActionRequest, AttendanceSummaryResponse
)
from src.services import core

router = APIRouter()

# Users endpoints
@router.get("/users")
def get_users(
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_users(store, role=role, status=status, search=search, page=page, page_size=page_size)
    return {
        "users": result["users"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")

# Classes endpoints
@router.get("/classes")
def get_classes(
    teacher_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_classes(store, teacher_id=teacher_id, status=status, search=search, page=page, page_size=page_size)
    return {
        "classes": result["classes"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(
    id: str,
    body: ClassUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

# Enrollments endpoints
@router.get("/enrollments")
def get_enrollments(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_enrollments(store, class_id=class_id, student_id=student_id, status=status, page=page, page_size=page_size)
    return {
        "enrollments": result["enrollments"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(
    body: EnrollmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_enrollment(store, body)

@router.delete("/enrollments/{id}", status_code=204)
def delete_enrollment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_enrollment(store, id):
        raise HTTPException(status_code=404, detail="Enrollment not found")

# Attendance endpoints
@router.get("/attendance")
def get_attendance_records(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_attendance_records(
        store, class_id=class_id, student_id=student_id, 
        date_from=date_from, date_to=date_to, status=status,
        page=page, page_size=page_size
    )
    return {
        "records": result["records"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def mark_attendance(
    body: AttendanceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # For demo purposes, marked_by will be set to a default admin user
    return core.mark_attendance(store, body)

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance(
    id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    attendance = core.update_attendance(store, id, body)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance

# Correction requests endpoints
@router.get("/correction-requests")
def get_correction_requests(
    student_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_correction_requests(store, student_id=student_id, status=status, page=page, page_size=page_size)
    return {
        "requests": result["requests"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/correction-requests", response_model=CorrectionRequestResponse, status_code=201)
def create_correction_request(
    body: CorrectionRequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_correction_request(store, body)

@router.post("/correction-requests/{id}/approve", response_model=CorrectionRequestResponse)
def approve_correction_request(
    id: str,
    body: AdminActionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.approve_correction_request(store, id, body.admin_notes)
    if not request:
        raise HTTPException(status_code=404, detail="Correction request not found")
    return request

@router.post("/correction-requests/{id}/reject", response_model=CorrectionRequestResponse)
def reject_correction_request(
    id: str,
    body: AdminActionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.reject_correction_request(store, id, body.admin_notes)
    if not request:
        raise HTTPException(status_code=404, detail="Correction request not found")
    return request

# Reports endpoints
@router.get("/reports/attendance-summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: date = Query(...),
    date_to: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, class_id=class_id, student_id=student_id, date_from=date_from, date_to=date_to)