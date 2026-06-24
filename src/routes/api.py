from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationResponse,
    ApplicationListResponse,
    TestCaseCreate,
    TestCaseUpdate,
    TestCaseResponse,
    TestCaseListResponse,
    SupportTicketCreate,
    SupportTicketUpdate,
    SupportTicketResponse,
    SupportTicketListResponse,
    DashboardStats,
)
from src.services import core

router = APIRouter()


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_applications(
        store,
        search=search,
        status=status,
        priority=priority,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/applications", response_model=ApplicationResponse, status_code=201)
def create_application(
    body: ApplicationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_application(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Application with this name already exists")
    return result


@router.get("/applications/{application_id}", response_model=ApplicationResponse)
def get_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=ApplicationResponse)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(
    application_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_application(store, application_id)
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return None


# TestCase endpoints
@router.get("/test-cases", response_model=TestCaseListResponse)
def list_test_cases(
    search: Optional[str] = Query(default=None),
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    test_type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_test_cases(
        store,
        search=search,
        application_id=application_id,
        status=status,
        test_type=test_type,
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
    app_exists = core.get_application(store, body.application_id)
    if app_exists is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_test_case(store, body)


@router.get("/test-cases/{test_case_id}", response_model=TestCaseResponse)
def get_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store),
):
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
    result = core.update_test_case(store, test_case_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Test case not found")
    return result


@router.delete("/test-cases/{test_case_id}", status_code=204)
def delete_test_case(
    test_case_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_test_case(store, test_case_id)
    if not success:
        raise HTTPException(status_code=404, detail="Test case not found")
    return None


# SupportTicket endpoints
@router.get("/support-tickets", response_model=SupportTicketListResponse)
def list_support_tickets(
    search: Optional[str] = Query(default=None),
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.list_support_tickets(
        store,
        search=search,
        application_id=application_id,
        status=status,
        severity=severity,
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
    app_exists = core.get_application(store, body.application_id)
    if app_exists is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_support_ticket(store, body)


@router.get("/support-tickets/{ticket_id}", response_model=SupportTicketResponse)
def get_support_ticket(
    ticket_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_support_ticket(store, ticket_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Support ticket not found")
    return result


@router.put("/support-tickets/{ticket_id}", response_model=SupportTicketResponse)
def update_support_ticket(
    ticket_id: str,
    body: SupportTicketUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_support_ticket(store, ticket_id, body)
    if result is None:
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


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)