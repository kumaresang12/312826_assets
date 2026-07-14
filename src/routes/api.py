from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    LeaveRequest, CreateLeaveRequest, UpdateLeaveRequest, PaginatedLeaveRequests,
    ApprovalTask, PaginatedApprovalTasks, ApproveRequest, RejectRequest,
    LeaveBalance, Employee
)
from src.services import core

router = APIRouter()

@router.get("/leave-requests", response_model=PaginatedLeaveRequests)
def get_leave_requests(
    employee_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    leave_type: Optional[str] = Query(None), 
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(
        store, employee_id, status, leave_type, start_date, end_date, page, page_size
    )

@router.post("/leave-requests", response_model=LeaveRequest, status_code=201)
def create_leave_request(
    body: CreateLeaveRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_leave_request(store, body)

@router.get("/leave-requests/{id}", response_model=LeaveRequest)
def get_leave_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_leave_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return request

@router.put("/leave-requests/{id}", response_model=LeaveRequest)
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

@router.get("/approval-tasks", response_model=PaginatedApprovalTasks)
def get_approval_tasks(
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    # For demo purposes, use first manager as current user
    employees = list(store["employees"].values())
    managers = [e for e in employees if any(emp.get("manager_id") == e["id"] for emp in employees)]
    current_user_id = managers[0]["id"] if managers else employees[0]["id"] if employees else None
    
    if not current_user_id:
        return {"items": [], "total": 0, "page": page, "page_size": page_size}
    
    return core.get_approval_tasks(store, current_user_id, status, page, page_size)

@router.post("/approval-tasks/{id}/approve", response_model=ApprovalTask)
def approve_task(
    id: str,
    body: Optional[ApproveRequest] = None,
    store: dict[str, Any] = Depends(get_store)
):
    comments = body.comments if body else None
    task = core.approve_task(store, id, comments)
    if not task:
        raise HTTPException(status_code=404, detail="Approval task not found")
    return task

@router.post("/approval-tasks/{id}/reject", response_model=ApprovalTask) 
def reject_task(
    id: str,
    body: RejectRequest,
    store: dict[str, Any] = Depends(get_store)
):
    task = core.reject_task(store, id, body.comments)
    if not task:
        raise HTTPException(status_code=404, detail="Approval task not found")
    return task

@router.get("/leave-balances", response_model=List[LeaveBalance])
def get_leave_balances(store: dict[str, Any] = Depends(get_store)):
    # For demo purposes, use first employee as current user
    employees = list(store["employees"].values())
    current_user_id = employees[0]["id"] if employees else None
    
    if not current_user_id:
        return []
    
    return core.get_leave_balances(store, current_user_id)

@router.get("/employees/search", response_model=List[Employee])
def search_employees(
    q: Optional[str] = Query(None, min_length=2),
    department: Optional[str] = Query(None),
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store)
):
    return core.search_employees(store, q, department, limit)