from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    BenchmarkCreate, BenchmarkUpdate, BenchmarkResponse, BenchmarkListResponse,
    QualityGateCreate, QualityGateUpdate, QualityGateResponse, QualityGateListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Application Endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=5),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        search=search,
        wave=wave,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_application(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.delete("/applications/{id}", status_code=204)
def delete_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_application(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return Response(status_code=204)


# Benchmark Endpoints
@router.get("/benchmarks", response_model=BenchmarkListResponse)
def list_benchmarks(
    application_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_benchmarks(
        store,
        application_id=application_id,
        test_type=test_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/benchmarks", response_model=BenchmarkResponse, status_code=201)
def create_benchmark(
    body: BenchmarkCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_benchmark(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/benchmarks/{id}", response_model=BenchmarkResponse)
def get_benchmark(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_benchmark(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return result


@router.put("/benchmarks/{id}", response_model=BenchmarkResponse)
def update_benchmark(
    id: str,
    body: BenchmarkUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_benchmark(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return result


@router.delete("/benchmarks/{id}", status_code=204)
def delete_benchmark(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_benchmark(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return Response(status_code=204)


# Quality Gate Endpoints
@router.get("/quality-gates", response_model=QualityGateListResponse)
def list_quality_gates(
    application_id: Optional[str] = Query(default=None),
    gate_type: Optional[str] = Query(default=None),
    decision: Optional[str] = Query(default=None),
    sort_by: str = Query(default="decided_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_gates(
        store,
        application_id=application_id,
        gate_type=gate_type,
        decision=decision,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/quality-gates", response_model=QualityGateResponse, status_code=201)
def create_quality_gate(
    body: QualityGateCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_quality_gate(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.get("/quality-gates/{id}", response_model=QualityGateResponse)
def get_quality_gate(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_quality_gate(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.put("/quality-gates/{id}", response_model=QualityGateResponse)
def update_quality_gate(
    id: str,
    body: QualityGateUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_quality_gate(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return result


@router.delete("/quality-gates/{id}", status_code=204)
def delete_quality_gate(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_quality_gate(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality gate not found")
    return Response(status_code=204)


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)