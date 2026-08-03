from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Auth endpoints
@router.post("/auth/login", response_model=AuthResponse)
def login_user(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    return core.authenticate_user(store, body.email, body.password)

# User endpoints
@router.get("/users", response_model=UserListResponse)
def get_users(
    role: Optional[Literal["Admin", "Teacher", "Viewer"]] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(store, role=role, search=search, page=page, page_size=page_size)

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(id: str, store: dict[str, Any] = Depends(get_store)):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")

# Class endpoints
@router.get("/classes", response_model=ClassListResponse)
def get_classes(
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_classes(store, search=search, page=page, page_size=page_size)

@router.post("/classes", response_model=ClassResponse, status_code=201)
def create_class(body: ClassCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_class(store, body)

@router.get("/classes/{id}", response_model=ClassResponse)
def get_class(id: str, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.get_class(store, id)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.put("/classes/{id}", response_model=ClassResponse)
def update_class(id: str, body: ClassUpdate, store: dict[str, Any] = Depends(get_store)):
    class_obj = core.update_class(store, id, body)
    if not class_obj:
        raise HTTPException(status_code=404, detail="Class not found")
    return class_obj

@router.delete("/classes/{id}", status_code=204)
def delete_class(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_class(store, id):
        raise HTTPException(status_code=404, detail="Class not found")

# Student endpoints
@router.get("/students", response_model=StudentListResponse)
def get_students(
    class_id: Optional[str] = None,
    section: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_students(store, class_id=class_id, section=section, search=search, page=page, page_size=page_size)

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

@router.delete("/students/{id}", status_code=204)
def delete_student(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_student(store, id):
        raise HTTPException(status_code=404, detail="Student not found")

# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def get_attendance_records(
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    status: Optional[Literal["Present", "Absent", "Leave", "Sick Leave", "Half-day"]] = None,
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
def create_attendance_record(body: AttendanceCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_attendance_record(store, body)

@router.get("/attendance/{id}", response_model=AttendanceResponse)
def get_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance_record(id: str, body: AttendanceUpdate, store: dict[str, Any] = Depends(get_store)):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.delete("/attendance/{id}", status_code=204)
def delete_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    if not core.delete_attendance_record(store, id):
        raise HTTPException(status_code=404, detail="Attendance record not found")

@router.post("/attendance/bulk", response_model=BulkUploadResponse, status_code=201)
def bulk_upload_attendance(file: UploadFile = File(...), store: dict[str, Any] = Depends(get_store)):
    return core.bulk_upload_attendance(store, file)

# Reports endpoints
@router.get("/reports/dashboard", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)

@router.get("/reports/attendance-summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    class_id: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    format: Literal["json", "csv", "pdf"] = "json",
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, class_id=class_id, date_from=date_from, date_to=date_to, format=format)