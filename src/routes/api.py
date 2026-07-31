"""API route handlers for Migration Tracker."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TestSuiteCreate, TestSuiteUpdate, TestSuiteResponse, TestSuiteListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    module: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None),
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
        module=module,
        wave=wave,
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
    """Create a new component."""
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Component with this name already exists")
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
        raise HTTPException(status_code=400, detail="Component with this name already exists")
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


# TestSuite endpoints
@router.get("/test-suites", response_model=TestSuiteListResponse)
def list_test_suites(
    search: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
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
        test_type=type,
        status=status,
        component_id=component_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new test suite."""
    result = core.create_test_suite(store, body)
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "invalid_counts":
        raise HTTPException(status_code=400, detail="passed_count + failed_count cannot exceed test_count")
    return result


@router.get("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def get_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get test suite by ID."""
    result = core.get_test_suite(store, test_suite_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


@router.put("/test-suites/{test_suite_id}", response_model=TestSuiteResponse)
def update_test_suite(
    test_suite_id: str,
    body: TestSuiteUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a test suite."""
    result = core.update_test_suite(store, test_suite_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "invalid_counts":
        raise HTTPException(status_code=400, detail="passed_count + failed_count cannot exceed test_count")
    return result


@router.delete("/test-suites/{test_suite_id}", status_code=204)
def delete_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test suite."""
    success = core.delete_test_suite(store, test_suite_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return None


# Defect endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all defects with filtering and pagination."""
    return core.get_defects(
        store,
        search=search,
        priority=priority,
        status=status,
        component_id=component_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new defect."""
    result = core.create_defect(store, body)
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get defect by ID."""
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a defect."""
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a defect."""
    success = core.delete_defect(store, defect_id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard statistics."""
    return core.get_dashboard_stats(store)