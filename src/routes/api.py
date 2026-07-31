"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    IssueCreate, IssueUpdate, IssueResponse, IssueListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    DashboardStats, HealthResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def get_health():
    """Health check endpoint."""
    return {"status": "healthy"}


# Module Routes
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration modules."""
    return core.get_modules(
        store,
        search=search,
        status=status,
        phase=phase,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new migration module."""
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    if isinstance(result, dict) and result.get("error"):
        if result.get("error") == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Assigned team member not found")
        raise HTTPException(status_code=400, detail=result.get("message", "Error creating module"))
    return result


@router.get("/modules/{id}", response_model=ModuleResponse)
def get_module(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a module by ID."""
    result = core.get_module(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{id}", response_model=ModuleResponse)
def update_module(
    id: str,
    body: ModuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a module."""
    result = core.update_module(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if isinstance(result, dict) and result.get("error"):
        if result.get("error") == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Assigned team member not found")
        if result.get("error") == "duplicate_name":
            raise HTTPException(status_code=400, detail="Module with this name already exists")
        raise HTTPException(status_code=400, detail=result.get("message", "Error updating module"))
    return result


@router.delete("/modules/{id}", status_code=204)
def delete_module(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a module."""
    success = core.delete_module(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Issue Routes
@router.get("/issues", response_model=IssueListResponse)
def list_issues(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration issues."""
    return core.get_issues(
        store,
        search=search,
        severity=severity,
        status=status,
        module_id=module_id,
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
    if result is None:
        raise HTTPException(status_code=400, detail="Error creating issue")
    if isinstance(result, dict) and result.get("error"):
        if result.get("error") == "module_not_found":
            raise HTTPException(status_code=404, detail="Module not found")
        if result.get("error") == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Assigned team member not found")
        raise HTTPException(status_code=400, detail=result.get("message", "Error creating issue"))
    return result


@router.get("/issues/{id}", response_model=IssueResponse)
def get_issue(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get an issue by ID."""
    result = core.get_issue(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    return result


@router.put("/issues/{id}", response_model=IssueResponse)
def update_issue(
    id: str,
    body: IssueUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update an issue."""
    result = core.update_issue(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    if isinstance(result, dict) and result.get("error"):
        if result.get("error") == "team_member_not_found":
            raise HTTPException(status_code=404, detail="Assigned team member not found")
        raise HTTPException(status_code=400, detail=result.get("message", "Error updating issue"))
    return result


@router.delete("/issues/{id}", status_code=204)
def delete_issue(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete an issue."""
    success = core.delete_issue(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Issue not found")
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
    """List all team members."""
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
    if result is None:
        raise HTTPException(status_code=400, detail="Team member with this email already exists")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=400, detail=result.get("message", "Error creating team member"))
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
    if isinstance(result, dict) and result.get("error"):
        if result.get("error") == "duplicate_email":
            raise HTTPException(status_code=400, detail="Team member with this email already exists")
        raise HTTPException(status_code=400, detail=result.get("message", "Error updating team member"))
    return result


@router.delete("/team-members/{id}", status_code=204)
def delete_team_member(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a team member."""
    success = core.delete_team_member(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)