"""API route handlers."""
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    TestCaseCreate, TestCaseUpdate, TestCaseResponse, TestCaseListResponse,
    DefectCreate, DefectUpdate, DefectResponse, DefectListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Module Routes
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None, max_length=255),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all migration modules."""
    return core.get_modules(
        store,
        search=search,
        status=status,
        priority=priority,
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
    """Create a new migration module."""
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
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Module with this name already exists")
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


# Test Case Routes
@router.get("/test-cases", response_model=TestCaseListResponse)
def list_test_cases(
    search: Optional[str] = Query(default=None, max_length=255),
    module_id: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all test cases."""
    return core.get_test_cases(
        store,
        search=search,
        module_id=module_id,
        test_type=test_type,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/test-cases", response_model=TestCaseResponse, status_code=201)
def create_test_case(
    body: TestCaseCreate,
    store: dict[str, Any] = Depends(get_store),
):
    """Create a new test case."""
    result = core.create_test_case(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def get_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get test case by ID."""
    result = core.get_test_case(store, test_case_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.put("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def update_test_case(
    test_case_id: str,
    body: TestCaseUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    """Update a test case."""
    result = core.update_test_case(store, test_case_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/test-cases/{test_case_id}", status_code=204)
def delete_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a test case."""
    success = core.delete_test_case(store, test_case_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


# Defect Routes
@router.get("/defects", response_model=DefectListResponse)
def list_defects(
    search: Optional[str] = Query(default=None, max_length=255),
    module_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    """List all defects."""
    return core.get_defects(
        store,
        search=search,
        module_id=module_id,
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
    """Create a new defect."""
    result = core.create_defect(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/defects/{defect_id}", response_model=DefectResponse)
def get_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Get defect by ID."""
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
    """Update a defect."""
    result = core.update_defect(store, defect_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Defect not found")
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/defects/{defect_id}", status_code=204)
def delete_defect(
    defect_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    """Delete a defect."""
    success = core.delete_defect(store, defect_id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect not found")
    return None


# Dashboard Routes
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    """Get dashboard statistics."""
    return core.get_dashboard_stats(store)