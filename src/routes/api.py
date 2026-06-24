"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, ServiceListResponse,
    BenchmarkCreate, BenchmarkUpdate, BenchmarkResponse, BenchmarkListResponse,
    CutoverCreate, CutoverUpdate, CutoverResponse, CutoverListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Service Routes
@router.get("/services", response_model=ServiceListResponse)
def list_services(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    team: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all microservices."""
    return core.get_services(
        store,
        search=search,
        status=status,
        team=team,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/services", response_model=ServiceResponse, status_code=201)
def create_service(
    body: ServiceCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new microservice entry."""
    result = core.create_service(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Service with this name already exists")
    return result


@router.get("/services/{service_id}", response_model=ServiceResponse)
def get_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a service by ID."""
    result = core.get_service(store, service_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.put("/services/{service_id}", response_model=ServiceResponse)
def update_service(
    service_id: str,
    body: ServiceUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a service."""
    result = core.update_service(store, service_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.delete("/services/{service_id}", status_code=204)
def delete_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a service."""
    success = core.delete_service(store, service_id)
    if not success:
        raise HTTPException(status_code=404, detail="Service not found")
    return None


# Benchmark Routes
@router.get("/benchmarks", response_model=BenchmarkListResponse)
def list_benchmarks(
    service_id: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all benchmarks."""
    return core.get_benchmarks(
        store,
        service_id=service_id,
        result=result,
        test_type=test_type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/benchmarks", response_model=BenchmarkResponse, status_code=201)
def create_benchmark(
    body: BenchmarkCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new benchmark."""
    service = core.get_service(store, body.service_id)
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return core.create_benchmark(store, body)


@router.get("/benchmarks/{benchmark_id}", response_model=BenchmarkResponse)
def get_benchmark(
    benchmark_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a benchmark by ID."""
    result = core.get_benchmark(store, benchmark_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return result


@router.put("/benchmarks/{benchmark_id}", response_model=BenchmarkResponse)
def update_benchmark(
    benchmark_id: str,
    body: BenchmarkUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a benchmark."""
    result = core.update_benchmark(store, benchmark_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return result


@router.delete("/benchmarks/{benchmark_id}", status_code=204)
def delete_benchmark(
    benchmark_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a benchmark."""
    success = core.delete_benchmark(store, benchmark_id)
    if not success:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return None


# Cutover Routes
@router.get("/cutovers", response_model=CutoverListResponse)
def list_cutovers(
    service_id: Optional[str] = Query(default=None),
    approval_status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all cutover requests."""
    return core.get_cutovers(
        store,
        service_id=service_id,
        approval_status=approval_status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/cutovers", response_model=CutoverResponse, status_code=201)
def create_cutover(
    body: CutoverCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a cutover request."""
    service = core.get_service(store, body.service_id)
    if service is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return core.create_cutover(store, body)


@router.get("/cutovers/{cutover_id}", response_model=CutoverResponse)
def get_cutover(
    cutover_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get a cutover by ID."""
    result = core.get_cutover(store, cutover_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cutover not found")
    return result


@router.put("/cutovers/{cutover_id}", response_model=CutoverResponse)
def update_cutover(
    cutover_id: str,
    body: CutoverUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a cutover."""
    result = core.update_cutover(store, cutover_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Cutover not found")
    return result


@router.delete("/cutovers/{cutover_id}", status_code=204)
def delete_cutover(
    cutover_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a cutover."""
    success = core.delete_cutover(store, cutover_id)
    if not success:
        raise HTTPException(status_code=404, detail="Cutover not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)