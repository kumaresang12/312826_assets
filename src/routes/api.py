from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    PhaseCreate, PhaseUpdate, PhaseResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    RiskCreate, RiskUpdate, RiskResponse, RiskListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Phase Routes
@router.get("/phases", response_model=List[PhaseResponse])
def list_phases(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="phase_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.list_phases(store, status=status, sort_by=sort_by, order=order)
    return result


@router.post("/phases", response_model=PhaseResponse, status_code=201)
def create_phase(
    body: PhaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_phase(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Phase number already exists")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/phases/{phase_id}", response_model=PhaseResponse)
def get_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_phase(store, phase_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    return result


@router.put("/phases/{phase_id}", response_model=PhaseResponse)
def update_phase(
    phase_id: str,
    body: PhaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_phase(store, phase_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/phases/{phase_id}", status_code=204)
def delete_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_phase(store, phase_id)
    if not result:
        raise HTTPException(status_code=404, detail="Phase not found")
    return Response(status_code=204)


# Task Routes
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    phase_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee: Optional[str] = Query(default=None, max_length=100),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_tasks(
        store,
        phase_id=phase_id,
        status=status,
        priority=priority,
        assignee=assignee,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


# Risk Routes
@router.get("/risks", response_model=RiskListResponse)
def list_risks(
    type: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_risks(
        store,
        risk_type=type,
        severity=severity,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/risks", response_model=RiskResponse, status_code=201)
def create_risk(
    body: RiskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_risk(store, body)


@router.get("/risks/{risk_id}", response_model=RiskResponse)
def get_risk(
    risk_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_risk(store, risk_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Risk not found")
    return result


@router.put("/risks/{risk_id}", response_model=RiskResponse)
def update_risk(
    risk_id: str,
    body: RiskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_risk(store, risk_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Risk not found")
    return result


@router.delete("/risks/{risk_id}", status_code=204)
def delete_risk(
    risk_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_risk(store, risk_id)
    if not result:
        raise HTTPException(status_code=404, detail="Risk not found")
    return Response(status_code=204)


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)