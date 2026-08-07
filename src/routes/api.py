from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import date

from src.database import get_store
from src.schemas import (
    LeadCreate,
    LeadUpdate,
    LeadResponse,
    LeadListResponse,
    ReassignRequest,
    SalesRepCreate,
    SalesRepUpdate,
    SalesRepResponse,
    SalesRepListResponse,
    FollowUpTaskCreate,
    FollowUpTaskUpdate,
    FollowUpTaskResponse,
    FollowUpTaskListResponse,
    CompleteTaskRequest,
    DashboardSummary,
)
from src.services import core

router = APIRouter()


# Lead endpoints
@router.get("/leads", response_model=LeadListResponse)
def list_leads(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    product_category: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_leads(
        store,
        search=search,
        status=status,
        product_category=product_category,
        priority=priority,
        assigned_to_id=assigned_to_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/leads", response_model=LeadResponse, status_code=201)
def create_lead(body: LeadCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_lead(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate":
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "Email already exists",
                    "existing_lead_id": result.get("existing_id"),
                },
            )
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/leads/{lead_id}", response_model=LeadResponse)
def get_lead(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    lead = core.get_lead(store, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.put("/leads/{lead_id}", response_model=LeadResponse)
def update_lead(
    lead_id: str, body: LeadUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_lead(store, lead_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Lead not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.delete("/leads/{lead_id}", status_code=204)
def delete_lead(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_lead(store, lead_id)
    if not success:
        raise HTTPException(status_code=404, detail="Lead not found")
    return None


@router.post("/leads/{lead_id}/reassign", response_model=LeadResponse)
def reassign_lead(
    lead_id: str, body: ReassignRequest, store: dict[str, Any] = Depends(get_store)
):
    result = core.reassign_lead(store, lead_id, body.sales_rep_id, body.reason)
    if not result:
        raise HTTPException(status_code=404, detail="Lead not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "rep_not_found":
            raise HTTPException(status_code=404, detail="Sales rep not found")
        raise HTTPException(status_code=422, detail=result["message"])
    return result


# Sales Rep endpoints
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
def create_sales_rep(body: SalesRepCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_sales_rep(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/sales-reps/{sales_rep_id}", response_model=SalesRepResponse)
def get_sales_rep(sales_rep_id: str, store: dict[str, Any] = Depends(get_store)):
    rep = core.get_sales_rep(store, sales_rep_id)
    if not rep:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    return rep


@router.put("/sales-reps/{sales_rep_id}", response_model=SalesRepResponse)
def update_sales_rep(
    sales_rep_id: str, body: SalesRepUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_sales_rep(store, sales_rep_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    return result


@router.delete("/sales-reps/{sales_rep_id}", status_code=204)
def delete_sales_rep(sales_rep_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_sales_rep(store, sales_rep_id)
    if not result:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return None


# Follow-Up Task endpoints
@router.get("/follow-up-tasks", response_model=FollowUpTaskListResponse)
def list_follow_up_tasks(
    lead_id: Optional[str] = Query(default=None),
    assigned_to_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    due_date_from: Optional[date] = Query(default=None),
    due_date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_follow_up_tasks(
        store,
        lead_id=lead_id,
        assigned_to_id=assigned_to_id,
        status=status,
        task_type=task_type,
        due_date_from=due_date_from,
        due_date_to=due_date_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/follow-up-tasks", response_model=FollowUpTaskResponse, status_code=201)
def create_follow_up_task(
    body: FollowUpTaskCreate, store: dict[str, Any] = Depends(get_store)
):
    result = core.create_follow_up_task(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "lead_not_found":
            raise HTTPException(status_code=404, detail="Lead not found")
        if result["error"] == "rep_not_found":
            raise HTTPException(status_code=404, detail="Sales rep not found")
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.get("/follow-up-tasks/{task_id}", response_model=FollowUpTaskResponse)
def get_follow_up_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    task = core.get_follow_up_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/follow-up-tasks/{task_id}", response_model=FollowUpTaskResponse)
def update_follow_up_task(
    task_id: str, body: FollowUpTaskUpdate, store: dict[str, Any] = Depends(get_store)
):
    result = core.update_follow_up_task(store, task_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "rep_not_found":
            raise HTTPException(status_code=404, detail="Sales rep not found")
        raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.delete("/follow-up-tasks/{task_id}", status_code=204)
def delete_follow_up_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_follow_up_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/follow-up-tasks/{task_id}/complete", response_model=FollowUpTaskResponse)
def complete_follow_up_task(
    task_id: str,
    body: Optional[CompleteTaskRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    notes = body.notes if body else None
    result = core.complete_follow_up_task(store, task_id, notes)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["message"])
    return result


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)