from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    OnboardingCreate,
    OnboardingUpdate,
    OnboardingResponse,
    OnboardingListResponse,
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskListResponse,
    TaskCompleteRequest,
    ExceptionCreate,
    ExceptionUpdate,
    ExceptionResponse,
    ExceptionListResponse,
    ExceptionResolveRequest,
    ExceptionEscalateRequest,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Onboarding endpoints
@router.get("/onboardings", response_model=OnboardingListResponse)
def list_onboardings(
    status: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None, max_length=100),
    assignee_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_onboardings(
        store,
        status=status,
        department=department,
        assignee_id=assignee_id,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/onboardings", response_model=OnboardingResponse, status_code=201)
def create_onboarding(
    body: OnboardingCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_onboarding(store, body)


@router.get("/onboardings/{id}", response_model=OnboardingResponse)
def get_onboarding(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_onboarding(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Onboarding not found")
    return result


@router.put("/onboardings/{id}", response_model=OnboardingResponse)
def update_onboarding(
    id: str,
    body: OnboardingUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_onboarding(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Onboarding not found")
    return result


@router.delete("/onboardings/{id}", status_code=204)
def delete_onboarding(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_onboarding(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Onboarding not found")
    return None


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    onboarding_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    owner_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        onboarding_id=onboarding_id,
        status=status,
        owner_type=owner_type,
        priority=priority,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Onboarding not found")
    if isinstance(result, dict) and result.get("error") == "depends_on_task_not_found":
        raise HTTPException(status_code=404, detail="Depends on task not found")
    return result


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{id}", status_code=204)
def delete_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


@router.post("/tasks/{id}/complete", response_model=TaskResponse)
def complete_task(
    id: str,
    body: Optional[TaskCompleteRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    completion_notes = body.completion_notes if body else None
    result = core.complete_task(store, id, completion_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if isinstance(result, dict) and result.get("error") == "invalid_state":
        raise HTTPException(status_code=422, detail="Task is already completed or skipped")
    return result


# Exception endpoints
@router.get("/exceptions", response_model=ExceptionListResponse)
def list_exceptions(
    onboarding_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_exceptions(
        store,
        onboarding_id=onboarding_id,
        severity=severity,
        status=status,
        category=category,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/exceptions", response_model=ExceptionResponse, status_code=201)
def create_exception(
    body: ExceptionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_exception(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Onboarding not found")
    if isinstance(result, dict) and result.get("error") == "task_not_found":
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.get("/exceptions/{id}", response_model=ExceptionResponse)
def get_exception(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_exception(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Exception not found")
    return result


@router.put("/exceptions/{id}", response_model=ExceptionResponse)
def update_exception(
    id: str,
    body: ExceptionUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_exception(store, id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Exception not found")
    return result


@router.delete("/exceptions/{id}", status_code=204)
def delete_exception(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_exception(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Exception not found")
    return None


@router.post("/exceptions/{id}/resolve", response_model=ExceptionResponse)
def resolve_exception(
    id: str,
    body: ExceptionResolveRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.resolve_exception(store, id, body.resolution_notes)
    if result is None:
        raise HTTPException(status_code=404, detail="Exception not found")
    if isinstance(result, dict) and result.get("error") == "invalid_state":
        raise HTTPException(status_code=422, detail="Exception is already resolved")
    return result


@router.post("/exceptions/{id}/escalate", response_model=ExceptionResponse)
def escalate_exception(
    id: str,
    body: ExceptionEscalateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.escalate_exception(store, id, body.escalation_reason, body.escalate_to)
    if result is None:
        raise HTTPException(status_code=404, detail="Exception not found")
    if isinstance(result, dict) and result.get("error") == "invalid_state":
        raise HTTPException(status_code=422, detail="Exception is already resolved")
    return result


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)