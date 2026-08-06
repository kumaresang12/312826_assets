from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    ReviewCreate, ReviewUpdate, ReviewResponse, ReviewListResponse, ReviewAssignRequest,
    NotificationCreate, NotificationResponse, NotificationListResponse, MarkAllReadRequest, MarkAllReadResponse,
    DashboardStats, HealthResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy"}


# Application Endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    risk_tier: Optional[str] = Query(default=None),
    applicant_email: Optional[str] = Query(default=None),
    min_amount: Optional[float] = Query(default=None),
    max_amount: Optional[float] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store,
        status=status,
        risk_tier=risk_tier,
        applicant_email=applicant_email,
        min_amount=min_amount,
        max_amount=max_amount,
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
    return core.create_application(store, body)


@router.get("/applications/{id}", response_model=ApplicationResponse)
def get_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_application(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{id}", response_model=ApplicationResponse)
def update_application(
    id: str,
    body: ApplicationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_application(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/applications/{id}", status_code=204)
def delete_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/applications/{id}/submit", response_model=ApplicationResponse)
def submit_application(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_application(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    application_id: Optional[str] = Query(default=None),
    document_type: Optional[str] = Query(default=None),
    validation_status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        application_id=application_id,
        document_type=document_type,
        validation_status=validation_status,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/documents/{id}", response_model=DocumentResponse)
def get_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{id}", status_code=204)
def delete_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_document(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return None


@router.post("/documents/{id}/validate", response_model=DocumentResponse)
def validate_document(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.validate_document(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


# Review Endpoints
@router.get("/reviews", response_model=ReviewListResponse)
def list_reviews(
    application_id: Optional[str] = Query(default=None),
    reviewer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    decision: Optional[str] = Query(default=None),
    review_type: Optional[str] = Query(default=None),
    is_overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reviews(
        store,
        application_id=application_id,
        reviewer_id=reviewer_id,
        status=status,
        decision=decision,
        review_type=review_type,
        is_overdue=is_overdue,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/reviews", response_model=ReviewResponse, status_code=201)
def create_review(
    body: ReviewCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_review(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/reviews/{id}", response_model=ReviewResponse)
def get_review(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_review(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Review not found")
    return result


@router.put("/reviews/{id}", response_model=ReviewResponse)
def update_review(
    id: str,
    body: ReviewUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_review(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Review not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/reviews/{id}/assign", response_model=ReviewResponse)
def assign_review(
    id: str,
    body: ReviewAssignRequest,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.assign_review(store, id, body.reviewer_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Review not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    recipient_id: str = Query(...),
    is_read: Optional[bool] = Query(default=None),
    notification_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store,
        recipient_id=recipient_id,
        is_read=is_read,
        notification_type=notification_type,
        page=page,
        page_size=page_size,
    )


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(
    body: NotificationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_notification(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/notifications/{id}/read", response_model=NotificationResponse)
def mark_notification_read(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(
    body: MarkAllReadRequest,
    store: dict[str, Any] = Depends(get_store),
):
    return core.mark_all_notifications_read(store, body.recipient_id)


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)