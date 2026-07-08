from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    TicketCreateRequest, TicketUpdateRequest, TicketResponse, TicketAssignRequest, TicketEscalateRequest,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse,
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse
)
from src.services import core

router = APIRouter()

# Ticket endpoints
@router.get("/tickets")
def get_tickets(
    status: Optional[List[str]] = Query(default=None),
    priority: Optional[List[str]] = Query(default=None),
    category: Optional[List[str]] = Query(default=None),
    tier: Optional[List[str]] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    sla_breached: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store,
        status=status or [],
        priority=priority or [],
        category=category or [],
        tier=tier or [],
        assigned_to=assigned_to,
        customer_id=customer_id,
        sla_breached=sla_breached,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(body: TicketCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_ticket(store, body)

@router.get("/tickets/{id}", response_model=TicketResponse)
def get_ticket(id: str, store: dict[str, Any] = Depends(get_store)):
    ticket = core.get_ticket(store, id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.put("/tickets/{id}", response_model=TicketResponse)
def update_ticket(id: str, body: TicketUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    ticket = core.update_ticket(store, id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/assign", response_model=TicketResponse)
def assign_ticket(id: str, body: TicketAssignRequest, store: dict[str, Any] = Depends(get_store)):
    ticket = core.assign_ticket(store, id, body.agent_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/escalate", response_model=TicketResponse)
def escalate_ticket(id: str, body: TicketEscalateRequest, store: dict[str, Any] = Depends(get_store)):
    ticket = core.escalate_ticket(store, id, body.reason, body.target_tier)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Agent endpoints
@router.get("/agents")
def get_agents(
    tier: Optional[List[str]] = Query(default=None),
    team: Optional[str] = Query(default=None),
    available: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(
        store,
        tier=tier or [],
        team=team,
        available=available,
        page=page,
        page_size=page_size
    )

@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_agent(store, body)

@router.get("/agents/{id}", response_model=AgentResponse)
def get_agent(id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.put("/agents/{id}", response_model=AgentResponse)
def update_agent(id: str, body: AgentUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    agent = core.update_agent(store, id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

# Customer endpoints
@router.get("/customers")
def get_customers(
    tier: Optional[List[str]] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store,
        tier=tier or [],
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_customer(store, body)

@router.get("/customers/{id}", response_model=CustomerResponse)
def get_customer(id: str, store: dict[str, Any] = Depends(get_store)):
    customer = core.get_customer(store, id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

@router.put("/customers/{id}", response_model=CustomerResponse)
def update_customer(id: str, body: CustomerUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer