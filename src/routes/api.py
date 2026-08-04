from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    LeaveRequestCreate, LeaveRequestUpdate, LeaveRequestResponse,
    LeaveBalanceUpdate, LeaveBalanceResponse,
    LeaveTypeCreate, LeaveTypeUpdate, LeaveTypeResponse,
    ApprovalItemResponse, ApprovalAction, RejectionAction
)
from src.services import core

router = APIRouter()

# Leave Requests endpoints
@router.get("/leave-requests")
def get_leave_requests(
    status: Optional[str] = Query(None),
    leave_type: Optional[str] = Query(None),
    employee_id: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_requests(
        store, status=status, leave_type=leave_type, employee_id=employee_id,
        date_from=date_from, date_to=date_to, page=page, page_size=page_size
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
    result = core.get_leave_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result

@router.put("/leave-requests/{id}", response_model=LeaveRequestResponse)
def update_leave_request(
    id: str,
    body: LeaveRequestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_leave_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result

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
    body: ApprovalAction,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.approve_leave_request(store, id, body.comments)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result

@router.post("/leave-requests/{id}/reject", response_model=LeaveRequestResponse)
def reject_leave_request(
    id: str,
    body: RejectionAction,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_leave_request(store, id, body.reason, body.comments)
    if not result:
        raise HTTPException(status_code=404, detail="Leave request not found")
    return result

# Leave Balances endpoints
@router.get("/leave-balances")
def get_leave_balances(
    employee_id: Optional[str] = Query(None),
    leave_type: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_balances(
        store, employee_id=employee_id, leave_type=leave_type,
        page=page, page_size=page_size
    )

@router.get("/leave-balances/{id}", response_model=LeaveBalanceResponse)
def get_leave_balance(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_leave_balance(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Leave balance not found")
    return result

@router.put("/leave-balances/{id}", response_model=LeaveBalanceResponse)
def update_leave_balance(
    id: str,
    body: LeaveBalanceUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_leave_balance(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave balance not found")
    return result

# Leave Types endpoints
@router.get("/leave-types")
def get_leave_types(
    active_only: bool = Query(default=True),
    region: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_leave_types(store, active_only=active_only, region=region)

@router.post("/leave-types", response_model=LeaveTypeResponse, status_code=201)
def create_leave_type(
    body: LeaveTypeCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_leave_type(store, body)

@router.get("/leave-types/{id}", response_model=LeaveTypeResponse)
def get_leave_type(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_leave_type(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Leave type not found")
    return result

@router.put("/leave-types/{id}", response_model=LeaveTypeResponse)
def update_leave_type(
    id: str,
    body: LeaveTypeUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_leave_type(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Leave type not found")
    return result

@router.delete("/leave-types/{id}", status_code=204)
def delete_leave_type(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_leave_type(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Leave type not found")

# Approvals endpoints
@router.get("/approvals")
def get_approval_queue(
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approval_queue(
        store, status=status, page=page, page_size=page_size
    )