"""Notification schemas."""

from pydantic import BaseModel
from typing import Literal


NotificationType = Literal["alert", "info", "warning"]


class NotificationCreate(BaseModel):
    """Schema for creating a notification."""

    user_id: str
    title: str
    message: str
    type: NotificationType = "info"


class NotificationOut(BaseModel):
    """Schema for notification output."""

    id: str
    title: str
    message: str
    type: NotificationType
    is_read: bool
    created_at: str
