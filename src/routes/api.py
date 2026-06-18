from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    DeveloperCreate, DeveloperUpdate, DeveloperResponse, DeveloperListResponse,
    MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskResponse, MigrationTaskListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    state_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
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
        component_type=component_type,
        state_type=state_type,
        priority=priority,
        assignee_id=assignee_id,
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
    if result == "developer_not_found":
        raise HTTPException(status_code=404, detail="Developer not found")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "developer_not_found":
        raise HTTPException(status_code=404, detail="Developer not found")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return Response(status_code=204)


# Developer Routes
@router.get("/developers", response_model=DeveloperListResponse)
def list_developers(
    search: Optional[str] = Query(default=None),
    skill_level: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_developers(
        store,
        search=search,
        skill_level=skill_level,
        is_active=is_active,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/developers", response_model=DeveloperResponse, status_code=201)
def create_developer(
    body: DeveloperCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_developer(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Developer with this email already exists")
    return result


@router.get("/developers/{developer_id}", response_model=DeveloperResponse)
def get_developer(
    developer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_developer(store, developer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Developer not found")
    return result


@router.put("/developers/{developer_id}", response_model=DeveloperResponse)
def update_developer(
    developer_id: str,
    body: DeveloperUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_developer(store, developer_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Developer not found")
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Developer with this email already exists")
    return result


@router.delete("/developers/{developer_id}", status_code=204)
def delete_developer(
    developer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_developer(store, developer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Developer not found")
    return Response(status_code=204)


# Migration Task Routes
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    developer_id: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migration_tasks(
        store,
        search=search,
        status=status,
        component_id=component_id,
        developer_id=developer_id,
        phase=phase,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migration-tasks", response_model=MigrationTaskResponse, status_code=201)
def create_migration_task(
    body: MigrationTaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_migration_task(store, body)
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "developer_not_found":
        raise HTTPException(status_code=404, detail="Developer not found")
    return result


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(
    task_id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_migration_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "developer_not_found":
        raise HTTPException(status_code=404, detail="Developer not found")
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_migration_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return Response(status_code=204)


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)