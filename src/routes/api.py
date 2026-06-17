from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    LoginRequest,
    LoginResponse,
    EmployeeCreate,
    EmployeeUpdate,
    EmployeeResponse,
    EmployeeListResponse,
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentResponse,
    DepartmentListResponse,
    CheckInRequest,
    CheckOutRequest,
    AttendanceRecordResponse,
    AttendanceRecordListResponse,
    TodayStatusResponse,
    CorrectionCreate,
    CorrectionReviewRequest,
    CorrectionResponse,
    CorrectionListResponse,
    TeamAttendanceResponse,
    TeamSummaryResponse,
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.login(store, body)
    if not result:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return result


@router.post("/auth/logout", status_code=204)
def logout(store: dict[str, Any] = Depends(get_store)):
    return None


# Employee endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def get_employees(
    department_id: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_employees(
        store,
        department_id=department_id,
        role=role,
        status=status,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(body: EmployeeCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_employee(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Department not found or email already exists")
    return result


@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_employee(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(id: str, body: EmployeeUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_employee(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if result == "invalid_department":
        raise HTTPException(status_code=400, detail="Department not found")
    return result


@router.delete("/employees/{id}", status_code=204)
def delete_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_employee(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return None


# Department endpoints
@router.get("/departments", response_model=DepartmentListResponse)
def get_departments(
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_departments(store, search=search, page=page, page_size=page_size)


@router.post("/departments", response_model=DepartmentResponse, status_code=201)
def create_department(body: DepartmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_department(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Department name or code already exists")
    if result == "invalid_manager":
        raise HTTPException(status_code=400, detail="Manager not found")
    return result


@router.get("/departments/{id}", response_model=DepartmentResponse)
def get_department(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_department(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(id: str, body: DepartmentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_department(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if result == "invalid_manager":
        raise HTTPException(status_code=400, detail="Manager not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Department name or code already exists")
    return result


@router.delete("/departments/{id}", status_code=204)
def delete_department(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_department(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if result == "has_employees":
        raise HTTPException(status_code=400, detail="Cannot delete department with assigned employees")
    return None


# Attendance endpoints
@router.post("/attendance/check-in", response_model=AttendanceRecordResponse, status_code=201)
def check_in(body: CheckInRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.check_in(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Employee not found")
    if result == "already_checked_in":
        raise HTTPException(status_code=400, detail="Already checked in today")
    if result == "rate_limited":
        raise HTTPException(status_code=429, detail="Too many requests, please wait")
    return result


@router.post("/attendance/check-out", response_model=AttendanceRecordResponse)
def check_out(body: CheckOutRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.check_out(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="No check-in found for today")
    if result == "already_checked_out":
        raise HTTPException(status_code=400, detail="Already checked out today")
    if result == "rate_limited":
        raise HTTPException(status_code=429, detail="Too many requests, please wait")
    return result


@router.get("/attendance/records", response_model=AttendanceRecordListResponse)
def get_attendance_records(
    employee_id: Optional[str] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_attendance_records(
        store,
        employee_id=employee_id,
        department_id=department_id,
        date_from=date_from,
        date_to=date_to,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.get("/attendance/records/{id}", response_model=AttendanceRecordResponse)
def get_attendance_record(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_attendance_record(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return result


@router.get("/attendance/my-records", response_model=AttendanceRecordListResponse)
def get_my_attendance_records(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    # In a real app, this would use the authenticated user's ID
    # For demo purposes, we'll use the first employee
    employees = list(store.get("employees", {}).values())
    if not employees:
        return {"items": [], "total": 0, "page": page, "page_size": page_size, "total_pages": 0}
    employee_id = employees[0]["id"]
    return core.get_my_attendance_records(
        store,
        employee_id=employee_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        page_size=page_size,
    )


@router.get("/attendance/today-status", response_model=TodayStatusResponse)
def get_today_status(store: dict[str, Any] = Depends(get_store)):
    # In a real app, this would use the authenticated user's ID
    employees = list(store.get("employees", {}).values())
    if not employees:
        return {
            "has_checked_in": False,
            "has_checked_out": False,
            "check_in_time": None,
            "check_out_time": None,
            "total_hours": None,
            "status": "not_checked_in",
        }
    employee_id = employees[0]["id"]
    return core.get_today_status(store, employee_id)


# Correction endpoints
@router.get("/corrections", response_model=CorrectionListResponse)
def get_corrections(
    employee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_corrections(
        store,
        employee_id=employee_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/corrections", response_model=CorrectionResponse, status_code=201)
def create_correction(body: CorrectionCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_correction(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Employee not found")
    if result == "invalid_attendance":
        raise HTTPException(status_code=400, detail="Attendance record not found")
    if result == "date_too_old":
        raise HTTPException(status_code=400, detail="Cannot create correction for dates more than 7 days in the past")
    return result


@router.get("/corrections/{id}", response_model=CorrectionResponse)
def get_correction(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_correction(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Correction not found")
    return result


@router.post("/corrections/{id}/approve", response_model=CorrectionResponse)
def approve_correction(
    id: str,
    body: Optional[CorrectionReviewRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    # In a real app, reviewer_id would come from the authenticated user
    employees = list(store.get("employees", {}).values())
    reviewer_id = None
    for emp in employees:
        if emp.get("role") in ["manager", "hr_admin", "system_admin"]:
            reviewer_id = emp["id"]
            break
    
    notes = body.review_notes if body else None
    result = core.approve_correction(store, id, reviewer_id, notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Correction not found")
    if result == "not_pending":
        raise HTTPException(status_code=400, detail="Correction is not pending")
    return result


@router.post("/corrections/{id}/reject", response_model=CorrectionResponse)
def reject_correction(
    id: str,
    body: CorrectionReviewRequest,
    store: dict[str, Any] = Depends(get_store),
):
    # In a real app, reviewer_id would come from the authenticated user
    employees = list(store.get("employees", {}).values())
    reviewer_id = None
    for emp in employees:
        if emp.get("role") in ["manager", "hr_admin", "system_admin"]:
            reviewer_id = emp["id"]
            break
    
    result = core.reject_correction(store, id, reviewer_id, body.review_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Correction not found")
    if result == "not_pending":
        raise HTTPException(status_code=400, detail="Correction is not pending")
    return result


# Team endpoints
@router.get("/team/attendance", response_model=TeamAttendanceResponse)
def get_team_attendance(
    date: Optional[date] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_attendance(
        store,
        target_date=date,
        department_id=department_id,
        page=page,
        page_size=page_size,
    )


@router.get("/team/summary", response_model=TeamSummaryResponse)
def get_team_summary(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_summary(
        store,
        date_from=date_from,
        date_to=date_to,
        department_id=department_id,
    )