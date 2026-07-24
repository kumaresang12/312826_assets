"""Notification schemas for request/response models."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum


class NotificationType(str, Enum):
    ALERT = "alert"
    INFO = "info"
    WARNING = "warning"
    SUCCESS = "success"


class NotificationCategory(str, Enum):
    ATTENDANCE = "attendance"
    LEAVE = "leave"
    SYSTEM = "system"
    ANNOUNCEMENT = "announcement"


class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    type: NotificationType
    category: NotificationCategory
    reference_type: Optional[str]
    reference_id: Optional[str]
    is_read: bool
    read_at: Optional[datetime]
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    unread_count: int


class UnreadCountResponse(BaseModel):
    count: int
