from fastapi import APIRouter, Depends, HTTPException, Query, Response
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import (
    RequestCreate, RequestUpdate, RequestResponse,
    ApprovalAction, ApprovalResponse,
    TechnicianCreate, TechnicianUpdate, TechnicianResponse,
    AssignmentCreate, AssignmentComplete, AssignmentResponse,
    DashboardResponse
)
from src.services import core

router = APIRouter()

# Requests endpoints
@router.get("/requests")
def get_requests(
    status: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_requests(store, status, department, priority, page, page_size)

@router.post("/requests", response_model=RequestResponse, status_code=201)
def create_request(
    body: RequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_request(store, body)

@router.get("/requests/{id}", response_model=RequestResponse)
def get_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request

@router.put("/requests/{id}", response_model=RequestResponse)
def update_request(
    id: str,
    body: RequestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request

@router.post("/requests/{id}/submit", response_model=RequestResponse)
def submit_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.submit_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return request

# Approvals endpoints
@router.get("/approvals")
def get_pending_approvals(
    level: Optional[int] = Query(default=None, ge=1, le=3),
    page: int = Query(default=1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_pending_approvals(store, level, page)

@router.post("/approvals/{request_id}/approve", response_model=ApprovalResponse)
def approve_request(
    request_id: str,
    body: ApprovalAction,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.approve_request(store, request_id, body)
    if not approval:
        raise HTTPException(status_code=404, detail="Request not found")
    return approval

@router.post("/approvals/{request_id}/reject", response_model=ApprovalResponse)
def reject_request(
    request_id: str,
    body: ApprovalAction,
    store: dict[str, Any] = Depends(get_store)
):
    approval = core.reject_request(store, request_id, body)
    if not approval:
        raise HTTPException(status_code=404, detail="Request not found")
    return approval

# Technicians endpoints
@router.get("/technicians")
def get_technicians(
    status: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_technicians(store, status, skill, page)

@router.post("/technicians", response_model=TechnicianResponse, status_code=201)
def create_technician(
    body: TechnicianCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_technician(store, body)

@router.get("/technicians/{id}", response_model=TechnicianResponse)
def get_technician(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    technician = core.get_technician(store, id)
    if not technician:
        raise HTTPException(status_code=404, detail="Technician not found")
    return technician

@router.put("/technicians/{id}", response_model=TechnicianResponse)
def update_technician(
    id: str,
    body: TechnicianUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    technician = core.update_technician(store, id, body)
    if not technician:
        raise HTTPException(status_code=404, detail="Technician not found")
    return technician

# Assignments endpoints
@router.get("/assignments")
def get_assignments(
    technician_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_assignments(store, technician_id, status, date_from, date_to, page)

@router.post("/assignments", response_model=AssignmentResponse, status_code=201)
def create_assignment(
    body: AssignmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_assignment(store, body)

@router.post("/assignments/{id}/start", response_model=AssignmentResponse)
def start_assignment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    assignment = core.start_assignment(store, id)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment

@router.post("/assignments/{id}/complete", response_model=AssignmentResponse)
def complete_assignment(
    id: str,
    body: AssignmentComplete,
    store: dict[str, Any] = Depends(get_store)
):
    assignment = core.complete_assignment(store, id, body)
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return assignment

# Dashboard endpoint
@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard_metrics(
    period: str = Query(default="30d"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_metrics(store, period)

# Reports endpoint
@router.get("/reports/requests")
def export_requests_report(
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    format: str = Query(default="csv"),
    store: dict[str, Any] = Depends(get_store)
):
    content = core.export_requests_report(store, date_from, date_to, format)
    media_type = "text/csv" if format == "csv" else "application/pdf"
    filename = f"requests_report.{format}"
    return Response(content=content, media_type=media_type, headers={"Content-Disposition": f"attachment; filename={filename}"})