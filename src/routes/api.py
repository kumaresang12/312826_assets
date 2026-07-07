from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from src.database import get_store
from src.schemas import (
    ComponentRequest, ComponentResponse,
    ModuleRequest, ModuleResponse,
    TestSuiteRequest, TestSuiteResponse,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Component Routes
@router.get("/components")
def get_components(
    status: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_components(
        store,
        search=search,
        status=status,
        module_id=module_id,
        priority=priority,
        page=page,
        page_size=page_size,
    )

@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_component(store, body)

@router.get("/components/{id}", response_model=ComponentResponse)
def get_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    component = core.get_component(store, id)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.put("/components/{id}", response_model=ComponentResponse)
def update_component(
    id: str,
    body: ComponentRequest,
    store: dict[str, Any] = Depends(get_store)
):
    component = core.update_component(store, id, body)
    if not component:
        raise HTTPException(status_code=404, detail="Component not found")
    return component

@router.delete("/components/{id}", status_code=204)
def delete_component(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_component(store, id):
        raise HTTPException(status_code=404, detail="Component not found")

# Module Routes
@router.get("/modules")
def get_modules(
    status: Optional[str] = Query(default=None),
    microfrontend: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        microfrontend=microfrontend,
        page=page,
        page_size=page_size,
    )

@router.post("/modules", response_model=ModuleResponse, status_code=201)
def create_module(
    body: ModuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_module(store, body)

@router.get("/modules/{id}", response_model=ModuleResponse)
def get_module(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    module = core.get_module(store, id)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.put("/modules/{id}", response_model=ModuleResponse)
def update_module(
    id: str,
    body: ModuleRequest,
    store: dict[str, Any] = Depends(get_store)
):
    module = core.update_module(store, id, body)
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    return module

@router.delete("/modules/{id}", status_code=204)
def delete_module(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_module(store, id):
        raise HTTPException(status_code=404, detail="Module not found")

# Test Suite Routes
@router.get("/test-suites")
def get_test_suites(
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    component_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_test_suites(
        store,
        search=search,
        type=type,
        status=status,
        component_id=component_id,
        page=page,
        page_size=page_size,
    )

@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_test_suite(store, body)

@router.get("/test-suites/{id}", response_model=TestSuiteResponse)
def get_test_suite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    test_suite = core.get_test_suite(store, id)
    if not test_suite:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return test_suite

@router.put("/test-suites/{id}", response_model=TestSuiteResponse)
def update_test_suite(
    id: str,
    body: TestSuiteRequest,
    store: dict[str, Any] = Depends(get_store)
):
    test_suite = core.update_test_suite(store, id, body)
    if not test_suite:
        raise HTTPException(status_code=404, detail="Test suite not found")
    return test_suite

@router.delete("/test-suites/{id}", status_code=204)
def delete_test_suite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_test_suite(store, id):
        raise HTTPException(status_code=404, detail="Test suite not found")

# Dashboard Stats Route
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store)