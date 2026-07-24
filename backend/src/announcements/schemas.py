"""Announcement schemas for request/response models."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class AnnouncementCreate(BaseModel):
    title: str
    content: str
    target_roles: List[str]
    target_class_ids: Optional[List[str]] = None
    scheduled_at: Optional[datetime] = None


class AnnouncementUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    target_roles: Optional[List[str]] = None
    target_class_ids: Optional[List[str]] = None
    scheduled_at: Optional[datetime] = None


class AnnouncementResponse(BaseModel):
    id: str
    title: str
    content: str
    target_roles: List[str]
    target_class_ids: Optional[List[str]]
    published_by: str
    published_by_name: str
    scheduled_at: Optional[datetime]
    is_published: bool
    published_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


class AnnouncementListResponse(BaseModel):
    items: List[AnnouncementResponse]
    total: int
