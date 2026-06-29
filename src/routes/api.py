from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse,
    QualityCheckCreate, QualityCheckUpdate, QualityCheckResponse, QualityCheckListResponse,
    SupportTicketCreate, SupportTicketUpdate, SupportTicketResponse, SupportTicketListResponse,
    DashboardStats
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health")
def get_health():
    return {"status": "healthy"}


# Project Routes
@router.get("/projects", response_model=ProjectListResponse)
def list_projects(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_projects(
        store,
        search=search,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/projects", response_model=ProjectResponse, status_code=201)
def create_project(
    body: ProjectCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_project(store, body)


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_project(store, project_id)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.put("/projects/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    body: ProjectUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_project(store, project_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Project not found")
    return result


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(
    project_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_project(store, project_id)
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    return None


# Quality Check Routes
@router.get("/quality-checks", response_model=QualityCheckListResponse)
def list_quality_checks(
    project_id: Optional[str] = Query(default=None),
    check_type: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_quality_checks(
        store,
        project_id=project_id,
        check_type=check_type,
        result=result,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/quality-checks", response_model=QualityCheckResponse, status_code=201)
def create_quality_check(
    body: QualityCheckCreate,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_quality_check(store, body)


@router.get("/quality-checks/{check_id}", response_model=QualityCheckResponse)
def get_quality_check(
    check_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_quality_check(store, check_id)
    if not result:
        raise HTTPException(status_code=404, detail="Quality check not found")
    return result


@router.put("/quality-checks/{check_id}", response_model=QualityCheckResponse)
def update_quality_check(
    check_id: str,
    body: QualityCheckUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_quality_check(store, check_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Quality check not found")
    return result


@router.delete("/quality-checks/{check_id}", status_code=204)
def delete_quality_check(
    check_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_quality_check(store, check_id)
    if not success:
        raise HTTPException(status_code=404, detail="Quality check not found")
    return None


# Support Ticket Routes
@router.get("/support-tickets", response_model=SupportTicketListResponse)
def list_support_tickets(
    project_id: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_support_tickets(
        store,
        project_id=project_id,
        search=search,
        priority=priority,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/support-tickets", response_model=SupportTicketResponse, status_code=201)
def create_support_ticket(
    body: SupportTicketCreate,
    store: dict[str, Any] = Depends(get_store),
):
    project = core.get_project(store, body.project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return core.create_support_ticket(store, body)


@router.get("/support-tickets/{ticket_id}", response_model=SupportTicketResponse)
def get_support_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_support_ticket(store, ticket_id)
    if not result:
        raise HTTPException(status_code=404, detail="Support ticket not found")
    return result


@router.put("/support-tickets/{ticket_id}", response_model=SupportTicketResponse)
def update_support_ticket(
    ticket_id: str,
    body: SupportTicketUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_support_ticket(store, ticket_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Support ticket not found")
    return result


@router.delete("/support-tickets/{ticket_id}", status_code=204)
def delete_support_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_support_ticket(store, ticket_id)
    if not success:
        raise HTTPException(status_code=404, detail="Support ticket not found")
    return None


# Dashboard Stats
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)