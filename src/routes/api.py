from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ProjectRequest, ProjectResponse, ProjectUpdate, ProjectsResponse,
    ComponentRequest, ComponentResponse, ComponentUpdate, ComponentsResponse,
    TeamMemberRequest, TeamMemberResponse, TeamMemberUpdate
)
from src.services import core

router = APIRouter()

# Health check
@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Project routes
@router.get("/projects", response_model=ProjectsResponse)
def get_projects(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None), 
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(store, status=status, priority=priority, search=search, page=page, page_size=page_size)

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(body: ProjectRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_project(store, body)

@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    project = core.get_project(store, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, body: ProjectRequest, store: dict[str, Any] = Depends(get_store)):
    project = core.update_project(store, project_id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")

@router.get("/projects/{project_id}/components", response_model=List[ComponentResponse])
def get_project_components(
    project_id: str,
    status: Optional[str] = Query(default=None),
    priority: Optional[int] = Query(default=None, ge=1, le=3),
    assigned_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    store: dict[str, Any] = Depends(get_store)
):
    # Verify project exists
    if not core.get_project(store, project_id):
        raise HTTPException(status_code=404, detail="Project not found")
    
    return core.get_project_components(
        store, project_id, status=status, priority=priority, 
        assigned_to=assigned_to, search=search
    )

# Component routes
@router.get("/components", response_model=ComponentsResponse)
def get_components(
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[int] = Query(default=None, ge=1, le=3),
    assigned_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store, project_id=project_id, status=status, priority=priority,
        assigned_to=assigned_to, search=search, page=page, page_size=page_size
    )

@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(body: ComponentRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_component(store, body)

@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    component = core.get_component(store, component_id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(component_id: str, body: ComponentRequest, store: dict[str, Any] = Depends(get_store)):
    component = core.update_component(store, component_id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.delete("/components/{component_id}", status_code=204)
def delete_component(component_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")

# Team member routes
@router.get("/team-members", response_model=List[TeamMemberResponse])
def get_team_members(
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_team_members(store, role=role, is_active=is_active, search=search)

@router.post("/team-members", response_model=TeamMemberResponse, status_code=201)
def create_team_member(body: TeamMemberRequest, store: dict[str, Any] = Depends(get_store)):
    return core.create_team_member(store, body)

@router.get("/team-members/{member_id}", response_model=TeamMemberResponse)
def get_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    member = core.get_team_member(store, member_id)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member

@router.put("/team-members/{member_id}", response_model=TeamMemberResponse)
def update_team_member(member_id: str, body: TeamMemberRequest, store: dict[str, Any] = Depends(get_store)):
    member = core.update_team_member(store, member_id, body)
    if not member:
        raise HTTPException(status_code=404, detail="Team member not found")
    return member

@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(member_id: str, store: dict[str, Any] = Depends(get_store)):
    success = core.delete_team_member(store, member_id)
    if not success:
        raise HTTPException(status_code=404, detail="Team member not found")