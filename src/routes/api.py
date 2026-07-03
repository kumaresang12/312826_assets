from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    PatternCreate, PatternUpdate, PatternResponse, PatternListResponse,
    DeveloperCreate, DeveloperUpdate, DeveloperResponse, DeveloperListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Component Endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    migration_status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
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
        migration_status=migration_status,
        complexity=complexity,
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
    return None


# Pattern Endpoints
@router.get("/patterns", response_model=PatternListResponse)
def list_patterns(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="usage_count"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_patterns(
        store,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/patterns", response_model=PatternResponse, status_code=201)
def create_pattern(
    body: PatternCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_pattern(store, body)


@router.get("/patterns/{pattern_id}", response_model=PatternResponse)
def get_pattern(
    pattern_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    pattern = core.get_pattern(store, pattern_id)
    if not pattern:
        raise HTTPException(status_code=404, detail="Pattern not found")
    return pattern


@router.put("/patterns/{pattern_id}", response_model=PatternResponse)
def update_pattern(
    pattern_id: str,
    body: PatternUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    pattern = core.update_pattern(store, pattern_id, body)
    if not pattern:
        raise HTTPException(status_code=404, detail="Pattern not found")
    return pattern


@router.delete("/patterns/{pattern_id}", status_code=204)
def delete_pattern(
    pattern_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_pattern(store, pattern_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Pattern not found")
    return None


# Developer Endpoints
@router.get("/developers", response_model=DeveloperListResponse)
def list_developers(
    search: Optional[str] = Query(default=None),
    skill_level: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_developers(
        store,
        search=search,
        skill_level=skill_level,
        page=page,
        page_size=page_size,
    )


@router.post("/developers", response_model=DeveloperResponse, status_code=201)
def create_developer(
    body: DeveloperCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_developer(store, body)


@router.get("/developers/{developer_id}", response_model=DeveloperResponse)
def get_developer(
    developer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    developer = core.update_developer(store, developer_id, body)
    if not developer:
        raise HTTPException(status_code=404, detail="Developer not found")
    return developer


@router.delete("/developers/{developer_id}", status_code=204)
def delete_developer(
    developer_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_developer(store, developer_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Developer not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)