from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TeamCreate, TeamUpdate, TeamResponse, TeamListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Project endpoints
@router.get("/projects", response_model=ProjectListResponse)
def get_projects(
    status: Optional[str] = Query(None),
    phase: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_projects(store, status=status, phase=phase, search=search, page=page, page_size=page_size)
    return {
        "items": result["projects"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_project(store, body)

@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(
    id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.update_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{id}", status_code=204)
def delete_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")

# Component endpoints
@router.get("/components", response_model=ComponentListResponse)
def get_components(
    project_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    complexity: Optional[str] = Query(None),
    assignee: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_components(
        store, 
        project_id=project_id,
        status=status,
        complexity=complexity,
        assignee=assignee,
        search=search,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["components"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate project exists
    if not core.get_project(store, body.project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate dependencies exist
    for dep_id in body.dependencies:
        if not core.get_component(store, dep_id):
            raise HTTPException(status_code=404, detail=f"Dependency component {dep_id} not found")
    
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
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    # Validate dependencies exist if provided
    if body.dependencies is not None:
        for dep_id in body.dependencies:
            if not core.get_component(store, dep_id):
                raise HTTPException(status_code=404, detail=f"Dependency component {dep_id} not found")
    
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

# Team endpoints
@router.get("/teams", response_model=TeamListResponse)
def get_teams(
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_teams(store, search=search, page=page, page_size=page_size)
    return {
        "items": result["teams"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"],
        "total_pages": result["pagination"]["total_pages"]
    }

@router.post("/teams", response_model=TeamResponse, status_code=201)
def create_team(
    body: TeamCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_team(store, body)

@router.get("/teams/{id}", response_model=TeamResponse)
def get_team(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    team = core.get_team(store, id)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team

@router.put("/teams/{id}", response_model=TeamResponse)
def update_team(
    id: str,
    body: TeamUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    team = core.update_team(store, id, body)
    if not team:
        raise HTTPException(status_code=404, detail="Team not found")
    return team

@router.delete("/teams/{id}", status_code=204)
def delete_team(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_team(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Team not found")

# Dashboard stats
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)