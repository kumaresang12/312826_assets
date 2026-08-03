"""Pydantic schemas for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel


class TaskStatus(str, Enum):
    """Task status enumeration."""
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    INPUT_REQUIRED = "input_required"
    COMPLETED = "completed"


class ProjectStatus(str, Enum):
    """Project status enumeration."""
    ACTIVE = "active"
    ON_HOLD = "on_hold"
    COMPLETED = "completed"


# Base models
class ClientBase(BaseModel):
    """Base client model."""
    name: str
    code: str


class Client(ClientBase):
    """Client with ID."""
    id: str


class ProjectBase(BaseModel):
    """Base project model."""
    client_id: str
    name: str
    status: ProjectStatus = ProjectStatus.ACTIVE


class Project(ProjectBase):
    """Project with ID."""
    id: str


class StepBase(BaseModel):
    """Base step model."""
    project_id: str
    name: str
    phase: str
    order: int


class Step(StepBase):
    """Step with ID."""
    id: str


class TaskBase(BaseModel):
    """Base task model."""
    step_id: str
    name: str
    status: TaskStatus = TaskStatus.PENDING
    assigned_user_id: str
    due_date: Optional[str] = None


class Task(TaskBase):
    """Task with ID and timestamps."""
    id: str
    completed_at: Optional[str] = None
    created_at: str
    updated_at: str


class TaskCreate(BaseModel):
    """Schema for creating a task."""
    step_id: str
    name: str
    status: TaskStatus = TaskStatus.PENDING
    assigned_user_id: str
    due_date: Optional[str] = None


class TaskStatusUpdate(BaseModel):
    """Schema for updating task status."""
    status: TaskStatus


class UserProfile(BaseModel):
    """User profile model."""
    id: str
    name: str
    role: str
    avatar_url: Optional[str] = None


class RecentChat(BaseModel):
    """Recent chat model."""
    id: str
    project_id: str
    project_name: str
    last_message_at: str


# Response models with nested data
class TaskWithDetails(BaseModel):
    """Task with client, project, and step details."""
    id: str
    client: Client
    project: Project
    step: Step
    task_name: str
    status: TaskStatus
    assigned_to: str
    created_at: str
    updated_at: str


class PaginationInfo(BaseModel):
    """Pagination metadata."""
    current_page: int
    page_size: int
    total_items: int
    total_pages: int


class WorklistResponse(BaseModel):
    """Response for worklist endpoint."""
    data: list[TaskWithDetails]
    pagination: PaginationInfo


class FilterOptions(BaseModel):
    """Available filter options."""
    clients: list[Client]
    statuses: list[TaskStatus]


class UserProfileResponse(BaseModel):
    """User profile response with recent chats."""
    user: UserProfile
    recent_chats: list[RecentChat]
