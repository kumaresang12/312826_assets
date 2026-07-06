from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, PaginatedProjectsResponse,
    UserCreate, UserUpdate, UserResponse, PaginatedUsersResponse,
    DeploymentCreate, DeploymentResponse, PaginatedDeploymentsResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy"}

# Project endpoints
@router.get("/projects", response_model=PaginatedProjectsResponse)
def get_projects(
    search: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    owner: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store=store,
        search=search,
        status=status,
        owner=owner,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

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
    if not core.delete_project(store, id):
        raise HTTPException(status_code=404, detail="Project not found")

# User endpoints
@router.get("/users", response_model=PaginatedUsersResponse)
def get_users(
    search: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store=store,
        search=search,
        role=role,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_user(store, body)

@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.get_user(store, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    user = core.update_user(store, id, body)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_user(store, id):
        raise HTTPException(status_code=404, detail="User not found")

# Deployment endpoints
@router.get("/deployments", response_model=PaginatedDeploymentsResponse)
def get_deployments(
    project_id: Optional[str] = Query(None),
    environment: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    order: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_deployments(
        store=store,
        project_id=project_id,
        environment=environment,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )

@router.post("/deployments", response_model=DeploymentResponse, status_code=201)
def create_deployment(
    body: DeploymentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_deployment(store, body)

@router.get("/deployments/{id}", response_model=DeploymentResponse)
def get_deployment(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deployment = core.get_deployment(store, id)
    if not deployment:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return deployment

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)