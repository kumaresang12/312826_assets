from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    TeamCreate, TeamUpdate, TeamResponse, TeamListResponse,
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Team endpoints
@router.get("/teams", response_model=TeamListResponse)
def list_teams(
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_teams(store, search=search, sort_by=sort_by, order=order, page=page, page_size=page_size)


@router.post("/teams", response_model=TeamResponse, status_code=201)
def create_team(body: TeamCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_team(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Team with this name already exists")
    return result


@router.get("/teams/{team_id}", response_model=TeamResponse)
def get_team(team_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_team(store, team_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.put("/teams/{team_id}", response_model=TeamResponse)
def update_team(team_id: str, body: TeamUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_team(store, team_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Team not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Team with this name already exists")
    return result


@router.delete("/teams/{team_id}", status_code=204)
def delete_team(team_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_team(store, team_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Team not found")
    if result == "has_modules":
        raise HTTPException(status_code=400, detail="Cannot delete team with assigned modules")
    return None


# Module endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=5),
    team_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_modules(
        store, search=search, status=status, wave=wave, team_id=team_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(body: ModuleCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_module(store, body)
    if result == "team_not_found":
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(module_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{module_id}", response_model=ModuleResponse)
def update_module(module_id: str, body: ModuleUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "team_not_found":
        raise HTTPException(status_code=404, detail="Team not found")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(module_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_module(store, module_id)
    if not result:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Defect endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_defects(
        store, search=search, severity=severity, status=status, module_id=module_id,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(body: DefectCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_defect(store, body)
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(defect_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(defect_id: str, body: DefectUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(defect_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_summary(store)