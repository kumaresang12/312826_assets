"""API route handlers for Migration Tracker."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, ServiceListResponse,
    MigrationEventCreate, MigrationEventUpdate, MigrationEventResponse, MigrationEventListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Service endpoints
@router.get("/services", response_model=ServiceListResponse)
def list_services(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=4),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all services being migrated."""
    return core.get_services(
        store,
        search=search,
        status=status,
        wave=wave,
        complexity=complexity,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new service for migration tracking."""
    result = core.create_service(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Service with this name already exists")
    return result


@router.get("/services/{service_id}", response_model=ServiceResponse)
def get_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get service details."""
    result = core.get_service(store, service_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.put("/services/{service_id}", response_model=ServiceResponse)
def update_service(
    service_id: str,
    body: ServiceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a service."""
    result = core.update_service(store, service_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.delete("/services/{service_id}", status_code=204)
def delete_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a service."""
    if not core.delete_service(store, service_id):
        raise HTTPException(status_code=404, detail="Service not found")
    return Response(status_code=204)


# Migration Event endpoints
@router.get("/migration-events", response_model=MigrationEventListResponse)
def list_migration_events(
    service_id: Optional[str] = Query(default=None),
    event_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="event_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List migration events (deployments, incidents, checkpoints)."""
    return core.get_migration_events(
        store,
        service_id=service_id,
        event_type=event_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migration-events", response_model=MigrationEventResponse, status_code=201)
def create_migration_event(
    body: MigrationEventCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a migration event."""
    # Verify service exists
    service = core.get_service(store, body.service_id)
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return core.create_migration_event(store, body)


@router.get("/migration-events/{event_id}", response_model=MigrationEventResponse)
def get_migration_event(
    event_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration event details."""
    result = core.get_migration_event(store, event_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration event not found")
    return result


@router.put("/migration-events/{event_id}", response_model=MigrationEventResponse)
def update_migration_event(
    event_id: str,
    body: MigrationEventUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a migration event."""
    result = core.update_migration_event(store, event_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration event not found")
    return result


@router.delete("/migration-events/{event_id}", status_code=204)
def delete_migration_event(
    event_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a migration event."""
    if not core.delete_migration_event(store, event_id):
        raise HTTPException(status_code=404, detail="Migration event not found")
    return Response(status_code=204)


# Team Member endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    onboarding_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List team members involved in migration."""
    return core.get_team_members(
        store,
        search=search,
        role=role,
        onboarding_status=onboarding_status,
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
    """Add a team member."""
    # Validate assigned services exist
    if body.assigned_services:
        invalid_services = []
        for sid in body.assigned_services:
            if core.get_service(store, sid) is None:
                invalid_services.append(sid)
        if invalid_services:
            raise HTTPException(
                status_code=404,
                detail=f"Services not found: {', '.join(invalid_services)}"
            )
    
    result = core.create_team_member(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Team member with this email already exists")
    return result


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get team member details."""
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
    # Validate assigned services exist
    if body.assigned_services:
        invalid_services = []
        for sid in body.assigned_services:
            if core.get_service(store, sid) is None:
                invalid_services.append(sid)
        if invalid_services:
            raise HTTPException(
                status_code=404,
                detail=f"Services not found: {', '.join(invalid_services)}"
            )
    
    result = core.update_team_member(store, member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Team member with this email already exists")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Remove a team member."""
    if not core.delete_team_member(store, member_id):
        raise HTTPException(status_code=404, detail="Team member not found")
    return Response(status_code=204)


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    """Get migration dashboard summary metrics."""
    return core.get_dashboard_summary(store)