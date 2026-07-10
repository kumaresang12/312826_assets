from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth Routes
@router.post("/auth/login", response_model=AuthResponse)
async def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_user(store, body)

@router.get("/auth/me", response_model=User)
async def get_current_user(store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would decode JWT token
    # For demo purposes, return the first admin user
    return core.get_current_user(store)

# Student Routes
@router.get("/students", response_model=StudentList)
async def get_students(
    search: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, search, grade_level, class_id, status, page, page_size)

@router.post("/students", response_model=Student, status_code=201)
async def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=Student)
async def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=Student)
async def update_student(id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
async def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")

# Class Routes
@router.get("/classes", response_model=ClassList)
async def get_classes(
    search: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    academic_year: Optional[str] = Query(None),
    teacher_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, search, grade_level, academic_year, teacher_id, page, page_size)

@router.post("/classes", response_model=Class, status_code=201)
async def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassWithRoster)
async def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_data = core.get_class_with_roster(store, id)
    if not class_data:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_data

@router.put("/classes/{id}", response_model=Class)
async def update_class(id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    class_data = core.update_class(store, id, body)
    if not class_data:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_data

@router.post("/classes/{id}/students", response_model=ClassRoster, status_code=201)
async def add_student_to_class(id: str, body: AddStudentRequest, store: dict[str, Any] = Depends(get_store)):
    roster = core.add_student_to_class(store, id, body.student_id)
    if not roster:
        raise HTTPException(status_code=404, detail="Class or student not found")
    return roster

# Attendance Routes
@router.get("/attendance", response_model=AttendanceList)
async def get_attendance_records(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date: Optional[date] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(store, class_id, student_id, date, date_from, date_to, status, page, page_size)

@router.post("/attendance", response_model=Attendance, status_code=201)
async def mark_attendance(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body)

@router.post("/attendance/bulk", response_model=BulkAttendanceResponse, status_code=201)
async def bulk_mark_attendance(body: BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_mark_attendance(store, body.records)

@router.put("/attendance/{id}", response_model=Attendance)
async def update_attendance(id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    attendance = core.update_attendance(store, id, body)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance

# Report Routes
@router.get("/reports/daily", response_model=DailyReport)
async def get_daily_report(
    date: date = Query(...),
    class_id: Optional[str] = Query(None),
    grade_level: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_daily_report(store, date, class_id, grade_level)

@router.get("/reports/student/{student_id}", response_model=StudentReport)
async def get_student_report(
    student_id: str,
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    report = core.get_student_report(store, student_id, date_from, date_to)
    if not report:
        raise HTTPException(status_code=404, detail="Student not found")
    return report