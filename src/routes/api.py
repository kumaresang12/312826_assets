from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    RouteCreate, RouteUpdate, RouteResponse, RouteListResponse, RouteStats,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse, TeamStats,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Route endpoints
@router.get("/routes", response_model=RouteListResponse)
def list_routes(
    search: Optional[str] = Query(default=None),
    wave: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_routes(
        store,
        search=search,
        wave=wave,
        status=status,
        complexity=complexity,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/routes", response_model=RouteResponse, status_code=201)
def create_route(body: RouteCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_route(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate":
            raise HTTPException(status_code=409, detail="Route path already exists")
        if result["error"] == "member_not_found":
            raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.get("/routes/stats", response_model=RouteStats)
def get_route_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_route_stats(store)


@router.get("/routes/{route_id}", response_model=RouteResponse)
def get_route(route_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_route(store, route_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Route not found")
    return result


@router.put("/routes/{route_id}", response_model=RouteResponse)
def update_route(route_id: str, body: RouteUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_route(store, route_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Route not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate":
            raise HTTPException(status_code=409, detail="Route path already exists")
        if result["error"] == "member_not_found":
            raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.delete("/routes/{route_id}", status_code=204)
def delete_route(route_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_route(store, route_id)
    if not success:
        raise HTTPException(status_code=404, detail="Route not found")
    return None


# Team Member endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    proficiency_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(
        store,
        search=search,
        role=role,
        proficiency_level=proficiency_level,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team_member(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_email":
            raise HTTPException(status_code=409, detail="Email already exists")
    return result


@router.get("/team-members/stats", response_model=TeamStats)
def get_team_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_team_stats(store)


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team_member(store, member_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    return result


@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(member_id: str, body: TeamMemberUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team_member(store, member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_email":
            raise HTTPException(status_code=409, detail="Email already exists")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_team_member(store, member_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Incident endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    route_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="occurred_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        search=search,
        severity=severity,
        status=status,
        route_id=route_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(body: IncidentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_incident(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "route_not_found":
            raise HTTPException(status_code=404, detail="Route not found")
    return result


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(incident_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_incident(store, incident_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(incident_id: str, body: IncidentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_incident(store, incident_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "route_not_found":
            raise HTTPException(status_code=404, detail="Route not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(incident_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_incident(store, incident_id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)