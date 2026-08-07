from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TravelRequestCreate, TravelRequestUpdate, TravelRequestResponse, TravelRequestListResponse,
    DestinationCreate, DestinationUpdate, DestinationResponse,
    ApprovalDecision, ApprovalResponse, ApprovalListResponse,
    EmployeeResponse, EmployeeListResponse,
    ExpenseEstimateResponse, DashboardStats
)
from src.services import core

router = APIRouter()


# Travel Request Routes
@router.get("/travel-requests", response_model=TravelRequestListResponse)
def list_travel_requests(
    status: Optional[str] = Query(default=None),
    compliance_status: Optional[str] = Query(default=None),
    purpose_category: Optional[str] = Query(default=None),
    employee_id: Optional[str] = Query(default=None, max_length=50),
    department: Optional[str] = Query(default=None, max_length=100),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_travel_requests(
        store, status=status, compliance_status=compliance_status,
        purpose_category=purpose_category, employee_id=employee_id,
        department=department, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/travel-requests", response_model=TravelRequestResponse, status_code=201)
def create_travel_request(
    body: TravelRequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_travel_request(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.get("/travel-requests/{id}", response_model=TravelRequestResponse)
def get_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_travel_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return result


@router.put("/travel-requests/{id}", response_model=TravelRequestResponse)
def update_travel_request(
    id: str,
    body: TravelRequestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_travel_request(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Can only update requests in draft status")
    return result


@router.delete("/travel-requests/{id}", status_code=204)
def delete_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_travel_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Can only delete requests in draft status")
    return None


@router.post("/travel-requests/{id}/submit", response_model=TravelRequestResponse)
def submit_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.submit_travel_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if result == "already_submitted":
        raise HTTPException(status_code=422, detail="Request has already been submitted")
    if result == "no_destinations":
        raise HTTPException(status_code=422, detail="At least one destination is required")
    return result


@router.post("/travel-requests/{id}/cancel", response_model=TravelRequestResponse)
def cancel_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.cancel_travel_request(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if result == "cannot_cancel":
        raise HTTPException(status_code=422, detail="Cannot cancel request in current status")
    return result


# Destination Routes
@router.get("/travel-requests/{id}/destinations", response_model=List[DestinationResponse])
def list_destinations(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.list_destinations(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return result


@router.post("/travel-requests/{id}/destinations", response_model=DestinationResponse, status_code=201)
def add_destination(
    id: str,
    body: DestinationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.add_destination(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if result == "max_destinations":
        raise HTTPException(status_code=422, detail="Maximum 10 destinations allowed")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="Departure date must be >= arrival date")
    if result == "duplicate_sequence":
        raise HTTPException(status_code=422, detail="Sequence order already exists")
    return result


@router.put("/travel-requests/{id}/destinations/{destination_id}", response_model=DestinationResponse)
def update_destination(
    id: str,
    destination_id: str,
    body: DestinationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_destination(store, id, destination_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Destination not found")
    if result == "invalid_dates":
        raise HTTPException(status_code=422, detail="Departure date must be >= arrival date")
    return result


@router.delete("/travel-requests/{id}/destinations/{destination_id}", status_code=204)
def delete_destination(
    id: str,
    destination_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_destination(store, id, destination_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Destination not found")
    return None


# Expense Estimate Route
@router.get("/travel-requests/{id}/expense-estimate", response_model=ExpenseEstimateResponse)
def get_expense_estimate(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_expense_estimate(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return result


# Approval Routes
@router.get("/approvals", response_model=ApprovalListResponse)
def list_approvals(
    status: Optional[str] = Query(default=None),
    approval_type: Optional[str] = Query(default=None),
    approver_id: Optional[str] = Query(default=None, max_length=50),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_approvals(
        store, status=status, approval_type=approval_type,
        approver_id=approver_id, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.get("/approvals/{id}", response_model=ApprovalResponse)
def get_approval(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_approval(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.post("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_request(
    id: str,
    body: ApprovalDecision,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.approve_request(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if result == "already_decided":
        raise HTTPException(status_code=422, detail="Approval has already been decided")
    if result == "approver_not_found":
        raise HTTPException(status_code=404, detail="Approver not found")
    return result


@router.post("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_request(
    id: str,
    body: ApprovalDecision,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.reject_request(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if result == "already_decided":
        raise HTTPException(status_code=422, detail="Approval has already been decided")
    if result == "approver_not_found":
        raise HTTPException(status_code=404, detail="Approver not found")
    return result


# Employee Routes
@router.get("/employees", response_model=EmployeeListResponse)
def list_employees(
    search: Optional[str] = Query(default=None, max_length=100),
    department: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_employees(
        store, search=search, department=department,
        page=page, page_size=page_size
    )


@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_employee(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


# Dashboard Route
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)