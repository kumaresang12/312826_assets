"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    MigrationIssueCreate, MigrationIssueUpdate, MigrationIssueResponse, MigrationIssueListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    phase: Optional[int] = Query(default=None, ge=1, le=5),
    assignee_id: Optional[str] = Query(default=None),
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
        complexity=complexity,
        phase=phase,
        assignee_id=assignee_id,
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
        raise HTTPException(status_code=404, detail="Assignee not found")
    if isinstance(result, dict) and result.get("error") == "duplicate_name":
        raise HTTPException(status_code=422, detail="Component name already exists")
    return result


@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a component by ID."""
    result = core.get_component(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a component."""
    result = core.update_component(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and result.get("error") == "assignee_not_found":
        raise HTTPException(status_code=404, detail="Assignee not found")
    if isinstance(result, dict) and result.get("error") == "duplicate_name":
        raise HTTPException(status_code=422, detail="Component name already exists")
    return result


@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a component."""
    result = core.delete_component(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# TeamMember Routes
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all team members with filtering and pagination."""
    return core.get_team_members(
        store,
        search=search,
        role=role,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new team member."""
    result = core.create_team_member(store, body)
    if isinstance(result, dict) and result.get("error") == "duplicate_email":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/team-members/{id}", response_model=TeamMemberResponse)
def get_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a team member by ID."""
    result = core.get_team_member(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{id}", response_model=TeamMemberResponse)
def update_team_member(
    id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a team member."""
    result = core.update_team_member(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and result.get("error") == "duplicate_email":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a team member."""
    result = core.delete_team_member(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# MigrationIssue Routes
@router.get("/migration-issues", response_model=MigrationIssueListResponse)
def list_migration_issues(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration issues with filtering and pagination."""
    return core.get_migration_issues(
        store,
        search=search,
        severity=severity,
        status=status,
        component_id=component_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migration-issues", response_model=MigrationIssueResponse, status_code=201)
def create_migration_issue(
    body: MigrationIssueCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration issue."""
    result = core.create_migration_issue(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/migration-issues/{id}", response_model=MigrationIssueResponse)
def get_migration_issue(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a migration issue by ID."""
    result = core.get_migration_issue(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration issue not found")
    return result


@router.put("/migration-issues/{id}", response_model=MigrationIssueResponse)
def update_migration_issue(
    id: str,
    body: MigrationIssueUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a migration issue."""
    result = core.update_migration_issue(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration issue not found")
    if isinstance(result, dict) and result.get("error") == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.delete("/migration-issues/{id}", status_code=204)
def delete_migration_issue(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration issue."""
    result = core.delete_migration_issue(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Migration issue not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard statistics."""
    return core.get_dashboard_stats(store)