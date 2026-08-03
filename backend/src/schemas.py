"""Pydantic schemas for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel


class TaskStatus(str, Enum):
    """Task status values."""
    COMPLETED = "completed"
    INPUT_REQUIRED = "input_required"
    PENDING = "pending"
    IN_PROGRESS = "in_progress"


class ProjectStatus(str, Enum):
    """Project status values."""
    ACTIVE = "active"
    COMPLETED = "completed"
    ON_HOLD = "on_hold"


# ===== Client Schemas =====
class Client(BaseModel):
    """Client entity."""
    id: str
    name: str
    code: str
    is_active: bool = True


class ClientCreate(BaseModel):
    """Create client input."""
    name: str
    code: str
    is_active: bool = True


# ===== Project Schemas =====
class Project(BaseModel):
    """Project entity."""
    id: str
    client_id: str
    name: str
    description: str
    status: ProjectStatus = ProjectStatus.ACTIVE


class ProjectCreate(BaseModel):
    """Create project input."""
    client_id: str
    name: str
    description: str
    status: ProjectStatus = ProjectStatus.ACTIVE


# ===== Step Schemas =====
class Step(BaseModel):
    """Step entity representing a phase/stage in a project."""
    id: str
    project_id: str
    phase: str
    stage: str
    order: int


class StepCreate(BaseModel):
    """Create step input."""
    project_id: str
    phase: str
    stage: str
    order: int


# ===== User Schemas =====
class User(BaseModel):
    """User entity."""
    id: str
    name: str
    role: str
    email: str
    avatar_url: Optional[str] = None


class UserCreate(BaseModel):
    """Create user input."""
    name: str
    role: str
    email: str
    avatar_url: Optional[str] = None


# ===== Task Schemas =====
class Task(BaseModel):
    """Task entity."""
    id: str
    step_id: str
    assigned_to: str
    task_type: str
    status: TaskStatus
    due_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskCreate(BaseModel):
    """Create task input."""
    step_id: str
    assigned_to: str
    task_type: str
    status: TaskStatus = TaskStatus.PENDING
    due_date: Optional[datetime] = None


class TaskUpdate(BaseModel):
    """Update task input."""
    status: Optional[TaskStatus] = None
    task_type: Optional[str] = None
    due_date: Optional[datetime] = None


# ===== Chat Schemas =====
class Chat(BaseModel):
    """Chat entity for recent chats."""
    id: str
    title: str
    project_id: Optional[str] = None
    last_message: Optional[str] = None
    updated_at: datetime


class ChatCreate(BaseModel):
    """Create chat input."""
    title: str
    project_id: Optional[str] = None


# ===== Worklist Response Schemas =====
class TaskWithDetails(BaseModel):
    """Task with denormalized client, project, step details for worklist display."""
    id: str
    client: Client
    project: Project
    step: Step
    task_type: str
    status: TaskStatus
    assigned_to: str
    due_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PaginationMeta(BaseModel):
    """Pagination metadata."""
    page: int
    limit: int
    total: int
    total_pages: int


class AppliedFilters(BaseModel):
    """Currently applied filters."""
    client_ids: list[str] = []
    project_ids: list[str] = []
    statuses: list[TaskStatus] = []
    search: Optional[str] = None


class WorklistResponse(BaseModel):
    """Paginated worklist response."""
    data: list[TaskWithDetails]
    pagination: PaginationMeta
    filters: AppliedFilters


# ===== Filter Options Schema =====
class FilterOption(BaseModel):
    """Single filter option."""
    id: str
    name: str
    count: int = 0


class FilterCategory(BaseModel):
    """Filter category with options."""
    category: str
    options: list[FilterOption]


class FiltersResponse(BaseModel):
    """Available filter options response."""
    categories: list[FilterCategory]
