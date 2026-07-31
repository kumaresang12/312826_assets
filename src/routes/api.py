"""API route handlers for Migration Tracker."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    phase: Optional[int] = Query(default=None, ge=2, le=5),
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
        phase=phase,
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
    """Create a new component to track."""
    result = core.create_component(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Team member not found")
        if result["error"] == "name_exists":
            raise HTTPException(status_code=400, detail="Component name already exists")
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
    """Update a component."""
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Team member not found")
        if result["error"] == "name_exists":
            raise HTTPException(status_code=400, detail="Component name already exists")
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


# Incident endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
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
    """List all incidents with filtering and pagination."""
    return core.get_incidents(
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


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new incident."""
    result = core.create_incident(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "component_not_found":
            raise HTTPException(status_code=404, detail="Component not found")
        if result["error"] == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific incident by ID."""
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "component_not_found":
            raise HTTPException(status_code=404, detail="Component not found")
        if result["error"] == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an incident."""
    success = core.delete_incident(store, incident_id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Team Member endpoints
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def get_team_member(
    team_member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a specific team member by ID."""
    result = core.get_team_member(store, team_member_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def update_team_member(
    team_member_id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a team member."""
    result = core.update_team_member(store, team_member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.delete("/team-members/{team_member_id}", status_code=204)
def delete_team_member(
    team_member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a team member."""
    success = core.delete_team_member(store, team_member_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard summary statistics."""
    return core.get_dashboard_summary(store)