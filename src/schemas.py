"""Pydantic v2 schemas for the Project Management API."""

from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, Field
from enum import Enum


class ProjectStatus(str, Enum):
    """Project status enum."""
    PLANNING = "planning"
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    COMPLETED = "completed"


class NotificationType(str, Enum):
    """Notification type enum."""
    PROJECT_CREATED = "project_created"
    PROJECT_UPDATED = "project_updated"
    PROJECT_DELETED = "project_deleted"
    MEMBER_ADDED = "member_added"
    MEMBER_REMOVED = "member_removed"


# Request schemas
class ProjectCreateRequest(BaseModel):
    """Request schema for creating a project."""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: ProjectStatus
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class ProjectUpdateRequest(BaseModel):
    """Request schema for updating a project."""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class AddMemberRequest(BaseModel):
    """Request schema for adding a member to a project."""
    user_id: str


# Response schemas
class MemberSummary(BaseModel):
    """Summary of a project member."""
    id: str
    name: str = Field(..., max_length=255)
    initials: str = Field(..., max_length=2)
    avatar_url: Optional[str] = Field(None, max_length=500)


class MemberResponse(BaseModel):
    """Full member response with assignment details."""
    id: str
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    initials: str = Field(..., max_length=2)
    avatar_url: Optional[str] = Field(None, max_length=500)
    assigned_at: datetime
    assigned_by: Optional[str] = None


class MemberListResponse(BaseModel):
    """Response for list of project members."""
    items: list[MemberResponse]


class TaskSummary(BaseModel):
    """Summary of project tasks."""
    total: int = Field(..., ge=0)
    completed: int = Field(..., ge=0)
    in_progress: int = Field(..., ge=0)
    overdue: int = Field(..., ge=0)


class ProjectSummary(BaseModel):
    """Summary of a project for list view."""
    id: str
    name: str = Field(..., max_length=255)
    status: ProjectStatus
    due_date: Optional[date] = None
    members: list[MemberSummary] = []
    tasks_completed: int = Field(..., ge=0)
    tasks_total: int = Field(..., ge=0)
    progress: int = Field(..., ge=0, le=100)
    created_at: datetime
    updated_at: datetime


class PaginationInfo(BaseModel):
    """Pagination metadata."""
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    total_items: int = Field(..., ge=0)
    total_pages: int = Field(..., ge=0)


class ProjectListResponse(BaseModel):
    """Response for paginated list of projects."""
    items: list[ProjectSummary]
    pagination: PaginationInfo


class ProjectDetailResponse(BaseModel):
    """Full project detail response."""
    id: str
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: ProjectStatus
    due_date: Optional[date] = None
    members: list[MemberResponse] = []
    task_summary: TaskSummary
    progress: int = Field(..., ge=0, le=100)
    created_at: datetime
    updated_at: datetime
    created_by: Optional[str] = None


class UserSummary(BaseModel):
    """Summary of a user."""
    id: str
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    initials: str = Field(..., max_length=2)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserListResponse(BaseModel):
    """Response for list of users."""
    items: list[UserSummary]


class NotificationResponse(BaseModel):
    """Notification response."""
    id: str
    type: NotificationType
    message: str = Field(..., max_length=500)
    is_read: bool
    related_project_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    """Response for list of notifications."""
    items: list[NotificationResponse]
    unread_count: int = Field(..., ge=0)


class ErrorResponse(BaseModel):
    """Standard error response."""
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
