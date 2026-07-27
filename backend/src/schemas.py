"""Pydantic schemas for AIRE Worklist API."""

from enum import Enum
from typing import Optional
from pydantic import BaseModel


class TaskStatus(str, Enum):
    """Task status enumeration."""
    REVIEW = "REVIEW"
    COMPLETED = "COMPLETED"
    INPUT_REQUIRED = "INPUT_REQUIRED"
    APPROVAL = "APPROVAL"


class TaskAction(str, Enum):
    """Available actions for tasks."""
    MARK_COMPLETED = "MARK_COMPLETED"


# ============ Response Models ============

class TaskResponse(BaseModel):
    """Task item in worklist response."""
    id: str
    stepName: str
    taskName: str
    status: TaskStatus
    actions: list[TaskAction]


class ProjectResponse(BaseModel):
    """Project with tasks in worklist response."""
    id: str
    name: str
    stepCount: int
    taskCount: int
    tasks: list[TaskResponse]


class ClientResponse(BaseModel):
    """Client with projects in worklist response."""
    id: str
    name: str
    projectCount: int
    taskCount: int
    projects: list[ProjectResponse]


class WorklistDataResponse(BaseModel):
    """Data portion of worklist response."""
    totalTasks: int
    totalClients: int
    clients: list[ClientResponse]


class PaginationResponse(BaseModel):
    """Pagination metadata."""
    page: int
    pageSize: int
    totalPages: int
    totalResults: int


class WorklistResponse(BaseModel):
    """Full worklist response with pagination."""
    data: WorklistDataResponse
    pagination: PaginationResponse


# ============ Flat Table Response Models ============

class FlatTaskRow(BaseModel):
    """Flat task row for table view."""
    id: str
    clientId: str
    clientName: str
    projectId: str
    projectName: str
    stepName: str
    taskName: str
    status: TaskStatus
    actions: list[TaskAction]


class FlatWorklistDataResponse(BaseModel):
    """Data portion of flat worklist response."""
    totalTasks: int
    totalClients: int
    tasks: list[FlatTaskRow]


class FlatWorklistResponse(BaseModel):
    """Flat worklist response for table view."""
    data: FlatWorklistDataResponse
    pagination: PaginationResponse


# ============ Client Filter Models ============

class ClientFilterItem(BaseModel):
    """Client item for filter dropdown."""
    id: str
    name: str


class ClientsFilterResponse(BaseModel):
    """Response for clients filter list."""
    clients: list[ClientFilterItem]


# ============ Task Update Models ============

class TaskStatusUpdateRequest(BaseModel):
    """Request to update task status."""
    status: TaskStatus


class TaskStatusUpdateResponse(BaseModel):
    """Response after task status update."""
    id: str
    status: TaskStatus
    updatedAt: str


# ============ Internal Data Models ============

class Client(BaseModel):
    """Internal client model."""
    id: str
    name: str


class Project(BaseModel):
    """Internal project model."""
    id: str
    clientId: str
    name: str


class Step(BaseModel):
    """Internal step model."""
    id: str
    projectId: str
    name: str
    sequence: int


class Task(BaseModel):
    """Internal task model."""
    id: str
    stepId: str
    assigneeId: str
    name: str
    status: TaskStatus
    createdAt: str
    updatedAt: str
    completedAt: Optional[str] = None


class User(BaseModel):
    """Internal user model."""
    id: str
    name: str
    role: str
    email: str
