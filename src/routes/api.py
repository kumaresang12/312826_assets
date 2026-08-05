from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src import schemas
from src.services import core

router = APIRouter()

# Auth endpoints
@router.post("/auth/login", response_model=schemas.LoginResponse)
def login_user(body: schemas.LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.login_user(store, body.email, body.password)

# Dashboard endpoints
@router.get("/dashboard/stats", response_model=schemas.DashboardStats)
def get_dashboard_stats(
    class_id: Optional[str] = Query(None),
    date: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, class_id, date)

@router.get("/dashboard/trends", response_model=schemas.AttendanceTrends)
def get_attendance_trends(
    class_id: Optional[str] = Query(None),
    days: int = Query(30, ge=1, le=90),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_trends(store, class_id, days)

# Classes endpoints
@router.get("/classes", response_model=List[schemas.ClassResponse])
def get_classes(
    search: Optional[str] = Query(None),
    grade: Optional[str] = Query(None),
    teacher_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, search, grade, teacher_id)

@router.post("/classes", response_model=schemas.ClassResponse, status_code=201)
def create_class(body: schemas.ClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=schemas.ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=schemas.ClassResponse)
def update_class(id: str, body: schemas.ClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")

# Students endpoints
@router.get("/students", response_model=schemas.StudentListResponse)
def get_students(
    search: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    grade: Optional[str] = Query(None),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search, class_id, grade, sort_by, order, page, page_size)

@router.post("/students", response_model=schemas.StudentResponse, status_code=201)
def create_student(body: schemas.StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=schemas.StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=schemas.StudentResponse)
def update_student(id: str, body: schemas.StudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")

# Attendance endpoints
@router.get("/attendance", response_model=schemas.AttendanceListResponse)
def get_attendance_records(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(store, class_id, student_id, date_from, date_to, status, page, page_size)

@router.post("/attendance", response_model=schemas.AttendanceResponse, status_code=201)
def mark_attendance(body: schemas.AttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body)

@router.put("/attendance/{id}", response_model=schemas.AttendanceRecordResponse)
def update_attendance(id: str, body: schemas.AttendanceUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance(store, id, body.status, body.notes)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

# Reports endpoints
@router.get("/reports/attendance-summary", response_model=schemas.AttendanceReport)
def get_attendance_summary(
    class_id: Optional[str] = Query(None),
    date_from: date = Query(...),
    date_to: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, class_id, date_from, date_to)

@router.post("/reports/export")
def export_attendance_report(body: schemas.ExportRequest, store: dict[str, Any] = Depends(get_store)):
    return core.export_attendance_report(store, body.format, body.class_id, body.date_from, body.date_to)

# Users endpoints
@router.get("/users", response_model=List[schemas.UserResponse])
def get_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, search, role)

@router.post("/users", response_model=schemas.UserResponse, status_code=201)
def create_user(body: schemas.UserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.put("/users/{id}", response_model=schemas.UserResponse)
def update_user(id: str, body: schemas.UserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")