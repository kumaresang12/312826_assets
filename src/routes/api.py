from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    WaveCreate, WaveUpdate, WaveResponse, WaveListResponse,
    BundleCreate, BundleUpdate, BundleResponse, BundleListResponse,
    ExecutionCreate, ExecutionResponse, ExecutionListResponse,
    DashboardSummary, ErrorResponse
)
from src.services import core

router = APIRouter()


# Health check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Wave endpoints
@router.get("/waves", response_model=WaveListResponse)
def list_waves(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="wave_number"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_waves(
        store,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/waves", response_model=WaveResponse, status_code=201)
def create_wave(
    body: WaveCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_wave(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "duplicate_wave_number":
            raise HTTPException(status_code=400, detail="Wave number already exists")
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be >= start date")
    return result


@router.get("/waves/{wave_id}", response_model=WaveResponse)
def get_wave(
    wave_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_wave(store, wave_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.put("/waves/{wave_id}", response_model=WaveResponse)
def update_wave(
    wave_id: str,
    body: WaveUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_wave(store, wave_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Wave not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "invalid_dates":
            raise HTTPException(status_code=422, detail="End date must be >= start date")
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


# Bundle endpoints
@router.get("/bundles", response_model=BundleListResponse)
def list_bundles(
    wave_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_bundles(
        store,
        wave_id=wave_id,
        status=status,
        complexity=complexity,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/bundles", response_model=BundleResponse, status_code=201)
def create_bundle(
    body: BundleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_bundle(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.get("/bundles/{bundle_id}", response_model=BundleResponse)
def get_bundle(
    bundle_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_bundle(store, bundle_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Bundle not found")
    return result


@router.put("/bundles/{bundle_id}", response_model=BundleResponse)
def update_bundle(
    bundle_id: str,
    body: BundleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_bundle(store, bundle_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Bundle not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "wave_not_found":
            raise HTTPException(status_code=404, detail="Wave not found")
    return result


@router.delete("/bundles/{bundle_id}", status_code=204)
def delete_bundle(
    bundle_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_bundle(store, bundle_id)
    if not success:
        raise HTTPException(status_code=404, detail="Bundle not found")
    return None


# Execution endpoints
@router.get("/executions", response_model=ExecutionListResponse)
def list_executions(
    bundle_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    execution_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_executions(
        store,
        bundle_id=bundle_id,
        status=status,
        execution_type=execution_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/executions", response_model=ExecutionResponse, status_code=201)
def create_execution(
    body: ExecutionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_execution(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "bundle_not_found":
            raise HTTPException(status_code=404, detail="Bundle not found")
    return result


@router.get("/executions/{execution_id}", response_model=ExecutionResponse)
def get_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    return result


@router.delete("/executions/{execution_id}", status_code=204)
def cancel_execution(
    execution_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_execution(store, execution_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Execution not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "cannot_cancel":
            raise HTTPException(status_code=422, detail="Cannot cancel execution with current status")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)