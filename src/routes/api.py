from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    CheckInRequest, CheckOutRequest, AttendanceResponse, AttendanceListResponse, AttendanceSummary,
    LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestResponse, LeaveRequestListResponse,
    LeaveDecisionRequest, LeaveBalanceUpdate, LeaveBalanceResponse, LeaveBalanceListResponse
)
from src.services import core

router = APIRouter()


# Employee endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def list_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="full_name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(
        store, search=search, department=department, role=role, status=status,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(body: EmployeeCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_employee(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/employees/{employee_id}", response_model=EmployeeResponse)
def get_employee(employee_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_employee(store, employee_id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{employee_id}", response_model=EmployeeResponse)
def update_employee(employee_id: str, body: EmployeeUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_employee(store, employee_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/employees/{employee_id}", status_code=204)
def delete_employee(employee_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_employee(store, employee_id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return None


# Attendance endpoints
@router.get("/attendance", response_model=AttendanceListResponse)
def list_attendance_records(
    employee_id: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_records(
        store, employee_id=employee_id, date_from=date_from, date_to=date_to,
        status=status, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/attendance/check-in", response_model=AttendanceResponse, status_code=201)
def check_in(body: CheckInRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.check_in(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/attendance/{attendance_id}/check-out", response_model=AttendanceResponse)
def check_out(attendance_id: str, body: CheckOutRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.check_out(store, attendance_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/attendance/summary", response_model=AttendanceSummary)
def get_attendance_summary(
    date: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_attendance_summary(store, date_str=date)


# Leave Request endpoints
@router.get("/leave-requests", response_model=LeaveRequestListResponse)
def list_leave_requests(
    employee_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    leave_type: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(
        store, employee_id=employee_id, status=status, leave_type=leave_type,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(body: LeaveRequestCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_leave_request(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/leave-requests/{leave_request_id}", response_model=LeaveRequestResponse)
def get_leave_request(leave_request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_leave_request(store, leave_request_id)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result


@router.put("/leave-requests/{leave_request_id}", response_model=LeaveRequestResponse)
def update_leave_request(leave_request_id: str, body: LeaveRequestUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_leave_request(store, leave_request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/leave-requests/{leave_request_id}", status_code=204)
def delete_leave_request(leave_request_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_leave_request(store, leave_request_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


@router.post("/leave-requests/{leave_request_id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(leave_request_id: str, body: LeaveDecisionRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.approve_leave_request(store, leave_request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/leave-requests/{leave_request_id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(leave_request_id: str, body: LeaveDecisionRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reject_leave_request(store, leave_request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.post("/leave-requests/{leave_request_id}/request-changes", response_model=LeaveRequestResponse)
def request_changes_leave_request(leave_request_id: str, body: LeaveDecisionRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.request_changes_leave_request(store, leave_request_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# Leave Balance endpoints
@router.get("/leave-balances", response_model=LeaveBalanceListResponse)
def list_leave_balances(
    employee_id: Optional[str] = Query(default=None),
    year: Optional[int] = Query(default=None, ge=2020, le=2100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_balances(store, employee_id=employee_id, year=year, page=page, page_size=page_size)


@router.get("/leave-balances/{employee_id}", response_model=LeaveBalanceResponse)
def get_leave_balance(
    employee_id: str,
    year: Optional[int] = Query(default=None, ge=2020, le=2100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_leave_balance(store, employee_id, year)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.put("/leave-balances/{employee_id}", response_model=LeaveBalanceResponse)
def update_leave_balance(employee_id: str, body: LeaveBalanceUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_leave_balance(store, employee_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result