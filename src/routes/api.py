from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    LoginRequest, LoginResponse, AttendanceListResponse, AttendanceSummary,
    AttendanceTrends, ReportRequest, ReportResponse, NotificationPreferences,
    NotificationPreferencesRequest, ImportRequest, ImportResponse, ImportJob
)
from src.services import core

router = APIRouter()

@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_parent(store, body.access_code)

@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, this would invalidate the JWT token
    # For now, we just return success
    return

@router.get("/students/{id}/attendance", response_model=AttendanceListResponse)
def get_student_attendance(
    id: str,
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_student_attendance(
        store, id, start_date, end_date, status, page, page_size
    )

@router.get("/students/{id}/attendance/summary", response_model=AttendanceSummary)
def get_attendance_summary(
    id: str,
    period: str = Query(default="current_month"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, id, period)

@router.get("/students/{id}/attendance/trends", response_model=AttendanceTrends)
def get_attendance_trends(
    id: str,
    weeks: int = Query(default=12, ge=4, le=52),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_trends(store, id, weeks)

@router.post("/students/{id}/reports", response_model=ReportResponse, status_code=201)
def generate_report(
    id: str,
    body: ReportRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.generate_report(store, id, body)

@router.get("/notifications/preferences", response_model=NotificationPreferences)
def get_notification_preferences(store: dict[str, Any] = Depends(get_store)):
    # In a real implementation, we would get the student_id from the JWT token
    # For demo purposes, use the first student
    students = list(store["students"].values())
    if not students:
        raise HTTPException(status_code=404, detail="No students found")
    student_id = students[0]["id"]
    return core.get_notification_preferences(store, student_id)

@router.put("/notifications/preferences", response_model=NotificationPreferences)
def update_notification_preferences(
    body: NotificationPreferencesRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # In a real implementation, we would get the student_id from the JWT token
    # For demo purposes, use the first student
    students = list(store["students"].values())
    if not students:
        raise HTTPException(status_code=404, detail="No students found")
    student_id = students[0]["id"]
    return core.update_notification_preferences(store, student_id, body)

@router.post("/admin/imports", response_model=ImportResponse, status_code=201)
def import_attendance_data(
    file: UploadFile = File(...),
    import_strategy: str = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.import_attendance_data(store, file, import_strategy)

@router.get("/admin/imports/{id}", response_model=ImportJob)
def get_import_status(id: str, store: dict[str, Any] = Depends(get_store)):
    return core.get_import_status(store, id)