"""Pydantic schemas for AIRE Worklist."""
from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class TaskStatus(str, Enum):
    """Task status enum."""
    REVIEW = "REVIEW"
    COMPLETED = "COMPLETED"
    INPUT_REQUIRED = "INPUT_REQUIRED"
    APPROVAL = "APPROVAL"


class TaskBase(BaseModel):
    """Base task model."""
    step_name: str
    name: str
    status: TaskStatus = TaskStatus.REVIEW


class TaskCreate(TaskBase):
    """Create task model."""
    step_id: str
    assignee_id: str


class Task(TaskBase):
    """Full task model."""
    id: str
    step_id: str
    assignee_id: str
    created_at: datetime
    updated_at: datetime


class TaskUpdate(BaseModel):
    """Update task model."""
    status: Optional[TaskStatus] = None


class TaskResponse(BaseModel):
    """Task response for API."""
    id: str
    step: str
    name: str
    status: TaskStatus
    actions: list[str] = Field(default_factory=list)


class StepResponse(BaseModel):
    """Step response for API."""
    id: str
    name: str
    phase: Optional[str] = None


class ProjectResponse(BaseModel):
    """Project response for nested worklist."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    name: str
    step_count: int = Field(alias="stepCount")
    task_count: int = Field(alias="taskCount")
    tasks: list[TaskResponse] = Field(default_factory=list)


class ClientResponse(BaseModel):
    """Client response for nested worklist."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    name: str
    project_count: int = Field(alias="projectCount")
    task_count: int = Field(alias="taskCount")
    projects: list[ProjectResponse] = Field(default_factory=list)


class PaginationInfo(BaseModel):
    """Pagination metadata."""
    model_config = ConfigDict(populate_by_name=True)

    current_page: int = Field(alias="currentPage")
    total_pages: int = Field(alias="totalPages")
    page_size: int = Field(alias="pageSize")
    total_results: int = Field(alias="totalResults")


class WorklistResponse(BaseModel):
    """Full worklist response."""
    model_config = ConfigDict(populate_by_name=True)

    total_tasks: int = Field(alias="totalTasks")
    total_clients: int = Field(alias="totalClients")
    clients: list[ClientResponse] = Field(default_factory=list)
    pagination: PaginationInfo


class FlatTaskResponse(BaseModel):
    """Flat task response for table view."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    client_name: str = Field(alias="clientName")
    client_id: str = Field(alias="clientId")
    project_name: str = Field(alias="projectName")
    project_id: str = Field(alias="projectId")
    step_name: str = Field(alias="stepName")
    step_id: str = Field(alias="stepId")
    task_name: str = Field(alias="taskName")
    status: TaskStatus
    actions: list[str] = Field(default_factory=list)


class FlatWorklistResponse(BaseModel):
    """Flat worklist response for table view."""
    model_config = ConfigDict(populate_by_name=True)

    total_tasks: int = Field(alias="totalTasks")
    total_clients: int = Field(alias="totalClients")
    tasks: list[FlatTaskResponse] = Field(default_factory=list)
    pagination: PaginationInfo


class ClientFilterOption(BaseModel):
    """Client option for filter."""
    id: str
    name: str


class ProjectFilterOption(BaseModel):
    """Project option for filter."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    name: str
    client_id: str = Field(alias="clientId")


class FilterOptionsResponse(BaseModel):
    """Filter options response."""
    clients: list[ClientFilterOption] = Field(default_factory=list)
    projects: list[ProjectFilterOption] = Field(default_factory=list)
    statuses: list[str] = Field(default_factory=list)


class UserProfile(BaseModel):
    """User profile response."""
    model_config = ConfigDict(populate_by_name=True)

    id: str
    name: str
    role: str
    avatar_url: Optional[str] = Field(None, alias="avatarUrl")
