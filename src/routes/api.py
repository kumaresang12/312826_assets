from datetime import datetime
from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query

from src.database import get_store
from src.schemas import (
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    NotificationCreate, NotificationUpdate, NotificationResponse, NotificationListResponse,
    DashboardStats, HealthResponse, MarkAllReadRequest, MarkAllReadResponse
)
from src.services import core

router = APIRouter()


# Health Check
@router.get("/health", response_model=HealthResponse)
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}


# User Endpoints
@router.get("/users", response_model=UserListResponse)
def list_users(
    search: Optional[str] = Query(default=None, max_length=100),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(
        store,
        search=search,
        role=role,
        status=status,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(
    body: UserCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_user(store, body)
    if result is None:
        raise HTTPException(status_code=400, detail="Email already exists")
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_user(store, user_id)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    body: UserUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_user(store, user_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(
    user_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_user(store, user_id)
    if not success:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Document Endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    search: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    uploaded_by: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        search=search,
        category=category,
        status=status,
        uploaded_by=uploaded_by,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_document(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Uploader user not found")
    return result


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, document_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    body: DocumentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_document(store, document_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_document(store, document_id)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Notification Endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    user_id: Optional[str] = Query(default=None),
    is_read: Optional[bool] = Query(default=None),
    type: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store,
        user_id=user_id,
        is_read=is_read,
        notification_type=type,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size,
    )


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(
    body: NotificationCreate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.create_notification(store, body)
    if result is None:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_notification(store, notification_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.put("/notifications/{notification_id}", response_model=NotificationResponse)
def update_notification(
    notification_id: str,
    body: NotificationUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_notification(store, notification_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.delete("/notifications/{notification_id}", status_code=204)
def delete_notification(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    success = core.delete_notification(store, notification_id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")
    return None


@router.post("/notifications/mark-all-read", response_model=MarkAllReadResponse)
def mark_all_notifications_read(
    body: MarkAllReadRequest,
    store: dict[str, Any] = Depends(get_store),
):
    count = core.mark_all_notifications_read(store, body.user_id)
    return {"updated_count": count}


# Dashboard Endpoint
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store)