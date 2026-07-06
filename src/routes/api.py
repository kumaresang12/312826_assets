from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, EmployeeListResponse,
    LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestResponse, LeaveRequestListResponse,
    LeaveBalanceResponse, ApprovalRequest, RejectionRequest
)
from src.services import core

router = APIRouter()

# Employee endpoints
@router.get("/employees", response_model=EmployeeListResponse)
def get_employees(
    department: Optional[str] = None,
    role: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_employees(store, department=department, role=role, search=search, page=page, page_size=page_size)

@router.post("/employees", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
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

@router.delete("/employees/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_employee(store, id):
        raise HTTPException(status_code=404, detail="Employee not found")

# Leave Request endpoints
@router.get("/leave-requests", response_model=LeaveRequestListResponse)
def get_leave_requests(
    status: Optional[str] = None,
    leave_type: Optional[str] = None,
    employee_id: Optional[str] = None,
    start_date_from: Optional[str] = None,
    start_date_to: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(
        store, 
        status=status, 
        leave_type=leave_type, 
        employee_id=employee_id,
        start_date_from=start_date_from,
        start_date_to=start_date_to,
        page=page, 
        page_size=page_size
    )

@router.post("/leave-requests", response_model=LeaveRequestResponse, status_code=status.HTTP_201_CREATED)
def create_leave_request(
    body: LeaveRequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # For demo purposes, we'll use the first employee as the requestor
    employees = list(store["employees"].values())
    if not employees:
        raise HTTPException(status_code=400, detail="No employees found")
    
    employee_id = employees[0]["id"]  # In a real app, this would come from authentication
    return core.create_leave_request(store, employee_id, body)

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

@router.delete("/leave-requests/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_leave_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_leave_request(store, id):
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

# Leave Balance endpoints
@router.get("/leave-balances", response_model=List[LeaveBalanceResponse])
def get_leave_balances(
    employee_id: Optional[str] = None,
    leave_type: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_balances(store, employee_id=employee_id, leave_type=leave_type)