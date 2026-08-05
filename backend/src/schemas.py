"""Pydantic v2 schemas for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel


class TaskStatus(str, Enum):
    """Task status enumeration."""
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    REJECTED = "REJECTED"
    ON_HOLD = "ON_HOLD"


class TaskType(str, Enum):
    """Task type enumeration."""
    REVIEW = "REVIEW"
    APPROVAL = "APPROVAL"
    IMPLEMENTATION_REVIEW = "IMPLEMENTATION_REVIEW"
    PERFORMANCE_TESTING = "PERFORMANCE_TESTING"
    SECURITY_PATCHING = "SECURITY_PATCHING"


class ActionType(str, Enum):
    """Action type enumeration."""
    MARK_COMPLETE = "MARK_COMPLETE"
    APPROVE = "APPROVE"
    REJECT = "REJECT"
    REQUEST_INFO = "REQUEST_INFO"


# --- Client Models ---
class ClientRef(BaseModel):
    """Client reference in task response."""
    id: str
    name: str


class Client(BaseModel):
    """Full client entity."""
    id: str
    name: str
    code: str
    active: bool = True
    created_at: datetime


class ClientFilterOption(BaseModel):
    """Client option for filter dropdown."""
    id: str
    name: str
    task_count: int


# --- Project Models ---
class ProjectRef(BaseModel):
    """Project reference in task response."""
    id: str
    name: str


class Project(BaseModel):
    """Full project entity."""
    id: str
    client_id: str
    name: str
    type: str
    status: str
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


# --- Step Models ---
class StepRef(BaseModel):
    """Step reference in task response."""
    id: str
    name: str
    phase: str


class Step(BaseModel):
    """Full step entity."""
    id: str
    project_id: str
    name: str
    phase: str
    sequence: int
    status: str


# --- Task Models ---
class TaskRef(BaseModel):
    """Task reference within worklist item."""
    id: str
    type: TaskType
    title: str
    description: str


class Task(BaseModel):
    """Full task entity in the store."""
    id: str
    step_id: str
    assignee_id: str
    type: TaskType
    title: str
    description: str
    status: TaskStatus
    priority: int
    due_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# --- Worklist Response Models ---
class WorklistItem(BaseModel):
    """Single item in the worklist response."""
    id: str
    client: ClientRef
    project: ProjectRef
    step: StepRef
    task: TaskRef
    status: TaskStatus
    actions: list[ActionType]
    assigned_at: datetime
    due_date: Optional[datetime] = None


class Pagination(BaseModel):
    """Pagination metadata."""
    current_page: int
    page_size: int
    total_items: int
    total_pages: int


class WorklistResponse(BaseModel):
    """Response for GET /api/worklist."""
    data: list[WorklistItem]
    pagination: Pagination


# --- Action Models ---
class ActionRequest(BaseModel):
    """Request body for task action."""
    action: ActionType
    comment: Optional[str] = None
    metadata: Optional[dict] = None


class ActionTaskResult(BaseModel):
    """Task result after action."""
    id: str
    status: TaskStatus
    updated_at: datetime
    action_by: str


class ActionResponse(BaseModel):
    """Response for POST /api/worklist/{taskId}/actions."""
    success: bool
    task: ActionTaskResult
    message: str


# --- Filter Models ---
class StatusFilterOption(BaseModel):
    """Status option for filter dropdown."""
    value: TaskStatus
    label: str
    count: int


class TaskTypeFilterOption(BaseModel):
    """Task type option for filter dropdown."""
    value: TaskType
    label: str


class FiltersResponse(BaseModel):
    """Response for GET /api/worklist/filters."""
    clients: list[ClientFilterOption]
    statuses: list[StatusFilterOption]
    task_types: list[TaskTypeFilterOption]


# --- User Models ---
class UserPreferences(BaseModel):
    """User preferences."""
    default_page_size: int = 10
    theme: str = "light"


class UserProfile(BaseModel):
    """Response for GET /api/users/me."""
    id: str
    name: str
    role: str
    email: str
    avatar: Optional[str] = None
    preferences: UserPreferences


# --- Health Check ---
class HealthResponse(BaseModel):
    """Health check response."""
    status: str = "ok"
    version: str = "1.0.0"
