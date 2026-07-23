from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Query

from src.schemas.notification import NotificationCreate, NotificationBroadcast, NotificationResponse, NotificationType
from src.schemas.user import UserRole
from src.store import store, generate_id
from src.auth import get_current_user, require_roles

router = APIRouter()


@router.get("/", response_model=List[NotificationResponse])
async def list_notifications(
    is_read: Optional[bool] = None,
    notification_type: Optional[NotificationType] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    """List notifications for the current user."""
    notifications = [
        n for n in store["notifications"].values()
        if n["user_id"] == current_user["id"]
    ]
    
    if is_read is not None:
        notifications = [n for n in notifications if n["is_read"] == is_read]
    if notification_type:
        notifications = [n for n in notifications if n["type"] == notification_type.value]
    
    # Sort by created_at descending
    notifications.sort(key=lambda x: x["created_at"], reverse=True)
    
    # Paginate
    start = (page - 1) * page_size
    end = start + page_size
    paginated = notifications[start:end]
    
    return [
        NotificationResponse(
            id=n["id"],
            user_id=n["user_id"],
            title=n["title"],
            message=n["message"],
            type=n["type"],
            is_read=n["is_read"],
            read_at=n.get("read_at"),
            created_at=n["created_at"]
        )
        for n in paginated
    ]


@router.post("/", response_model=NotificationResponse, status_code=status.HTTP_201_CREATED)
async def create_notification(
    notification_data: NotificationCreate,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Create a notification for a specific user."""
    if notification_data.user_id not in store["users"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User not found"
        )
    
    now = datetime.utcnow().isoformat()
    notif_id = generate_id()
    
    notification = {
        "id": notif_id,
        "user_id": notification_data.user_id,
        "title": notification_data.title,
        "message": notification_data.message,
        "type": notification_data.type.value,
        "is_read": False,
        "read_at": None,
        "created_at": now,
    }
    
    store["notifications"][notif_id] = notification
    
    return NotificationResponse(
        id=notification["id"],
        user_id=notification["user_id"],
        title=notification["title"],
        message=notification["message"],
        type=notification["type"],
        is_read=notification["is_read"],
        read_at=notification.get("read_at"),
        created_at=notification["created_at"]
    )


@router.get("/{notification_id}", response_model=NotificationResponse)
async def get_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Get a notification by ID."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    
    if notification["user_id"] != current_user["id"] and current_user["role"] != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    return NotificationResponse(
        id=notification["id"],
        user_id=notification["user_id"],
        title=notification["title"],
        message=notification["message"],
        type=notification["type"],
        is_read=notification["is_read"],
        read_at=notification.get("read_at"),
        created_at=notification["created_at"]
    )


@router.put("/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Mark a notification as read."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    
    if notification["user_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    notification["is_read"] = True
    notification["read_at"] = datetime.utcnow().isoformat()
    
    return {"message": "Notification marked as read"}


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Delete a notification."""
    notification = store["notifications"].get(notification_id)
    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )
    
    if notification["user_id"] != current_user["id"] and current_user["role"] != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")
    
    del store["notifications"][notification_id]
    return None


@router.get("/unread/count")
async def get_unread_count(
    current_user: dict = Depends(get_current_user)
):
    """Get count of unread notifications."""
    count = len([
        n for n in store["notifications"].values()
        if n["user_id"] == current_user["id"] and not n["is_read"]
    ])
    
    return {"count": count}


@router.post("/broadcast")
async def broadcast_notification(
    broadcast_data: NotificationBroadcast,
    current_user: dict = Depends(require_roles("ADMIN"))
):
    """Broadcast a notification to multiple users."""
    now = datetime.utcnow().isoformat()
    
    # Get target users
    target_users = list(store["users"].values())
    
    if broadcast_data.recipient_roles:
        role_values = [r.value for r in broadcast_data.recipient_roles]
        target_users = [u for u in target_users if u["role"] in role_values]
    
    created_count = 0
    for user in target_users:
        notif_id = generate_id()
        store["notifications"][notif_id] = {
            "id": notif_id,
            "user_id": user["id"],
            "title": broadcast_data.title,
            "message": broadcast_data.message,
            "type": broadcast_data.type.value,
            "is_read": False,
            "read_at": None,
            "created_at": now,
        }
        created_count += 1
    
    return {
        "message": f"Broadcast sent to {created_count} users",
        "recipient_count": created_count
    }
