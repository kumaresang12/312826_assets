"""API route handlers for the Migration Tracker API."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    IssueCreate, IssueUpdate, IssueResponse, IssueListResponse,
    DashboardStats, HealthResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health", response_model=HealthResponse)
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all applications with filtering, sorting, and pagination."""
    return core.get_applications(
        store,
        search=search,
        status=status,
        wave_id=wave_id,
        priority=priority,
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
    """Create a new application."""
    result = core.create_application(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
        if result["error"] == "duplicate_name":
            raise HTTPException(status_code=400, detail="Application name already exists")
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get application details."""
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
        if result["error"] == "duplicate_name":
            raise HTTPException(status_code=422, detail="Application name already exists")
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


# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration waves with filtering, sorting, and pagination."""
    return core.get_waves(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration wave."""
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=400, detail="End date must be greater than or equal to start date")
        if result["error"] == "duplicate_name":
            raise HTTPException(status_code=400, detail="Wave name already exists")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get wave details."""
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a migration wave."""
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be greater than or equal to start date")
        if result["error"] == "duplicate_name":
            raise HTTPException(status_code=422, detail="Wave name already exists")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration wave."""
    result = core.delete_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "has_applications":
            raise HTTPException(status_code=422, detail="Cannot delete wave with assigned applications")
    return None


# Issue endpoints
@router.get("/issues", response_model=IssueListResponse)
def list_issues(
    search: Optional[str] = Query(default=None),
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all issues with filtering, sorting, and pagination."""
    return core.get_issues(
        store,
        search=search,
        application_id=application_id,
        status=status,
        severity=severity,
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
    """Create a new issue."""
    result = core.create_issue(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "application_not_found":
            raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/issues/{issue_id}", response_model=IssueResponse)
def get_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get issue details."""
    result = core.get_issue(store, issue_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    return result


@router.put("/issues/{issue_id}", response_model=IssueResponse)
def update_issue(
    issue_id: str,
    body: IssueUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an issue."""
    result = core.update_issue(store, issue_id, body)
    if result is None:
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


# Dashboard endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)