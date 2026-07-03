"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    DeveloperCreate, DeveloperUpdate, DeveloperResponse, DeveloperListResponse,
    MigrationNoteCreate, MigrationNoteResponse, MigrationNoteListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Component routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all components with filtering and pagination."""
    return core.get_components(
        store,
        search=search,
        status=status,
        component_type=component_type,
        priority=priority,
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
    """Create a new component for migration tracking."""
    result = core.create_component(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific component by ID."""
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
    """Update a component."""
    result = core.update_component(store, component_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    deleted = core.delete_component(store, component_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Developer routes
@router.get("/developers", response_model=DeveloperListResponse)
def list_developers(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all developers."""
    return core.get_developers(
        store,
        search=search,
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
    """Create a new developer."""
    result = core.create_developer(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/developers/{developer_id}", response_model=DeveloperResponse)
def get_developer(
    developer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific developer by ID."""
    developer = core.get_developer(store, developer_id)
    if not developer:
        raise HTTPException(status_code=404, detail="Developer not found")
    return developer


@router.put("/developers/{developer_id}", response_model=DeveloperResponse)
def update_developer(
    developer_id: str,
    body: DeveloperUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a developer."""
    result = core.update_developer(store, developer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Developer not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/developers/{developer_id}", status_code=204)
def delete_developer(
    developer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a developer."""
    deleted = core.delete_developer(store, developer_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Developer not found")
    return None


# Migration Note routes
@router.get("/migration-notes", response_model=MigrationNoteListResponse)
def list_migration_notes(
    component_id: Optional[str] = Query(default=None),
    note_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List migration notes with filtering."""
    return core.get_migration_notes(
        store,
        component_id=component_id,
        note_type=note_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migration-notes", response_model=MigrationNoteResponse, status_code=201)
def create_migration_note(
    body: MigrationNoteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration note."""
    result = core.create_migration_note(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.delete("/migration-notes/{note_id}", status_code=204)
def delete_migration_note(
    note_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration note."""
    deleted = core.delete_migration_note(store, note_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Migration note not found")
    return None


# Dashboard routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard statistics."""
    return core.get_dashboard_stats(store)