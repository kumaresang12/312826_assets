from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date, datetime

from src.database import get_store
from src.schemas import (
    EmployeeCreate, EmployeeUpdate, EmployeeResponse, PaginatedEmployeeResponse,
    TravelRequestCreate, TravelRequestUpdate, TravelRequestResponse, PaginatedTravelRequestResponse,
    ApprovalAction, RejectionAction, ApprovalResponse, PaginatedApprovalResponse,
    ActivityLogResponse, PaginatedActivityLogResponse
)
from src.services import core

router = APIRouter()


# Employee Endpoints
@router.get("/employees", response_model=PaginatedEmployeeResponse)
def list_employees(
    search: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_employees(store, search=search, department=department, page=page, page_size=page_size)


@router.post("/employees", response_model=EmployeeResponse, status_code=201)
def create_employee(
    body: EmployeeCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_employee(store, body)
    if "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
        if result["error"] == "employee_code_exists":
            raise HTTPException(status_code=400, detail="Employee code already exists")
        if result["error"] == "manager_not_found":
            raise HTTPException(status_code=404, detail="Manager not found")
    return result


@router.get("/employees/{id}", response_model=EmployeeResponse)
def get_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_employee(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    return result


@router.put("/employees/{id}", response_model=EmployeeResponse)
def update_employee(
    id: str,
    body: EmployeeUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_employee(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
        if result["error"] == "manager_not_found":
            raise HTTPException(status_code=404, detail="Manager not found")
    return result


@router.delete("/employees/{id}", status_code=204)
def delete_employee(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_employee(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


# Travel Request Endpoints
@router.get("/travel-requests", response_model=PaginatedTravelRequestResponse)
def list_travel_requests(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    employee_id: Optional[str] = Query(default=None),
    departure_date_from: Optional[date] = Query(default=None),
    departure_date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_travel_requests(
        store, search=search, status=status, employee_id=employee_id,
        departure_date_from=departure_date_from, departure_date_to=departure_date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/travel-requests", response_model=TravelRequestResponse, status_code=201)
def create_travel_request(
    body: TravelRequestCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_travel_request(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "employee_not_found":
            raise HTTPException(status_code=404, detail="Employee not found")
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=400, detail="Return date must be >= departure date")
    return result


@router.get("/travel-requests/{id}", response_model=TravelRequestResponse)
def get_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_travel_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Travel request not found")
    return result


@router.put("/travel-requests/{id}", response_model=TravelRequestResponse)
def update_travel_request(
    id: str,
    body: TravelRequestUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_travel_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_editable":
            raise HTTPException(status_code=400, detail="Only DRAFT or REJECTED requests can be updated")
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=400, detail="Return date must be >= departure date")
    return result


@router.delete("/travel-requests/{id}", status_code=204)
def delete_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_travel_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return None


@router.post("/travel-requests/{id}/submit", response_model=TravelRequestResponse)
def submit_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_travel_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_submittable":
            raise HTTPException(status_code=400, detail="Only DRAFT or REJECTED requests can be submitted")
        if result["error"] == "advance_booking":
            raise HTTPException(status_code=422, detail="Departure date must be at least 14 days in advance")
    return result


@router.post("/travel-requests/{id}/cancel", response_model=TravelRequestResponse)
def cancel_travel_request(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_travel_request(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Travel request not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Approval Endpoints
@router.get("/approvals", response_model=PaginatedApprovalResponse)
def list_approvals(
    status: Optional[str] = Query(default=None),
    approval_type: Optional[str] = Query(default=None),
    approver_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_approvals(
        store, status=status, approval_type=approval_type, approver_id=approver_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/approvals/{id}", response_model=ApprovalResponse)
def get_approval(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_approval(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.post("/approvals/{id}/approve", response_model=ApprovalResponse)
def approve_request(
    id: str,
    body: ApprovalAction,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.approve_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/approvals/{id}/reject", response_model=ApprovalResponse)
def reject_request(
    id: str,
    body: RejectionAction,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.reject_request(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Activity Log Endpoints
@router.get("/activity-logs", response_model=PaginatedActivityLogResponse)
def list_activity_logs(
    travel_request_id: Optional[str] = Query(default=None),
    action_type: Optional[str] = Query(default=None),
    performed_by: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_activity_logs(
        store, travel_request_id=travel_request_id, action_type=action_type,
        performed_by=performed_by, from_date=from_date, to_date=to_date,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/activity-logs/{id}", response_model=ActivityLogResponse)
def get_activity_log(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_activity_log(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Activity log not found")
    return result