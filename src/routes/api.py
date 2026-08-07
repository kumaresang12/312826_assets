"""API route handlers."""
from typing import Any, Optional, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    LeadCreateRequest, LeadUpdateRequest, LeadResponse, LeadListResponse, LeadAssignRequest,
    SalesRepCreateRequest, SalesRepUpdateRequest, SalesRepResponse, SalesRepListResponse,
    FollowUpTaskCreateRequest, FollowUpTaskUpdateRequest, FollowUpTaskResponse, FollowUpTaskListResponse,
    TaskCompleteRequest, DashboardSummaryResponse
)
from src.services import core

router = APIRouter()


# Lead Routes
@router.get("/leads", response_model=LeadListResponse)
def list_leads(
    search: Optional[str] = Query(default=None),
    product_category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    created_from: Optional[date] = Query(default=None),
    created_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all leads with filtering and pagination."""
    return core.list_leads(
        store,
        search=search,
        product_category=product_category,
        status=status,
        priority=priority,
        assigned_to_id=assigned_to_id,
        created_from=created_from,
        created_to=created_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/leads", response_model=LeadResponse, status_code=201)
def create_lead(
    body: LeadCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new lead."""
    result = core.create_lead(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/leads/{lead_id}", response_model=LeadResponse)
def get_lead(
    lead_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific lead by ID."""
    result = core.get_lead(store, lead_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return result


@router.put("/leads/{lead_id}", response_model=LeadResponse)
def update_lead(
    lead_id: str,
    body: LeadUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a lead."""
    result = core.update_lead(store, lead_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return result


@router.delete("/leads/{lead_id}", status_code=204)
def delete_lead(
    lead_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a lead."""
    success = core.delete_lead(store, lead_id)
    if not success:
        raise HTTPException(status_code=404, detail="Lead not found")
    return None


@router.post("/leads/{lead_id}/assign", response_model=LeadResponse)
def assign_lead(
    lead_id: str,
    body: LeadAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Manually assign a lead to a sales rep."""
    result = core.assign_lead(store, lead_id, body.sales_rep_id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# Sales Rep Routes
@router.get("/sales-reps", response_model=SalesRepListResponse)
def list_sales_reps(
    search: Optional[str] = Query(default=None),
    team: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all sales representatives."""
    return core.list_sales_reps(
        store,
        search=search,
        team=team,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/sales-reps", response_model=SalesRepResponse, status_code=201)
def create_sales_rep(
    body: SalesRepCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new sales representative."""
    result = core.create_sales_rep(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/sales-reps/{sales_rep_id}", response_model=SalesRepResponse)
def get_sales_rep(
    sales_rep_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific sales representative."""
    result = core.get_sales_rep(store, sales_rep_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    return result


@router.put("/sales-reps/{sales_rep_id}", response_model=SalesRepResponse)
def update_sales_rep(
    sales_rep_id: str,
    body: SalesRepUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a sales representative."""
    result = core.update_sales_rep(store, sales_rep_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    return result


@router.delete("/sales-reps/{sales_rep_id}", status_code=204)
def delete_sales_rep(
    sales_rep_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a sales representative."""
    result = core.delete_sales_rep(store, sales_rep_id)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return None


# Follow-Up Task Routes
@router.get("/follow-up-tasks", response_model=FollowUpTaskListResponse)
def list_follow_up_tasks(
    lead_id: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    due_from: Optional[date] = Query(default=None),
    due_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all follow-up tasks."""
    return core.list_follow_up_tasks(
        store,
        lead_id=lead_id,
        assigned_to_id=assigned_to_id,
        status=status,
        task_type=task_type,
        due_from=due_from,
        due_to=due_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/follow-up-tasks", response_model=FollowUpTaskResponse, status_code=201)
def create_follow_up_task(
    body: FollowUpTaskCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new follow-up task."""
    result = core.create_follow_up_task(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.get("/follow-up-tasks/{task_id}", response_model=FollowUpTaskResponse)
def get_follow_up_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific follow-up task."""
    result = core.get_follow_up_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Follow-up task not found")
    return result


@router.put("/follow-up-tasks/{task_id}", response_model=FollowUpTaskResponse)
def update_follow_up_task(
    task_id: str,
    body: FollowUpTaskUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a follow-up task."""
    result = core.update_follow_up_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Follow-up task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


@router.delete("/follow-up-tasks/{task_id}", status_code=204)
def delete_follow_up_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a follow-up task."""
    success = core.delete_follow_up_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Follow-up task not found")
    return None


@router.post("/follow-up-tasks/{task_id}/complete", response_model=FollowUpTaskResponse)
def complete_follow_up_task(
    task_id: str,
    body: Optional[TaskCompleteRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    """Mark a follow-up task as completed."""
    notes = body.notes if body else None
    result = core.complete_follow_up_task(store, task_id, notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Follow-up task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=result["status_code"], detail=result["message"])
    return result


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard summary statistics."""
    return core.get_dashboard_summary(store)