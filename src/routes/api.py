from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    TicketCreate, TicketUpdate, TicketResponse, TicketListResponse,
    CommentCreate, CommentResponse, CommentListResponse,
    AgentCreate, AgentUpdate, AgentResponse, AgentListResponse,
    DashboardStats, AssignTicketRequest, EscalateTicketRequest, ResolveTicketRequest
)
from src.services import core

router = APIRouter()


# Ticket endpoints
@router.get("/tickets", response_model=TicketListResponse)
def list_tickets(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    assigned_agent_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tickets(
        store,
        search=search,
        status=status,
        priority=priority,
        category=category,
        assigned_agent_id=assigned_agent_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(
    body: TicketCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_ticket(store, body)


@router.get("/tickets/{ticket_id}", response_model=TicketResponse)
def get_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    ticket = core.get_ticket(store, ticket_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.put("/tickets/{ticket_id}", response_model=TicketResponse)
def update_ticket(
    ticket_id: str,
    body: TicketUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    ticket = core.update_ticket(store, ticket_id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.delete("/tickets/{ticket_id}", status_code=204)
def delete_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_ticket(store, ticket_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return None


@router.post("/tickets/{ticket_id}/assign", response_model=TicketResponse)
def assign_ticket(
    ticket_id: str,
    body: AssignTicketRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_ticket(store, ticket_id, body.agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/tickets/{ticket_id}/escalate", response_model=TicketResponse)
def escalate_ticket(
    ticket_id: str,
    body: EscalateTicketRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.escalate_ticket(store, ticket_id, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


@router.post("/tickets/{ticket_id}/resolve", response_model=TicketResponse)
def resolve_ticket(
    ticket_id: str,
    body: ResolveTicketRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.resolve_ticket(store, ticket_id, body.resolution_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, str):
        raise HTTPException(status_code=422, detail=result)
    return result


# Comment endpoints
@router.get("/tickets/{ticket_id}/comments", response_model=CommentListResponse)
def list_ticket_comments(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_ticket_comments(store, ticket_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return result


@router.post("/tickets/{ticket_id}/comments", response_model=CommentResponse, status_code=201)
def create_ticket_comment(
    ticket_id: str,
    body: CommentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_ticket_comment(store, ticket_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return result


# Agent endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    team: Optional[str] = Query(default=None),
    is_available: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agents(
        store,
        search=search,
        tier=tier,
        team=team,
        is_available=is_available,
        page=page,
        page_size=page_size,
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_agent(store, body)
    if isinstance(result, str):
        raise HTTPException(status_code=400, detail=result)
    return result


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    agent = core.get_agent(store, agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    agent = core.update_agent(store, agent_id, body)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_agent(store, agent_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Agent not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)