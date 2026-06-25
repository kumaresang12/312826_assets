from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    ValidationCreate, ValidationResponse, ValidationListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Wave endpoints
@router.get("/projects/{project_id}/waves", response_model=WaveListResponse)
def list_waves(
    project_id: str,
    status: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.get_waves(store, project_id, status=status)


@router.post("/projects/{project_id}/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    project_id: str,
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    result = core.create_wave(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Sequence order must be unique within project")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_wave(store, wave_id)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_wave(store, wave_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.delete("/waves/{wave_id}", status_code=204)
def delete_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_wave(store, wave_id)
    if not success:
        raise HTTPException(status_code=404, detail="Wave not found")
    return None


# Validation endpoints
@router.get("/waves/{wave_id}/validations", response_model=ValidationListResponse)
def list_validations(
    wave_id: str,
    validation_type: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    wave = core.get_wave(store, wave_id)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return core.get_validations(store, wave_id, validation_type=validation_type)


@router.post("/waves/{wave_id}/validations", response_model=ValidationResponse, status_code=201)
def create_validation(
    wave_id: str,
    body: ValidationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    wave = core.get_wave(store, wave_id)
    if not wave:
        raise HTTPException(status_code=404, detail="Wave not found")
    return core.create_validation(store, wave_id, body)


@router.delete("/validations/{validation_id}", status_code=204)
def delete_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_validation(store, validation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Validation not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)