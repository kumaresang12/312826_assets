from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    TeamMemberCreate, TeamMemberUpdate, TeamMemberResponse, TeamMemberListResponse,
    DeploymentCreate, DeploymentUpdate, DeploymentResponse, DeploymentListResponse,
    RollbackRequest, DashboardSummary
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Module endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    sort_by: str = Query(default="priority"),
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "member_not_found":
            raise HTTPException(status_code=404, detail="Assigned member not found")
        if result["error"] == "validation_error":
            raise HTTPException(status_code=400, detail=result["message"])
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "member_not_found":
            raise HTTPException(status_code=404, detail="Assigned member not found")
        if result["error"] == "validation_error":
            raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_module(store, module_id)
    if not result:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# TeamMember endpoints
@router.get("/team-members", response_model=TeamMemberListResponse)
def list_team_members(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    availability: Optional[str] = Query(default=None),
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
        availability=availability,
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=400, detail="Email already exists")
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "email_exists":
            raise HTTPException(status_code=422, detail="Email already exists")
    return result


@router.delete("/team-members/{member_id}", status_code=204)
def delete_team_member(
    member_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_team_member(store, member_id)
    if not result:
        raise HTTPException(status_code=404, detail="Team member not found")
    return None


# Deployment endpoints
@router.get("/deployments", response_model=DeploymentListResponse)
def list_deployments(
    module_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    environment: Optional[str] = Query(default=None),
    sort_by: str = Query(default="scheduled_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_deployments(
        store,
        module_id=module_id,
        status=status,
        environment=environment,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/deployments", response_model=DeploymentResponse, status_code=201)
def create_deployment(
    body: DeploymentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_deployment(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "module_not_found":
            raise HTTPException(status_code=404, detail="Module not found")
        if result["error"] == "validation_error":
            raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/deployments/{deployment_id}", response_model=DeploymentResponse)
def get_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_deployment(store, deployment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    return result


@router.put("/deployments/{deployment_id}", response_model=DeploymentResponse)
def update_deployment(
    deployment_id: str,
    body: DeploymentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_deployment(store, deployment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "validation_error":
            raise HTTPException(status_code=422, detail=result["message"])
    return result


@router.delete("/deployments/{deployment_id}", status_code=204)
def delete_deployment(
    deployment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_deployment(store, deployment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "cannot_delete":
            raise HTTPException(status_code=422, detail=result["message"])
    return None


@router.post("/deployments/{deployment_id}/rollback", response_model=DeploymentResponse)
def rollback_deployment(
    deployment_id: str,
    body: RollbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.rollback_deployment(store, deployment_id, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Deployment not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_status":
            raise HTTPException(status_code=422, detail=result["message"])
    return result


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)