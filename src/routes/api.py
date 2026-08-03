"""API route handlers."""
from typing import Any, Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate,
    ComponentUpdate,
    ComponentResponse,
    ComponentListResponse,
    TeamMemberCreate,
    TeamMemberUpdate,
    TeamMemberResponse,
    TeamMemberListResponse,
    IssueCreate,
    IssueUpdate,
    IssueResponse,
    IssueListResponse,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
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
        wave=wave,
        category=category,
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
    """Create a new component for migration tracking."""
    result = core.create_component(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "name_exists":
            raise HTTPException(status_code=400, detail="Component name already exists")
        if result["error"] == "assignee_not_found":
            raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific component by ID."""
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
    """Update an existing component."""
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "name_exists":
            raise HTTPException(status_code=400, detail="Component name already exists")
        if result["error"] == "assignee_not_found":
            raise HTTPException(status_code=404, detail="Assigned team member not found")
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


# Team Member Routes
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    proficiency: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all team members with filtering."""
    return core.get_team_members(
        store,
        search=search,
        role=role,
        proficiency=proficiency,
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
    """Add a new team member."""
    result = core.create_team_member(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific team member by ID."""
    result = core.get_team_member(store, member_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(
    member_id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a team member."""
    result = core.update_team_member(store, member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove a team member."""
    success = core.delete_team_member(store, member_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Issue Routes
@router.get("/issues", response_model=IssueListResponse)
def list_issues(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    assignee_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration issues with filtering."""
    return core.get_issues(
        store,
        search=search,
        severity=severity,
        status=status,
        component_id=component_id,
        assignee_id=assignee_id,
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
    result = core.create_issue(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "component_not_found":
            raise HTTPException(status_code=404, detail="Component not found")
        if result["error"] == "assignee_not_found":
            raise HTTPException(status_code=404, detail="Assignee not found")
    return result


@router.get("/issues/{issue_id}", response_model=IssueResponse)
def get_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific issue by ID."""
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "component_not_found":
            raise HTTPException(status_code=404, detail="Component not found")
        if result["error"] == "assignee_not_found":
            raise HTTPException(status_code=404, detail="Assignee not found")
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


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard statistics."""
    return core.get_dashboard_stats(store)