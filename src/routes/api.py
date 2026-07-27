from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date
from src.database import get_store
from src.schemas import *
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Ticket endpoints
@router.get("/tickets")
def get_tickets(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None), 
    priority: Optional[str] = Query(None),
    assigned_team: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_tickets(
        store, 
        status=status,
        category=category,
        priority=priority, 
        assigned_team=assigned_team,
        search=search,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["tickets"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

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

@router.post("/tickets/{id}/comments", response_model=CommentResponse, status_code=201)
def add_ticket_comment(id: str, body: CommentCreateRequest, store: dict[str, Any] = Depends(get_store)):
    comment = core.add_ticket_comment(store, id, body)
    if not comment:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return comment

@router.post("/tickets/{id}/escalate", response_model=TicketResponse)
def escalate_ticket(id: str, body: EscalationRequest, store: dict[str, Any] = Depends(get_store)):
    ticket = core.escalate_ticket(store, id, body)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

# Team endpoints
@router.get("/teams")
def get_teams(store: dict[str, Any] = Depends(get_store)):
    return core.get_teams(store)

@router.post("/teams", response_model=TeamResponse, status_code=201)
def create_team(body: TeamCreateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_team(store, body)

@router.get("/teams/{id}", response_model=TeamResponse)
def get_team(id: str, store: dict[str, Any] = Depends(get_store)):
    team = core.get_team(store, id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team

@router.put("/teams/{id}", response_model=TeamResponse)
def update_team(id: str, body: TeamUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    team = core.update_team(store, id, body)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team

@router.delete("/teams/{id}", status_code=204)
def delete_team(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_team(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Team not found")

# Analytics endpoint
@router.get("/analytics/metrics", response_model=AnalyticsResponse)
def get_analytics_metrics(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    team_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_analytics_metrics(store, start_date, end_date, team_id)