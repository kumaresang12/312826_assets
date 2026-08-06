from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    HealthResponse, TicketCreateRequest, TicketUpdateRequest, TicketResponse,
    TicketListResponse, TicketAssignRequest, TicketEscalateRequest,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse,
    DashboardStatsResponse, SlaStatusResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy"}

# Ticket endpoints
@router.get("/tickets", response_model=TicketListResponse)
def get_tickets(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    assigned_agent_id: Optional[str] = Query(None),
    customer_tier: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=100),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_tickets(
        store,
        status=status,
        priority=priority,
        assigned_agent_id=assigned_agent_id,
        customer_tier=customer_tier,
        search=search,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["items"],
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
    body: TicketAssignRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.assign_ticket(store, id, body.assigned_agent_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/escalate", response_model=TicketResponse)
def escalate_ticket(
    id: str,
    body: TicketEscalateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.escalate_ticket(store, id, body.reason, body.target_tier)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Agent endpoints
@router.get("/agents", response_model=List[AgentResponse])
def get_agents(
    tier: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(store, tier=tier, status=status)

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

# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    period: str = Query("today"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, period)

@router.get("/dashboard/sla-status", response_model=List[SlaStatusResponse])
def get_sla_status(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sla_status(store)