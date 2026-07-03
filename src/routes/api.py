from typing import Any, List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    StudentRequest, StudentResponse, StudentsListResponse,
    AttendanceRequest, AttendanceResponse, AttendanceListResponse,
    DisputeRequest, DisputeResponse, DisputesListResponse, DisputeStatusUpdate,
    NotificationPreferenceRequest, NotificationPreferenceResponse, NotificationPreferencesListResponse
)
from src.services import core

router = APIRouter()

# Student endpoints
@router.get("/students", response_model=StudentsListResponse)
def get_students(
    school_id: Optional[str] = Query(None),
    grade: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, school_id, grade, status, search, page, page_size)

@router.post("/students", response_model=StudentResponse, status_code=201)
def create_student(
    body: StudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_student(store, body)

@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.get_student(store, student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: str,
    body: StudentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    student = core.update_student(store, student_id, body)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student

@router.get("/students/{student_id}/attendance", response_model=AttendanceListResponse)
def get_student_attendance(
    student_id: str,
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify student exists
    if not core.get_student(store, student_id):
        raise HTTPException(status_code=404, detail="Student not found")
    
    return core.get_student_attendance(store, student_id, start_date, end_date, status, page, page_size)

# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance(
    school_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance(store, school_id, student_id, date, status, page, page_size)

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance(
    body: AttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_attendance(store, body)

@router.get("/attendance/{attendance_id}", response_model=AttendanceResponse)
def get_attendance_record(
    attendance_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    attendance = core.get_attendance_record(store, attendance_id)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance

@router.put("/attendance/{attendance_id}", response_model=AttendanceResponse)
def update_attendance(
    attendance_id: str,
    body: AttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    attendance = core.update_attendance(store, attendance_id, body)
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return attendance

# Dispute endpoints
@router.get("/disputes", response_model=DisputesListResponse)
def get_disputes(
    student_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disputes(store, student_id, status, page, page_size)

@router.post("/disputes", response_model=DisputeResponse, status_code=201)
def create_dispute(
    body: DisputeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_dispute(store, body)

@router.get("/disputes/{dispute_id}", response_model=DisputeResponse)
def get_dispute(
    dispute_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    dispute = core.get_dispute(store, dispute_id)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
    return dispute

@router.put("/disputes/{dispute_id}", response_model=DisputeResponse)
def update_dispute_status(
    dispute_id: str,
    body: DisputeStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    dispute = core.update_dispute_status(store, dispute_id, body.status, body.resolution_notes)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")
    return dispute

# Notification preference endpoints
@router.get("/notification-preferences", response_model=NotificationPreferencesListResponse)
def get_notification_preferences(
    student_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notification_preferences(store, student_id, page, page_size)

@router.post("/notification-preferences", response_model=NotificationPreferenceResponse, status_code=201)
def create_notification_preference(
    body: NotificationPreferenceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_notification_preference(store, body)

@router.get("/notification-preferences/{preference_id}", response_model=NotificationPreferenceResponse)
def get_notification_preference(
    preference_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    preference = core.get_notification_preference(store, preference_id)
    if not preference:
        raise HTTPException(status_code=404, detail="Notification preference not found")
    return preference

@router.put("/notification-preferences/{preference_id}", response_model=NotificationPreferenceResponse)
def update_notification_preference(
    preference_id: str,
    body: NotificationPreferenceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    preference = core.update_notification_preference(store, preference_id, body)
    if not preference:
        raise HTTPException(status_code=404, detail="Notification preference not found")
    return preference

@router.delete("/notification-preferences/{preference_id}", status_code=204)
def delete_notification_preference(
    preference_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_notification_preference(store, preference_id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification preference not found")