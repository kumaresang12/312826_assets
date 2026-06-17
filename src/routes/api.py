from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    UserCreateRequest, UserUpdateRequest, UserResponse, UserListResponse,
    StudentCreateRequest, StudentUpdateRequest, StudentResponse, StudentListResponse,
    ClassCreateRequest, ClassUpdateRequest, ClassResponse, ClassListResponse,
    AttendanceCreateRequest, AttendanceUpdateRequest, AttendanceResponse, AttendanceListResponse,
    BulkAttendanceCreateRequest, BulkAttendanceResponse,
    DashboardSummaryResponse, AttendanceTrendsResponse
)
from src.services import core

router = APIRouter()


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_users(store, search=search, role=role, status=status,
                           sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, user_id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def list_students(
    search: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_students(store, search=search, grade_level=grade_level, status=status,
                              sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return None


# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def list_classes(
    search: Optional[str] = Query(default=None),
    teacher_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_classes(store, search=search, teacher_id=teacher_id, grade_level=grade_level,
                             sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_class(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Teacher not found or not a teacher role")
    return result


@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    cls = core.get_class(store, class_id)
    if not cls:
        raise HTTPException(status_code=404, detail="Class not found")
    return cls


@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(class_id: str, body: ClassUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_class(store, class_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Class or teacher not found")
    return result


@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_class(store, class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return None


@router.get("/classes/{class_id}/students", response_model=StudentListResponse)
def list_class_students(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_class_students(store, class_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Class not found")
    return result


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_attendance_records(store, class_id=class_id, student_id=student_id,
                                        date=date, date_from=date_from, date_to=date_to,
                                        status=status, sort_by=sort_by, order=order,
                                        page=page, page_size=page_size)


@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(body: AttendanceCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_attendance_record(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid student_id, class_id, or duplicate record")
    return result


@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
def create_bulk_attendance(body: BulkAttendanceCreateRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.create_bulk_attendance(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Invalid class_id or student_ids")
    return result


@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, attendance_id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance_record(attendance_id: str, body: AttendanceUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance_record(store, attendance_id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.delete("/attendance/{attendance_id}", status_code=204)
def delete_attendance_record(attendance_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_attendance_record(store, attendance_id):
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return None


# Dashboard endpoints
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store, date=date)


@router.get("/dashboard/attendance-trends", response_model=AttendanceTrendsResponse)
def get_attendance_trends(
    date_from: date = Query(...),
    date_to: date = Query(...),
    class_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_trends(store, date_from=date_from, date_to=date_to, class_id=class_id)