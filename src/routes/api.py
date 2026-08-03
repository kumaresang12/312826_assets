from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    TestResultCreate, TestResultResponse, TestResultListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy"}


# Component Endpoints
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store,
        search=search,
        status=status,
        wave=wave,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_component(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Component with this name already exists")
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_component(store, component_id)
    if result == "not_found":
        raise HTTPException(status_code=404, detail="Component not found")
    if result == "has_defects":
        raise HTTPException(status_code=400, detail="Cannot delete component with open or in-progress defects")
    return None


# Test Result Endpoints
@router.get("/test-results", response_model=TestResultListResponse)
def list_test_results(
    component_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="executed_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_results(
        store,
        component_id=component_id,
        test_type=test_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-results", response_model=TestResultResponse, status_code=201)
def create_test_result(
    body: TestResultCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_test_result(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/test-results/{test_result_id}", response_model=TestResultResponse)
def get_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_test_result(store, test_result_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test result not found")
    return result


@router.delete("/test-results/{test_result_id}", status_code=204)
def delete_test_result(
    test_result_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_test_result(store, test_result_id)
    if not result:
        raise HTTPException(status_code=404, detail="Test result not found")
    return None


# Defect Endpoints
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_defects(
        store,
        search=search,
        component_id=component_id,
        severity=severity,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/defects", response_model=DefectResponse, status_code=201)
def create_defect(
    body: DefectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_defect(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_defect(store, defect_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.put("/defects/{defect_id}", response_model=DefectResponse)
def update_defect(
    defect_id: str,
    body: DefectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_defect(store, defect_id)
    if not result:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Dashboard Endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)