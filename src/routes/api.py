from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.services import core
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, ApplicationResponse, ApplicationListResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    ReviewUpdate, ReviewResponse, ReviewListResponse, ReviewAssignRequest, ReviewDecisionCreate,
    DecisionResponse, DecisionListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    NotificationResponse, NotificationListResponse, MarkAllReadResponse,
    BusinessRuleCreate, BusinessRuleUpdate, BusinessRuleResponse, BusinessRuleListResponse,
    DashboardStats, HealthResponse
)

router = APIRouter()


# Health endpoint
@router.get("/health", response_model=HealthResponse)
def get_health():
    return {"status": "healthy"}


# Application endpoints
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    risk_tier: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications(
        store, status=status, risk_tier=risk_tier, assigned_to=assigned_to,
        search=search, sort_by=sort_by, order=order, page=page, page_size=page_size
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


# Document endpoints
@router.get("/applications/{id}/documents", response_model=DocumentListResponse)
def list_application_documents(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_application_documents(store, id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.post("/applications/{id}/documents", response_model=DocumentResponse, status_code=201)
def upload_document(
    id: str,
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.upload_document(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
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


# Review endpoints
@router.get("/reviews", response_model=ReviewListResponse)
def list_reviews(
    status: Optional[str] = Query(default=None),
    reviewer_id: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="sla_due_at"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_reviews(
        store, status=status, reviewer_id=reviewer_id, priority=priority,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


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


@router.post("/reviews/{id}/decision", response_model=ReviewResponse)
def submit_review_decision(
    id: str,
    body: ReviewDecisionCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.submit_review_decision(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Review not found")
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Decision endpoints
@router.get("/decisions", response_model=DecisionListResponse)
def list_decisions(
    decision_type: Optional[str] = Query(default=None),
    application_id: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_decisions(
        store, decision_type=decision_type, application_id=application_id,
        page=page, page_size=page_size
    )


# User endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store, role=role, is_active=is_active, search=search,
        page=page, page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user(store, body)
    if isinstance(result, dict) and result.get("error"):
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/users/{id}", response_model=UserResponse)
def get_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{id}", response_model=UserResponse)
def update_user(
    id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{id}", status_code=204)
def delete_user(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_user(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    notification_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store, is_read=is_read, notification_type=notification_type,
        page=page, page_size=page_size
    )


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
    store: dict[str, Any] = Depends(get_store),
):
    return core.mark_all_notifications_read(store)


# Business Rule endpoints
@router.get("/business-rules", response_model=BusinessRuleListResponse)
def list_business_rules(
    rule_type: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_business_rules(
        store, rule_type=rule_type, is_active=is_active,
        page=page, page_size=page_size
    )


@router.post("/business-rules", response_model=BusinessRuleResponse, status_code=201)
def create_business_rule(
    body: BusinessRuleCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_business_rule(store, body)


@router.get("/business-rules/{id}", response_model=BusinessRuleResponse)
def get_business_rule(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_business_rule(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Business rule not found")
    return result


@router.put("/business-rules/{id}", response_model=BusinessRuleResponse)
def update_business_rule(
    id: str,
    body: BusinessRuleUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_business_rule(store, id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Business rule not found")
    return result


@router.delete("/business-rules/{id}", status_code=204)
def delete_business_rule(
    id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.delete_business_rule(store, id)
    if not result:
        raise HTTPException(status_code=404, detail="Business rule not found")
    return None


# Dashboard endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)