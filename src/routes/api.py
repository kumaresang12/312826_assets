from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    TaskCreate, TaskUpdate, TaskResponse, TaskListResponse,
    QualityCheckCreate, QualityCheckResponse, QualityCheckListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Module Endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None, max_length=100),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    framework: Optional[str] = Query(default=None),
    sort_by: str = Query(default="priority"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        complexity=complexity,
        framework=framework,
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
    result = core.create_module(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.get("/modules/{module_id}", response_model=ModuleResponse)
def get_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_module(store, module_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_module(store, module_id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")
    return Response(status_code=204)


# Task Endpoints
@router.get("/tasks", response_model=TaskListResponse)
def list_tasks(
    search: Optional[str] = Query(default=None, max_length=100),
    module_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="due_date"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_tasks(
        store,
        search=search,
        module_id=module_id,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/tasks", response_model=TaskResponse, status_code=201)
def create_task(
    body: TaskCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Verify module exists
    module = core.get_module(store, body.module_id)
    if module is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return core.create_task(store, body)


@router.get("/tasks/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_task(store, task_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.put("/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    body: TaskUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_task(store, task_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return result


@router.delete("/tasks/{task_id}", status_code=204)
def delete_task(
    task_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_task(store, task_id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return Response(status_code=204)


# Quality Check Endpoints
@router.get("/quality-checks", response_model=QualityCheckListResponse)
def list_quality_checks(
    module_id: Optional[str] = Query(default=None),
    check_type: Optional[str] = Query(default=None),
    passed: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_checks(
        store,
        module_id=module_id,
        check_type=check_type,
        passed=passed,
        page=page,
        page_size=page_size,
    )


@router.post("/quality-checks", response_model=QualityCheckResponse, status_code=201)
def create_quality_check(
    body: QualityCheckCreate,
    store: dict[str, Any] = Depends(get_store),
):
    # Verify module exists
    module = core.get_module(store, body.module_id)
    if module is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return core.create_quality_check(store, body)


@router.delete("/quality-checks/{check_id}", status_code=204)
def delete_quality_check(
    check_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_quality_check(store, check_id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality check not found")
    return Response(status_code=204)


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)