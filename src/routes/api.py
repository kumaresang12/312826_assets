"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    ComponentResponse,
    ComponentListResponse,
    MigrationTaskCreate,
    MigrationTaskUpdate,
    MigrationTaskResponse,
    MigrationTaskListResponse,
    TestResultCreate,
    TestResultResponse,
    TestResultListResponse,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Component Endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None),
    migration_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all UI components."""
    return core.get_components(
        store,
        search=search,
        category=category,
        migration_status=migration_status,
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
    """Create a new UI component."""
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Component name must be unique")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get component by ID."""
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
    """Update a component."""
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Component name must be unique")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    result = core.delete_component(store, component_id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return Response(status_code=204)


# Migration Task Endpoints
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration tasks."""
    return core.get_migration_tasks(
        store,
        search=search,
        status=status,
        priority=priority,
        component_id=component_id,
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
    """Create a new migration task."""
    result = core.create_migration_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration task by ID."""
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
    """Update a migration task."""
    result = core.update_migration_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration task."""
    result = core.delete_migration_task(store, task_id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return Response(status_code=204)


# Test Result Endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    component_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="run_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all test results."""
    return core.get_test_results(
        store,
        component_id=component_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Record a new test result."""
    result = core.create_test_result(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "validation_error":
        raise HTTPException(status_code=422, detail="tests_passed cannot exceed tests_total")
    return result


@router.get("/test-results/{result_id}", response_model=TestResultResponse)
def get_test_result(
    result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get test result by ID."""
    result = core.get_test_result(store, result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{result_id}", status_code=204)
def delete_test_result(
    result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test result."""
    result = core.delete_test_result(store, result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return Response(status_code=204)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard statistics."""
    return core.get_dashboard_stats(store)