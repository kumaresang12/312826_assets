"""Pydantic models for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class WorkItemStatus(str, Enum):
    """Status values for work items."""

    REVIEW = "Review"
    APPROVAL = "Approval"
    COMPLETED = "Completed"
    INPUT_REQUIRED = "Input Required"
    MARK_AS_COMPLETED = "Mark as Completed"
    FEEDBACK_PHASE = "Feedback Phase"
    IMPLEMENTATION_REVIEW = "Implementation Review"
    PERFORMANCE_TESTING = "Performance Testing"
    SECURITY_PATCHING = "Security Patching"


class ClientInfo(BaseModel):
    """Client information."""

    id: str
    name: str


class ProjectInfo(BaseModel):
    """Project information."""

    id: str
    name: str
    phase: Optional[str] = None


class StatusHistoryEntry(BaseModel):
    """Status history entry."""

    status: str
    changed_by: str
    changed_at: datetime


class WorkItem(BaseModel):
    """Work item model."""

    id: str
    client: str
    project: str
    step: str
    task: str
    status: str
    assigned_to: str
    created_at: datetime
    updated_at: datetime


class WorkItemDetail(BaseModel):
    """Detailed work item model with nested objects."""

    id: str
    client: ClientInfo
    project: ProjectInfo
    step: str
    task: str
    status: str
    status_history: list[StatusHistoryEntry] = []
    assigned_to: str
    created_at: datetime
    updated_at: datetime


class PaginationInfo(BaseModel):
    """Pagination metadata."""

    current_page: int = Field(alias="currentPage")
    total_pages: int = Field(alias="totalPages")
    total_results: int = Field(alias="totalResults")
    results_per_page: int = Field(alias="resultsPerPage")

    model_config = {"populate_by_name": True}


class WorklistResponse(BaseModel):
    """Response model for worklist endpoint."""

    data: dict
    meta: dict


class WorkItemListData(BaseModel):
    """Data structure for list response."""

    items: list[WorkItem]
    pagination: PaginationInfo


class StatusUpdateRequest(BaseModel):
    """Request model for status update."""

    status: str
    notes: Optional[str] = None


class StatusUpdateResponse(BaseModel):
    """Response model for status update."""

    id: str
    status: str
    updated_at: datetime
    updated_by: str


class UserInfo(BaseModel):
    """User information."""

    id: str
    name: str
    email: str
    role: str
