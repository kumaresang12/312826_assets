from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ValidationRunCreate,
    ValidationRunUpdate,
    ValidationRunResponse,
    ValidationRunListResponse,
    PerformanceTestCreate,
    PerformanceTestUpdate,
    PerformanceTestResponse,
    PerformanceTestListResponse,
    CutoverEventCreate,
    CutoverEventUpdate,
    CutoverEventResponse,
    CutoverEventListResponse,
    RollbackRequest,
    DashboardSummary,
    HealthResponse,
)
from src.services import core

router = APIRouter()


# Health endpoint
@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# ValidationRun endpoints
@router.get("/validation-runs", response_model=ValidationRunListResponse)
def list_validation_runs(
    status: Optional[str] = Query(default=None),
    validation_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_validation_runs(
        store,
        status=status,
        validation_type=validation_type,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/validation-runs", response_model=ValidationRunResponse, status_code=201)
def create_validation_run(
    body: ValidationRunCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_validation_run(store, body)


@router.get("/validation-runs/{id}", response_model=ValidationRunResponse)
def get_validation_run(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_validation_run(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Validation run not found")
    return result


@router.put("/validation-runs/{id}", response_model=ValidationRunResponse)
def update_validation_run(
    id: str,
    body: ValidationRunUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_validation_run(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation run not found")
    if result == "running":
        raise HTTPException(status_code=400, detail="Cannot update a running validation run")
    return result


@router.delete("/validation-runs/{id}", status_code=204)
def delete_validation_run(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_validation_run(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation run not found")
    if result == "running":
        raise HTTPException(status_code=400, detail="Cannot delete a running validation run")
    return None


@router.post("/validation-runs/{id}/cancel", response_model=ValidationRunResponse)
def cancel_validation_run(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.cancel_validation_run(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation run not found")
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Can only cancel pending or running validation runs")
    return result


# PerformanceTest endpoints
@router.get("/performance-tests", response_model=PerformanceTestListResponse)
def list_performance_tests(
    status: Optional[str] = Query(default=None),
    target_met: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_performance_tests(
        store,
        status=status,
        target_met=target_met,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/performance-tests", response_model=PerformanceTestResponse, status_code=201)
def create_performance_test(
    body: PerformanceTestCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_performance_test(store, body)


@router.get("/performance-tests/{id}", response_model=PerformanceTestResponse)
def get_performance_test(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_performance_test(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Performance test not found")
    return result


@router.put("/performance-tests/{id}", response_model=PerformanceTestResponse)
def update_performance_test(
    id: str,
    body: PerformanceTestUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_performance_test(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Performance test not found")
    if result == "running":
        raise HTTPException(status_code=400, detail="Cannot update a running performance test")
    return result


@router.delete("/performance-tests/{id}", status_code=204)
def delete_performance_test(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_performance_test(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Performance test not found")
    if result == "running":
        raise HTTPException(status_code=400, detail="Cannot delete a running performance test")
    return None


# CutoverEvent endpoints
@router.get("/cutover-events", response_model=CutoverEventListResponse)
def list_cutover_events(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_cutover_events(
        store,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/cutover-events", response_model=CutoverEventResponse, status_code=201)
def create_cutover_event(
    body: CutoverEventCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_cutover_event(store, body)
    if result == "invalid_schedule":
        raise HTTPException(status_code=400, detail="scheduled_at must be at least 1 hour in the future")
    return result


@router.get("/cutover-events/{id}", response_model=CutoverEventResponse)
def get_cutover_event(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_cutover_event(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Cutover event not found")
    return result


@router.put("/cutover-events/{id}", response_model=CutoverEventResponse)
def update_cutover_event(
    id: str,
    body: CutoverEventUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_cutover_event(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Cutover event not found")
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Cannot update an in_progress or completed cutover event")
    return result


@router.delete("/cutover-events/{id}", status_code=204)
def delete_cutover_event(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_cutover_event(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cutover event not found")
    if result == "in_progress":
        raise HTTPException(status_code=400, detail="Cannot delete an in_progress cutover event")
    return None


@router.post("/cutover-events/{id}/start", response_model=CutoverEventResponse)
def start_cutover_event(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.start_cutover_event(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cutover event not found")
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Can only start a scheduled cutover event")
    return result


@router.post("/cutover-events/{id}/rollback", response_model=CutoverEventResponse)
def rollback_cutover_event(
    id: str,
    body: RollbackRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.rollback_cutover_event(store, id, body.reason)
    if result is None:
        raise HTTPException(status_code=404, detail="Cutover event not found")
    if result == "invalid_status":
        raise HTTPException(status_code=400, detail="Can only rollback an in_progress cutover event")
    return result


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)