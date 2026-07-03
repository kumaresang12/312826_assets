from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    PhaseRequest, PhaseResponse, PhaseUpdate,
    ComponentRequest, ComponentResponse, ComponentUpdate, ComponentListResponse,
    TeamMemberRequest, TeamMemberResponse, TeamMemberUpdate,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Phase routes
@router.get("/phases", response_model=List[PhaseResponse])
def get_phases(
    status: Optional[str] = Query(None, regex="^(not_started|in_progress|completed|on_hold)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_phases(store, status_filter=status)

@router.post("/phases", response_model=PhaseResponse, status_code=201)
def create_phase(
    body: PhaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if body.end_week < body.start_week:
        raise HTTPException(status_code=422, detail="end_week must be >= start_week")
    return core.create_phase(store, body)

@router.get("/phases/{id}", response_model=PhaseResponse)
def get_phase(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    phase = core.get_phase(store, id)
    if not phase:
        raise HTTPException(status_code=404, detail="Phase not found")
    return phase

@router.put("/phases/{id}", response_model=PhaseResponse)
def update_phase(
    id: str,
    body: PhaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    if body.end_week < body.start_week:
        raise HTTPException(status_code=422, detail="end_week must be >= start_week")
    phase = core.update_phase(store, id, body)
    if not phase:
        raise HTTPException(status_code=404, detail="Phase not found")
    return phase

@router.delete("/phases/{id}", status_code=204)
def delete_phase(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_phase(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Phase not found")

# Component routes
@router.get("/components", response_model=ComponentListResponse)
def get_components(
    phase_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None, regex="^(pending|in_progress|testing|completed|blocked)$"),
    priority: Optional[str] = Query(None, regex="^(low|medium|high|critical)$"),
    search: Optional[str] = Query(None, max_length=100),
    sort_by: str = Query("created_at", regex="^(name|status|priority|completion_percentage|created_at)$"),
    order: str = Query("desc", regex="^(asc|desc)$"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store,
        phase_id=phase_id,
        status=status,
        priority=priority,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate phase exists
    if not core.get_phase(store, body.phase_id):
        raise HTTPException(status_code=404, detail="Phase not found")
    
    # Validate assignee exists and is active if provided
    if body.assigned_to:
        assignee = core.get_team_member(store, body.assigned_to)
        if not assignee:
            raise HTTPException(status_code=404, detail="Team member not found")
        if assignee.get("status") != "active":
            raise HTTPException(status_code=422, detail="Team member must be active to assign components")
    
    return core.create_component(store, body)

@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    component = core.get_component(store, id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate phase exists
    if not core.get_phase(store, body.phase_id):
        raise HTTPException(status_code=404, detail="Phase not found")
    
    # Validate assignee exists and is active if provided
    if body.assigned_to:
        assignee = core.get_team_member(store, body.assigned_to)
        if not assignee:
            raise HTTPException(status_code=404, detail="Team member not found")
        if assignee.get("status") != "active":
            raise HTTPException(status_code=422, detail="Team member must be active to assign components")
    
    component = core.update_component(store, id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_component(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")

# Team Member routes
@router.get("/team-members", response_model=List[TeamMemberResponse])
def get_team_members(
    role: Optional[str] = Query(None, regex="^(architect|developer|tester|designer|pm|scrum_master)$"),
    status: Optional[str] = Query(None, regex="^(active|inactive|on_leave)$"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(store, role_filter=role, status_filter=status)

@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Check email uniqueness
    existing = core.get_team_member_by_email(store, body.email)
    if existing:
        raise HTTPException(status_code=422, detail="Email already exists")
    
    return core.create_team_member(store, body)

@router.get("/team-members/{id}", response_model=TeamMemberResponse)
def get_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    member = core.get_team_member(store, id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member

@router.put("/team-members/{id}", response_model=TeamMemberResponse)
def update_team_member(
    id: str,
    body: TeamMemberRequest,
    store: dict[str, Any] = Depends(get_store)
):
    # Check email uniqueness (exclude current member)
    existing = core.get_team_member_by_email(store, body.email)
    if existing and existing.get("id") != id:
        raise HTTPException(status_code=422, detail="Email already exists")
    
    member = core.update_team_member(store, id, body)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member

@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_team_member(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")

# Dashboard routes
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)