from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    DashboardStats, PhaseProgress, ActivityItem
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    state_type: Optional[str] = Query(default=None),
    migration_status: Optional[str] = Query(default=None),
    phase: Optional[int] = Query(default=None, ge=1, le=8),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store,
        search=search,
        component_type=component_type,
        state_type=state_type,
        migration_status=migration_status,
        phase=phase,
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
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_component(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_component(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_component(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Task endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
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
        status=status,
        priority=priority,
        component_id=component_id,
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
    result = core.create_task(store, body)
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/tasks/{id}", response_model=TaskResponse)
def get_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{id}", response_model=TaskResponse)
def update_task(
    id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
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


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/phase-progress", response_model=List[PhaseProgress])
def get_phase_progress(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_phase_progress(store)


@router.get("/dashboard/recent-activity", response_model=List[ActivityItem])
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_recent_activity(store, limit=limit)