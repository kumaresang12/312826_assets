from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import date

from src.database import get_store
from src.services import core
from src.schemas import (
    StudentCreate, StudentUpdate, StudentResponse, StudentListResponse,
    AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecordResponse,
    AttendanceListResponse, AttendanceRecordListResponse,
    AttendanceDisputeCreate, AttendanceDisputeUpdate, AttendanceDisputeResponse,
    DisputeListResponse,
    NotificationResponse, NotificationListResponse,
    NotificationPreferencesUpdate, NotificationPreferencesResponse
)

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    school_id: Optional[str] = Query(default=None),
    grade_level: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(
        store, school_id=school_id, grade_level=grade_level,
        status=status, search=search, page=page, page_size=page_size
    )

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(body: StudentCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_student(store, body)

@router.get("/students/{id}", response_model=StudentResponse)
def get_student(id: str, store: dict[str, Any] = Depends(get_store)):
    student = core.get_student(store, id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{id}", response_model=StudentResponse)
def update_student(id: str, body: StudentUpdate, store: dict[str, Any] = Depends(get_store)):
    student = core.update_student(store, id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.get("/students/{id}/attendance", response_model=AttendanceListResponse)
def get_student_attendance(
    id: str,
    start_date: Optional[date] = Query(default=None),
    end_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify student exists
    if not core.get_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")
    
    return core.get_student_attendance(
        store, id, start_date=start_date, end_date=end_date,
        page=page, page_size=page_size
    )

# Attendance endpoints
@router.get("/attendance", response_model=AttendanceRecordListResponse)
def get_attendance_records(
    school_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    date: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, school_id=school_id, student_id=student_id,
        date=date, status=status, page=page, page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(body: AttendanceRecordCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_attendance_record(store, body)

@router.get("/attendance/{id}", response_model=AttendanceRecordResponse)
def get_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceRecordResponse)
def update_attendance_record(id: str, body: AttendanceRecordUpdate, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

# Dispute endpoints
@router.get("/disputes", response_model=DisputeListResponse)
def get_disputes(
    school_id: Optional[str] = Query(default=None),
    student_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disputes(
        store, school_id=school_id, student_id=student_id,
        status=status, page=page, page_size=page_size
    )

@router.post("/disputes", response_model=AttendanceDisputeResponse, status_code=201)
def create_dispute(body: AttendanceDisputeCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_dispute(store, body)

@router.get("/disputes/{id}", response_model=AttendanceDisputeResponse)
def get_dispute(id: str, store: dict[str, Any] = Depends(get_store)):
    dispute = core.get_dispute(store, id)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
    return dispute

@router.put("/disputes/{id}", response_model=AttendanceDisputeResponse)
def update_dispute(id: str, body: AttendanceDisputeUpdate, store: dict[str, Any] = Depends(get_store)):
    dispute = core.update_dispute(store, id, body)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
    return dispute

# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def get_notifications(
    student_id: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(
        store, student_id=student_id, type=type,
        status=status, channel=channel, page=page, page_size=page_size
    )

@router.get("/notifications/{id}", response_model=NotificationResponse)
def get_notification(id: str, store: dict[str, Any] = Depends(get_store)):
    notification = core.get_notification(store, id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification

# Notification preferences endpoints
@router.get("/preferences/{student_id}", response_model=NotificationPreferencesResponse)
def get_notification_preferences(student_id: str, store: dict[str, Any] = Depends(get_store)):
    preferences = core.get_notification_preferences(store, student_id)
    if not preferences:
        raise HTTPException(status_code=404, detail="Student not found")
    return preferences

@router.put("/preferences/{student_id}", response_model=NotificationPreferencesResponse)
def update_notification_preferences(
    student_id: str, 
    body: NotificationPreferencesUpdate, 
    store: dict[str, Any] = Depends(get_store)
):
    preferences = core.update_notification_preferences(store, student_id, body)
    if not preferences:
        raise HTTPException(status_code=404, detail="Student not found")
    return preferences