"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    TestRunCreate, TestRunUpdate, TestRunResponse, TestRunListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    DashboardStats, HealthResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Module Endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration modules."""
    return core.get_modules(
        store,
        search=search,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration module."""
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a module by ID."""
    result = core.get_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{module_id}", response_model=ModuleResponse)
def update_module(
    module_id: str,
    body: ModuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a module."""
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "name_immutable":
        raise HTTPException(status_code=400, detail="Module name cannot be changed after creation")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a module."""
    result = core.delete_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "has_incidents":
        raise HTTPException(status_code=400, detail="Cannot delete module with associated incidents. Resolve incidents first.")
    return None


# TestRun Endpoints
@router.get("/test-runs", response_model=TestRunListResponse)
def list_test_runs(
    module_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all test runs."""
    return core.get_test_runs(
        store,
        module_id=module_id,
        test_type=test_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-runs", response_model=TestRunResponse, status_code=201)
def create_test_run(
    body: TestRunCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new test run."""
    result = core.create_test_run(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "invalid_test_counts":
        raise HTTPException(status_code=400, detail="passed_tests + failed_tests cannot exceed total_tests")
    return result


@router.get("/test-runs/{test_run_id}", response_model=TestRunResponse)
def get_test_run(
    test_run_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a test run by ID."""
    result = core.get_test_run(store, test_run_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test run not found")
    return result


@router.put("/test-runs/{test_run_id}", response_model=TestRunResponse)
def update_test_run(
    test_run_id: str,
    body: TestRunUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a test run."""
    result = core.update_test_run(store, test_run_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test run not found")
    if result == "invalid_test_counts":
        raise HTTPException(status_code=400, detail="passed_tests + failed_tests cannot exceed total_tests")
    return result


@router.delete("/test-runs/{test_run_id}", status_code=204)
def delete_test_run(
    test_run_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test run."""
    result = core.delete_test_run(store, test_run_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test run not found")
    return None


# Incident Endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    module_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all incidents."""
    return core.get_incidents(
        store,
        module_id=module_id,
        severity=severity,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new incident."""
    result = core.create_incident(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get an incident by ID."""
    result = core.get_incident(store, incident_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an incident."""
    result = core.update_incident(store, incident_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an incident."""
    result = core.delete_incident(store, incident_id)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)