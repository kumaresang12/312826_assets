from typing import Any, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response

from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, StudentRequest, StudentResponse, StudentsListResponse,
    StudentUpdate, AttendanceMarkRequest, AttendanceRequest, AttendanceResponse,
    AttendanceSummaryResponse, ErrorResponse
)
from src.services import core

router = APIRouter()

# Authentication
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.authenticate_user(store, body.username, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

# Students
@router.get("/students", response_model=StudentsListResponse)
def get_students(
    class_section: str = Query(default=None, max_length=20),
    is_active: bool = Query(default=None),
    search: str = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, 
        class_section=class_section,
        is_active=is_active,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)

# Attendance
@router.get("/attendance", response_model=List[AttendanceResponse])
def get_attendance(
    date: date = Query(default=None),
    date_from: date = Query(default=None),
    date_to: date = Query(default=None),
    student_id: str = Query(default=None),
    class_section: str = Query(default=None, max_length=20),
    status: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance(
        store,
        date=date,
        date_from=date_from,
        date_to=date_to,
        student_id=student_id,
        class_section=class_section,
        status=status
    )

@router.post("/attendance", response_model=List[AttendanceResponse], status_code=201)
def mark_attendance(body: AttendanceMarkRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body.attendance_date, body.records)

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance(id: str, body: AttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    attendance = core.update_attendance(store, id, body)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance

# Reports
@router.get("/reports/attendance-summary", response_model=List[AttendanceSummaryResponse])
def get_attendance_summary(
    date_from: date = Query(...),
    date_to: date = Query(...),
    class_section: str = Query(default=None, max_length=20),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, date_from, date_to, class_section)

@router.get("/reports/export", response_class=Response)
def export_attendance(
    date_from: date = Query(...),
    date_to: date = Query(...),
    class_section: str = Query(default=None, max_length=20),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_attendance_csv(store, date_from, date_to, class_section)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=attendance_export.csv"}
    )