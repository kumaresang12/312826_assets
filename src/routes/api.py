from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    PipelineCreate, PipelineResponse, PipelineListResponse,
    EnvironmentCreate, EnvironmentUpdate, EnvironmentResponse, EnvironmentListResponse,
    DeployRequest
)
from src.services import core

router = APIRouter()


# Project Routes
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    framework: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        search=search,
        status=status,
        framework=framework,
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
    result = core.create_project(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Project name already exists")
    return result


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_project(store, project_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_project(store, project_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Project name already exists")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Pipeline Routes
@router.get("/pipelines", response_model=PipelineListResponse)
def list_pipelines(
    project_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    trigger_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_pipelines(
        store,
        project_id=project_id,
        status=status,
        trigger_type=trigger_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_pipeline(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_pipeline(store, pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_pipeline(store, pipeline_id)
    if not result:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/cancel", response_model=PipelineResponse)
def cancel_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.cancel_pipeline(store, pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Pipeline cannot be cancelled - not in pending or running status")
    return result


@router.post("/pipelines/{pipeline_id}/retry", response_model=PipelineResponse, status_code=201)
def retry_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.retry_pipeline(store, pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Pipeline cannot be retried - not in failed or cancelled status")
    return result


# Environment Routes
@router.get("/environments", response_model=EnvironmentListResponse)
def list_environments(
    project_id: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_environments(
        store,
        project_id=project_id,
        env_type=type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/environments", response_model=EnvironmentResponse, status_code=201)
def create_environment(
    body: EnvironmentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_environment(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Project not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Environment name already exists for this project")
    return result


@router.get("/environments/{environment_id}", response_model=EnvironmentResponse)
def get_environment(
    environment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_environment(store, environment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    return result


@router.put("/environments/{environment_id}", response_model=EnvironmentResponse)
def update_environment(
    environment_id: str,
    body: EnvironmentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_environment(store, environment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Environment name already exists for this project")
    return result


@router.delete("/environments/{environment_id}", status_code=204)
def delete_environment(
    environment_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_environment(store, environment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Environment not found")
    return None


@router.post("/environments/{environment_id}/deploy", response_model=EnvironmentResponse)
def deploy_to_environment(
    environment_id: str,
    body: DeployRequest,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.deploy_to_environment(store, environment_id, body.pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if result == "pipeline_not_found":
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result == "pipeline_not_success":
        raise HTTPException(status_code=400, detail="Pipeline must have success status for deployment")
    return result