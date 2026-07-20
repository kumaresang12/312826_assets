from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    HealthResponse, CreateTicketRequest, UpdateTicketRequest, TicketStatusUpdate,
    TicketResponse, PaginatedTicketsResponse, CreateAgentRequest, UpdateAgentRequest,
    AgentResponse, PaginatedAgentsResponse, WorkloadResponse, QueuesResponse,
    SLAMetricsResponse
)
from src.services import core

router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    return {"status": "healthy"}

@router.get("/tickets", response_model=PaginatedTicketsResponse)
def get_tickets(
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    segment: Optional[str] = Query(None),
    tier: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store=store,
        status=status,
        priority=priority,
        category=category,
        segment=segment,
        tier=tier,
        assigned_to=assigned_to,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(
    body: CreateTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_ticket(store, body)

@router.get("/tickets/{ticket_id}", response_model=TicketResponse)
def get_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.get_ticket(store, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.put("/tickets/{ticket_id}", response_model=TicketResponse)
def update_ticket(
    ticket_id: str,
    body: UpdateTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.update_ticket(store, ticket_id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.patch("/tickets/{ticket_id}/status", response_model=TicketResponse)
def update_ticket_status(
    ticket_id: str,
    body: TicketStatusUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.update_ticket_status(store, ticket_id, body.status, body.resolution_notes)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.get("/agents", response_model=PaginatedAgentsResponse)
def get_agents(
    team: Optional[str] = Query(None, max_length=50),
    status: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(
        store=store,
        team=team,
        status=status,
        page=page,
        page_size=page_size
    )

@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: CreateAgentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_agent(store, body)

@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: UpdateAgentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.update_agent(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.get("/agents/{agent_id}/workload", response_model=WorkloadResponse)
def get_agent_workload(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    workload = core.get_agent_workload(store, agent_id)
    if not workload:
        raise HTTPException(status_code=404, detail="Agent not found")
    return workload

@router.get("/queues", response_model=QueuesResponse)
def get_queues(store: dict[str, Any] = Depends(get_store)):
    return core.get_queues(store)

@router.get("/sla/metrics", response_model=SLAMetricsResponse)
def get_sla_metrics(
    period: str = Query(default="day"),
    tier: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_sla_metrics(store, period, tier)