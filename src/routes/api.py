from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    MigrationProjectCreate, MigrationProjectUpdate, MigrationProjectResponse,
    MigrationPhaseCreate, MigrationPhaseUpdate, MigrationPhaseResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse,
    DashboardStatsResponse, PaginatedMigrationProjectsResponse, PaginatedComponentsResponse
)
from src.services import core

router = APIRouter()

# Migration Projects
@router.get("/migration-projects", response_model=PaginatedMigrationProjectsResponse)
def get_migration_projects(
    status: Optional[str] = Query(None, regex="^(planning|in_progress|completed|on_hold)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migration_projects(store, status=status, page=page, page_size=page_size)

@router.post("/migration-projects", response_model=MigrationProjectResponse, status_code=201)
def create_migration_project(
    body: MigrationProjectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration_project(store, body)

@router.get("/migration-projects/{id}", response_model=MigrationProjectResponse)
def get_migration_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_migration_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Migration project not found")
    return project

@router.put("/migration-projects/{id}", response_model=MigrationProjectResponse)
def update_migration_project(
    id: str,
    body: MigrationProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.update_migration_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Migration project not found")
    return project

@router.delete("/migration-projects/{id}", status_code=204)
def delete_migration_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_migration_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration project not found")

# Migration Phases
@router.get("/migration-phases", response_model=List[MigrationPhaseResponse])
def get_migration_phases(
    project_id: str = Query(...),
    status: Optional[str] = Query(None, regex="^(not_started|in_progress|completed|blocked)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_migration_phases(store, project_id=project_id, status=status)

@router.post("/migration-phases", response_model=MigrationPhaseResponse, status_code=201)
def create_migration_phase(
    body: MigrationPhaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration_phase(store, body)

@router.put("/migration-phases/{id}", response_model=MigrationPhaseResponse)
def update_migration_phase(
    id: str,
    body: MigrationPhaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    phase = core.update_migration_phase(store, id, body)
    if not phase:
        raise HTTPException(status_code=404, detail="Migration phase not found")
    return phase

# Components
@router.get("/components", response_model=PaginatedComponentsResponse)
def get_components(
    project_id: Optional[str] = Query(None),
    phase_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(not_started|in_progress|completed|testing|blocked)$"),
    complexity: Optional[str] = Query(None, regex="^(low|medium|high)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store,
        project_id=project_id,
        phase_id=phase_id,
        status=status,
        complexity=complexity,
        page=page,
        page_size=page_size
    )

@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_component(store, body)

@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    component = core.get_component(store, id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    component = core.update_component(store, id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_component(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")

# Dashboard Stats
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    project_id: Optional[str] = Query(None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, project_id=project_id)