from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    TicketCreate, TicketUpdate, TicketResponse, TicketListResponse,
    AssignTicketRequest, UpdateStatusRequest,
    CommentCreate, CommentResponse, CommentListResponse,
    AgentCreate, AgentUpdate, AgentResponse, AgentListResponse,
    CategoryCreate, CategoryUpdate, CategoryResponse, CategoryListResponse,
    CustomerCreate, CustomerUpdate, CustomerResponse, CustomerListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Ticket endpoints
@router.get("/tickets", response_model=TicketListResponse)
def list_tickets(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assigned_agent_id: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    category_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_tickets(
        store, search=search, status=status, priority=priority,
        assigned_agent_id=assigned_agent_id, customer_id=customer_id,
        category_id=category_id, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(
    body: TicketCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_ticket(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/tickets/{ticket_id}", response_model=TicketResponse)
def get_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_ticket(store, ticket_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return result


@router.put("/tickets/{ticket_id}", response_model=TicketResponse)
def update_ticket(
    ticket_id: str,
    body: TicketUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_ticket(store, ticket_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/tickets/{ticket_id}", status_code=204)
def delete_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_ticket(store, ticket_id)
    if not success:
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.patch("/tickets/{ticket_id}/status", response_model=TicketResponse)
def update_ticket_status(
    ticket_id: str,
    body: UpdateStatusRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_ticket_status(
        store, ticket_id, body.status,
        body.resolution_summary, body.resolution_category
    )
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


# Comment endpoints
@router.get("/tickets/{ticket_id}/comments", response_model=CommentListResponse)
def list_ticket_comments(
    ticket_id: str,
    include_internal: bool = Query(default=False),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_ticket_comments(store, ticket_id, include_internal)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return result


@router.post("/tickets/{ticket_id}/comments", response_model=CommentResponse, status_code=201)
def create_comment(
    ticket_id: str,
    body: CommentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_comment(store, ticket_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return result


# Agent endpoints
@router.get("/agents", response_model=AgentListResponse)
def list_agents(
    search: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    is_available: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_agents(
        store, search=search, tier=tier, is_available=is_available,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/agents", response_model=AgentResponse, status_code=201)
def create_agent(
    body: AgentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_agent(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/agents/{agent_id}", response_model=AgentResponse)
def get_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return result


@router.put("/agents/{agent_id}", response_model=AgentResponse)
def update_agent(
    agent_id: str,
    body: AgentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_agent(store, agent_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/agents/{agent_id}", status_code=204)
def delete_agent(
    agent_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_agent(store, agent_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Category endpoints
@router.get("/categories", response_model=CategoryListResponse)
def list_categories(
    parent_id: Optional[str] = Query(default=None),
    level: Optional[int] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_categories(store, parent_id=parent_id, level=level)


@router.post("/categories", response_model=CategoryResponse, status_code=201)
def create_category(
    body: CategoryCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_category(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/categories/{category_id}", response_model=CategoryResponse)
def get_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_category(store, category_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: str,
    body: CategoryUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_category(store, category_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return result


@router.delete("/categories/{category_id}", status_code=204)
def delete_category(
    category_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_category(store, category_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Category not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Customer endpoints
@router.get("/customers", response_model=CustomerListResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_customers(
        store, search=search, tier=tier,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(
    body: CustomerCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_customer(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_customer(store, customer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: str,
    body: CustomerUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_customer(store, customer_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(
    customer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_customer(store, customer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["error"])
    return None


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)