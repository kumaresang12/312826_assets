from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from datetime import date

from src.database import get_store
from src.schemas import (
    StudentCreateRequest,
    StudentUpdateRequest,
    StudentResponse,
    StudentListResponse,
    CourseCreateRequest,
    CourseUpdateRequest,
    CourseResponse,
    CourseListResponse,
    EnrollmentCreateRequest,
    EnrollmentResponse,
    EnrollmentListResponse,
    AttendanceCreateRequest,
    AttendanceUpdateRequest,
    AttendanceResponse,
    AttendanceListResponse,
    BulkAttendanceRequest,
    BulkAttendanceResponse,
    DashboardStatsResponse,
    AtRiskStudentListResponse,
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
    return core.list_students(
        store,
        search=search,
        status=status,
        program=program,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_student(store, body)
    if isinstance(result, dict) and result.get("error"):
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
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_student(store, student_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Student not found")
    if isinstance(result, dict) and result.get("error"):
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
    return Response(status_code=204)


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
    return core.list_courses(
        store,
        search=search,
        department=department,
        semester=semester,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(
    body: CourseCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_course(store, body)
    if isinstance(result, dict) and result.get("error"):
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
    body: CourseUpdateRequest,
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
    return Response(status_code=204)


# Enrollment Routes
@router.get("/courses/{course_id}/enrollments", response_model=EnrollmentListResponse)
def list_course_enrollments(
    course_id: str,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_course_enrollments(store, course_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.post("/courses/{course_id}/enrollments", response_model=EnrollmentResponse, status_code=201)
def enroll_student(
    course_id: str,
    body: EnrollmentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.enroll_student(store, course_id, body.student_id)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/enrollments/{enrollment_id}", status_code=204)
def remove_enrollment(
    enrollment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.remove_enrollment(store, enrollment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return Response(status_code=204)


# Attendance Routes
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    course_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_attendance_records(
        store,
        course_id=course_id,
        student_id=student_id,
        status=status,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def record_attendance(
    body: AttendanceCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.record_attendance(store, body)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_attendance(store, attendance_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: str,
    body: AttendanceUpdateRequest,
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
    return Response(status_code=204)


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def record_bulk_attendance(
    body: BulkAttendanceRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.record_bulk_attendance(store, body)
    if isinstance(result, dict) and result.get("error"):
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/at-risk-students", response_model=AtRiskStudentListResponse)
def get_at_risk_students(
    threshold: float = Query(default=75, ge=0, le=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_at_risk_students(store, threshold=threshold, page=page, page_size=page_size)