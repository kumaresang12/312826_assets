from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    IssueCreate, IssueUpdate, IssueResponse, IssueListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[int] = Query(default=None, ge=0, le=4),
    priority: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store,
        search=search,
        status=status,
        phase=phase,
        priority=priority,
        assigned_to=assigned_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(body: ComponentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(component_id: str, body: ComponentUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "assigned_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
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
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(
        store,
        search=search,
        role=role,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team_member(store, body)
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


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
    if result == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_team_member(store, member_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Issue endpoints
@router.get("/issues", response_model=IssueListResponse)
def list_issues(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_issues(
        store,
        search=search,
        severity=severity,
        status=status,
        component_id=component_id,
        assigned_to=assigned_to,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/issues", response_model=IssueResponse, status_code=201)
def create_issue(body: IssueCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_issue(store, body)
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "assigned_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.get("/issues/{issue_id}", response_model=IssueResponse)
def get_issue(issue_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_issue(store, issue_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    return result


@router.put("/issues/{issue_id}", response_model=IssueResponse)
def update_issue(issue_id: str, body: IssueUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_issue(store, issue_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "assigned_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.delete("/issues/{issue_id}", status_code=204)
def delete_issue(issue_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_issue(store, issue_id)
    if not success:
        raise HTTPException(status_code=404, detail="Issue not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)