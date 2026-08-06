from typing import Any, List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ResetRequestCreate, ResetRequestUpdate, ResetRequestResponse,
    TicketCreate, TicketUpdate, TicketResponse,
    AuditLogResponse, RiskAssessmentCreate, RiskAssessmentResponse,
    PaginatedResetRequests, PaginatedTickets, PaginatedAuditLogs, PaginatedRiskAssessments
)
from src.services import core

router = APIRouter()

# Reset Request endpoints
@router.get("/reset-requests", response_model=PaginatedResetRequests)
def get_reset_requests(
    status: Optional[str] = Query(default=None),
    risk_level: Optional[str] = Query(default=None),
    user_email: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_reset_requests(
        store, status=status, risk_level=risk_level, user_email=user_email,
        page=page, page_size=page_size
    )

@router.post("/reset-requests", response_model=ResetRequestResponse, status_code=201)
def create_reset_request(
    body: ResetRequestCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_reset_request(store, body)

@router.get("/reset-requests/{id}", response_model=ResetRequestResponse)
def get_reset_request(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.get_reset_request(store, id)
    if not request:
        raise HTTPException(status_code=404, detail="Reset request not found")
    return request

@router.put("/reset-requests/{id}", response_model=ResetRequestResponse)
def update_reset_request(
    id: str,
    body: ResetRequestUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    request = core.update_reset_request(store, id, body)
    if not request:
        raise HTTPException(status_code=404, detail="Reset request not found")
    return request

# Ticket endpoints
@router.get("/tickets", response_model=PaginatedTickets)
def get_tickets(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    assigned_team: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store, status=status, priority=priority, category=category,
        assigned_team=assigned_team, page=page, page_size=page_size
    )

@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(
    body: TicketCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_ticket(store, body)

@router.get("/tickets/{id}", response_model=TicketResponse)
def get_ticket(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.get_ticket(store, id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.put("/tickets/{id}", response_model=TicketResponse)
def update_ticket(
    id: str,
    body: TicketUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.update_ticket(store, id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Audit Log endpoints
@router.get("/audit-logs", response_model=PaginatedAuditLogs)
def get_audit_logs(
    event_type: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    reset_request_id: Optional[str] = Query(default=None),
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store, event_type=event_type, user_id=user_id,
        reset_request_id=reset_request_id, start_date=start_date,
        end_date=end_date, page=page, page_size=page_size
    )

# Risk Assessment endpoints
@router.get("/risk-assessments", response_model=PaginatedRiskAssessments)
def get_risk_assessments(
    risk_level: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=0, le=100),
    max_score: Optional[int] = Query(default=None, ge=0, le=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_risk_assessments(
        store, risk_level=risk_level, user_id=user_id,
        min_score=min_score, max_score=max_score,
        page=page, page_size=page_size
    )

@router.post("/risk-assessments", response_model=RiskAssessmentResponse, status_code=201)
def create_risk_assessment(
    body: RiskAssessmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_risk_assessment(store, body)