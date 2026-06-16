from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    GuardianCreate, GuardianUpdate, GuardianResponse,
    ClassCreate, ClassUpdate, ClassResponse, ClassListResponse,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse, EnrollmentListResponse,
    EnrollmentWithStudentResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse,
    AttendanceSummary, DashboardStats, TodayAttendance,
    EnrollmentReport, AttendanceReport
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health(store: dict[str, Any] = Depends(get_store)):
    return {"status": "healthy"}


# Student Endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    enrollment_status: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, enrollment_status=enrollment_status,
        class_id=class_id, grade_level=grade_level,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Student ID already exists")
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


# Guardian Endpoints
@router.get("/students/{student_id}/guardians", response_model=List[GuardianResponse])
def list_student_guardians(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.list_guardians_for_student(store, student_id)


@router.post("/students/{student_id}/guardians", response_model=GuardianResponse, status_code=201)
def create_guardian(student_id: str, body: GuardianCreate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.create_guardian(store, student_id, body)


@router.put("/guardians/{guardian_id}", response_model=GuardianResponse)
def update_guardian(guardian_id: str, body: GuardianUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_guardian(store, guardian_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return result


@router.delete("/guardians/{guardian_id}", status_code=204)
def delete_guardian(guardian_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_guardian(store, guardian_id)
    if not success:
        raise HTTPException(status_code=404, detail="Guardian not found")
    return None


# Class Endpoints
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    academic_year: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store, academic_year=academic_year, grade_level=grade_level,
        search=search, page=page, page_size=page_size
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_class(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Class code already exists")
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(class_id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_class(store, class_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class(store, class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{class_id}/roster", response_model=List[EnrollmentWithStudentResponse])
def get_class_roster(class_id: str, store: dict[str, Any] = Depends(get_store)):
    cls = core.get_class(store, class_id)
    if cls is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_class_roster(store, class_id)


# Enrollment Endpoints
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollments(
        store, student_id=student_id, class_id=class_id,
        status=status, academic_year=academic_year,
        page=page, page_size=page_size
    )


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, body.student_id)
    if student is None:
        raise HTTPException(status_code=400, detail="Student not found")
    cls = core.get_class(store, body.class_id)
    if cls is None:
        raise HTTPException(status_code=400, detail="Class not found")
    result = core.create_enrollment(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Duplicate enrollment exists")
    return result


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(enrollment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_enrollment(store, enrollment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(enrollment_id: str, body: EnrollmentUpdate, store: dict[str, Any] = Depends(get_store)):
    if body.class_id:
        cls = core.get_class(store, body.class_id)
        if cls is None:
            raise HTTPException(status_code=400, detail="Class not found")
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


# Attendance Endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, class_id=class_id, student_id=student_id,
        date_filter=date, date_from=date_from, date_to=date_to,
        status=status, page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, body.student_id)
    if student is None:
        raise HTTPException(status_code=400, detail="Student not found")
    cls = core.get_class(store, body.class_id)
    if cls is None:
        raise HTTPException(status_code=400, detail="Class not found")
    result = core.create_attendance(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Duplicate attendance record exists")
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_create_attendance(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    cls = core.get_class(store, body.class_id)
    if cls is None:
        raise HTTPException(status_code=400, detail="Class not found")
    return core.bulk_create_attendance(store, body)


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(attendance_id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_attendance(store, attendance_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance not found")
    return None


@router.get("/attendance/summary", response_model=AttendanceSummary)
def get_attendance_summary(
    class_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(
        store, class_id=class_id, date_filter=date,
        date_from=date_from, date_to=date_to
    )


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/today-attendance", response_model=TodayAttendance)
def get_today_attendance(
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_today_attendance(store, class_id=class_id)


# Report Endpoints
@router.get("/reports/enrollment", response_model=EnrollmentReport)
def get_enrollment_report(
    academic_year: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_enrollment_report(store, academic_year=academic_year, class_id=class_id)


@router.get("/reports/attendance", response_model=AttendanceReport)
def get_attendance_report(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date_from: date = Query(...),
    date_to: date = Query(...),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_report(
        store, class_id=class_id, student_id=student_id,
        date_from=date_from, date_to=date_to
    )