from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    EmployeeRequest, EmployeeResponse,
    AttendanceRequest, AttendanceUpdateRequest, AttendanceResponse,
    ScheduleRequest, ScheduleResponse,
    OvertimeRequestRequest, OvertimeRequestUpdateRequest, OvertimeRequestResponse,
    AttendanceSummaryReport
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Employee Endpoints
@router.get("/employees")
def get_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    employee_group: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(
        store, search=search, department=department,
        employee_group=employee_group, status=status,
        page=page, page_size=page_size
    )

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_employee(store, body)

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(
    id: str,
    body: EmployeeRequest,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.delete("/employees/{id}", status_code=204)
def delete_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_employee(store, id):
        raise HTTPException(status_code=404, detail="Employee not found")
    return Response(status_code=204)

# Attendance Endpoints
@router.get("/attendance")
def get_attendance_records(
    employee_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, employee_id=employee_id, date_from=date_from,
        date_to=date_to, status=status, page=page, page_size=page_size
    )

@router.post("/attendance", response_model=AttendanceResponse, status_code=201)
def create_attendance_record(
    body: AttendanceRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_attendance_record(store, body)

@router.get("/attendance/{id}", response_model=AttendanceResponse)
def get_attendance_record(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.get_attendance_record(store, id)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

@router.put("/attendance/{id}", response_model=AttendanceResponse)
def update_attendance_record(
    id: str,
    body: AttendanceUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    record = core.update_attendance_record(store, id, body)
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record

# Schedule Endpoints
@router.get("/schedules")
def get_schedules(
    employee_id: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_schedules(
        store, employee_id=employee_id, department=department,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.post("/schedules", response_model=ScheduleResponse, status_code=201)
def create_schedule(
    body: ScheduleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_schedule(store, body)

@router.get("/schedules/{id}", response_model=ScheduleResponse)
def get_schedule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    schedule = core.get_schedule(store, id)
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return schedule

@router.put("/schedules/{id}", response_model=ScheduleResponse)
def update_schedule(
    id: str,
    body: ScheduleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    schedule = core.update_schedule(store, id, body)
    if not schedule:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return schedule

@router.delete("/schedules/{id}", status_code=204)
def delete_schedule(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_schedule(store, id):
        raise HTTPException(status_code=404, detail="Schedule not found")
    return Response(status_code=204)

# Overtime Request Endpoints
@router.get("/overtime-requests")
def get_overtime_requests(
    employee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_overtime_requests(
        store, employee_id=employee_id, status=status,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
    )

@router.post("/overtime-requests", response_model=OvertimeRequestResponse, status_code=201)
def create_overtime_request(
    body: OvertimeRequestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_overtime_request(store, body)

@router.get("/overtime-requests/{id}", response_model=OvertimeRequestResponse)
def get_overtime_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_overtime_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Overtime request not found")
    return request

@router.put("/overtime-requests/{id}", response_model=OvertimeRequestResponse)
def update_overtime_request(
    id: str,
    body: OvertimeRequestUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_overtime_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Overtime request not found")
    return request

# Reports Endpoint
@router.get("/reports/attendance-summary", response_model=AttendanceSummaryReport)
def get_attendance_summary_report(
    date_from: str = Query(...),
    date_to: str = Query(...),
    department: Optional[str] = Query(default=None),
    employee_id: Optional[str] = Query(default=None),
    format: str = Query(default="json"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary_report(
        store, date_from=date_from, date_to=date_to,
        department=department, employee_id=employee_id, format=format
    )