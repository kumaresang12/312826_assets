from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from src.database import get_store
from src.schemas import (
    MigrationProjectRequest, MigrationProjectResponse, MigrationProjectUpdate,
    ComponentRequest, ComponentResponse, ComponentUpdate,
    TestCaseRequest, TestCaseResponse, TestCaseUpdate,
    DashboardStatsResponse
)
from src.services import core

router = APIRouter()

# Migration Projects endpoints
@router.get("/migration-projects")
def get_migration_projects(
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    status_filter = [status] if status else []
    result = core.get_migration_projects(
        store,
        search=search,
        status=status_filter,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["migration_projects"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/migration-projects", response_model=MigrationProjectResponse, status_code=201)
def create_migration_project(
    body: MigrationProjectRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_migration_project(store, body)

@router.get("/migration-projects/{id}", response_model=MigrationProjectResponse)
def get_migration_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.get_migration_project(store, id)
    if not project:
        raise HTTPException(status_code=404, detail="Migration project not found")
    return project

@router.put("/migration-projects/{id}", response_model=MigrationProjectResponse)
def update_migration_project(
    id: str,
    body: MigrationProjectRequest,
    store: dict[str, Any] = Depends(get_store)
):
    project = core.update_migration_project(store, id, body)
    if not project:
        raise HTTPException(status_code=404, detail="Migration project not found")
    return project

@router.delete("/migration-projects/{id}", status_code=204)
def delete_migration_project(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_migration_project(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Migration project not found")

# Components endpoints
@router.get("/components")
def get_components(
    project_id: Optional[str] = None,
    status: Optional[str] = None,
    complexity: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    project_ids = [project_id] if project_id else []
    status_filter = [status] if status else []
    complexity_filter = [complexity] if complexity else []
    
    result = core.get_components(
        store,
        project_ids=project_ids,
        status=status_filter,
        complexity=complexity_filter,
        search=search,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["components"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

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
    success = core.delete_component(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Component not found")

# Test Cases endpoints
@router.get("/test-cases")
def get_test_cases(
    component_id: Optional[str] = None,
    project_id: Optional[str] = None,
    test_type: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    component_ids = [component_id] if component_id else []
    project_ids = [project_id] if project_id else []
    test_types = [test_type] if test_type else []
    status_filter = [status] if status else []
    
    result = core.get_test_cases(
        store,
        component_ids=component_ids,
        project_ids=project_ids,
        test_type=test_types,
        status=status_filter,
        search=search,
        page=page,
        page_size=page_size
    )
    return {
        "items": result["test_cases"],
        "total": result["pagination"]["total_items"],
        "page": result["pagination"]["page"],
        "page_size": result["pagination"]["page_size"]
    }

@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(
    body: TestCaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    return core.create_test_case(store, body)

@router.get("/test-cases/{id}", response_model=TestCaseResponse)
def get_test_case(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    test_case = core.get_test_case(store, id)
    if not test_case:
        raise HTTPException(status_code=404, detail="Test case not found")
    return test_case

@router.put("/test-cases/{id}", response_model=TestCaseResponse)
def update_test_case(
    id: str,
    body: TestCaseRequest,
    store: dict[str, Any] = Depends(get_store)
):
    test_case = core.update_test_case(store, id, body)
    if not test_case:
        raise HTTPException(status_code=404, detail="Test case not found")
    return test_case

@router.delete("/test-cases/{id}", status_code=204)
def delete_test_case(
    id: str,
    store: dict[str, Any] = Depends(get_store)
):
    success = core.delete_test_case(store, id)
    if not success:
        raise HTTPException(status_code=404, detail="Test case not found")

# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    project_id: Optional[str] = None,
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_stats(store, project_id)