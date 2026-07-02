from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    DashboardStatsResponse, ClassCreateRequest, ClassUpdateRequest, ClassResponse,
    ClassListResponse, StudentCreateRequest, StudentUpdateRequest, StudentResponse,
    StudentListResponse, AttendanceMarkRequest, AttendanceMarkResponse,
    AttendanceUpdateRequest, AttendanceResponse, AttendanceListResponse,
    ClassAttendanceResponse, StudentAttendanceResponse, NotificationListResponse
)
from src.services import core

router = APIRouter()

# Dashboard
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    campus_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, campus_id=campus_id, date_from=date_from, date_to=date_to)

# Classes
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    campus_id: Optional[str] = Query(None),
    teacher_id: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store, campus_id=campus_id, teacher_id=teacher_id, 
        grade_level=grade_level, page=page, page_size=page_size
    )

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(
    body: ClassCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_class(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(
    id: str,
    body: ClassUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_class(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result

@router.delete("/classes/{id}", status_code=204)
def delete_class(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_class(store, id):
        raise HTTPException(status_code=404, detail="Class not found")

@router.get("/classes/{id}/attendance", response_model=ClassAttendanceResponse)
def get_class_attendance(
    id: str,
    date: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_class_attendance(store, id, date)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result

@router.post("/classes/{id}/attendance", response_model=AttendanceMarkResponse, status_code=201)
def mark_class_attendance(
    id: str,
    body: AttendanceMarkRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.mark_class_attendance(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result

# Students
@router.get("/students", response_model=StudentListResponse)
def get_students(
    campus_id: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, campus_id=campus_id, class_id=class_id, grade_level=grade_level,
        search=search, status=status, page=page, page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(
    id: str,
    body: StudentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_student(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.delete("/students/{id}", status_code=204)
def delete_student(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")

@router.get("/students/{id}/attendance", response_model=StudentAttendanceResponse)
def get_student_attendance(
    id: str,
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_student_attendance(store, id, date_from=date_from, date_to=date_to, status=status)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

# Attendance
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    campus_id: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, campus_id=campus_id, class_id=class_id, student_id=student_id,
        date_from=date_from, date_to=date_to, status=status, page=page, page_size=page_size
    )

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance(
    id: str,
    body: AttendanceUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_attendance(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result

# Notifications
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    student_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(
        store, student_id=student_id, type=type, status=status, page=page, page_size=page_size
    )