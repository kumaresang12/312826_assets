"""Pydantic schemas for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel


class TaskStatus(str, Enum):
    """Task status values."""
    REVIEW = "Review"
    COMPLETED = "Completed"
    INPUT_REQUIRED = "Input Required"
    APPROVAL = "Approval"


class TaskBase(BaseModel):
    """Base task fields."""
    name: str
    status: TaskStatus


class Task(TaskBase):
    """Full task entity."""
    id: str
    step_id: str
    assignee_id: str
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    """Request body for status update."""
    status: TaskStatus


class Step(BaseModel):
    """Workflow step entity."""
    id: str
    project_id: str
    name: str
    phase: Optional[str] = None
    tasks: list[Task] = []


class Project(BaseModel):
    """Project entity."""
    id: str
    client_id: str
    name: str
    step_count: int = 0
    task_count: int = 0
    steps: list[Step] = []


class Client(BaseModel):
    """Client entity."""
    id: str
    name: str
    project_count: int = 0
    task_count: int = 0
    projects: list[Project] = []


class ClientSummary(BaseModel):
    """Client summary for filtering."""
    id: str
    name: str


class ProjectSummary(BaseModel):
    """Project summary for filtering."""
    id: str
    client_id: str
    name: str


class StepSummary(BaseModel):
    """Step summary for filtering."""
    id: str
    project_id: str
    name: str


class StatusOption(BaseModel):
    """Status option for filtering."""
    value: str
    label: str


class Pagination(BaseModel):
    """Pagination metadata."""
    page: int
    page_size: int
    total_items: int
    total_pages: int


class Summary(BaseModel):
    """Worklist summary counts."""
    total_tasks: int
    total_clients: int


class WorklistResponse(BaseModel):
    """Response for worklist endpoint."""
    clients: list[Client]
    pagination: Pagination
    summary: Summary


class WorklistSummaryResponse(BaseModel):
    """Response for worklist summary endpoint."""
    total_tasks: int
    total_clients: int
    total_projects: int
    status_counts: dict[str, int]


class UserProfile(BaseModel):
    """User profile entity."""
    id: str
    name: str
    role: str
    email: str
    avatar_url: Optional[str] = None


class RecentChat(BaseModel):
    """Recent chat entity."""
    id: str
    project_id: str
    project_name: str
    last_message_at: datetime
