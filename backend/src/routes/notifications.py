"""Notification routes."""

from fastapi import APIRouter, Depends, HTTPException, status

from src.store import DB
from src.deps import get_current_user
from src.schemas.notification import NotificationOut

router = APIRouter()


def notification_to_out(notification: dict) -> NotificationOut:
    """Convert notification dict to NotificationOut schema."""
    return NotificationOut(
        id=notification["id"],
        title=notification["title"],
        message=notification["message"],
        type=notification["type"],
        is_read=notification["is_read"],
        created_at=notification["created_at"],
    )


@router.get("", response_model=list[NotificationOut])
async def list_notifications(
    current_user: dict = Depends(get_current_user),
):
    """List notifications for the current user."""
    notifications = [
        n for n in DB["notifications"].values()
        if n["user_id"] == current_user["id"]
    ]

    # Sort by created_at descending
    notifications.sort(key=lambda n: n["created_at"], reverse=True)

    return [notification_to_out(n) for n in notifications]


@router.put("/{notification_id}/read", response_model=NotificationOut)
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    """Mark a notification as read."""
    notification = DB["notifications"].get(notification_id)
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found",
        )

    if notification["user_id"] != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    notification["is_read"] = True

    return notification_to_out(notification)


@router.put("/read-all")
async def mark_all_notifications_read(
    current_user: dict = Depends(get_current_user),
):
    """Mark all notifications as read."""
    count = 0
    for notification in DB["notifications"].values():
        if notification["user_id"] == current_user["id"] and not notification["is_read"]:
            notification["is_read"] = True
            count += 1

    return {"message": f"Marked {count} notifications as read"}
