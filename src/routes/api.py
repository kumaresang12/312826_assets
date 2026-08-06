from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    TicketCreateRequest, TicketUpdateRequest, TicketResponse,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse,
    CustomerCreateRequest, CustomerUpdateRequest, CustomerResponse,
    AssignTicketRequest, ResolveTicketRequest, AnalyticsResponse
)

router = APIRouter()

# Health endpoint
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Ticket endpoints
@router.get("/tickets")
def get_tickets(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    customer_tier: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_tickets(
        store, status=status, priority=priority, category=category,
        assigned_to=assigned_to, customer_tier=customer_tier, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return {
        "tickets": result["tickets"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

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

@router.post("/tickets/{id}/resolve", response_model=TicketResponse)
def resolve_ticket(
    id: str,
    body: ResolveTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.resolve_ticket(store, id, body.resolution_category, body.resolution_notes)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Agent endpoints
@router.get("/agents")
def get_agents(
    status: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_agents(
        store, status=status, skill=skill, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return {
        "agents": result["agents"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreateRequest,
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
    body: AgentUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.update_agent(store, id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.delete("/agents/{id}", status_code=204)
def delete_agent(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_agent(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")

# Customer endpoints
@router.get("/customers")
def get_customers(
    tier: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_customers(
        store, tier=tier, status=status, search=search,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )
    return {
        "customers": result["customers"],
        "total": result["total"],
        "page": page,
        "page_size": page_size
    }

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

# Analytics endpoint
@router.get("/analytics/metrics", response_model=AnalyticsResponse)
def get_analytics_metrics(
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    group_by: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics_metrics(store, date_from=date_from, date_to=date_to, group_by=group_by)