"""Data models for the in-memory store."""
from dataclasses import dataclass, field
from datetime import datetime, date
from typing import Literal


@dataclass
class User:
    id: str
    name: str
    email: str
    password: str
    role: Literal["Employee", "Agent", "Admin"]
    avatar_url: str | None = None
    is_active: bool = True
    created_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class Session:
    id: str
    user_id: str
    expires_at: datetime
    last_activity_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class SubCategory:
    id: str
    category_id: str
    name: str
    is_deleted: bool = False
    created_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class Category:
    id: str
    name: str
    description: str | None = None
    is_deleted: bool = False
    created_at: datetime = field(default_factory=datetime.utcnow)
    sub_categories: dict[str, SubCategory] = field(default_factory=dict)


@dataclass
class Attachment:
    id: str
    request_id: str
    filename: str
    content_type: str
    size_bytes: int
    data_url: str
    created_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class Request:
    id: str
    ticket_number: str  # SRT-XXXX format
    title: str
    description: str
    category_id: str
    sub_category_id: str
    priority: Literal["Low", "Medium", "High", "Critical"]
    status: Literal["Open", "In Progress", "Pending", "Resolved", "Closed"]
    requester_id: str
    assignee_id: str | None = None
    due_date: date | None = None
    created_at: datetime = field(default_factory=datetime.utcnow)
    updated_at: datetime = field(default_factory=datetime.utcnow)
    resolved_at: datetime | None = None


@dataclass
class Comment:
    id: str
    request_id: str
    author_id: str
    body: str
    is_internal: bool = False
    is_deleted: bool = False
    created_at: datetime = field(default_factory=datetime.utcnow)
    updated_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class ActivityLogEntry:
    id: str
    request_id: str
    user_id: str
    action: str  # CREATED, STATUS_CHANGED, ASSIGNED, COMMENT_ADDED, etc.
    old_value: str | None = None
    new_value: str | None = None
    timestamp: datetime = field(default_factory=datetime.utcnow)


@dataclass
class SLARule:
    id: str
    category_id: str
    priority: Literal["Low", "Medium", "High", "Critical"]
    response_time_hours: float
    resolution_time_hours: float
    escalation_policy: str | None = None
    created_at: datetime = field(default_factory=datetime.utcnow)


@dataclass
class GeneralSettings:
    organization_name: str = "Service Request Tracker"
    support_email: str = "support@srt.dev"
    default_priority: str = "Medium"
    default_assignee_id: str | None = None
    timezone: str = "UTC"


@dataclass
class NotificationPrefs:
    user_id: str
    new_request_created: bool = True
    status_changed: bool = True
    comment_added: bool = True
    sla_breached: bool = True
    assigned: bool = True
