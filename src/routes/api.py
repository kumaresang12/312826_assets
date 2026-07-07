from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeesListResponse,
    LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestResponse, LeaveRequestsListResponse,
    LeaveBalanceResponse, LeaveTypeResponse, ApprovalRequest, RejectionRequest
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Leave Requests Endpoints
@router.get("/leave-requests", response_model=LeaveRequestsListResponse)
def get_leave_requests(
    status: Optional[str] = Query(None),
    leave_type: Optional[str] = Query(None),
    employee_id: Optional[str] = Query(None),
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_leave_requests(
        store, status=status, leave_type=leave_type, employee_id=employee_id,
        start_date=start_date, end_date=end_date, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )
    return LeaveRequestsListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=201)
def create_leave_request(
    body: LeaveRequestCreate,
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
    body: LeaveRequestUpdate,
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
    request = core.approve_leave_request(store, id, body.comments)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.post("/leave-requests/{id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(
    id: str,
    body: RejectionRequest,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.reject_leave_request(store, id, body.comments)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

# Employees Endpoints
@router.get("/employees", response_model=EmployeesListResponse)
def get_employees(
    department: Optional[str] = Query(None),
    manager_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_employees(
        store, department=department, manager_id=manager_id, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return EmployeesListResponse(
        items=result["items"],
        total=result["total"],
        page=page,
        page_size=page_size
    )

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
    body: EmployeeUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    employee = core.update_employee(store, id, body)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

@router.get("/employees/{id}/leave-balance", response_model=List[LeaveBalanceResponse])
def get_employee_leave_balance(
    id: str,
    year: Optional[int] = Query(None, ge=2020),
    store: dict[str, Any] = Depends(get_store)
):
    balances = core.get_employee_leave_balance(store, id, year)
    if balances is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return balances

# Leave Types Endpoint
@router.get("/leave-types", response_model=List[LeaveTypeResponse])
def get_leave_types(store: dict[str, Any] = Depends(get_store)):
    return core.get_leave_types(store)