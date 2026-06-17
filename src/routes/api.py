"""API route handlers for Migration Tracker API."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ComponentCreateRequest, ComponentUpdateRequest, ComponentResponse, ComponentListResponse,
    TestSuiteCreateRequest, TestSuiteUpdateRequest, TestSuiteResponse, TestSuiteListResponse,
    IncidentCreateRequest, IncidentUpdateRequest, IncidentResponse, IncidentListResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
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
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new component for migration tracking."""
    return core.create_component(store, body)


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a single component by ID."""
    component = core.get_component(store, component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a component."""
    component = core.update_component(store, component_id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    deleted = core.delete_component(store, component_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Component not found")
    return Response(status_code=204)


# TestSuite Routes
@router.get("/test-suites", response_model=TestSuiteListResponse)
def list_test_suites(
    search: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all test suites with filtering and pagination."""
    return core.get_test_suites(
        store,
        search=search,
        component_id=component_id,
        test_type=test_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new test suite."""
    component = core.get_component(store, body.component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return core.create_test_suite(store, body)


@router.get("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def get_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a single test suite by ID."""
    test_suite = core.get_test_suite(store, test_suite_id)
    if not test_suite:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return test_suite


@router.put("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def update_test_suite(
    test_suite_id: str,
    body: TestSuiteUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a test suite."""
    if body.component_id is not None:
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    
    test_suite = core.update_test_suite(store, test_suite_id, body)
    if not test_suite:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return test_suite


@router.delete("/test-suites/{test_suite_id}", status_code=204)
def delete_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test suite."""
    deleted = core.delete_test_suite(store, test_suite_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return Response(status_code=204)


# Incident Routes
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    search: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all support incidents with filtering and pagination."""
    return core.get_incidents(
        store,
        search=search,
        component_id=component_id,
        severity=severity,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new support incident."""
    if body.component_id is not None:
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    return core.create_incident(store, body)


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a single incident by ID."""
    incident = core.get_incident(store, incident_id)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    body: IncidentUpdateRequest,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an incident."""
    if body.component_id is not None:
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    
    incident = core.update_incident(store, incident_id, body)
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an incident."""
    deleted = core.delete_incident(store, incident_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Incident not found")
    return Response(status_code=204)


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)