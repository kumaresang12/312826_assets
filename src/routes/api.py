from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ModuleCreate, ModuleUpdate, ModuleResponse, ModuleListResponse,
    QualityMetricCreate, QualityMetricResponse, QualityMetricListResponse,
    IssueCreate, IssueUpdate, IssueResponse, IssueListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Module endpoints
@router.get("/modules", response_model=ModuleListResponse)
def list_modules(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    wave: Optional[str] = Query(default=None),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_modules(
        store,
        search=search,
        status=status,
        wave=wave,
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
    if result == "duplicate":
        raise HTTPException(status_code=400, detail="Module with this name already exists")
    return result


@router.delete("/modules/{module_id}", status_code=204)
def delete_module(
    module_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_module(store, module_id)
    if not success:
        raise HTTPException(status_code=404, detail="Module not found")
    return None


# Quality Metrics endpoints
@router.get("/quality-metrics", response_model=QualityMetricListResponse)
def list_quality_metrics(
    module_id: Optional[str] = Query(default=None),
    passing_only: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="recorded_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_metrics(
        store,
        module_id=module_id,
        passing_only=passing_only,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/quality-metrics", response_model=QualityMetricResponse, status_code=201)
def create_quality_metric(
    body: QualityMetricCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_quality_metric(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/quality-metrics/{metric_id}", response_model=QualityMetricResponse)
def get_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_quality_metric(store, metric_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return result


@router.delete("/quality-metrics/{metric_id}", status_code=204)
def delete_quality_metric(
    metric_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_quality_metric(store, metric_id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality metric not found")
    return None


# Issues endpoints
@router.get("/issues", response_model=IssueListResponse)
def list_issues(
    search: Optional[str] = Query(default=None),
    module_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_issues(
        store,
        search=search,
        module_id=module_id,
        priority=priority,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/issues", response_model=IssueResponse, status_code=201)
def create_issue(
    body: IssueCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_issue(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.get("/issues/{issue_id}", response_model=IssueResponse)
def get_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_issue(store, issue_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    return result


@router.put("/issues/{issue_id}", response_model=IssueResponse)
def update_issue(
    issue_id: str,
    body: IssueUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_issue(store, issue_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    if result == "module_not_found":
        raise HTTPException(status_code=404, detail="Module not found")
    return result


@router.delete("/issues/{issue_id}", status_code=204)
def delete_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_issue(store, issue_id)
    if not success:
        raise HTTPException(status_code=404, detail="Issue not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_summary(store)