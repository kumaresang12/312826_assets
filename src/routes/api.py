from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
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
    phase: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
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
        assigned_to=assigned_to,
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
        raise HTTPException(status_code=422, detail="Component with this name already exists")
    if isinstance(result, dict) and result.get("error") == "assigned_to_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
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
    if isinstance(result, dict) and result.get("error") == "assigned_to_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    if isinstance(result, dict) and result.get("error") == "duplicate_name":
        raise HTTPException(status_code=422, detail="Component with this name already exists")
    return result


@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_component(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return Response(status_code=204)


# Team Member Routes
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    certification_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(
        store,
        search=search,
        role=role,
        certification_status=certification_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_team_member(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Team member with this email already exists")
    return result


@router.get("/team-members/{id}", response_model=TeamMemberResponse)
def get_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_team_member(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{id}", response_model=TeamMemberResponse)
def update_team_member(
    id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_team_member(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and result.get("error") == "duplicate_email":
        raise HTTPException(status_code=422, detail="Team member with this email already exists")
    return result


@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_team_member(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return Response(status_code=204)


# Migration Task Routes
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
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
        priority=priority,
        component_id=component_id,
        assigned_to=assigned_to,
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
    if isinstance(result, dict) and result.get("error") == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and result.get("error") == "assigned_to_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.get("/migration-tasks/{id}", response_model=MigrationTaskResponse)
def get_migration_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_migration_task(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.put("/migration-tasks/{id}", response_model=MigrationTaskResponse)
def update_migration_task(
    id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_migration_task(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    if isinstance(result, dict) and result.get("error") == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and result.get("error") == "assigned_to_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.delete("/migration-tasks/{id}", status_code=204)
def delete_migration_task(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_migration_task(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return Response(status_code=204)


# Dashboard Stats Route
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)