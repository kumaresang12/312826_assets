from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from datetime import datetime

from src.database import get_store
from src.schemas import (
    LeadCreate, LeadUpdate, LeadResponse, LeadListResponse, LeadAssignment, PriorityOverride,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse, TaskCompletion,
    SalesRepCreate, SalesRepUpdate, SalesRepResponse, SalesRepListResponse, WorkloadStats,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Lead Endpoints
@router.get("/leads", response_model=LeadListResponse)
def list_leads(
    search: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignment_tier: Optional[str] = Query(default=None),
    assigned_rep_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_leads(
        store, search=search, priority=priority, assignment_tier=assignment_tier,
        assigned_rep_id=assigned_rep_id, sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/leads", response_model=LeadResponse, status_code=201)
def create_lead(body: LeadCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_lead(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/leads/{lead_id}", response_model=LeadResponse)
def get_lead(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_lead(store, lead_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return result


@router.put("/leads/{lead_id}", response_model=LeadResponse)
def update_lead(lead_id: str, body: LeadUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_lead(store, lead_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/leads/{lead_id}", status_code=204)
def delete_lead(lead_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_lead(store, lead_id)
    if not success:
        raise HTTPException(status_code=404, detail="Lead not found")
    return None


@router.post("/leads/{lead_id}/assign", response_model=LeadResponse)
def assign_lead(lead_id: str, body: LeadAssignment, store: dict[str, Any] = Depends(get_store)):
    result = core.assign_lead(store, lead_id, body.assigned_rep_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/leads/{lead_id}/override-priority", response_model=LeadResponse)
def override_lead_priority(lead_id: str, body: PriorityOverride, store: dict[str, Any] = Depends(get_store)):
    result = core.override_lead_priority(store, lead_id, body.priority, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return result


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    lead_id: Optional[str] = Query(default=None),
    assigned_rep_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    task_type: Optional[str] = Query(default=None),
    due_before: Optional[datetime] = Query(default=None),
    due_after: Optional[datetime] = Query(default=None),
    sort_by: str = Query(default="due_at"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_tasks(
        store, lead_id=lead_id, assigned_rep_id=assigned_rep_id, status=status,
        task_type=task_type, due_before=due_before, due_after=due_after,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(body: TaskCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(task_id: str, body: TaskUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/{task_id}/complete", response_model=TaskResponse)
def complete_task(task_id: str, body: Optional[TaskCompletion] = None, store: dict[str, Any] = Depends(get_store)):
    completion_notes = body.completion_notes if body else None
    result = core.complete_task(store, task_id, completion_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


# Sales Rep Endpoints
@router.get("/sales-reps", response_model=SalesRepListResponse)
def list_sales_reps(
    search: Optional[str] = Query(default=None),
    tier: Optional[str] = Query(default=None),
    territory: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_sales_reps(
        store, search=search, tier=tier, territory=territory,
        is_active=is_active, page=page, page_size=page_size
    )


@router.post("/sales-reps", response_model=SalesRepResponse, status_code=201)
def create_sales_rep(body: SalesRepCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_sales_rep(store, body)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/sales-reps/{rep_id}", response_model=SalesRepResponse)
def get_sales_rep(rep_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_sales_rep(store, rep_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    return result


@router.put("/sales-reps/{rep_id}", response_model=SalesRepResponse)
def update_sales_rep(rep_id: str, body: SalesRepUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_sales_rep(store, rep_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/sales-reps/{rep_id}", status_code=204)
def delete_sales_rep(rep_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_sales_rep(store, rep_id)
    if not success:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    return None


@router.get("/sales-reps/{rep_id}/workload", response_model=WorkloadStats)
def get_sales_rep_workload(rep_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_sales_rep_workload(store, rep_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Sales rep not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/recent-leads", response_model=List[LeadResponse])
def get_recent_leads(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_recent_leads(store, limit)


@router.get("/dashboard/overdue-tasks", response_model=List[TaskResponse])
def get_overdue_tasks(
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_overdue_tasks(store, limit)