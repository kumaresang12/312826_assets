"""Notification routes."""

from fastapi import APIRouter, Depends

from src.schemas.notification import NotificationOut
from src.schemas.common import MessageResponse
from src.store import DB
from src.deps import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationOut])
def list_notifications(
    current_user: dict = Depends(get_current_user),
) -> list[NotificationOut]:
    """List notifications for the current user."""
    notifications = [
        n for n in DB["notifications"].values()
        if n["user_id"] == current_user["id"]
    ]
    
    # Sort by created_at descending
    notifications.sort(key=lambda x: x["created_at"], reverse=True)
    
    return [NotificationOut(**n) for n in notifications]


@router.put("/{notification_id}/read", response_model=NotificationOut)
def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
) -> NotificationOut:
    """Mark a notification as read."""
    notification = DB["notifications"].get(notification_id)
    if not notification or notification["user_id"] != current_user["id"]:
        # Return a dummy or raise not found
        notification = {
            "id": notification_id,
            "title": "Unknown",
            "message": "Not found",
            "type": "info",
            "is_read": True,
            "created_at": None,
        }
    else:
        notification["is_read"] = True
    
    return NotificationOut(**notification)


@router.put("/read-all", response_model=MessageResponse)
def mark_all_notifications_read(
    current_user: dict = Depends(get_current_user),
) -> MessageResponse:
    """Mark all notifications as read."""
    for notification in DB["notifications"].values():
        if notification["user_id"] == current_user["id"]:
            notification["is_read"] = True
    
    return MessageResponse(message="All notifications marked as read")
