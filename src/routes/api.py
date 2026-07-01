from typing import Any, Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from src.database import get_store
from src.schemas import (
    DocumentCreate, DocumentUpdate, DocumentResponse, DocumentListResponse,
    DocumentDownloadResponse, DocumentViewResponse,
    FAQCreate, FAQUpdate, FAQResponse, FAQListResponse, FAQCategoryListResponse,
    NotificationResponse, NotificationListResponse, UnreadCountResponse, MarkAllReadResponse,
    SupportContactsResponse, GlobalSearchResponse
)
from src.services import core

router = APIRouter()


# Document endpoints
@router.get("/documents", response_model=DocumentListResponse)
def list_documents(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: Optional[str] = Query(default="published_date"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=6, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_documents(
        store,
        category=category,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/documents", response_model=DocumentResponse, status_code=201)
def create_document(
    body: DocumentCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_document(store, body)


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.put("/documents/{document_id}", response_model=DocumentResponse)
def update_document(
    document_id: str,
    body: DocumentUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_document(store, document_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_document(store, document_id):
        raise HTTPException(status_code=404, detail="Document not found")
    return None


@router.get("/documents/{document_id}/download", response_model=DocumentDownloadResponse)
def download_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.download_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.get("/documents/{document_id}/view", response_model=DocumentViewResponse)
def view_document(
    document_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.view_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


# FAQ endpoints
@router.get("/faqs", response_model=FAQListResponse)
def list_faqs(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=255),
    sort_by: Optional[str] = Query(default="display_order"),
    order: Optional[str] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_faqs(
        store,
        category=category,
        search=search,
        sort_by=sort_by,
        order=order,
        page=page,
        page_size=page_size
    )


@router.post("/faqs", response_model=FAQResponse, status_code=201)
def create_faq(
    body: FAQCreate,
    store: dict[str, Any] = Depends(get_store),
):
    return core.create_faq(store, body)


@router.get("/faqs/{faq_id}", response_model=FAQResponse)
def get_faq(
    faq_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_faq(store, faq_id)
    if not result:
        raise HTTPException(status_code=404, detail="FAQ not found")
    return result


@router.put("/faqs/{faq_id}", response_model=FAQResponse)
def update_faq(
    faq_id: str,
    body: FAQUpdate,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.update_faq(store, faq_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="FAQ not found")
    return result


@router.delete("/faqs/{faq_id}", status_code=204)
def delete_faq(
    faq_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    if not core.delete_faq(store, faq_id):
        raise HTTPException(status_code=404, detail="FAQ not found")
    return None


@router.get("/faq-categories", response_model=FAQCategoryListResponse)
def list_faq_categories(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_faq_categories(store)


# Notification endpoints
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    is_read: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(
        store,
        is_read=is_read,
        page=page,
        page_size=page_size
    )


@router.patch("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    store: dict[str, Any] = Depends(get_store),
):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.patch("/notifications/read-all", response_model=MarkAllReadResponse)
def mark_all_notifications_read(
    store: dict[str, Any] = Depends(get_store),
):
    return core.mark_all_notifications_read(store)


@router.get("/notifications/unread-count", response_model=UnreadCountResponse)
def get_unread_notification_count(
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_unread_notification_count(store)


# Support Contact endpoints
@router.get("/support-contacts", response_model=SupportContactsResponse)
def get_support_contacts(
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_support_contacts(store)
    if not result:
        raise HTTPException(status_code=404, detail="Support contacts not found")
    return result


# Search endpoints
@router.get("/search", response_model=GlobalSearchResponse)
def global_search(
    q: str = Query(min_length=2, max_length=255),
    type: Optional[str] = Query(default=None),
    limit: int = Query(default=5, ge=1, le=20),
    store: dict[str, Any] = Depends(get_store),
):
    return core.global_search(store, q=q, search_type=type, limit=limit)