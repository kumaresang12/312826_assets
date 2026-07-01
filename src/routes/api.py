"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    SubsystemCreate, SubsystemUpdate, SubsystemResponse, SubsystemListResponse,
    TestSuiteCreate, TestSuiteUpdate, TestSuiteResponse, TestSuiteListResponse,
    BuildConfigCreate, BuildConfigUpdate, BuildConfigResponse, BuildConfigListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Subsystem Routes
@router.get("/subsystems", response_model=SubsystemListResponse)
def list_subsystems(
    search: Optional[str] = Query(default=None),
    layer: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all subsystems with optional filtering."""
    return core.get_subsystems(
        store,
        search=search,
        layer=layer,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/subsystems", response_model=SubsystemResponse, status_code=201)
def create_subsystem(
    body: SubsystemCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new subsystem."""
    result = core.create_subsystem(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Subsystem with this name already exists")
    return result


@router.get("/subsystems/{subsystem_id}", response_model=SubsystemResponse)
def get_subsystem(
    subsystem_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get subsystem by ID."""
    result = core.get_subsystem(store, subsystem_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Subsystem not found")
    return result


@router.put("/subsystems/{subsystem_id}", response_model=SubsystemResponse)
def update_subsystem(
    subsystem_id: str,
    body: SubsystemUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a subsystem."""
    result = core.update_subsystem(store, subsystem_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Subsystem not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Subsystem with this name already exists")
    return result


@router.delete("/subsystems/{subsystem_id}", status_code=204)
def delete_subsystem(
    subsystem_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a subsystem."""
    result = core.delete_subsystem(store, subsystem_id)
    if not result:
        raise HTTPException(status_code=404, detail="Subsystem not found")
    return None


# Test Suite Routes
@router.get("/test-suites", response_model=TestSuiteListResponse)
def list_test_suites(
    subsystem_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="last_run_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all test suites with optional filtering."""
    return core.get_test_suites(
        store,
        subsystem_id=subsystem_id,
        test_type=test_type,
        status=status,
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
    if result is None:
        raise HTTPException(status_code=404, detail="Subsystem not found")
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
    return result


@router.delete("/test-suites/{test_suite_id}", status_code=204)
def delete_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test suite."""
    result = core.delete_test_suite(store, test_suite_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return None


@router.post("/test-suites/{test_suite_id}/run", response_model=TestSuiteResponse)
def run_test_suite(
    test_suite_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Execute a test suite."""
    result = core.run_test_suite(store, test_suite_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return result


# Build Config Routes
@router.get("/build-configs", response_model=BuildConfigListResponse)
def list_build_configs(
    compiler: Optional[str] = Query(default=None),
    cpp_standard: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all build configurations."""
    return core.get_build_configs(
        store,
        compiler=compiler,
        cpp_standard=cpp_standard,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/build-configs", response_model=BuildConfigResponse, status_code=201)
def create_build_config(
    body: BuildConfigCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new build configuration."""
    result = core.create_build_config(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Build configuration with this name already exists")
    return result


@router.get("/build-configs/{build_config_id}", response_model=BuildConfigResponse)
def get_build_config(
    build_config_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get build configuration by ID."""
    result = core.get_build_config(store, build_config_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Build configuration not found")
    return result


@router.put("/build-configs/{build_config_id}", response_model=BuildConfigResponse)
def update_build_config(
    build_config_id: str,
    body: BuildConfigUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a build configuration."""
    result = core.update_build_config(store, build_config_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Build configuration not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Build configuration with this name already exists")
    return result


@router.delete("/build-configs/{build_config_id}", status_code=204)
def delete_build_config(
    build_config_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a build configuration."""
    result = core.delete_build_config(store, build_config_id)
    if not result:
        raise HTTPException(status_code=404, detail="Build configuration not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)