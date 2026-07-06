from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date
from src.database import get_store
from src.services import core
from src.schemas import (
    EmployeeCreate, EmployeeResponse, LeaveRequestRequest, LeaveRequestResponse,
    LeaveBalanceResponse, CalendarEventResponse, ApprovalResponse,
    BlackoutDateRequest, BlackoutDateResponse, ApprovalAction, RejectionAction
)

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Employee endpoints
@router.get("/employees")
def get_employees(
    search: str = Query(default=None),
    department: str = Query(default=None),
    manager_id: str = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_employees(
        store,
        search=search,
        department=department,
        manager_id=manager_id,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["employees"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeCreate,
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
    body: EmployeeCreate,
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

@router.get("/employees/{id}/balance")
def get_employee_balance(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.get_employee(store, id):
        raise HTTPException(status_code=404, detail="Employee not found")
    return core.get_employee_balance(store, id)

# Leave Request endpoints
@router.get("/leave-requests")
def get_leave_requests(
    employee_id: str = Query(default=None),
    status: Literal["pending", "approved", "rejected", "cancelled"] = Query(default=None),
    leave_type: Literal["annual", "sick", "maternity", "paternity", "compassionate"] = Query(default=None),
    start_date_from: date = Query(default=None),
    start_date_to: date = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_leave_requests(
        store,
        employee_id=employee_id,
        status=status,
        leave_type=leave_type,
        start_date_from=start_date_from,
        start_date_to=start_date_to,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["leave_requests"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(
    body: LeaveRequestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_leave_request(store, body)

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
    body: LeaveRequestRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_leave_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.delete("/leave-requests/{id}", status_code=204)
def cancel_leave_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.cancel_leave_request(store, id):
        raise HTTPException(status_code=404, detail="Leave request not found")

@router.post("/leave-requests/{id}/approve", response_model=LeaveRequestResponse)
def approve_leave_request(
    id: str,
    body: ApprovalAction,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.approve_leave_request(store, id, body.approver_id, body.comments)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.post("/leave-requests/{id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(
    id: str,
    body: RejectionAction,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.reject_leave_request(store, id, body.approver_id, body.reason)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

# Calendar endpoint
@router.get("/calendar")
def get_calendar(
    start_date: date = Query(...),
    end_date: date = Query(...),
    team_id: str = Query(default=None),
    department: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_calendar(
        store,
        start_date=start_date,
        end_date=end_date,
        team_id=team_id,
        department=department
    )

# Approvals endpoint
@router.get("/approvals")
def get_pending_approvals(
    approver_id: str = Query(default=None),
    approval_level: Literal["manager", "hr"] = Query(default=None),
    overdue_only: bool = Query(default=False),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_pending_approvals(
        store,
        approver_id=approver_id,
        approval_level=approval_level,
        overdue_only=overdue_only,
        page=page,
        page_size=page_size
    )
    return {
        "data": result["approvals"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

# Blackout dates endpoints
@router.get("/blackout-dates")
def get_blackout_dates(
    year: int = Query(default=None, ge=2020, le=2030),
    department: str = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_blackout_dates(store, year=year, department=department)

@router.post("/blackout-dates", response_model=BlackoutDateResponse, status_code=201)
def create_blackout_date(
    body: BlackoutDateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_blackout_date(store, body)

@router.delete("/blackout-dates/{id}", status_code=204)
def delete_blackout_date(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_blackout_date(store, id):
        raise HTTPException(status_code=404, detail="Blackout date not found")