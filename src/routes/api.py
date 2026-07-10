from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date
from src.database import get_store
from src.schemas import (
    AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceRecordResponse,
    DepartmentCreate, DepartmentUpdate, DepartmentResponse,
    UserCreate, UserUpdate, UserResponse,
    PaginatedAttendanceResponse, PaginatedUsersResponse,
    ApprovalRequest, BulkApproveRequest, BulkApproveResponse,
    AttendanceSummaryResponse
)
from src.services import core

router = APIRouter()

# Attendance endpoints
@router.get("/attendance", response_model=PaginatedAttendanceResponse)
def get_attendance_records(
    user_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    approval_status: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, user_id=user_id, status=status, date_from=date_from,
        date_to=date_to, approval_status=approval_status, 
        department_id=department_id, page=page, page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceRecordResponse, status_code=201)
def create_attendance_record(
    body: AttendanceRecordCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_attendance_record(store, body)

@router.get("/attendance/{id}", response_model=AttendanceRecordResponse)
def get_attendance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceRecordResponse)
def update_attendance_record(
    id: str,
    body: AttendanceRecordUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.delete("/attendance/{id}", status_code=204)
def delete_attendance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_attendance_record(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Attendance record not found")

@router.post("/attendance/{id}/approve", response_model=AttendanceRecordResponse)
def approve_attendance_record(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.approve_attendance_record(store, id, "system-approver", body.comments)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.post("/attendance/bulk-approve", response_model=BulkApproveResponse)
def bulk_approve_attendance(
    body: BulkApproveRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.bulk_approve_attendance(store, body.record_ids, "system-approver", body.comments)

# Department endpoints
@router.get("/departments", response_model=List[DepartmentResponse])
def get_departments(store: dict[str, Any] = Depends(get_store)):
    return core.get_departments(store)

@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(
    body: DepartmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_department(store, body)

@router.get("/departments/{id}", response_model=DepartmentResponse)
def get_department(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    department = core.get_department(store, id)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(
    id: str,
    body: DepartmentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    department = core.update_department(store, id, body)
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")
    return department

# User endpoints
@router.get("/users", response_model=PaginatedUsersResponse)
def get_users(
    role: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store, role=role, department_id=department_id, 
        status=status, page=page, page_size=page_size
    )

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

# Reports endpoint
@router.get("/reports/attendance-summary", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    date_from: date = Query(...),
    date_to: date = Query(...),
    department_id: Optional[str] = Query(None),
    user_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(
        store, date_from=date_from, date_to=date_to,
        department_id=department_id, user_id=user_id
    )