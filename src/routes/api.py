from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status

from src.database import get_store
from src.schemas import (
    LoginRequest,
    LoginResponse,
    EmployeeCreateRequest,
    EmployeeUpdateRequest,
    EmployeeResponse,
    EmployeeListResponse,
    CheckInRequest,
    CheckOutRequest,
    AttendanceRecordResponse,
    AttendanceRecordListResponse,
    TodayAttendanceResponse,
    CorrectionRequestCreateRequest,
    CorrectionRequestUpdateRequest,
    CorrectionRequestResponse,
    CorrectionRequestListResponse,
    DepartmentCreateRequest,
    DepartmentUpdateRequest,
    DepartmentResponse,
    DepartmentListResponse,
    DashboardSummaryResponse,
)
from src.services import core

router = APIRouter()


# Auth endpoints
@router.post("/auth/login", response_model=LoginResponse)
def login(body: LoginRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.authenticate_user(store, body.email, body.password)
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
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_employees(
        store,
        department_id=department_id,
        status=status,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeCreateRequest, store: dict[str, Any] = Depends(get_store)
):
    result = core.create_employee(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Email already exists")
    if isinstance(result, str):
        raise HTTPException(status_code=404, detail=result)
    return result


@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_employee(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(
    id: str,
    body: EmployeeUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_employee(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, str):
        raise HTTPException(status_code=404, detail=result)
    return result


@router.delete("/employees/{id}", status_code=204)
def delete_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_employee(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return None


# Attendance endpoints
@router.post("/attendance/check-in", response_model=AttendanceRecordResponse, status_code=201)
def check_in(body: CheckInRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.check_in(store, body)
    if isinstance(result, dict) and "error" in result:
        error_code = result.get("code", 422)
        raise HTTPException(status_code=error_code, detail=result["error"])
    return result


@router.post("/attendance/check-out", response_model=AttendanceRecordResponse)
def check_out(body: CheckOutRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.check_out(store, body)
    if isinstance(result, dict) and "error" in result:
        error_code = result.get("code", 422)
        raise HTTPException(status_code=error_code, detail=result["error"])
    return result


@router.get("/attendance/today", response_model=TodayAttendanceResponse)
def get_today_attendance(
    employee_id: str = Query(...),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_today_attendance(store, employee_id)


@router.get("/attendance/records", response_model=AttendanceRecordListResponse)
def get_attendance_records(
    employee_id: Optional[str] = Query(default=None),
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


# Correction Request endpoints
@router.get("/correction-requests", response_model=CorrectionRequestListResponse)
def get_correction_requests(
    employee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_correction_requests(
        store,
        employee_id=employee_id,
        status=status,
        page=page,
        page_size=page_size,
    )


@router.post("/correction-requests", response_model=CorrectionRequestResponse, status_code=201)
def create_correction_request(
    body: CorrectionRequestCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_correction_request(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=404, detail=result)
    return result


@router.get("/correction-requests/{id}", response_model=CorrectionRequestResponse)
def get_correction_request(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_correction_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Correction request not found")
    return result


@router.put("/correction-requests/{id}", response_model=CorrectionRequestResponse)
def update_correction_request(
    id: str,
    body: CorrectionRequestUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_correction_request(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Correction request not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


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
def create_department(
    body: DepartmentCreateRequest, store: dict[str, Any] = Depends(get_store)
):
    result = core.create_department(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Department name already exists")
    if isinstance(result, str):
        raise HTTPException(status_code=404, detail=result)
    return result


@router.get("/departments/{id}", response_model=DepartmentResponse)
def get_department(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_department(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Department not found")
    return result


@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(
    id: str,
    body: DepartmentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_department(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if isinstance(result, str):
        raise HTTPException(status_code=404, detail=result)
    return result


@router.delete("/departments/{id}", status_code=204)
def delete_department(id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_department(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Department not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    date: Optional[date] = Query(default=None),
    department_id: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store, date=date, department_id=department_id)