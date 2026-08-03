from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, PaginatedModuleResponse,
    TestResultCreate, TestResultResponse, PaginatedTestResultResponse,
    IncidentCreate, IncidentUpdate, IncidentResponse, PaginatedIncidentResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Module endpoints
@router.get("/modules", response_model=PaginatedModuleResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    phase: Optional[str] = Query(default=None),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        phase=phase,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_module(store, module_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.put("/modules/{module_id}", response_model=ModuleResponse)
def update_module(
    module_id: str,
    body: ModuleUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_module(store, module_id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# TestResult endpoints
@router.get("/test-results", response_model=PaginatedTestResultResponse)
def list_test_results(
    module_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="run_date"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_results(
        store,
        module_id=module_id,
        test_type=test_type,
        passed=passed,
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
        raise HTTPException(status_code=404, detail="Module not found")
    if result == "invalid_counts":
        raise HTTPException(status_code=400, detail="passed_tests + failed_tests cannot exceed total_tests")
    return result


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_test_result(store, test_result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_result(store, test_result_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Incident endpoints
@router.get("/incidents", response_model=PaginatedIncidentResponse)
def list_incidents(
    search: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="reported_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_incidents(
        store,
        search=search,
        module_id=module_id,
        severity=severity,
        status=status,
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
        raise HTTPException(status_code=404, detail="Module not found")
    return result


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
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/incidents/{incident_id}", status_code=204)
def delete_incident(
    incident_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_incident(store, incident_id)
    if not success:
        raise HTTPException(status_code=404, detail="Incident not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)