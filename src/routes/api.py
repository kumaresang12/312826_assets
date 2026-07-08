from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    StudentRequest, StudentResponse, StudentUpdate, StudentListResponse,
    ClassRequest, ClassResponse, ClassUpdate, ClassListResponse,
    AttendanceRequest, AttendanceResponse, AttendanceUpdate, AttendanceListResponse,
    CheckInRequest, CheckInResponse, ClassRosterResponse, AttendanceReportResponse
)
from src.services import core

router = APIRouter()

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    class_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, class_id=class_id, status=status, search=search, page=page, page_size=page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentRequest, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_student(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")

# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    teacher_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, teacher_id=teacher_id, search=search, page=page, page_size=page_size)

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(id: str, body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.get("/classes/{id}/roster", response_model=ClassRosterResponse)
def get_class_roster(
    id: str,
    date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    roster = core.get_class_roster(store, id, date)
    if not roster:
        raise HTTPException(status_code=404, detail="Class not found")
    return roster

# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    class_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, class_id=class_id, student_id=student_id, 
        date_from=date_from, date_to=date_to, status=status,
        page=page, page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(body: AttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_attendance_record(store, body)

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance_record(id: str, body: AttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    attendance = core.update_attendance_record(store, id, body)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance

# Check-in endpoint
@router.post("/check-in", response_model=CheckInResponse, status_code=201)
def student_check_in(body: CheckInRequest, store: dict[str, Any] = Depends(get_store)):
    return core.student_check_in(store, body)

# Reports endpoint
@router.get("/reports/attendance", response_model=AttendanceReportResponse)
def get_attendance_report(
    class_id: Optional[str] = Query(default=None),
    date_from: date = Query(),
    date_to: date = Query(),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_report(store, class_id=class_id, date_from=date_from, date_to=date_to, format=format)