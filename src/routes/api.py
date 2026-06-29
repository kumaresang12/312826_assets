from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from datetime import date
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, TeacherResponse, DashboardResponse,
    ClassResponse, ClassListResponse, RosterResponse,
    StudentCreate, StudentUpdate, StudentResponse,
    AttendanceRecordCreate, AttendanceRecordResponse, AttendanceRecordListResponse,
    AttendanceMarkRequest, AttendanceMarkResponse,
    BulkAttendanceRequest, BulkAttendanceResponse,
    DailySummaryResponse, StudentAttendanceReportResponse
)
from src.services import core

router = APIRouter()

@router.post("/auth/login", response_model=LoginResponse)
def login_teacher(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_teacher(store, body.username, body.password)

@router.post("/auth/logout")
def logout_teacher(store: dict[str, Any] = Depends(get_store)):
    return {"message": "Logged out successfully"}

@router.get("/auth/me", response_model=TeacherResponse)
def get_current_teacher(store: dict[str, Any] = Depends(get_store)):
    # In a real app, this would validate JWT token
    # For demo, return first teacher
    teachers = list(store["teachers"].values())
    if not teachers:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return teachers[0]

@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard(store)

@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, page=page, page_size=page_size)

@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class(store, class_id)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result

@router.get("/classes/{class_id}/roster", response_model=RosterResponse)
def get_class_roster(
    class_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_class_roster(store, class_id, search=search, status=status, page=page, page_size=page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")

@router.get("/attendance/records", response_model=AttendanceRecordListResponse)
def get_attendance_records(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, class_id=class_id, student_id=student_id, 
        date_from=date_from, date_to=date_to, status=status,
        page=page, page_size=page_size
    )

@router.post("/attendance/records", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(body: AttendanceRecordCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_attendance_record(store, body)

@router.get("/attendance/records/{record_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, record_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result

@router.post("/attendance/mark", response_model=AttendanceMarkResponse)
def mark_attendance(body: AttendanceMarkRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body)

@router.post("/attendance/bulk-actions", response_model=BulkAttendanceResponse)
def bulk_attendance_actions(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_attendance_actions(store, body)

@router.get("/reports/daily-summary", response_model=DailySummaryResponse)
def get_daily_summary(
    date: date = Query(...),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_daily_summary(store, date, class_id=class_id)

@router.get("/reports/student-attendance", response_model=StudentAttendanceReportResponse)
def get_student_attendance_report(
    student_id: str = Query(...),
    date_from: date = Query(...),
    date_to: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_student_attendance_report(store, student_id, date_from, date_to)