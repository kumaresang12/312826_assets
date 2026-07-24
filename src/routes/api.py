from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, ErrorResponse,
    StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentsListResponse,
    AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceRequest, BulkAttendanceResponse,
    AbsenceRequestCreateRequest, AbsenceRequestUpdateRequest, AbsenceRequestResponse, AbsenceRequestListResponse,
    ClassResponse, ClassListResponse,
    AttendanceSummaryResponse
)
from src.services import core

router = APIRouter()

# Auth Routes
@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.authenticate_user(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

# Student Routes
@router.get("/students", response_model=StudentsListResponse)
def get_students(
    class_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store,
        class_id=class_id,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")

# Attendance Routes
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store,
        student_id=student_id,
        class_id=class_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def mark_attendance(body: AttendanceCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body)

@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_mark_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_mark_attendance(store, body)

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance(id: str, body: AttendanceUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result

# Absence Request Routes
@router.get("/absence-requests", response_model=AbsenceRequestListResponse)
def get_absence_requests(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_absence_requests(
        store,
        student_id=student_id,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/absence-requests", response_model=AbsenceRequestResponse, status_code=201)
def create_absence_request(body: AbsenceRequestCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_absence_request(store, body)

@router.put("/absence-requests/{id}", response_model=AbsenceRequestResponse)
def update_absence_request(id: str, body: AbsenceRequestUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_absence_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Absence request not found")
    return result

# Class Routes
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    teacher_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store,
        teacher_id=teacher_id,
        page=page,
        page_size=page_size
    )

# Report Routes
@router.get("/reports/attendance-summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(
        store,
        student_id=student_id,
        class_id=class_id,
        date_from=date_from,
        date_to=date_to
    )