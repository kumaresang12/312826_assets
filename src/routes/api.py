from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    TicketRequest, TicketUpdateRequest, TicketResponse, TicketAssignRequest,
    AgentRequest, AgentUpdateRequest, AgentResponse,
    KnowledgeArticleRequest, KnowledgeArticleUpdateRequest, KnowledgeArticleResponse,
    DashboardStatsResponse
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
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    assigned_to: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tickets(
        store, category=category, status=status, priority=priority,
        assigned_to=assigned_to, search=search, page=page, page_size=page_size
    )

@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(body: TicketRequest, store: dict[str, Any] = Depends(get_store)):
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

@router.delete("/tickets/{id}", status_code=204)
def delete_ticket(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_ticket(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Ticket not found")

@router.post("/tickets/{id}/assign", response_model=TicketResponse)
def assign_ticket(id: str, body: TicketAssignRequest, store: dict[str, Any] = Depends(get_store)):
    ticket = core.assign_ticket(store, id, body.agent_id)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket or agent not found")
    return ticket

# Agent endpoints
@router.get("/agents")
def get_agents(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    tier: Optional[int] = Query(None, ge=1, le=3),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_agents(
        store, status=status, category=category, tier=tier, 
        page=page, page_size=page_size
    )

@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(body: AgentRequest, store: dict[str, Any] = Depends(get_store)):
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

@router.delete("/agents/{id}", status_code=204)
def delete_agent(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_agent(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Agent not found")

# Knowledge base endpoints
@router.get("/knowledge-base")
def get_knowledge_articles(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_knowledge_articles(
        store, search=search, category=category, status=status,
        page=page, page_size=page_size
    )

@router.post("/knowledge-base", response_model=KnowledgeArticleResponse, status_code=201)
def create_knowledge_article(body: KnowledgeArticleRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_knowledge_article(store, body)

@router.get("/knowledge-base/{id}", response_model=KnowledgeArticleResponse)
def get_knowledge_article(id: str, store: dict[str, Any] = Depends(get_store)):
    article = core.get_knowledge_article(store, id)
    if not article:
        raise HTTPException(status_code=404, detail="Knowledge article not found")
    return article

@router.put("/knowledge-base/{id}", response_model=KnowledgeArticleResponse)
def update_knowledge_article(id: str, body: KnowledgeArticleUpdateRequest, store: dict[str, Any] = Depends(get_store)):
    article = core.update_knowledge_article(store, id, body)
    if not article:
        raise HTTPException(status_code=404, detail="Knowledge article not found")
    return article

@router.delete("/knowledge-base/{id}", status_code=204)
def delete_knowledge_article(id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_knowledge_article(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Knowledge article not found")

# Dashboard stats
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)