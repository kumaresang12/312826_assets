from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body)

# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    user_id: Optional[str] = Query(None),
    date_range: Optional[str] = Query(None, regex="^(today|week|month)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, user_id, date_range)

# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    teacher_id: Optional[str] = Query(None),
    grade: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, teacher_id, grade, search, page, page_size)

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: CreateClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_data = core.get_class(store, id)
    if not class_data:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_data

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(id: str, body: UpdateClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_data = core.update_class(store, id, body)
    if not class_data:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_data

@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_class(store, id):
        raise HTTPException(status_code=404, detail="Class not found")

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    class_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    grade: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(active|inactive)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, class_id, search, grade, status, page, page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: CreateStudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student_data = core.get_student(store, id)
    if not student_data:
        raise HTTPException(status_code=404, detail="Student not found")
    return student_data

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: UpdateStudentRequest, store: dict[str, Any] = Depends(get_store)):
    student_data = core.update_student(store, id, body)
    if not student_data:
        raise HTTPException(status_code=404, detail="Student not found")
    return student_data

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")

# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None, regex="^(present|absent|late)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(store, class_id, student_id, date_from, date_to, status, page, page_size)

@router.post("/attendance", response_model=AttendanceListResponse, status_code=201)
def mark_attendance(body: MarkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body)

# Reports endpoints
@router.get("/reports/attendance-summary")
def get_attendance_summary(
    class_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    format: str = Query(default="json", regex="^(json|csv)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, class_id, date_from, date_to, format)

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[str] = Query(None, regex="^(teacher|admin)$"),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role, search, page, page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user_data = core.get_user(store, id)
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
    return user_data

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user_data = core.update_user(store, id, body)
    if not user_data:
        raise HTTPException(status_code=404, detail="User not found")
    return user_data

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")