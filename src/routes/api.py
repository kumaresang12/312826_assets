from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    EmployeeResponse, LeaveRequestCreate, LeaveRequestUpdate, 
    LeaveRequestResponse, LeaveBalanceUpdate, LeaveBalanceResponse,
    LeaveTypeResponse, NotificationResponse, ApprovalRequest
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

@router.get("/employees")
def get_employees(
    search: Optional[str] = None,
    department: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(store, search=search, department=department, page=page, page_size=page_size)

@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(id: str, store: dict[str, Any] = Depends(get_store)):
    employee = core.get_employee(store, id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.get("/leave-requests")
def get_leave_requests(
    status: Optional[str] = Query(None, regex="^(DRAFT|SUBMITTED|MANAGER_REVIEW|APPROVED|DENIED|ESCALATED)$"),
    leave_type: Optional[str] = None,
    employee_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(
        store, status=status, leave_type=leave_type, employee_id=employee_id,
        start_date=start_date, end_date=end_date, page=page, page_size=page_size
    )

@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(body: LeaveRequestCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_leave_request(store, body)

@router.get("/leave-requests/{id}", response_model=LeaveRequestResponse)
def get_leave_request(id: str, store: dict[str, Any] = Depends(get_store)):
    request = core.get_leave_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.put("/leave-requests/{id}", response_model=LeaveRequestResponse)
def update_leave_request(id: str, body: LeaveRequestUpdate, store: dict[str, Any] = Depends(get_store)):
    request = core.update_leave_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.post("/leave-requests/{id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(id: str, body: ApprovalRequest, store: dict[str, Any] = Depends(get_store)):
    request = core.approve_leave_request(store, id, body.comments)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.post("/leave-requests/{id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(id: str, body: ApprovalRequest, store: dict[str, Any] = Depends(get_store)):
    request = core.reject_leave_request(store, id, body.comments)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.get("/leave-balances")
def get_leave_balances(
    employee_id: Optional[str] = None,
    leave_type: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_balances(store, employee_id=employee_id, leave_type=leave_type)

@router.put("/leave-balances/{id}", response_model=LeaveBalanceResponse)
def update_leave_balance(id: str, body: LeaveBalanceUpdate, store: dict[str, Any] = Depends(get_store)):
    balance = core.update_leave_balance(store, id, body)
    if not balance:
        raise HTTPException(status_code=404, detail="Leave balance not found")
    return balance

@router.get("/leave-types")
def get_leave_types(store: dict[str, Any] = Depends(get_store)):
    return core.get_leave_types(store)

@router.get("/dashboard/stats")
def get_dashboard_stats(
    employee_id: Optional[str] = None,
    period: str = Query(default="current_month", regex="^(current_month|current_quarter|current_year)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, employee_id=employee_id, period=period)

@router.get("/notifications")
def get_notifications(
    employee_id: Optional[str] = None,
    read: Optional[bool] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(store, employee_id=employee_id, read=read, page=page, page_size=page_size)

@router.post("/notifications/{id}/mark-read", status_code=204)
def mark_notification_read(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.mark_notification_read(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")