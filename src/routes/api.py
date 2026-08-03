from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, PaginatedModulesResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, PaginatedTeamMembersResponse,
    RiskCreate, RiskUpdate, RiskResponse, PaginatedRisksResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Module endpoints
@router.get("/modules", response_model=PaginatedModulesResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[int] = Query(default=None, ge=0, le=4),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module name already exists")
    if isinstance(result, dict) and result.get("error") == "member_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{module_id}", response_model=ModuleResponse)
def update_module(
    module_id: str,
    body: ModuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if isinstance(result, dict) and result.get("error") == "member_not_found":
        raise HTTPException(status_code=404, detail="Assigned team member not found")
    if isinstance(result, dict) and result.get("error") == "name_exists":
        raise HTTPException(status_code=400, detail="Module name already exists")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_module(store, module_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Team Member endpoints
@router.get("/team-members", response_model=PaginatedTeamMembersResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    skill_level: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_team_members(
        store,
        search=search,
        role=role,
        skill_level=skill_level,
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
    result = core.create_team_member(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_team_member(store, member_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team member not found")
    if isinstance(result, dict) and result.get("error") == "email_exists":
        raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_team_member(store, member_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Risk endpoints
@router.get("/risks", response_model=PaginatedRisksResponse)
def list_risks(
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
    return core.get_risks(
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


@router.post("/risks", response_model=RiskResponse, status_code=201)
def create_risk(
    body: RiskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_risk(store, body)
    if isinstance(result, dict) and result.get("error") == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    if isinstance(result, dict) and result.get("error") == "member_not_found":
        raise HTTPException(status_code=404, detail="Owner team member not found")
    return result


@router.get("/risks/{risk_id}", response_model=RiskResponse)
def get_risk(
    risk_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_risk(store, risk_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Risk not found")
    return result


@router.put("/risks/{risk_id}", response_model=RiskResponse)
def update_risk(
    risk_id: str,
    body: RiskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_risk(store, risk_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Risk not found")
    if isinstance(result, dict) and result.get("error") == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    if isinstance(result, dict) and result.get("error") == "member_not_found":
        raise HTTPException(status_code=404, detail="Owner team member not found")
    return result


@router.delete("/risks/{risk_id}", status_code=204)
def delete_risk(
    risk_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    deleted = core.delete_risk(store, risk_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Risk not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)