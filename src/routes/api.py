import uuid
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from src.database import get_store
from src.services import core
from src.schemas import (
    ProjectCreateRequest, ProjectUpdateRequest, ProjectResponse,
    ComponentCreateRequest, ComponentUpdateRequest, ComponentResponse,
    TestSuiteCreateRequest, TestSuiteUpdateRequest, TestSuiteResponse
)

router = APIRouter()

# Health endpoint handled in main.py

# Project endpoints
@router.get("/projects")
def get_projects(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_projects(
        store,
        status=status,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_project(store, body)

@router.get("/projects/{id}", response_model=ProjectResponse)
def get_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.put("/projects/{id}", response_model=ProjectResponse)
def update_project(
    id: str,
    body: ProjectUpdateRequest,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.update_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project

@router.delete("/projects/{id}", status_code=204)
def delete_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    if not core.delete_project(store, id):
        raise HTTPException(status_code=404, detail="Project not found")

# Component endpoints
@router.get("/components")
def get_components(
    project_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_components(
        store,
        project_id=project_id,
        status=status,
        priority=priority,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/components", response_model=ComponentResponse, status_code=201)
def create_component(
    body: ComponentCreateRequest,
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
    body: ComponentUpdateRequest,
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

# Test Suite endpoints
@router.get("/test-suites")
def get_test_suites(
    component_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_test_suites(
        store,
        component_id=component_id,
        type=type,
        status=status,
        search=search,
        page=page,
        page_size=page_size
    )

@router.post("/test-suites", response_model=TestSuiteResponse, status_code=201)
def create_test_suite(
    body: TestSuiteCreateRequest,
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
    body: TestSuiteUpdateRequest,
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

@router.post("/test-suites/{id}/run")
def run_test_suite(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.run_test_suite(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Test suite not found")
    if "error" in result:
        raise HTTPException(status_code=409, detail=result["error"])
    return result