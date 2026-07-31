from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    MetricCreate, MetricResponse, MetricListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store,
        search=search,
        status=status,
        phase=phase,
        complexity=complexity,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_component(store, body)


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    component = core.get_component(store, component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    component = core.update_component(store, component_id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_component(store, component_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Component not found")
    return Response(status_code=204)


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        component_id=component_id,
        status=status,
        priority=priority,
        assignee=assignee,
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
    # Verify component exists
    component = core.get_component(store, body.component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    task = core.get_task(store, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    # If component_id is being changed, verify new component exists
    if body.component_id:
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    
    task = core.update_task(store, task_id, body)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_task(store, task_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


# Metric endpoints
@router.get("/metrics", response_model=MetricListResponse)
def list_metrics(
    metric_type: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_metrics(
        store,
        metric_type=metric_type,
        environment=environment,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/metrics", response_model=MetricResponse, status_code=201)
def create_metric(
    body: MetricCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_metric(store, body)


@router.get("/metrics/{metric_id}", response_model=MetricResponse)
def get_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    metric = core.get_metric(store, metric_id)
    if not metric:
        raise HTTPException(status_code=404, detail="Metric not found")
    return metric


@router.delete("/metrics/{metric_id}", status_code=204)
def delete_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_metric(store, metric_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Metric not found")
    return Response(status_code=204)


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)