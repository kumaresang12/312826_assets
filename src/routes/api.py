from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date

from src.database import get_store
from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
    CourseCreateRequest, CourseUpdateRequest, CourseResponse, CourseListResponse,
    EnrollmentCreateRequest, EnrollmentResponse, EnrollmentListResponse,
    AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceRequest, BulkAttendanceResponse,
    DashboardOverviewResponse, AtRiskStudentListResponse, AttendanceTrendsResponse,
    CoursePerformanceListResponse, AttendanceReportResponse, AuditLogListResponse
)
from src.services import core

router = APIRouter()


# Student Routes
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    attendance_below: Optional[float] = Query(default=None, ge=0, le=100),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, status=status, program=program,
        attendance_below=attendance_below, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_student(store, student_id, body)
    if not result:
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
    return None


@router.get("/students/{student_id}/attendance", response_model=AttendanceListResponse)
def get_student_attendance_history(
    student_id: str,
    course_id: Optional[str] = Query(default=None),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student_attendance_history(
        store, student_id, course_id=course_id, start_date=start_date,
        end_date=end_date, page=page, page_size=page_size
    )
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# Course Routes
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    semester: Optional[str] = Query(default=None),
    academic_year: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="course_code"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(
        store, search=search, department=department, semester=semester,
        academic_year=academic_year, instructor_id=instructor_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_course(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_course(store, course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: str,
    body: CourseUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_course(store, course_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_course(store, course_id)
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")
    return None


# Enrollment Routes
@router.get("/courses/{course_id}/enrollments", response_model=EnrollmentListResponse)
def list_course_enrollments(
    course_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.list_course_enrollments(store, course_id, page=page, page_size=page_size)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/courses/{course_id}/enrollments", response_model=EnrollmentResponse, status_code=201)
def enroll_student(
    course_id: str,
    body: EnrollmentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.enroll_student(store, course_id, body.student_id)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def unenroll_student(
    enrollment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.unenroll_student(store, enrollment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Attendance Routes
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    course_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None, alias="date"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    sort_by: str = Query(default="attendance_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_attendance_records(
        store, course_id=course_id, student_id=student_id, status=status,
        attendance_date=date, start_date=start_date, end_date=end_date,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def record_attendance(
    body: AttendanceCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.record_attendance(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def record_bulk_attendance(
    body: BulkAttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.record_bulk_attendance(store, body)


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_attendance(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: str,
    body: AttendanceUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_attendance(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_attendance(store, attendance_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


# Dashboard Routes
@router.get("/dashboard/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_overview(store)


@router.get("/dashboard/at-risk-students", response_model=AtRiskStudentListResponse)
def get_at_risk_students(
    threshold: float = Query(default=75, ge=0, le=100),
    course_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_at_risk_students(store, threshold=threshold, course_id=course_id, page=page, page_size=page_size)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrendsResponse)
def get_attendance_trends(
    course_id: Optional[str] = Query(default=None),
    period: str = Query(default="weekly"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_trends(store, course_id=course_id, period=period, start_date=start_date, end_date=end_date)


@router.get("/dashboard/course-performance", response_model=CoursePerformanceListResponse)
def get_course_performance(
    department: Optional[str] = Query(default=None),
    semester: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_course_performance(store, department=department, semester=semester)


# Reports Routes
@router.get("/reports/attendance", response_model=AttendanceReportResponse)
def generate_attendance_report(
    start_date: date = Query(...),
    end_date: date = Query(...),
    course_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.generate_attendance_report(
        store, course_id=course_id, student_id=student_id,
        start_date=start_date, end_date=end_date, format=format
    )


# Audit Logs Routes
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_audit_logs(
        store, entity_type=entity_type, entity_id=entity_id, action=action,
        start_date=start_date, end_date=end_date, page=page, page_size=page_size
    )