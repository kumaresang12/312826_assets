from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_application(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return Response(status_code=204)


# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_waves(
        store,
        application_id=application_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_wave(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Wave number already exists for this application")
    if result == "invalid_dates":
        raise HTTPException(status_code=400, detail="end_date must be >= start_date")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Wave number already exists for this application")
    if result == "invalid_dates":
        raise HTTPException(status_code=400, detail="end_date must be >= start_date")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_wave(store, wave_id)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    return Response(status_code=204)


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_tasks(
        store,
        search=search,
        wave_id=wave_id,
        status=status,
        priority=priority,
        assignee=assignee,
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
        raise HTTPException(status_code=404, detail="Wave not found")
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


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)