"""Pydantic models for AIRE Worklist API."""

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


# ============================================================
# Task Models
# ============================================================


class Task(BaseModel):
    """A task within a project step."""

    id: str
    step_name: str
    task_name: str
    status: TaskStatus
    can_complete: bool


class TaskResponse(BaseModel):
    """Response for task in worklist."""

    id: str
    stepName: str
    taskName: str
    status: TaskStatus
    canComplete: bool


class TaskStatusUpdate(BaseModel):
    """Request body for updating task status."""

    status: TaskStatus


class TaskStatusUpdateResponse(BaseModel):
    """Response for task status update."""

    id: str
    status: TaskStatus
    updatedAt: str


# ============================================================
# Project Models
# ============================================================


class Project(BaseModel):
    """A project within a client."""

    id: str
    client_id: str
    name: str
    step_count: int
    task_count: int
    task_ids: list[str]


class ProjectResponse(BaseModel):
    """Response for project in worklist."""

    id: str
    name: str
    stepCount: int
    taskCount: int
    tasks: list[TaskResponse]


# ============================================================
# Client Models
# ============================================================


class Client(BaseModel):
    """A client with projects."""

    id: str
    name: str
    project_count: int
    task_count: int
    project_ids: list[str]


class ClientResponse(BaseModel):
    """Response for client in worklist."""

    id: str
    name: str
    projectCount: int
    taskCount: int
    projects: list[ProjectResponse]


# ============================================================
# Worklist Models
# ============================================================


class WorklistData(BaseModel):
    """Data portion of worklist response."""

    clients: list[ClientResponse]
    totalTasks: int
    totalClients: int


class Pagination(BaseModel):
    """Pagination metadata."""

    page: int
    pageSize: int
    totalPages: int
    totalResults: int


class WorklistResponse(BaseModel):
    """Full worklist response."""

    data: WorklistData
    pagination: Pagination


# ============================================================
# Filter Models
# ============================================================


class FilterClient(BaseModel):
    """Client option for filter dropdown."""

    id: str
    name: str
    taskCount: int


class FilterResponse(BaseModel):
    """Response for filter options."""

    clients: list[FilterClient]


# ============================================================
# User Models
# ============================================================


class UserProfile(BaseModel):
    """User profile information."""

    id: str
    name: str
    role: str
    avatar: str


# ============================================================
# Chat Models
# ============================================================


class Chat(BaseModel):
    """A recent chat session."""

    id: str
    title: str
    projectId: str
    lastActivity: str


class RecentChatsResponse(BaseModel):
    """Response for recent chats."""

    chats: list[Chat]


# ============================================================
# Health Check
# ============================================================


class HealthResponse(BaseModel):
    """Health check response."""

    status: str
    timestamp: str
