"""API route handlers for the Migration Dashboard API."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ServiceCreate, ServiceUpdate, ServiceResponse, ServiceListResponse,
    BenchmarkCreate, BenchmarkResponse, BenchmarkListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Service Endpoints
@router.get("/services", response_model=ServiceListResponse)
def list_services(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all services with optional filters."""
    return core.get_services(
        store,
        search=search,
        status=status,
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
    """Create a new service."""
    result = core.create_service(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Service name already exists")
    return result


@router.get("/services/{service_id}", response_model=ServiceResponse)
def get_service(
    service_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get service details."""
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
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Service name already exists")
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


# Benchmark Endpoints
@router.get("/benchmarks", response_model=BenchmarkListResponse)
def list_benchmarks(
    service_id: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all benchmarks with optional filters."""
    return core.get_benchmarks(
        store,
        service_id=service_id,
        passed=passed,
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
    """Create a benchmark."""
    result = core.create_benchmark(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.get("/benchmarks/{benchmark_id}", response_model=BenchmarkResponse)
def get_benchmark(
    benchmark_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get benchmark details."""
    result = core.get_benchmark(store, benchmark_id)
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


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    service_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration tasks with optional filters."""
    return core.get_tasks(
        store,
        service_id=service_id,
        status=status,
        priority=priority,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a migration task."""
    result = core.create_task(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Service not found")
    return result


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get task details."""
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a task."""
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a task."""
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return None


# Dashboard Stats Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)