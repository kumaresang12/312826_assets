"""Pydantic schemas for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class TaskStatus(str, Enum):
    """Task status enumeration."""
    APPROVAL = "Approval"
    COMPLETED = "Completed"
    INPUT_REQUIRED = "Input Required"
    REVIEW = "Review"


class ClientBase(BaseModel):
    """Base client schema."""
    id: str
    name: str


class ProjectBase(BaseModel):
    """Base project schema."""
    id: str
    name: str


class StepInfo(BaseModel):
    """Step information within a task."""
    phase: str
    name: str


class TaskInfo(BaseModel):
    """Task information."""
    id: str
    name: str
    description: str


class UserBase(BaseModel):
    """Base user schema."""
    id: str
    name: str


class WorklistItem(BaseModel):
    """A single worklist item response."""
    id: str
    client: ClientBase
    project: ProjectBase
    step: StepInfo
    task: TaskInfo
    status: TaskStatus
    assignee: UserBase
    dueDate: Optional[datetime] = None
    createdAt: datetime
    updatedAt: datetime


class PaginationInfo(BaseModel):
    """Pagination metadata."""
    currentPage: int
    totalPages: int
    totalResults: int
    resultsPerPage: int


class WorklistResponse(BaseModel):
    """Paginated worklist response."""
    data: list[WorklistItem]
    pagination: PaginationInfo


class StatusUpdateRequest(BaseModel):
    """Request body for status update."""
    status: TaskStatus
    comment: Optional[str] = None


class StatusUpdateResponse(BaseModel):
    """Response for status update."""
    id: str
    status: TaskStatus
    updatedAt: datetime
    updatedBy: str


class FilterOptions(BaseModel):
    """Available filter options."""
    clients: list[ClientBase]
    statuses: list[str]
    projects: list[ProjectBase]
