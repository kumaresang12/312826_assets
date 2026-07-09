from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TicketCreateRequest, TicketUpdateRequest, TicketResponse, TicketListResponse,
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse, CustomerListResponse,
    EscalateTicketRequest, SLADashboardResponse
)
from src.services import core

router = APIRouter()

# Health Check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Ticket Endpoints
@router.get("/tickets", response_model=TicketListResponse)
def get_tickets(
    status: Optional[str] = Query(None, regex="^(open|in_progress|resolved|closed)$"),
    priority: Optional[str] = Query(None, regex="^(P1|P2|P3|P4)$"),
    assigned_team: Optional[str] = Query(None),
    customer_tier: Optional[str] = Query(None, regex="^(Enterprise|Premium|Standard|Basic)$"),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store,
        status=status,
        priority=priority,
        assigned_team=assigned_team,
        customer_tier=customer_tier,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(
    body: TicketCreateRequest,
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
    body: TicketUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.update_ticket(store, id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/escalate", response_model=TicketResponse)
def escalate_ticket(
    id: str,
    body: EscalateTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.escalate_ticket(store, id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Customer Endpoints
@router.get("/customers", response_model=CustomerListResponse)
def get_customers(
    tier: Optional[str] = Query(None, regex="^(Enterprise|Premium|Standard|Basic)$"),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store,
        tier=tier,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(
    id: str,
    body: CustomerUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# SLA Dashboard
@router.get("/sla-dashboard", response_model=SLADashboardResponse)
def get_sla_dashboard(
    time_range: str = Query("today", regex="^(today|week|month)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sla_dashboard(store, time_range)