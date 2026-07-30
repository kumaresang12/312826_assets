"""Pydantic schemas for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class TaskStatus(str, Enum):
    """Task status enum matching Figma design."""
    REVIEW = "Review"
    APPROVAL = "Approval"
    INPUT_REQUIRED = "Input Required"
    COMPLETED = "Completed"


class ClientBase(BaseModel):
    """Base client schema."""
    name: str


class Client(ClientBase):
    """Client with ID."""
    id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ProjectBase(BaseModel):
    """Base project schema."""
    name: str
    client_id: str


class Project(ProjectBase):
    """Project with ID."""
    id: str
    phase: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)


class StepBase(BaseModel):
    """Base step schema."""
    name: str
    project_id: str
    order: int = 0


class Step(StepBase):
    """Step with ID."""
    id: str


class UserBase(BaseModel):
    """Base user schema."""
    name: str
    role: str
    email: str


class User(UserBase):
    """User with ID."""
    id: str


class UserProfile(BaseModel):
    """User profile response."""
    id: str
    name: str
    role: str
    email: str
    avatar_url: Optional[str] = None


class WorklistTaskBase(BaseModel):
    """Base worklist task schema."""
    client_id: str
    project_id: str
    step_id: str
    task_name: str
    status: TaskStatus
    assignee_id: str


class WorklistTaskCreate(WorklistTaskBase):
    """Schema for creating a worklist task."""
    pass


class WorklistTask(WorklistTaskBase):
    """Worklist task with ID and timestamps."""
    id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class WorklistTaskResponse(BaseModel):
    """Worklist task response with resolved names."""
    id: str
    client_name: str
    project_name: str
    step_name: str
    task_name: str
    status: TaskStatus
    created_at: datetime
    updated_at: datetime


class WorklistResponse(BaseModel):
    """Paginated worklist response."""
    items: list[WorklistTaskResponse]
    total: int
    page: int
    limit: int
    total_pages: int


class TaskStatusUpdate(BaseModel):
    """Schema for updating task status."""
    status: TaskStatus


class ChatBase(BaseModel):
    """Base chat schema."""
    title: str


class ChatCreate(ChatBase):
    """Schema for creating a chat."""
    pass


class Chat(ChatBase):
    """Chat with ID and timestamps."""
    id: str
    user_id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class ChatListResponse(BaseModel):
    """Chat list response."""
    items: list[Chat]
    total: int


class ProjectListResponse(BaseModel):
    """Project list response."""
    items: list[Project]
    total: int
