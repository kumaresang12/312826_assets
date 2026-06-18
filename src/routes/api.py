from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    FeatureFlagCreate, FeatureFlagUpdate, FeatureFlagResponse, FeatureFlagListResponse,
    MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskResponse, MigrationTaskListResponse,
    SharedComponentCreate, SharedComponentUpdate, SharedComponentResponse, SharedComponentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Feature Flag Routes
@router.get("/feature-flags", response_model=FeatureFlagListResponse)
def list_feature_flags(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    framework: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_feature_flags(
        store,
        search=search,
        status=status,
        framework=framework,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/feature-flags", response_model=FeatureFlagResponse, status_code=201)
def create_feature_flag(
    body: FeatureFlagCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_feature_flag(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Feature flag with this key already exists")
    return result


@router.get("/feature-flags/{flag_id}", response_model=FeatureFlagResponse)
def get_feature_flag(
    flag_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_feature_flag(store, flag_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return result


@router.put("/feature-flags/{flag_id}", response_model=FeatureFlagResponse)
def update_feature_flag(
    flag_id: str,
    body: FeatureFlagUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_feature_flag(store, flag_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return result


@router.delete("/feature-flags/{flag_id}", status_code=204)
def delete_feature_flag(
    flag_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_feature_flag(store, flag_id)
    if not success:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return None


@router.post("/feature-flags/{flag_id}/toggle", response_model=FeatureFlagResponse)
def toggle_feature_flag(
    flag_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.toggle_feature_flag(store, flag_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Feature flag not found")
    return result


# Migration Task Routes
@router.get("/migration-tasks", response_model=MigrationTaskListResponse)
def list_migration_tasks(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    component_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_migration_tasks(
        store,
        search=search,
        status=status,
        priority=priority,
        component_type=component_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/migration-tasks", response_model=MigrationTaskResponse, status_code=201)
def create_migration_task(
    body: MigrationTaskCreate,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration_task(store, body)


@router.get("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def get_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_migration_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.put("/migration-tasks/{task_id}", response_model=MigrationTaskResponse)
def update_migration_task(
    task_id: str,
    body: MigrationTaskUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_migration_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return result


@router.delete("/migration-tasks/{task_id}", status_code=204)
def delete_migration_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_migration_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration task not found")
    return None


# Shared Component Routes
@router.get("/shared-components", response_model=SharedComponentListResponse)
def list_shared_components(
    search: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_shared_components(
        store,
        search=search,
        category=category,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/shared-components", response_model=SharedComponentResponse, status_code=201)
def create_shared_component(
    body: SharedComponentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_shared_component(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Shared component with this name already exists")
    return result


@router.get("/shared-components/{component_id}", response_model=SharedComponentResponse)
def get_shared_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_shared_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Shared component not found")
    return result


@router.put("/shared-components/{component_id}", response_model=SharedComponentResponse)
def update_shared_component(
    component_id: str,
    body: SharedComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_shared_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Shared component not found")
    return result


@router.delete("/shared-components/{component_id}", status_code=204)
def delete_shared_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_shared_component(store, component_id)
    if not success:
        raise HTTPException(status_code=404, detail="Shared component not found")
    return None


# Dashboard Stats Route
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)