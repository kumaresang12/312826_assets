"""Request schemas."""
from datetime import datetime, date
from typing import Literal

from pydantic import BaseModel, Field


class AttachmentCreate(BaseModel):
    filename: str
    contentType: str
    sizeBytes: int
    dataUrl: str


class AttachmentOut(BaseModel):
    id: str
    requestId: str
    filename: str
    contentType: str
    sizeBytes: int
    dataUrl: str
    createdAt: datetime


class RequestCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    categoryId: str
    subCategoryId: str
    priority: Literal["Low", "Medium", "High", "Critical"]
    description: str = Field(min_length=1)
    dueDate: date | None = None
    assigneeId: str | None = None
    attachments: list[AttachmentCreate] = Field(default=[], max_length=5)


class RequestPatch(BaseModel):
    status: Literal["Open", "In Progress", "Pending", "Resolved", "Closed"] | None = None
    assigneeId: str | None = None
    priority: Literal["Low", "Medium", "High", "Critical"] | None = None


class RequestOut(BaseModel):
    id: str
    ticketNumber: str
    title: str
    description: str
    categoryId: str
    categoryName: str
    subCategoryId: str
    subCategoryName: str
    priority: str
    status: str
    requesterId: str
    requesterName: str
    assigneeId: str | None = None
    assigneeName: str | None = None
    dueDate: date | None = None
    createdAt: datetime
    updatedAt: datetime
    resolvedAt: datetime | None = None
    slaStatus: Literal["On Track", "At Risk", "Breached", "Met", "No SLA"]
    slaBreachAt: datetime | None = None
    commentCount: int
    attachmentCount: int
    attachments: list[AttachmentOut] = []


class PaginatedRequests(BaseModel):
    items: list[RequestOut]
    total: int
    page: int
    pageSize: int
    totalPages: int


class ActivityLogEntryOut(BaseModel):
    id: str
    requestId: str
    userId: str
    userName: str
    action: str
    oldValue: str | None = None
    newValue: str | None = None
    timestamp: datetime
