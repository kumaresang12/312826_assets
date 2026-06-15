from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    CourseCreate, CourseUpdate, CourseResponse, CourseListResponse,
    AttendanceCreate, AttendanceUpdate, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceCreate, BulkAttendanceResponse,
    LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestResponse, LeaveRequestListResponse,
    ApproveRequest, RejectRequest,
    DashboardStats, AttendanceTrendResponse, AttendanceReport, ErrorResponse
)
from src.services import core

router = APIRouter()


# Student Routes
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    program: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, status=status, program=program,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_student(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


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
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Course Routes
@router.get("/courses", response_model=CourseListResponse)
def list_courses(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    instructor_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_courses(
        store, search=search, status=status, instructor_id=instructor_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/courses", response_model=CourseResponse, status_code=201)
def create_course(body: CourseCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_course(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/courses/{course_id}", response_model=CourseResponse)
def get_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_course(store, course_id)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    return result


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(course_id: str, body: CourseUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_course(store, course_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Course not found")
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/courses/{course_id}", status_code=204)
def delete_course(course_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_course(store, course_id)
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")
    return None


# Attendance Routes
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    student_id: Optional[str] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    method: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, student_id=student_id, course_id=course_id, status=status,
        method=method, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_record(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, attendance_id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance_record(attendance_id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_attendance_record(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_attendance_record(store, attendance_id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def create_bulk_attendance(body: BulkAttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_bulk_attendance(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Leave Request Routes
@router.get("/leave-requests", response_model=LeaveRequestListResponse)
def list_leave_requests(
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    leave_type: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(
        store, student_id=student_id, status=status, leave_type=leave_type,
        date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(body: LeaveRequestCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_leave_request(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/leave-requests/{leave_request_id}", response_model=LeaveRequestResponse)
def get_leave_request(leave_request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_leave_request(store, leave_request_id)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result


@router.put("/leave-requests/{leave_request_id}", response_model=LeaveRequestResponse)
def update_leave_request(leave_request_id: str, body: LeaveRequestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_leave_request(store, leave_request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/leave-requests/{leave_request_id}", status_code=204)
def delete_leave_request(leave_request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_leave_request(store, leave_request_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Can only delete pending leave requests")
    return None


@router.post("/leave-requests/{leave_request_id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(
    leave_request_id: str,
    body: Optional[ApproveRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    reviewer_notes = body.reviewer_notes if body else None
    result = core.approve_leave_request(store, leave_request_id, reviewer_notes)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/leave-requests/{leave_request_id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(
    leave_request_id: str,
    body: RejectRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_leave_request(store, leave_request_id, body.rejection_reason)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    course_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to, course_id=course_id)


@router.get("/dashboard/attendance-trend", response_model=AttendanceTrendResponse)
def get_attendance_trend(
    date_from: date = Query(...),
    date_to: date = Query(...),
    course_id: Optional[str] = Query(default=None),
    granularity: str = Query(default="daily"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_trend(
        store, date_from=date_from, date_to=date_to,
        course_id=course_id, granularity=granularity
    )


# Report Routes
@router.get("/reports/attendance", response_model=AttendanceReport)
def generate_attendance_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    course_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.generate_attendance_report(
        store, date_from=date_from, date_to=date_to,
        course_id=course_id, student_id=student_id, format=format
    )