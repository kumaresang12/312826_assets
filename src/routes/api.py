"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    EntityCreate, EntityUpdate, EntityResponse, EntityListResponse,
    TestComparisonCreate, TestComparisonUpdate, TestComparisonResponse, TestComparisonListResponse,
    DashboardStats, HealthResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Project Routes
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """List all migration projects."""
    return core.get_projects(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Create a new migration project."""
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get project details."""
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    """Update a project."""
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete a project."""
    deleted = core.delete_project(store, project_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Entity Routes
@router.get("/entities", response_model=EntityListResponse)
def list_entities(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    migration_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """List all migrated entities."""
    return core.get_entities(
        store,
        project_id=project_id,
        search=search,
        migration_status=migration_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/entities", response_model=EntityResponse, status_code=201)
def create_entity(
    body: EntityCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Create a new entity mapping."""
    project = core.get_project(store, body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_entity(store, body)


@router.get("/entities/{entity_id}", response_model=EntityResponse)
def get_entity(
    entity_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get entity details."""
    entity = core.get_entity(store, entity_id)
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return entity


@router.put("/entities/{entity_id}", response_model=EntityResponse)
def update_entity(
    entity_id: str,
    body: EntityUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    """Update an entity."""
    entity = core.update_entity(store, entity_id, body)
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return entity


@router.delete("/entities/{entity_id}", status_code=204)
def delete_entity(
    entity_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete an entity."""
    deleted = core.delete_entity(store, entity_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Entity not found")
    return None


# Test Comparison Routes
@router.get("/test-comparisons", response_model=TestComparisonListResponse)
def list_test_comparisons(
    entity_id: Optional[str] = Query(default=None),
    project_id: Optional[str] = Query(default=None),
    test_result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    """List all test comparisons."""
    return core.get_test_comparisons(
        store,
        entity_id=entity_id,
        project_id=project_id,
        test_result=test_result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-comparisons", response_model=TestComparisonResponse, status_code=201)
def create_test_comparison(
    body: TestComparisonCreate,
    store: dict[str, Any] = Depends(get_store)
):
    """Create a new test comparison."""
    entity = core.get_entity(store, body.entity_id)
    if not entity:
        raise HTTPException(status_code=404, detail="Entity not found")
    return core.create_test_comparison(store, body)


@router.get("/test-comparisons/{comparison_id}", response_model=TestComparisonResponse)
def get_test_comparison(
    comparison_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Get test comparison details."""
    comparison = core.get_test_comparison(store, comparison_id)
    if not comparison:
        raise HTTPException(status_code=404, detail="Test comparison not found")
    return comparison


@router.put("/test-comparisons/{comparison_id}", response_model=TestComparisonResponse)
def update_test_comparison(
    comparison_id: str,
    body: TestComparisonUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    """Update a test comparison."""
    comparison = core.update_test_comparison(store, comparison_id, body)
    if not comparison:
        raise HTTPException(status_code=404, detail="Test comparison not found")
    return comparison


@router.delete("/test-comparisons/{comparison_id}", status_code=204)
def delete_test_comparison(
    comparison_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Delete a test comparison."""
    deleted = core.delete_test_comparison(store, comparison_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Test comparison not found")
    return None


@router.post("/test-comparisons/{comparison_id}/run", response_model=TestComparisonResponse)
def run_test_comparison(
    comparison_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    """Execute a test comparison and update results."""
    comparison = core.run_test_comparison(store, comparison_id)
    if not comparison:
        raise HTTPException(status_code=404, detail="Test comparison not found")
    return comparison


# Dashboard Stats
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)