"""Notifications router with management endpoints."""

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.notifications.schemas import (
    NotificationResponse,
    NotificationListResponse,
    UnreadCountResponse,
)
from src.store import store
from src.dependencies import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("", response_model=NotificationListResponse)
async def list_notifications(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    """List user's notifications."""
    notifications = [
        n for n in store.notifications.values()
        if n["user_id"] == current_user["id"]
    ]

    # Sort by created_at descending
    notifications.sort(key=lambda n: n["created_at"], reverse=True)

    total = len(notifications)
    unread_count = sum(1 for n in notifications if not n.get("is_read", False))

    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = notifications[start:end]

    items = []
    for n in paginated:
        items.append(NotificationResponse(
            id=n["id"],
            title=n["title"],
            message=n["message"],
            type=n["type"],
            category=n["category"],
            reference_type=n.get("reference_type"),
            reference_id=n.get("reference_id"),
            is_read=n.get("is_read", False),
            read_at=datetime.fromisoformat(n["read_at"]) if n.get("read_at") else None,
            created_at=datetime.fromisoformat(n["created_at"]),
        ))

    return NotificationListResponse(
        items=items,
        total=total,
        unread_count=unread_count,
    )


@router.get("/unread-count", response_model=UnreadCountResponse)
async def get_unread_count(
    current_user: dict = Depends(get_current_user),
):
    """Get unread notification count."""
    count = sum(
        1 for n in store.notifications.values()
        if n["user_id"] == current_user["id"] and not n.get("is_read", False)
    )
    return UnreadCountResponse(count=count)


@router.put("/{notification_id}/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_as_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Mark notification as read."""
    notification = store.notifications.get(notification_id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")

    if notification["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")

    notification["is_read"] = True
    notification["read_at"] = datetime.utcnow().isoformat()

    return None


@router.put("/mark-all-read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_as_read(
    current_user: dict = Depends(get_current_user),
):
    """Mark all notifications as read."""
    now = datetime.utcnow().isoformat()

    for notification in store.notifications.values():
        if notification["user_id"] == current_user["id"] and not notification.get("is_read", False):
            notification["is_read"] = True
            notification["read_at"] = now

    return None
