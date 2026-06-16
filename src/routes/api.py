from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    CourseCreate, CourseUpdate, CourseResponse, CourseListResponse,
    EnrollmentCreate, EnrollmentUpdate, EnrollmentResponse, EnrollmentListResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse,
    DashboardStats, AtRiskStudentListResponse
)
from src.services import core

router = APIRouter()


# Student Routes
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store, search=search, status=status, program=program,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_student(store, student_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return result


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Course Routes
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    semester: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="course_code"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_courses(
        store, search=search, department=department, semester=semester,
        status=status, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_course(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_course(store, course_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: str,
    body: CourseUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_course(store, course_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(
    course_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_course(store, course_id)
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")
    return None


# Enrollment Routes
@router.get("/enrollments", response_model=EnrollmentListResponse)
def list_enrollments(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_enrollments(
        store, student_id=student_id, course_id=course_id,
        status=status, page=page, page_size=page_size
    )


@router.post("/enrollments", response_model=EnrollmentResponse, status_code=201)
def create_enrollment(
    body: EnrollmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_enrollment(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student or Course not found")
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def get_enrollment(
    enrollment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_enrollment(store, enrollment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.put("/enrollments/{enrollment_id}", response_model=EnrollmentResponse)
def update_enrollment(
    enrollment_id: str,
    body: EnrollmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_enrollment(store, enrollment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def delete_enrollment(
    enrollment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_enrollment(store, enrollment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Attendance Routes
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_list(
        store, student_id=student_id, course_id=course_id, status=status,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(
    body: AttendanceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_attendance(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student or Course not found")
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_attendance_record(store, attendance_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: str,
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_attendance(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_attendance(store, attendance_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def bulk_create_attendance(
    body: BulkAttendanceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.bulk_create_attendance(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/at-risk-students", response_model=AtRiskStudentListResponse)
def get_at_risk_students(
    threshold: float = Query(default=75.0),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_at_risk_students(store, threshold=threshold, page=page, page_size=page_size)