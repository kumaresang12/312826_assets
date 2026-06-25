"""API route handlers."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TestResultCreate, TestResultResponse, TestResultListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    tier: Optional[int] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all applications in the migration program."""
    return core.get_applications(
        store,
        tier=tier,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new application for migration tracking."""
    result = core.create_application(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Application name already exists")
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get application details by ID."""
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an application."""
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "duplicate_name":
        raise HTTPException(status_code=400, detail="Application name already exists")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an application."""
    success = core.delete_application(store, application_id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    application_id: Optional[str] = Query(default=None),
    migration_status: Optional[str] = Query(default=None),
    pattern: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all components being migrated."""
    return core.get_components(
        store,
        application_id=application_id,
        migration_status=migration_status,
        pattern=pattern,
        search=search,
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
    """Create a new component for migration."""
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get component details by ID."""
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
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    success = core.delete_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Test Result endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    component_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all test results."""
    return core.get_test_results(
        store,
        component_id=component_id,
        test_type=test_type,
        passed=passed,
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
    return result


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get test result details by ID."""
    result = core.get_test_result(store, test_result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test result."""
    success = core.delete_test_result(store, test_result_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get aggregated migration dashboard statistics."""
    return core.get_dashboard_stats(store)