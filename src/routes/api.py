from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ClassCreate,
    ClassUpdate,
    ClassResponse,
    StudentCreate,
    StudentUpdate,
    StudentResponse,
    StudentListResponse,
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceResponse,
    AttendanceListResponse,
    AttendanceDraftCreate,
    AttendanceDraftResponse,
    AuditLogResponse,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Class endpoints
@router.get("/classes", response_model=List[ClassResponse])
def list_classes(
    academic_year: Optional[str] = Query(default=None, max_length=20),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: Optional[str] = Query(default="name"),
    order: Optional[str] = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_classes(
        store,
        academic_year=academic_year,
        search=search,
        sort_by=sort_by,
        order=order,
    )


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_class(store, body)
    if result is None:
        raise HTTPException(
            status_code=400, detail="Class with same name, section, and academic year already exists"
        )
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_class(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: str,
    body: ClassUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_class(store, class_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(
    class_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_class(store, class_id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{class_id}/students", response_model=List[StudentResponse])
def list_students_by_class(
    class_id: str,
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: Optional[str] = Query(default="roll_number"),
    order: Optional[str] = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store),
):
    # Verify class exists
    if core.get_class(store, class_id) is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.get_students_by_class(
        store,
        class_id=class_id,
        is_active=is_active,
        search=search,
        sort_by=sort_by,
        order=order,
    )


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    class_id: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: Optional[str] = Query(default="roll_number"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_students(
        store,
        class_id=class_id,
        is_active=is_active,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Verify class exists
    if core.get_class(store, body.class_id) is None:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.create_student(store, body)
    if result is None:
        raise HTTPException(
            status_code=400, detail="Student with same roll number already exists in this class"
        )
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
    if result == "duplicate":
        raise HTTPException(
            status_code=400, detail="Student with same roll number already exists in this class"
        )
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


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    class_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="date"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(
        store,
        class_id=class_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(
    body: AttendanceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Verify class exists
    if core.get_class(store, body.class_id) is None:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.create_attendance(store, body)
    if result == "duplicate":
        raise HTTPException(
            status_code=400, detail="Attendance for this class and date already exists"
        )
    if result == "future_date":
        raise HTTPException(status_code=400, detail="Cannot submit attendance for future date")
    if result == "invalid_students":
        raise HTTPException(status_code=400, detail="Some students do not belong to this class")
    return result


@router.get("/attendance/{class_id}/{date}", response_model=AttendanceResponse)
def get_attendance_by_class_date(
    class_id: str,
    date: date,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_attendance_by_class_date(store, class_id, date)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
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
    body: AttendanceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_attendance(store, attendance_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if result == "not_editable":
        raise HTTPException(
            status_code=400, detail="Attendance record is outside the 7-day edit window"
        )
    if result == "invalid_students":
        raise HTTPException(status_code=400, detail="Some students do not belong to this class")
    return result


# Draft endpoints
@router.get("/attendance/{class_id}/draft", response_model=AttendanceDraftResponse)
def get_attendance_draft(
    class_id: str,
    date: date = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    # Verify class exists
    if core.get_class(store, class_id) is None:
        raise HTTPException(status_code=404, detail="Class not found")
    result = core.get_attendance_draft(store, class_id, date)
    if result is None:
        raise HTTPException(status_code=404, detail="Draft not found")
    return result


@router.post("/attendance/{class_id}/draft", response_model=AttendanceDraftResponse, status_code=201)
def save_attendance_draft(
    class_id: str,
    body: AttendanceDraftCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Verify class exists
    if core.get_class(store, class_id) is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return core.save_attendance_draft(store, class_id, body)


# Audit endpoints
@router.get("/audit/attendance/{attendance_id}", response_model=List[AuditLogResponse])
def get_attendance_audit_logs(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    # Verify attendance exists
    if core.get_attendance(store, attendance_id) is None:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return core.get_attendance_audit_logs(store, attendance_id)


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, date_from=date_from, date_to=date_to)