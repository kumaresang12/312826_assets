"""Pydantic models for the Worklist API."""

from enum import Enum
from typing import Optional

from pydantic import BaseModel


class TaskStatus(str, Enum):
    """Task status enum."""
    REVIEW = "Review"
    APPROVAL = "Approval"
    INPUT_REQUIRED = "Input Required"
    COMPLETED = "Completed"


class Client(BaseModel):
    """Client model."""
    id: str
    name: str


class Project(BaseModel):
    """Project model."""
    id: str
    name: str
    client_id: str


class Task(BaseModel):
    """Task model."""
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step: str
    task: str
    status: TaskStatus


class TaskCreate(BaseModel):
    """Task creation model."""
    client_id: str
    project_id: str
    step: str
    task: str
    status: TaskStatus


class TaskUpdate(BaseModel):
    """Task update model."""
    status: Optional[TaskStatus] = None
    step: Optional[str] = None
    task: Optional[str] = None


class TasksResponse(BaseModel):
    """Paginated tasks response."""
    tasks: list[Task]
    total: int
    page: int
    per_page: int


class ClientWithStats(BaseModel):
    """Client with project and task counts."""
    id: str
    name: str
    project_count: int
    task_count: int


class ProjectWithStats(BaseModel):
    """Project with step and task counts."""
    id: str
    name: str
    client_id: str
    step_count: int
    task_count: int


class GroupedTasksResponse(BaseModel):
    """Grouped tasks response for hierarchical view."""
    clients: list[ClientWithStats]
    total_tasks: int
    total_clients: int
