from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    BenchmarkCreate, BenchmarkResponse, BenchmarkListResponse, BenchmarkSimpleListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store,
        search=search,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_application(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "name_conflict":
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


@router.get("/applications/{application_id}/benchmarks", response_model=BenchmarkSimpleListResponse)
def list_benchmarks_for_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    app = core.get_application(store, application_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.get_benchmarks_for_application(store, application_id)


# Benchmark endpoints
@router.get("/benchmarks", response_model=BenchmarkListResponse)
def list_benchmarks(
    application_id: Optional[str] = Query(default=None),
    benchmark_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_benchmarks(
        store,
        application_id=application_id,
        benchmark_type=benchmark_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/benchmarks", response_model=BenchmarkResponse, status_code=201)
def create_benchmark(
    body: BenchmarkCreate,
    store: dict[str, Any] = Depends(get_store)
):
    app = core.get_application(store, body.application_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_benchmark(store, body)


@router.get("/benchmarks/{benchmark_id}", response_model=BenchmarkResponse)
def get_benchmark(
    benchmark_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_benchmark(store, benchmark_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return result


@router.delete("/benchmarks/{benchmark_id}", status_code=204)
def delete_benchmark(
    benchmark_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_benchmark(store, benchmark_id)
    if not result:
        raise HTTPException(status_code=404, detail="Benchmark not found")
    return None


# Incident endpoints
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    application_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        application_id=application_id,
        severity=severity,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/incidents", response_model=IncidentResponse, status_code=201)
def create_incident(
    body: IncidentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    app = core.get_application(store, body.application_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_incident(store, body)


@router.get("/incidents/{incident_id}", response_model=IncidentResponse)
def get_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incident(store, incident_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_incident(store, incident_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.delete_incident(store, incident_id)
    if not result:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)