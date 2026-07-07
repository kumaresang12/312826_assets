from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CreateLeaveRequest, UpdateLeaveRequest, LeaveRequestResponse, LeaveRequestListResponse,
    EmployeeResponse, EmployeeListResponse,
    LeaveBalanceResponse, LeaveBalanceListResponse, UpdateLeaveBalance,
    ApprovalRequest, RejectionRequest
)
from src.services import core

router = APIRouter()

# Leave Request endpoints
@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(
    body: CreateLeaveRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_leave_request(store, body)

@router.get("/leave-requests", response_model=LeaveRequestListResponse)
def get_leave_requests(
    status: Optional[str] = Query(None),
    leave_type: Optional[str] = Query(None), 
    employee_id: Optional[str] = Query(None),
    start_date_from: Optional[str] = Query(None),
    start_date_to: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(
        store=store,
        status=status,
        leave_type=leave_type,
        employee_id=employee_id,
        start_date_from=start_date_from,
        start_date_to=start_date_to,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        order=order
    )

@router.get("/leave-requests/{id}", response_model=LeaveRequestResponse)
def get_leave_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_leave_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.put("/leave-requests/{id}", response_model=LeaveRequestResponse)
def update_leave_request(
    id: str,
    body: UpdateLeaveRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_leave_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.delete("/leave-requests/{id}", status_code=204)
def delete_leave_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_leave_request(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Leave request not found")

@router.post("/leave-requests/{id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(
    id: str,
    body: ApprovalRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.approve_leave_request(store, id, body.approval_notes)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.post("/leave-requests/{id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.reject_leave_request(store, id, body.rejection_reason)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

# Employee endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def get_employees(
    department: Optional[str] = Query(None),
    manager_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(
        store=store,
        department=department,
        manager_id=manager_id,
        status=status,
        search=search,
        page=page,
        page_size=page_size
    )

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

# Leave Balance endpoints
@router.get("/leave-balances", response_model=LeaveBalanceListResponse)
def get_leave_balances(
    employee_id: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_balances(
        store=store,
        employee_id=employee_id,
        department=department,
        page=page,
        page_size=page_size
    )

@router.get("/leave-balances/{employee_id}", response_model=LeaveBalanceResponse)
def get_employee_leave_balance(
    employee_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    balance = core.get_employee_leave_balance(store, employee_id)
    if not balance:
        raise HTTPException(status_code=404, detail="Employee leave balance not found")
    return balance

@router.put("/leave-balances/{employee_id}", response_model=LeaveBalanceResponse)
def update_leave_balance(
    employee_id: str,
    body: UpdateLeaveBalance,
    store: dict[str, Any] = Depends(get_store)
):
    balance = core.update_leave_balance(store, employee_id, body)
    if not balance:
        raise HTTPException(status_code=404, detail="Employee leave balance not found")
    return balance