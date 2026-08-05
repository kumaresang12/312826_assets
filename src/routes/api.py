from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    TicketCreate, TicketUpdate, TicketResponse, PaginatedTicketResponse,
    CommentCreate, CommentResponse, CommentListResponse,
    AgentCreate, AgentUpdate, AgentResponse, PaginatedAgentResponse,
    ProductCreate, ProductUpdate, ProductResponse, PaginatedProductResponse,
    AssignTicketRequest, TransitionTicketRequest, SupervisorReviewCreate,
    DashboardStats,
    StatusType, PriorityLabelType, CategoryType, SeverityType,
    SupervisorReviewStatusType
)
from src.services import core

router = APIRouter()


# Ticket Routes
@router.get("/tickets", response_model=PaginatedTicketResponse)
def list_tickets(
    search: Optional[str] = Query(default=None),
    status: Optional[StatusType] = Query(default=None),
    priority_label: Optional[PriorityLabelType] = Query(default=None),
    category: Optional[CategoryType] = Query(default=None),
    severity: Optional[SeverityType] = Query(default=None),
    assigned_agent_id: Optional[str] = Query(default=None),
    requires_supervisor_review: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="priority_score"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tickets(
        store,
        search=search,
        status=status,
        priority_label=priority_label,
        category=category,
        severity=severity,
        assigned_agent_id=assigned_agent_id,
        requires_supervisor_review=requires_supervisor_review,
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
    result = core.create_ticket(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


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
    result = core.update_ticket(store, ticket_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.delete("/tickets/{ticket_id}", status_code=204)
def delete_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_ticket(store, ticket_id):
        raise HTTPException(status_code=404, detail="Ticket not found")
    return Response(status_code=204)


@router.post("/tickets/{ticket_id}/assign", response_model=TicketResponse)
def assign_ticket(
    ticket_id: str,
    body: AssignTicketRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_ticket(store, ticket_id, body.agent_id)
    if not result:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


@router.post("/tickets/{ticket_id}/transition", response_model=TicketResponse)
def transition_ticket_status(
    ticket_id: str,
    body: TransitionTicketRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.transition_ticket_status(store, ticket_id, body.new_status, body.resolution_summary)
    if not result:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


# Comment Routes
@router.get("/tickets/{ticket_id}/comments", response_model=CommentListResponse)
def list_ticket_comments(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_ticket_comments(store, ticket_id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/tickets/{ticket_id}/comments", response_model=CommentResponse, status_code=201)
def create_ticket_comment(
    ticket_id: str,
    body: CommentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_ticket_comment(store, ticket_id, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


# Supervisor Review Routes
@router.get("/supervisor/reviews", response_model=PaginatedTicketResponse)
def list_supervisor_reviews(
    review_status: Optional[SupervisorReviewStatusType] = Query(default=None),
    priority_label: Optional[PriorityLabelType] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_supervisor_reviews(
        store,
        review_status=review_status,
        priority_label=priority_label,
        page=page,
        page_size=page_size,
    )


@router.post("/supervisor/reviews/{ticket_id}", response_model=TicketResponse)
def submit_supervisor_review(
    ticket_id: str,
    body: SupervisorReviewCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_supervisor_review(store, ticket_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return result


# Agent Routes
@router.get("/agents", response_model=PaginatedAgentResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    role: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agents(
        store,
        search=search,
        is_active=is_active,
        role=role,
        page=page,
        page_size=page_size,
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_agent(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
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
    result = core.update_agent(store, agent_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_agent(store, agent_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return Response(status_code=204)


# Product Routes
@router.get("/products", response_model=PaginatedProductResponse)
def list_products(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_products(
        store,
        search=search,
        is_active=is_active,
        page=page,
        page_size=page_size,
    )


@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(
    body: ProductCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_product(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    product = core.get_product(store, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.put("/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: str,
    body: ProductUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_product(store, product_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Product not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 400), detail=result["error"])
    return result


@router.delete("/products/{product_id}", status_code=204)
def delete_product(
    product_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_product(store, product_id)
    if result is False:
        raise HTTPException(status_code=404, detail="Product not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result.get("status_code", 422), detail=result["error"])
    return Response(status_code=204)


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)