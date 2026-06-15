from datetime import datetime, date
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
import io

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse, ClassStudentsResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceRecordResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse, ValidationResult,
    DashboardStats, AttendanceSummaryReport, StudentAttendanceReport
)
from src.services import core

router = APIRouter()


@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    class_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search, class_id, status, grade_level, sort_by, order, page, page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
        if result["error"] == "class_not_found":
            raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.get("/students/export")
def export_students(
    class_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_students(store, class_id, status)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=students.csv"}
    )


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=422, detail="Email already exists")
        if result["error"] == "class_not_found":
            raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    search: Optional[str] = Query(default=None, max_length=100),
    academic_year: Optional[str] = Query(default=None, max_length=9),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, search, academic_year, status, sort_by, order, page, page_size)


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class(store, class_id)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(class_id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_class(store, class_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_class(store, class_id)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail="Cannot delete class with attendance records")
    return None


@router.get("/classes/{class_id}/students", response_model=ClassStudentsResponse)
def list_class_students(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_class_students(store, class_id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="attendance_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(store, class_id, student_id, date, date_from, date_to, status, sort_by, order, page, page_size)


@router.post("/attendance", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_record(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "student_not_found":
            raise HTTPException(status_code=404, detail="Student not found")
        if result["error"] == "class_not_found":
            raise HTTPException(status_code=404, detail="Class not found")
        if result["error"] == "student_not_in_class":
            raise HTTPException(status_code=422, detail="Student does not belong to this class")
        if result["error"] == "duplicate":
            raise HTTPException(status_code=400, detail="Attendance record already exists for this student/class/date")
        if result["error"] == "invalid_time":
            raise HTTPException(status_code=422, detail="Check out time must be after check in time")
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceRecordResponse)
def update_attendance_record(attendance_id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_record(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "version_conflict":
            raise HTTPException(status_code=409, detail="Version conflict - record has been modified")
        if result["error"] == "invalid_time":
            raise HTTPException(status_code=422, detail="Check out time must be after check in time")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_attendance_record(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def create_bulk_attendance(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_bulk_attendance(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "class_not_found":
            raise HTTPException(status_code=404, detail="Class not found")
        if result["error"] == "validation_failed":
            raise HTTPException(status_code=422, detail=result.get("message", "Validation failed"))
    return result


@router.post("/attendance/validate", response_model=ValidationResult)
def validate_attendance_submission(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.validate_attendance_submission(store, body)


# Report endpoints
@router.get("/reports/dashboard", response_model=DashboardStats)
def get_dashboard_stats(
    date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date)


@router.get("/reports/attendance-summary", response_model=AttendanceSummaryReport)
def get_attendance_summary(
    date_from: str = Query(...),
    date_to: str = Query(...),
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    group_by: str = Query(default="day"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, class_id, student_id, date_from, date_to, group_by)


@router.get("/reports/attendance-summary/export")
def export_attendance_summary(
    date_from: str = Query(...),
    date_to: str = Query(...),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    csv_content = core.export_attendance_summary(store, class_id, date_from, date_to)
    return StreamingResponse(
        io.StringIO(csv_content),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=attendance_summary.csv"}
    )


@router.get("/reports/student/{student_id}", response_model=StudentAttendanceReport)
def get_student_attendance_report(
    student_id: str,
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student_attendance_report(store, student_id, date_from, date_to)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result