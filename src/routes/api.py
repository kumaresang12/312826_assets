from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CreateTicketRequest, UpdateTicketRequest, TicketResponse,
    CreateCustomerRequest, UpdateCustomerRequest, CustomerResponse,
    CreateAgentRequest, UpdateAgentRequest, AgentResponse,
    AssignTicketRequest
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Ticket endpoints
@router.get("/tickets")
def get_tickets(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    account_tier: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store, search=search, status=status, priority=priority, 
        account_tier=account_tier, assigned_to=assigned_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )

@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(
    body: CreateTicketRequest,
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
    body: UpdateTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.update_ticket(store, id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/assign", response_model=TicketResponse)
def assign_ticket(
    id: str,
    body: AssignTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.assign_ticket(store, id, body.assigned_to)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Customer endpoints
@router.get("/customers")
def get_customers(
    account_tier: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_customers(
        store, search=search, account_tier=account_tier,
        page=page, page_size=page_size
    )

@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CreateCustomerRequest,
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
    body: UpdateCustomerRequest,
    store: dict[str, Any] = Depends(get_store)
):
    customer = core.update_customer(store, id, body)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer

# Agent endpoints
@router.get("/agents")
def get_agents(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(
        store, search=search, status=status,
        page=page, page_size=page_size
    )

@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: CreateAgentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_agent(store, body)

@router.get("/agents/{id}", response_model=AgentResponse)
def get_agent(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.get_agent(store, id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.put("/agents/{id}", response_model=AgentResponse)
def update_agent(
    id: str,
    body: UpdateAgentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.update_agent(store, id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent