from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse,
    ClassCreate, ClassUpdate, ClassResponse,
    EnrollmentCreate, EnrollmentResponse,
    CheckInRequest, CheckOutRequest, MarkAbsentRequest,
    AttendanceRecordUpdate, AttendanceRecordResponse,
    PaginatedStudents, PaginatedClasses, PaginatedAttendanceRecords,
    ClassRosterResponse, DashboardSummaryResponse
)
from src.services import core

router = APIRouter()


# Student endpoints
@router.get("/students", response_model=PaginatedStudents)
def list_students(
    search: Optional[str] = Query(default=None),
    class_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, class_id=class_id, status=status,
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
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return None


@router.get("/students/{student_id}/attendance-history", response_model=PaginatedAttendanceRecords)
def get_student_attendance_history(
    student_id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return core.get_student_attendance_history(
        store, student_id, start_date=start_date, end_date=end_date,
        page=page, page_size=page_size
    )


# Class endpoints
@router.get("/classes", response_model=PaginatedClasses)
def list_classes(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store, search=search, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_class(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(class_id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    cls = core.update_class(store, class_id, body)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class(store, class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{class_id}/roster", response_model=ClassRosterResponse)
def get_class_roster(
    class_id: str,
    date_param: Optional[date] = Query(default=None, alias="date"),
    store: dict[str, Any] = Depends(get_store)
):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_class_roster(store, class_id, date_param)


@router.post("/classes/{class_id}/enrollments", response_model=EnrollmentResponse, status_code=201)
def enroll_student(class_id: str, body: EnrollmentCreate, store: dict[str, Any] = Depends(get_store)):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    result = core.enroll_student(store, class_id, body.student_id)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/classes/{class_id}/enrollments/{student_id}", status_code=204)
def unenroll_student(class_id: str, student_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.unenroll_student(store, class_id, student_id)
    if not success:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    return None


# Attendance endpoints
@router.post("/attendance/check-in", response_model=AttendanceRecordResponse, status_code=201)
def check_in_student(body: CheckInRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    cls = core.get_class(store, body.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.check_in_student(store, body.student_id, body.class_id, body.notes)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/attendance/check-out", response_model=AttendanceRecordResponse)
def check_out_student(body: CheckOutRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    cls = core.get_class(store, body.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.check_out_student(store, body.student_id, body.class_id, body.notes)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/attendance/records", response_model=PaginatedAttendanceRecords)
def list_attendance_records(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date_param: Optional[date] = Query(default=None, alias="date"),
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, class_id=class_id, student_id=student_id, date_filter=date_param,
        start_date=start_date, end_date=end_date, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/attendance/records/{record_id}", response_model=AttendanceRecordResponse)
def get_attendance_record(record_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/attendance/records/{record_id}", response_model=AttendanceRecordResponse)
def update_attendance_record(record_id: str, body: AttendanceRecordUpdate, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance_record(store, record_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.post("/attendance/mark-absent", response_model=AttendanceRecordResponse, status_code=201)
def mark_absent(body: MarkAbsentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, body.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    cls = core.get_class(store, body.class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.mark_absent(store, body.student_id, body.class_id, body.date, body.status, body.reason)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    date_param: Optional[date] = Query(default=None, alias="date"),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store, date_filter=date_param, class_id=class_id)