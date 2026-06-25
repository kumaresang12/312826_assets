"""API route handlers for Migration Tracker."""
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate,
    ComponentListResponse,
    ComponentResponse,
    ComponentUpdate,
    DashboardStats,
    IssueCreate,
    IssueListResponse,
    IssueResponse,
    IssueUpdate,
    TestResultCreate,
    TestResultListResponse,
    TestResultResponse,
)
from src.services import core

router = APIRouter()


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    migration_wave: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration components with filtering, sorting, and pagination."""
    return core.get_components(
        store,
        search=search,
        status=status,
        migration_wave=migration_wave,
        component_type=component_type,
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
    """Create a new migration component."""
    return core.create_component(store, body)


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific component by ID."""
    result = core.get_component(store, component_id)
    if not result:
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
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component and cascade delete related test results."""
    success = core.delete_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# TestResult endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    component_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="run_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all test results with filtering, sorting, and pagination."""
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
    # Verify component exists
    component = core.get_component(store, body.component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    
    # Validate that passed_tests + failed_tests = total_tests
    if body.passed_tests + body.failed_tests != body.total_tests:
        raise HTTPException(
            status_code=400,
            detail="passed_tests + failed_tests must equal total_tests"
        )
    
    return core.create_test_result(store, body)


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific test result by ID."""
    result = core.get_test_result(store, test_result_id)
    if not result:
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


# Issue endpoints
@router.get("/issues", response_model=IssueListResponse)
def list_issues(
    search: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    issue_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration issues with filtering, sorting, and pagination."""
    return core.get_issues(
        store,
        search=search,
        component_id=component_id,
        severity=severity,
        issue_status=issue_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/issues", response_model=IssueResponse, status_code=201)
def create_issue(
    body: IssueCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration issue."""
    # Verify component exists if provided
    if body.component_id:
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    
    return core.create_issue(store, body)


@router.get("/issues/{issue_id}", response_model=IssueResponse)
def get_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific issue by ID."""
    result = core.get_issue(store, issue_id)
    if not result:
        raise HTTPException(status_code=404, detail="Issue not found")
    return result


@router.put("/issues/{issue_id}", response_model=IssueResponse)
def update_issue(
    issue_id: str,
    body: IssueUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an issue."""
    # Verify component exists if being updated
    if body.component_id is not None and body.component_id != "":
        component = core.get_component(store, body.component_id)
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
    
    result = core.update_issue(store, issue_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Issue not found")
    return result


@router.delete("/issues/{issue_id}", status_code=204)
def delete_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an issue."""
    success = core.delete_issue(store, issue_id)
    if not success:
        raise HTTPException(status_code=404, detail="Issue not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard statistics."""
    return core.get_dashboard_stats(store)