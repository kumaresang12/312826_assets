from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ResourceCreate, ResourceUpdate, ResourceResponse, ResourceListResponse,
    MigrationCreate, MigrationUpdate, MigrationResponse, MigrationListResponse,
    PipelineCreate, PipelineUpdate, PipelineResponse, PipelineListResponse,
    DashboardStats, ErrorResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Resource Endpoints
@router.get("/resources", response_model=ResourceListResponse)
def list_resources(
    resource_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_resources(
        store,
        resource_type=resource_type,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/resources", response_model=ResourceResponse, status_code=201)
def create_resource(
    body: ResourceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_resource(store, body)
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/resources/{resource_id}", response_model=ResourceResponse)
def get_resource(
    resource_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    resource = core.get_resource(store, resource_id)
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource


@router.put("/resources/{resource_id}", response_model=ResourceResponse)
def update_resource(
    resource_id: str,
    body: ResourceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    resource = core.update_resource(store, resource_id, body)
    if not resource:
        raise HTTPException(status_code=404, detail="Resource not found")
    return resource


@router.delete("/resources/{resource_id}", status_code=204)
def delete_resource(
    resource_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_resource(store, resource_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Resource not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Cannot delete resource with linked migrations")
    return None


# Migration Endpoints
@router.get("/migrations", response_model=MigrationListResponse)
def list_migrations(
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_migrations(
        store,
        status=status,
        priority=priority,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/migrations", response_model=MigrationResponse, status_code=201)
def create_migration(
    body: MigrationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_migration(store, body)
    if isinstance(result, dict) and "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/migrations/{migration_id}", response_model=MigrationResponse)
def get_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    migration = core.get_migration(store, migration_id)
    if not migration:
        raise HTTPException(status_code=404, detail="Migration not found")
    return migration


@router.put("/migrations/{migration_id}", response_model=MigrationResponse)
def update_migration(
    migration_id: str,
    body: MigrationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_migration(store, migration_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.delete("/migrations/{migration_id}", status_code=204)
def delete_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_migration(store, migration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Can only delete pending migrations")
    return None


@router.post("/migrations/{migration_id}/execute", response_model=MigrationResponse)
def execute_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.execute_migration(store, migration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.post("/migrations/{migration_id}/rollback", response_model=MigrationResponse)
def rollback_migration(
    migration_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.rollback_migration(store, migration_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Pipeline Endpoints
@router.get("/pipelines", response_model=PipelineListResponse)
def list_pipelines(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_pipelines(
        store,
        status=status,
        search=search,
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
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def get_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    pipeline = core.get_pipeline(store, pipeline_id)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline


@router.put("/pipelines/{pipeline_id}", response_model=PipelineResponse)
def update_pipeline(
    pipeline_id: str,
    body: PipelineUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    pipeline = core.update_pipeline(store, pipeline_id, body)
    if not pipeline:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    return pipeline


@router.delete("/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_pipeline(store, pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if result is False:
        raise HTTPException(status_code=400, detail="Cannot delete running pipeline")
    return None


@router.post("/pipelines/{pipeline_id}/trigger", response_model=PipelineResponse)
def trigger_pipeline(
    pipeline_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.trigger_pipeline(store, pipeline_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Pipeline not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


# Dashboard Stats
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)