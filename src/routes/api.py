from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PhaseCreate, PhaseUpdate, PhaseResponse,
    MilestoneCreate, MilestoneUpdate, MilestoneResponse, MilestoneListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Phase Routes
@router.get("/phases", response_model=List[PhaseResponse])
def list_phases(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="start_date"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_phases(store, status=status, sort_by=sort_by, order=order)


@router.post("/phases", response_model=PhaseResponse, status_code=201)
def create_phase(
    body: PhaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_phase(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/phases/{phase_id}", response_model=PhaseResponse)
def get_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_phase(store, phase_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    return result


@router.put("/phases/{phase_id}", response_model=PhaseResponse)
def update_phase(
    phase_id: str,
    body: PhaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_phase(store, phase_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/phases/{phase_id}", status_code=204)
def delete_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_phase(store, phase_id)
    if not success:
        raise HTTPException(status_code=404, detail="Phase not found")
    return None


# Milestone Routes
@router.get("/milestones", response_model=MilestoneListResponse)
def list_milestones(
    phase_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_milestones(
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


@router.post("/milestones", response_model=MilestoneResponse, status_code=201)
def create_milestone(
    body: MilestoneCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_milestone(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/milestones/{milestone_id}", response_model=MilestoneResponse)
def get_milestone(
    milestone_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_milestone(store, milestone_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return result


@router.put("/milestones/{milestone_id}", response_model=MilestoneResponse)
def update_milestone(
    milestone_id: str,
    body: MilestoneUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_milestone(store, milestone_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Milestone not found")
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/milestones/{milestone_id}", status_code=204)
def delete_milestone(
    milestone_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_milestone(store, milestone_id)
    if not success:
        raise HTTPException(status_code=404, detail="Milestone not found")
    return None


# TeamMember Routes
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    role: Optional[str] = Query(default=None),
    certification_status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(
        store,
        role=role,
        certification_status=certification_status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(
    body: TeamMemberCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_team_member(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def get_team_member(
    team_member_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_team_member(store, team_member_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{team_member_id}", response_model=TeamMemberResponse)
def update_team_member(
    team_member_id: str,
    body: TeamMemberUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_team_member(store, team_member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/team-members/{team_member_id}", status_code=204)
def delete_team_member(
    team_member_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_team_member(store, team_member_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Dashboard Route
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)