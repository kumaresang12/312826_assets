from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TestResultCreate, TestResultResponse, TestResultListResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[int] = Query(default=None, ge=1, le=4),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store,
        search=search,
        status=status,
        wave=wave,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=422, detail="Component with this name already exists")
    return result


@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_component(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_component(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "duplicate":
        raise HTTPException(status_code=422, detail="Component with this name already exists")
    return result


@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_component(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")
    return Response(status_code=204)


# TestResult Routes
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    component_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="run_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_results(
        store,
        component_id=component_id,
        test_type=test_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_test_result(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/test-results/{id}", response_model=TestResultResponse)
def get_test_result(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_result(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{id}", status_code=204)
def delete_test_result(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_result(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test result not found")
    return Response(status_code=204)


# Incident Routes
@router.get("/incidents", response_model=IncidentListResponse)
def list_incidents(
    search: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    sort_by: str = Query(default="reported_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        search=search,
        severity=severity,
        status=status,
        component_id=component_id,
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
    result = core.create_incident(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/incidents/{id}", response_model=IncidentResponse)
def get_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_incident(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    return result


@router.put("/incidents/{id}", response_model=IncidentResponse)
def update_incident(
    id: str,
    body: IncidentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_incident(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Incident not found")
    if result == "component_not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.delete("/incidents/{id}", status_code=204)
def delete_incident(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_incident(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")
    return Response(status_code=204)


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)