from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

@router.get("/health")
async def get_health_check():
    return {"status": "healthy"}

# Users
@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, department_id=department_id, status=status, page=page, page_size=page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_user(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return Response(status_code=204)

# Departments
@router.get("/departments", response_model=DepartmentListResponse)
def get_departments(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_departments(store, page=page, page_size=page_size)

@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: CreateDepartmentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_department(store, body)

@router.get("/departments/{id}", response_model=DepartmentResponse)
def get_department(id: str, store: dict[str, Any] = Depends(get_store)):
    department = core.get_department(store, id)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(id: str, body: UpdateDepartmentRequest, store: dict[str, Any] = Depends(get_store)):
    department = core.update_department(store, id, body)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

@router.delete("/departments/{id}", status_code=204)
def delete_department(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_department(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Department not found")
    return Response(status_code=204)

# Classes
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    department_id: Optional[str] = Query(None),
    teacher_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, department_id=department_id, teacher_id=teacher_id, status=status, page=page, page_size=page_size)

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: CreateClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(id: str, body: UpdateClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")
    return Response(status_code=204)

# Sessions
@router.get("/sessions", response_model=SessionListResponse)
def get_sessions(
    class_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sessions(store, class_id=class_id, status=status, date_from=date_from, date_to=date_to, page=page, page_size=page_size)

@router.post("/sessions", response_model=SessionResponse, status_code=201)
def create_session(body: CreateSessionRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_session(store, body)

@router.get("/sessions/{id}", response_model=SessionResponse)
def get_session(id: str, store: dict[str, Any] = Depends(get_store)):
    session = core.get_session(store, id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.put("/sessions/{id}", response_model=SessionResponse)
def update_session(id: str, body: UpdateSessionRequest, store: dict[str, Any] = Depends(get_store)):
    session = core.update_session(store, id, body)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.post("/sessions/{id}/start", response_model=SessionResponse)
def start_session(id: str, store: dict[str, Any] = Depends(get_store)):
    session = core.start_session(store, id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.post("/sessions/{id}/end", response_model=SessionResponse)
def end_session(id: str, store: dict[str, Any] = Depends(get_store)):
    session = core.end_session(store, id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.get("/sessions/{id}/qr-code", response_model=QRCodeResponse)
def get_session_qr_code(id: str, store: dict[str, Any] = Depends(get_store)):
    qr_data = core.get_session_qr_code(store, id)
    if not qr_data:
        raise HTTPException(status_code=404, detail="Session not found")
    return qr_data

# Attendance
@router.post("/attendance/mark-qr", response_model=AttendanceResponse)
def mark_attendance_qr(body: MarkAttendanceQRRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance_qr(store, body.qr_code, body.user_id)

@router.post("/attendance/mark-gps", response_model=AttendanceResponse)
def mark_attendance_gps(body: MarkAttendanceGPSRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance_gps(store, body.session_id, body.user_id, body.latitude, body.longitude, body.accuracy)

@router.post("/attendance/mark-manual", response_model=AttendanceResponse)
def mark_attendance_manual(body: MarkAttendanceManualRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance_manual(store, body.session_id, body.user_id, body.status, body.reason)

@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance(
    session_id: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance(store, session_id=session_id, user_id=user_id, status=status, page=page, page_size=page_size)

# Reports
@router.get("/reports/attendance-summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary_report(
    user_id: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary_report(store, user_id=user_id, class_id=class_id, department_id=department_id, date_from=date_from, date_to=date_to)

@router.get("/reports/class-attendance", response_model=ClassAttendanceResponse)
def get_class_attendance_report(
    class_id: str = Query(...),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_class_attendance_report(store, class_id, date_from=date_from, date_to=date_to)

@router.get("/reports/export")
def export_attendance_report(
    format: str = Query(...),
    report_type: str = Query(...),
    class_id: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.export_attendance_report(store, format, report_type, class_id=class_id, user_id=user_id, date_from=date_from, date_to=date_to)