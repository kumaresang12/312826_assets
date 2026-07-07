from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    TicketCreateRequest, TicketUpdateRequest, TicketResponse,
    AgentCreateRequest, AgentUpdateRequest, AgentResponse,
    TeamCreateRequest, TeamUpdateRequest, TeamResponse,
    CategoryResponse, AssignTicketRequest
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Ticket endpoints
@router.get("/tickets")
def get_tickets(
    status: Optional[str] = Query(None),
    priority: Optional[int] = Query(None, ge=1, le=5),
    category: Optional[str] = Query(None),
    assigned_agent_id: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store, status=status, priority=priority, category=category,
        assigned_agent_id=assigned_agent_id, search=search,
        page=page, page_size=page_size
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

@router.post("/tickets/{id}/assign", response_model=TicketResponse)
def assign_ticket(
    id: str,
    body: AssignTicketRequest,
    store: dict[str, Any] = Depends(get_store)
):
    ticket = core.assign_ticket(store, id, body.agent_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Agent endpoints
@router.get("/agents")
def get_agents(
    status: Optional[str] = Query(None),
    team_id: Optional[str] = Query(None),
    skill: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=10, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(
        store, status=status, team_id=team_id, skill=skill,
        page=page, page_size=page_size
    )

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

# Team endpoints
@router.get("/teams")
def get_teams(store: dict[str, Any] = Depends(get_store)):
    return core.get_teams(store)

@router.post("/teams", response_model=TeamResponse, status_code=201)
def create_team(
    body: TeamCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_team(store, body)

@router.get("/teams/{id}", response_model=TeamResponse)
def get_team(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    team = core.get_team(store, id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team

@router.put("/teams/{id}", response_model=TeamResponse)
def update_team(
    id: str,
    body: TeamUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    team = core.update_team(store, id, body)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team

# Category endpoints
@router.get("/categories")
def get_categories(store: dict[str, Any] = Depends(get_store)):
    return core.get_categories(store)