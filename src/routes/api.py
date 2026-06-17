from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PipelineCreate,
    PipelineUpdate,
    PipelineResponse,
    PaginatedPipelineResponse,
    BuildResponse,
    PaginatedBuildResponse,
    TriggerBuildRequest,
    EnvironmentCreate,
    EnvironmentUpdate,
    EnvironmentResponse,
    PaginatedEnvironmentResponse,
)
from src.services import core

router = APIRouter()


# Pipeline Endpoints
@router.get("/pipelines", response_model=PaginatedPipelineResponse)
def list_pipelines(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    environment_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipelines(
        store,
        search=search,
        status=status,
        environment_id=environment_id,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/pipelines", response_model=PipelineResponse, status_code=201)
def create_pipeline(
    body: PipelineCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_pipeline(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if isinstance(result, dict) and result.get("error") == "duplicate":
        raise HTTPException(status_code=400, detail="Pipeline name already exists")
    return result


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_pipeline(store, pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(
    pipeline_id: str,
    body: PipelineUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_pipeline(store, pipeline_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and result.get("error") == "duplicate":
        raise HTTPException(status_code=400, detail="Pipeline name already exists")
    if isinstance(result, dict) and result.get("error") == "env_not_found":
        raise HTTPException(status_code=404, detail="Environment not found")
    return result


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_pipeline(store, pipeline_id)
    if not success:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return None


@router.post("/pipelines/{pipeline_id}/trigger", response_model=BuildResponse, status_code=201)
def trigger_pipeline(
    pipeline_id: str,
    body: Optional[TriggerBuildRequest] = None,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.trigger_pipeline(store, pipeline_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return result


# Build Endpoints
@router.get("/builds", response_model=PaginatedBuildResponse)
def list_builds(
    pipeline_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_builds(
        store,
        pipeline_id=pipeline_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.get("/builds/{build_id}", response_model=BuildResponse)
def get_build(
    build_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_build(store, build_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Build not found")
    return result


@router.post("/builds/{build_id}/cancel", response_model=BuildResponse)
def cancel_build(
    build_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_build(store, build_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Build not found")
    if isinstance(result, dict) and result.get("error") == "invalid_status":
        raise HTTPException(status_code=422, detail="Build cannot be cancelled - already completed")
    return result


# Environment Endpoints
@router.get("/environments", response_model=PaginatedEnvironmentResponse)
def list_environments(
    search: Optional[str] = Query(default=None, max_length=255),
    type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_environments(
        store,
        search=search,
        env_type=type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/environments", response_model=EnvironmentResponse, status_code=201)
def create_environment(
    body: EnvironmentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_environment(store, body)
    if isinstance(result, dict) and result.get("error") == "duplicate":
        raise HTTPException(status_code=400, detail="Environment name already exists")
    return result


@router.get("/environments/{environment_id}", response_model=EnvironmentResponse)
def get_environment(
    environment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_environment(store, environment_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    return result


@router.put("/environments/{environment_id}", response_model=EnvironmentResponse)
def update_environment(
    environment_id: str,
    body: EnvironmentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_environment(store, environment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Environment not found")
    if isinstance(result, dict) and result.get("error") == "duplicate":
        raise HTTPException(status_code=400, detail="Environment name already exists")
    return result


@router.delete("/environments/{environment_id}", status_code=204)
def delete_environment(
    environment_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_environment(store, environment_id)
    if not success:
        raise HTTPException(status_code=404, detail="Environment not found")
    return None