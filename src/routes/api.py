from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src import schemas
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/login", response_model=schemas.AuthResponse)
def login_user(body: schemas.LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.authenticate_user(store, body.email, body.password)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result

# User endpoints
@router.get("/users", response_model=schemas.UserListResponse)
def get_users(
    role: Optional[str] = Query(None),
    class_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, class_id=class_id, search=search, page=page)

@router.post("/users", response_model=schemas.UserResponse, status_code=201)
def create_user(body: schemas.CreateUserRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=schemas.UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=schemas.UserResponse)
def update_user(id: str, body: schemas.UpdateUserRequest, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Class endpoints
@router.get("/classes", response_model=schemas.ClassListResponse)
def get_classes(
    teacher_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, teacher_id=teacher_id, status=status, page=page, page_size=page_size)

@router.post("/classes", response_model=schemas.ClassResponse, status_code=201)
def create_class(body: schemas.CreateClassRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=schemas.ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_record = core.get_class(store, id)
    if not class_record:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_record

@router.put("/classes/{id}", response_model=schemas.ClassResponse)
def update_class(id: str, body: schemas.UpdateClassRequest, store: dict[str, Any] = Depends(get_store)):
    class_record = core.update_class(store, id, body)
    if not class_record:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_record

@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_class(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Class not found")

@router.get("/classes/{id}/sessions", response_model=schemas.SessionListResponse)
def get_class_sessions(
    id: str,
    status: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_class_sessions(store, id, status=status, date_from=date_from, date_to=date_to)

# Session endpoints
@router.post("/sessions", response_model=schemas.SessionResponse, status_code=201)
def create_session(body: schemas.CreateSessionRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_session(store, body)

@router.get("/sessions/{id}", response_model=schemas.SessionResponse)
def get_session(id: str, store: dict[str, Any] = Depends(get_store)):
    session = core.get_session(store, id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.put("/sessions/{id}", response_model=schemas.SessionResponse)
def update_session(id: str, body: schemas.UpdateSessionRequest, store: dict[str, Any] = Depends(get_store)):
    session = core.update_session(store, id, body)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.post("/sessions/{id}/qr-code", response_model=schemas.QRCodeResponse)
def generate_qr_code(id: str, store: dict[str, Any] = Depends(get_store)):
    qr_code = core.generate_qr_code(store, id)
    if not qr_code:
        raise HTTPException(status_code=404, detail="Session not found")
    return qr_code

@router.get("/sessions/{id}/attendance", response_model=schemas.AttendanceListResponse)
def get_session_attendance(
    id: str,
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_session_attendance(store, id, status=status)

# Attendance endpoints
@router.post("/attendance", response_model=schemas.AttendanceResponse, status_code=201)
def mark_attendance(body: schemas.MarkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.mark_attendance(store, body)

@router.post("/attendance/bulk", response_model=schemas.BulkAttendanceResponse, status_code=201)
def bulk_mark_attendance(body: schemas.BulkAttendanceRequest, store: dict[str, Any] = Depends(get_store)):
    return core.bulk_mark_attendance(store, body)

@router.post("/attendance/qr-scan", response_model=schemas.AttendanceResponse, status_code=201)
def scan_qr_attendance(body: schemas.QRScanRequest, store: dict[str, Any] = Depends(get_store)):
    return core.scan_qr_attendance(store, body)

# Appeal endpoints
@router.get("/appeals", response_model=schemas.AppealListResponse)
def get_appeals(
    student_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_appeals(store, student_id=student_id, status=status, page=page)

@router.post("/appeals", response_model=schemas.AppealResponse, status_code=201)
def create_appeal(body: schemas.CreateAppealRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_appeal(store, body)

@router.put("/appeals/{id}", response_model=schemas.AppealResponse)
def update_appeal(id: str, body: schemas.UpdateAppealRequest, store: dict[str, Any] = Depends(get_store)):
    appeal = core.update_appeal(store, id, body)
    if not appeal:
        raise HTTPException(status_code=404, detail="Appeal not found")
    return appeal

# Reports endpoints
@router.get("/reports/attendance", response_model=schemas.AttendanceReportResponse)
def get_attendance_report(
    class_id: Optional[str] = Query(None),
    student_id: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    format: str = Query("json"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_report(
        store, 
        class_id=class_id, 
        student_id=student_id, 
        date_from=date_from, 
        date_to=date_to, 
        format=format
    )