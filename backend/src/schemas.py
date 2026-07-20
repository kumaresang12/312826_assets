"""Pydantic schemas for the worklist application."""

from enum import Enum
from typing import Optional

from pydantic import BaseModel


class TaskStatus(str, Enum):
    """Task status types matching the Figma design."""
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


class ClientCreate(ClientBase):
    """Client creation schema."""
    pass


class ProjectBase(BaseModel):
    """Base project schema."""
    name: str
    client_id: str


class Project(ProjectBase):
    """Project with ID."""
    id: str


class ProjectCreate(ProjectBase):
    """Project creation schema."""
    pass


class TaskBase(BaseModel):
    """Base task schema."""
    step: str
    task_name: str
    status: TaskStatus
    client_id: str
    project_id: str


class Task(TaskBase):
    """Task with ID and computed fields."""
    id: str


class TaskCreate(TaskBase):
    """Task creation schema."""
    pass


class TaskUpdate(BaseModel):
    """Task update schema - all fields optional."""
    step: Optional[str] = None
    task_name: Optional[str] = None
    status: Optional[TaskStatus] = None
    client_id: Optional[str] = None
    project_id: Optional[str] = None


class TaskWithDetails(Task):
    """Task with client and project names for display."""
    client_name: str
    project_name: str


class GroupedProject(BaseModel):
    """Project with its tasks grouped."""
    id: str
    name: str
    step_count: int
    task_count: int
    tasks: list[TaskWithDetails]


class GroupedClient(BaseModel):
    """Client with its projects and tasks grouped."""
    id: str
    name: str
    project_count: int
    task_count: int
    projects: list[GroupedProject]


class PaginatedTasks(BaseModel):
    """Paginated task response."""
    items: list[TaskWithDetails]
    total: int
    page: int
    per_page: int
    total_pages: int


class FilterOptions(BaseModel):
    """Available filter options."""
    clients: list[Client]
    projects: list[Project]
    statuses: list[str]
