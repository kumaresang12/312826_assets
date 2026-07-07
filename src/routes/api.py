from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    AttendanceCheckinRequest, AttendanceRecordRequest, AttendanceRecordResponse,
    AttendanceRecordsResponse, StudentRequest, StudentResponse, StudentsResponse,
    ClassRequest, ClassResponse, ClassesResponse, QRCodeResponse,
    AttendanceReportResponse
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Attendance endpoints
@router.post("/attendance/checkin", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_checkin(body: AttendanceCheckinRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_attendance_checkin(store, body)

@router.get("/attendance", response_model=AttendanceRecordsResponse)
def get_attendance_records(
    student_id: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, student_id=student_id, class_id=class_id, status=status,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.get("/attendance/{id}", response_model=AttendanceRecordResponse)
def get_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceRecordResponse)
def update_attendance_record(id: str, body: AttendanceRecordRequest, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

# Student endpoints
@router.get("/students", response_model=StudentsResponse)
def get_students(
    search: Optional[str] = Query(None, max_length=100),
    status: Optional[str] = Query(None),
    sort_by: str = Query("name", regex="^(name|student_number|created_at)$"),
    order: str = Query("asc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, search=search, status=status, sort_by=sort_by, 
        order=order, page=page, page_size=page_size
    )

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
@router.get("/classes", response_model=ClassesResponse)
def get_classes(
    search: Optional[str] = Query(None, max_length=100),
    instructor_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("start_time", regex="^(name|start_time|created_at)$"),
    order: str = Query("asc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(
        store, search=search, instructor_id=instructor_id, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_record = core.get_class(store, id)
    if not class_record:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_record

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(id: str, body: ClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_record = core.update_class(store, id, body)
    if not class_record:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_record

@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")

@router.post("/classes/{id}/qr-code", response_model=QRCodeResponse)
def generate_class_qr_code(id: str, store: dict[str, Any] = Depends(get_store)):
    qr_data = core.generate_class_qr_code(store, id)
    if not qr_data:
        raise HTTPException(status_code=404, detail="Class not found")
    return qr_data

# Reports endpoint
@router.get("/reports/attendance-summary", response_model=AttendanceReportResponse)
def get_attendance_summary_report(
    student_id: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    format: str = Query("json", regex="^(json|csv)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary_report(
        store, student_id=student_id, class_id=class_id,
        date_from=date_from, date_to=date_to, format=format
    )