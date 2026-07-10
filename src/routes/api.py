from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    CreateTicketRequest, UpdateTicketRequest, Ticket, TicketDetail,
    CreateAgentRequest, UpdateAgentRequest, Agent,
    CreateCommentRequest, Comment, AssignTicketRequest,
    DashboardStats, SLAStatus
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
    assigned_to: Optional[str] = Query(None),
    channel: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store, status=status, priority=priority, assigned_to=assigned_to,
        channel=channel, search=search, page=page, page_size=page_size
    )

@router.post("/tickets", response_model=Ticket, status_code=201)
def create_ticket(
    body: CreateTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_ticket(store, body)

@router.get("/tickets/{id}", response_model=TicketDetail)
def get_ticket(id: str, store: dict[str, Any] = Depends(get_store)):
    ticket = core.get_ticket(store, id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.put("/tickets/{id}", response_model=Ticket)
def update_ticket(
    id: str,
    body: UpdateTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.update_ticket(store, id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/assign", response_model=Ticket)
def assign_ticket(
    id: str,
    body: AssignTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.assign_ticket(store, id, body.agent_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/comments", response_model=Comment, status_code=201)
def add_ticket_comment(
    id: str,
    body: CreateCommentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    comment = core.add_ticket_comment(store, id, body)
    if not comment:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return comment

# Agent endpoints
@router.get("/agents")
def get_agents(
    status: Optional[str] = Query(None),
    team: Optional[str] = Query(None),
    skill: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(
        store, status=status, team=team, skill=skill,
        page=page, page_size=page_size
    )

@router.post("/agents", response_model=Agent, status_code=201)
def create_agent(
    body: CreateAgentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_agent(store, body)

@router.get("/agents/{id}", response_model=Agent)
def get_agent(id: str, store: dict[str, Any] = Depends(get_store)):
    agent = core.get_agent(store, id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

@router.put("/agents/{id}", response_model=Agent)
def update_agent(
    id: str,
    body: UpdateAgentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    agent = core.update_agent(store, id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent

# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)

@router.get("/sla/status")
def get_sla_status(store: dict[str, Any] = Depends(get_store)):
    return {"tickets": core.get_sla_status(store)}