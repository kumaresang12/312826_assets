from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum

from .user import UserRole


class NotificationType(str, Enum):
    ATTENDANCE_MISSING = "ATTENDANCE_MISSING"
    LOW_ATTENDANCE = "LOW_ATTENDANCE"
    LEAVE_APPROVAL = "LEAVE_APPROVAL"
    LEAVE_REJECTION = "LEAVE_REJECTION"
    HOLIDAY = "HOLIDAY"
    ANNOUNCEMENT = "ANNOUNCEMENT"


class NotificationCreate(BaseModel):
    user_id: str
    title: str
    message: str
    type: NotificationType


class NotificationBroadcast(BaseModel):
    title: str
    message: str
    type: NotificationType
    recipient_roles: List[UserRole] = []


class NotificationResponse(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    type: NotificationType
    is_read: bool = False
    read_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True
