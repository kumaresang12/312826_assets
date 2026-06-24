"""API route handlers for Code Migration Tracker."""
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    ValidationCreate, ValidationResponse, ValidationListResponse,
    BenchmarkCreate, BenchmarkResponse, BenchmarkListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Module Routes
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    source_language: Optional[str] = Query(default=None),
    has_ai_features: Optional[bool] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all modules with optional filtering."""
    return core.get_modules(
        store,
        search=search,
        status=status,
        source_language=source_language,
        has_ai_features=has_ai_features,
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
    """Create a new module."""
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get module by ID."""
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
    """Update a module."""
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a module."""
    success = core.delete_module(store, module_id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Validation Routes
@router.get("/validations", response_model=ValidationListResponse)
def list_validations(
    module_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all validation runs."""
    return core.get_validations(
        store,
        module_id=module_id,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/validations", response_model=ValidationResponse, status_code=201)
def create_validation(
    body: ValidationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Trigger a new validation run."""
    result = core.create_validation(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/validations/{validation_id}", response_model=ValidationResponse)
def get_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get validation by ID."""
    result = core.get_validation(store, validation_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Validation not found")
    return result


@router.delete("/validations/{validation_id}", status_code=204)
def delete_validation(
    validation_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a validation."""
    success = core.delete_validation(store, validation_id)
    if not success:
        raise HTTPException(status_code=404, detail="Validation not found")
    return None


# Benchmark Routes
@router.get("/benchmarks", response_model=BenchmarkListResponse)
def list_benchmarks(
    module_id: Optional[str] = Query(default=None),
    metric_type: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all benchmarks."""
    return core.get_benchmarks(
        store,
        module_id=module_id,
        metric_type=metric_type,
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
    """Record a new benchmark."""
    result = core.create_benchmark(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/benchmarks/{benchmark_id}", response_model=BenchmarkResponse)
def get_benchmark(
    benchmark_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get benchmark by ID."""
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


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)