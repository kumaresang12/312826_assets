from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import (
    LoginRequest, AuthResponse, DashboardStats,
    ClassRequest, ClassResponse, StudentRequest, StudentResponse, StudentListResponse,
    AttendanceRequest, AttendanceResponse, ReportResponse,
    UserRequest, UserResponse, SettingsRequest, SettingsResponse
)
from src.services import core

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body.email, body.password)

# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    class_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, class_id)

@router.get("/dashboard/recent-attendance", response_model=List[AttendanceResponse])
def get_recent_attendance(
    limit: int = Query(10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_attendance(store, limit)

# Class endpoints
@router.get("/classes", response_model=List[ClassResponse])
def get_classes(store: dict[str, Any] = Depends(get_store)):
    return core.get_classes(store)

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{class_id}", response_model=ClassResponse)
def get_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_class(store, class_id)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result

@router.put("/classes/{class_id}", response_model=ClassResponse)
def update_class(class_id: str, body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_class(store, class_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Class not found")
    return result

@router.delete("/classes/{class_id}", status_code=204)
def delete_class(class_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_class(store, class_id):
        raise HTTPException(status_code=404, detail="Class not found")
    return Response(status_code=204)

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    search: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search, class_id, status, sort_by, order, page, page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_student(store, student_id)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(student_id: str, body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_student(store, student_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Student not found")
    return result

@router.delete("/students/{student_id}", status_code=204)
def delete_student(student_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    return Response(status_code=204)

@router.get("/students/{student_id}/attendance", response_model=List[AttendanceResponse])
def get_student_attendance(
    student_id: str,
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    limit: int = Query(30, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_student_attendance(store, student_id, start_date, end_date, limit)

# Attendance endpoints
@router.get("/attendance", response_model=List[AttendanceResponse])
def get_attendance(
    class_id: Optional[str] = Query(None),
    date: Optional[date] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance(store, class_id, date, start_date, end_date)

@router.post("/attendance", response_model=List[AttendanceResponse], status_code=201)
def mark_attendance(body: AttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body)

# Report endpoints
@router.get("/reports/attendance", response_model=ReportResponse)
def get_attendance_report(
    class_id: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    report_type: str = Query("summary"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_report(store, class_id, start_date, end_date, report_type)

@router.get("/reports/attendance/export")
def export_attendance_report(
    class_id: Optional[str] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    format: str = Query("csv"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.export_attendance_report(store, class_id, start_date, end_date, format)

# User endpoints
@router.get("/users", response_model=List[UserResponse])
def get_users(store: dict[str, Any] = Depends(get_store)):
    return core.get_users(store)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result

@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, user_id):
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)

# Settings endpoints
@router.get("/settings", response_model=SettingsResponse)
def get_settings(store: dict[str, Any] = Depends(get_store)):
    return core.get_settings(store)

@router.put("/settings", response_model=SettingsResponse)
def update_settings(body: SettingsRequest, store: dict[str, Any] = Depends(get_store)):
    return core.update_settings(store, body)