from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, PaginatedStudentResponse,
    ClassCreate, ClassUpdate, ClassResponse, PaginatedClassResponse,
    EnrollmentCreate, EnrollmentResponse, ClassStudentsResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, PaginatedAttendanceResponse,
    BulkAttendanceCreate, BulkAttendanceResponse,
    DashboardStats, AttendanceSummaryReport
)
from src.services import core
from datetime import date

router = APIRouter()


# Student endpoints
@router.get("/students", response_model=PaginatedStudentResponse)
def get_students(
    search: Optional[str] = Query(default=None, max_length=100),
    class_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="full_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, class_id=class_id, grade_level=grade_level,
        status=status, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)


# Class endpoints
@router.get("/classes", response_model=PaginatedClassResponse)
def get_classes(
    search: Optional[str] = Query(default=None, max_length=100),
    teacher_id: Optional[str] = Query(default=None),
    academic_period: Optional[str] = Query(default=None, max_length=50),
    sort_by: str = Query(default="class_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store, search=search, teacher_id=teacher_id, academic_period=academic_period,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_class(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_class(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: str,
    body: ClassUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_class(store, class_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_class(store, class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return Response(status_code=204)


# Class students (enrollment) endpoints
@router.get("/classes/{class_id}/students", response_model=ClassStudentsResponse)
def get_class_students(
    class_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_class_students(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.post("/classes/{class_id}/students", response_model=EnrollmentResponse, status_code=201)
def enroll_student_in_class(
    class_id: str,
    body: EnrollmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.enroll_student_in_class(store, class_id, body.student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class or student not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/classes/{class_id}/students/{student_id}", status_code=204)
def unenroll_student_from_class(
    class_id: str,
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.unenroll_student_from_class(store, class_id, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return Response(status_code=204)


# Attendance endpoints
@router.get("/attendance", response_model=PaginatedAttendanceResponse)
def get_attendance_records(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, class_id=class_id, student_id=student_id, status=status,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(
    body: AttendanceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_attendance_record(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student or class not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def create_bulk_attendance(
    body: BulkAttendanceCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_bulk_attendance(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance_record(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_attendance_record(store, attendance_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance_record(
    attendance_id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_attendance_record(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance_record(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_attendance_record(store, attendance_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return Response(status_code=204)


# Dashboard stats endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    class_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, class_id=class_id, stats_date=date)


# Reports endpoint
@router.get("/reports/attendance-summary")
def get_attendance_summary_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    if date_from > date_to:
        raise HTTPException(status_code=400, detail="date_from must be <= date_to")
    
    result = core.get_attendance_summary_report(
        store, date_from=date_from, date_to=date_to,
        class_id=class_id, student_id=student_id, output_format=format
    )
    
    if format == "csv":
        return Response(content=result, media_type="text/csv")
    return result