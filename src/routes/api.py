from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    PhaseCreate, PhaseUpdate, PhaseResponse,
    ComponentCreate, ComponentUpdate, ComponentResponse, ComponentListResponse,
    IssueCreate, IssueUpdate, IssueResponse, IssueListResponse,
    DashboardSummary
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Phase Routes
@router.get("/phases", response_model=List[PhaseResponse])
def list_phases(
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="phase_number"),
    order: str = Query(default="asc"),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_phases(store, status=status, sort_by=sort_by, order=order)


@router.post("/phases", response_model=PhaseResponse, status_code=201)
def create_phase(
    body: PhaseCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_phase(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "validation_error":
            raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/phases/{phase_id}", response_model=PhaseResponse)
def get_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_phase(store, phase_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    return result


@router.put("/phases/{phase_id}", response_model=PhaseResponse)
def update_phase(
    phase_id: str,
    body: PhaseUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_phase(store, phase_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Phase not found")
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.delete("/phases/{phase_id}", status_code=204)
def delete_phase(
    phase_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_phase(store, phase_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Phase not found")
    return None


# Component Routes
@router.get("/components", response_model=ComponentListResponse)
def list_components(
    phase_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    complexity: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="name"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_components(
        store,
        phase_id=phase_id,
        status=status,
        complexity=complexity,
        search=search,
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
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/components/{component_id}", response_model=ComponentResponse)
def get_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_component(store, component_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    return result


@router.put("/components/{component_id}", response_model=ComponentResponse)
def update_component(
    component_id: str,
    body: ComponentUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_component(store, component_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Component not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.delete("/components/{component_id}", status_code=204)
def delete_component(
    component_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_component(store, component_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Component not found")
    return None


# Issue Routes
@router.get("/issues", response_model=IssueListResponse)
def list_issues(
    component_id: Optional[str] = Query(default=None),
    phase_id: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.list_issues(
        store,
        component_id=component_id,
        phase_id=phase_id,
        severity=severity,
        status=status,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/issues", response_model=IssueResponse, status_code=201)
def create_issue(
    body: IssueCreate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.create_issue(store, body)
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.get("/issues/{issue_id}", response_model=IssueResponse)
def get_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.get_issue(store, issue_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    return result


@router.put("/issues/{issue_id}", response_model=IssueResponse)
def update_issue(
    issue_id: str,
    body: IssueUpdate,
    store: dict[str, Any] = Depends(get_store)
):
    result = core.update_issue(store, issue_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Issue not found")
    if isinstance(result, dict) and "error" in result:
        if result["error"] == "not_found":
            raise HTTPException(status_code=404, detail=result["message"])
        raise HTTPException(status_code=400, detail=result["message"])
    return result


@router.delete("/issues/{issue_id}", status_code=204)
def delete_issue(
    issue_id: str,
    store: dict[str, Any] = Depends(get_store)
):
    deleted = core.delete_issue(store, issue_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Issue not found")
    return None


# Dashboard Routes
@router.get("/dashboard/summary", response_model=DashboardSummary)
def get_dashboard_summary(
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_dashboard_summary(store)